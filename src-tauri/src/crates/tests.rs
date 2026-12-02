use std::path::PathBuf;
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::{SystemTime, UNIX_EPOCH};

use super::models::{CratePatch, CreateCrateInput};
use super::service;
use crate::db::Database;
use crate::error::ErrorCode;
use crate::library::models::{CreateMediaItemInput, MediaType, Patch};
use crate::library::service as library_service;

static COUNTER: AtomicU64 = AtomicU64::new(0);

struct TempDir(PathBuf);

impl TempDir {
    fn new() -> Self {
        let unique = format!(
            "colkt-crates-test-{}-{}-{}",
            std::process::id(),
            SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .unwrap()
                .as_nanos(),
            COUNTER.fetch_add(1, Ordering::Relaxed)
        );
        let path = std::env::temp_dir().join(unique);
        std::fs::create_dir_all(&path).unwrap();
        Self(path)
    }
}

impl Drop for TempDir {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.0);
    }
}

fn open_db() -> (TempDir, Database) {
    let dir = TempDir::new();
    let db = Database::open(&dir.0.join("colkt.db")).unwrap();
    (dir, db)
}

fn movie(conn: &mut rusqlite::Connection, title: &str) -> String {
    let created = library_service::create(
        conn,
        CreateMediaItemInput::Movie {
            title: title.to_string(),
            description: None,
            release_year: None,
            runtime_seconds: None,
        },
    )
    .unwrap();
    match created {
        crate::library::models::MediaItemDetail::Movie { id, .. } => id,
        _ => panic!("expected a movie"),
    }
}

fn book(conn: &mut rusqlite::Connection, title: &str) -> String {
    let created = library_service::create(
        conn,
        CreateMediaItemInput::Book {
            title: title.to_string(),
            description: None,
            first_published_year: None,
            editions: None,
        },
    )
    .unwrap();
    match created {
        crate::library::models::MediaItemDetail::Book { id, .. } => id,
        _ => panic!("expected a book"),
    }
}

fn show(conn: &mut rusqlite::Connection, title: &str) -> String {
    let created = library_service::create(
        conn,
        CreateMediaItemInput::TvShow {
            title: title.to_string(),
            description: None,
            release_year: None,
            seasons: None,
        },
    )
    .unwrap();
    match created {
        crate::library::models::MediaItemDetail::TvShow { id, .. } => id,
        _ => panic!("expected a show"),
    }
}

fn crate_input(name: &str, types: Vec<MediaType>) -> CreateCrateInput {
    CreateCrateInput {
        name: name.to_string(),
        description: Some("A shelf with a point of view.".to_string()),
        allowed_media_types: types,
    }
}

#[test]
fn creates_lists_updates_and_deletes_crates() {
    let (_dir, db) = open_db();
    let mut conn = db.connection().unwrap();

    let created = service::create(
        &mut conn,
        crate_input(
            "Rainy Sunday",
            vec![MediaType::Movie, MediaType::Movie, MediaType::Book],
        ),
    )
    .unwrap();

    assert_eq!(created.name, "Rainy Sunday");
    assert_eq!(created.item_count, 0);
    assert_eq!(
        created.allowed_media_types,
        vec![MediaType::Movie, MediaType::Book]
    );

    let value = serde_json::to_value(&created).unwrap();
    assert_eq!(value["allowedMediaTypes"][0], "movie");
    assert_eq!(value["itemCount"], 0);

    let listed = service::list(&conn).unwrap();
    assert_eq!(listed.crates.len(), 1);
    assert_eq!(listed.crates[0].id, created.id);

    let updated = service::update(
        &mut conn,
        CratePatch {
            id: created.id.clone(),
            name: Patch(Some(Some("Rainy Sunday, revisited".to_string()))),
            description: Patch(Some(None)),
            allowed_media_types: Patch(None),
        },
    )
    .unwrap();
    assert_eq!(updated.name, "Rainy Sunday, revisited");
    assert_eq!(updated.description, None);

    let empty_name = service::update(
        &mut conn,
        CratePatch {
            id: created.id.clone(),
            name: Patch(Some(Some("   ".to_string()))),
            description: Patch(None),
            allowed_media_types: Patch(None),
        },
    )
    .unwrap_err();
    assert_eq!(empty_name.code, ErrorCode::InvalidInput);

    service::delete(&mut conn, &created.id).unwrap();
    assert!(service::list(&conn).unwrap().crates.is_empty());

    let missing = service::delete(&mut conn, &created.id).unwrap_err();
    assert_eq!(missing.code, ErrorCode::NotFound);
}

#[test]
fn manages_membership_and_enforces_allowed_types() {
    let (_dir, db) = open_db();
    let mut conn = db.connection().unwrap();

    let movie_id = movie(&mut conn, "Perfect Days");
    let show_id = show(&mut conn, "Station Eleven");
    let book_id = book(&mut conn, "Piranesi");

    let shelf = service::create(
        &mut conn,
        crate_input("Quiet evenings", vec![MediaType::Movie, MediaType::Book]),
    )
    .unwrap();

    service::add_item(&mut conn, &shelf.id, &movie_id).unwrap();
    // Adding the same title twice is idempotent.
    service::add_item(&mut conn, &shelf.id, &movie_id).unwrap();
    service::add_item(&mut conn, &shelf.id, &book_id).unwrap();

    let items = service::list_items(&conn, &shelf.id).unwrap();
    assert_eq!(items.items.len(), 2);
    assert_eq!(items.items[0].title, "Perfect Days");

    let rejected = service::add_item(&mut conn, &shelf.id, &show_id).unwrap_err();
    assert_eq!(rejected.code, ErrorCode::InvalidInput);

    let missing_media = service::add_item(&mut conn, &shelf.id, "med_missing").unwrap_err();
    assert_eq!(missing_media.code, ErrorCode::NotFound);

    service::remove_item(&mut conn, &shelf.id, &movie_id).unwrap();
    let items = service::list_items(&conn, &shelf.id).unwrap();
    assert_eq!(items.items.len(), 1);
    assert_eq!(items.items[0].title, "Piranesi");

    let missing_crate = service::list_items(&conn, "crate_missing").unwrap_err();
    assert_eq!(missing_crate.code, ErrorCode::NotFound);
}

#[test]
fn prevents_disallowing_a_type_that_members_still_use() {
    let (_dir, db) = open_db();
    let mut conn = db.connection().unwrap();

    let movie_id = movie(&mut conn, "Perfect Days");
    let shelf = service::create(
        &mut conn,
        crate_input("Anything", vec![MediaType::Movie, MediaType::Book]),
    )
    .unwrap();
    service::add_item(&mut conn, &shelf.id, &movie_id).unwrap();

    let rejected = service::update(
        &mut conn,
        CratePatch {
            id: shelf.id.clone(),
            name: Patch(None),
            description: Patch(None),
            allowed_media_types: Patch(Some(Some(vec![MediaType::Book]))),
        },
    )
    .unwrap_err();
    assert_eq!(rejected.code, ErrorCode::InvalidInput);

    service::remove_item(&mut conn, &shelf.id, &movie_id).unwrap();
    let updated = service::update(
        &mut conn,
        CratePatch {
            id: shelf.id.clone(),
            name: Patch(None),
            description: Patch(None),
            allowed_media_types: Patch(Some(Some(vec![MediaType::Book]))),
        },
    )
    .unwrap();
    assert_eq!(updated.allowed_media_types, vec![MediaType::Book]);
}

#[test]
fn validates_crate_input() {
    let (_dir, db) = open_db();
    let mut conn = db.connection().unwrap();

    let empty_name =
        service::create(&mut conn, crate_input("  ", vec![MediaType::Movie])).unwrap_err();
    assert_eq!(empty_name.code, ErrorCode::InvalidInput);

    let no_types = service::create(&mut conn, crate_input("Hollow", vec![])).unwrap_err();
    assert_eq!(no_types.code, ErrorCode::InvalidInput);

    let cleared_types =
        service::create(&mut conn, crate_input("Shelf", vec![MediaType::Movie])).unwrap();
    let rejected = service::update(
        &mut conn,
        CratePatch {
            id: cleared_types.id,
            name: Patch(None),
            description: Patch(None),
            allowed_media_types: Patch(Some(None)),
        },
    )
    .unwrap_err();
    assert_eq!(rejected.code, ErrorCode::InvalidInput);
}

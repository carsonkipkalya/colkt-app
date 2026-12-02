use std::path::PathBuf;
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::{SystemTime, UNIX_EPOCH};

use rusqlite::params;

use super::models::{LinkResourceInput, LocalResourceQuery, UnlinkResourceInput};
use super::service;
use crate::db::Database;
use crate::error::ErrorCode;
use crate::library::models::{CreateMediaItemInput, ResourceLinkKind};
use crate::library::service as library_service;

static COUNTER: AtomicU64 = AtomicU64::new(0);

struct TempDir(PathBuf);

impl TempDir {
    fn new() -> Self {
        let unique = format!(
            "colkt-local-resources-test-{}-{}-{}",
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

fn movie_id(db: &mut Database, title: &str) -> String {
    let mut conn = db.connection().unwrap();
    match library_service::create(
        &mut conn,
        CreateMediaItemInput::Movie {
            title: title.to_string(),
            description: None,
            release_year: Some(2023),
            runtime_seconds: Some(5_400),
        },
    )
    .unwrap()
    {
        crate::library::models::MediaItemDetail::Movie { id, .. } => id,
        _ => panic!("fixture created an unexpected media type"),
    }
}

fn insert_resource(db: &Database, id: &str, display_name: &str, available: bool) {
    let conn = db.connection().unwrap();
    conn.execute(
        "INSERT INTO local_resource
             (id, platform_kind, identifier, display_name, size_bytes, mime_hint,
              available, last_seen_at, created_at)
         VALUES (?1, 'file_path', ?2, ?3, 2048, 'video/mp4', ?4, NULL, ?5)",
        params![
            id,
            format!("/media/{id}.mp4"),
            display_name,
            if available { 1 } else { 0 },
            "2026-12-02T09:00:00Z"
        ],
    )
    .unwrap();
}

#[test]
fn lists_resources_with_links_and_pagination() {
    let (_dir, mut db) = open_db();
    let film = movie_id(&mut db, "Perfect Days");
    insert_resource(&db, "res_one", "Perfect Days.mp4", true);
    insert_resource(&db, "res_two", "Station Eleven S01E01.mkv", false);

    let mut conn = db.connection().unwrap();
    service::link(
        &mut conn,
        LinkResourceInput {
            resource_id: "res_one".to_string(),
            media_item_id: film.clone(),
            kind: None,
            subtitle_language: None,
        },
    )
    .unwrap();

    let listed = service::list(&conn, None).unwrap();
    assert_eq!(listed.total, 2);
    assert_eq!(listed.items.len(), 2);
    // Newest first, with stable id ordering for identical timestamps.
    assert_eq!(listed.items[0].id, "res_one");
    assert_eq!(
        listed.items[0].display_name.as_deref(),
        Some("Perfect Days.mp4")
    );
    assert!(listed.items[0].available);
    assert_eq!(listed.items[0].links.len(), 1);
    assert_eq!(listed.items[0].links[0].media_title, "Perfect Days");
    assert_eq!(listed.items[0].links[0].kind, ResourceLinkKind::Primary);
    assert_eq!(listed.items[1].id, "res_two");
    assert!(!listed.items[1].available);
    assert!(listed.items[1].links.is_empty());

    let page = service::list(
        &conn,
        Some(LocalResourceQuery {
            offset: Some(1),
            limit: Some(1),
        }),
    )
    .unwrap();
    assert_eq!(page.total, 2);
    assert_eq!(page.items.len(), 1);
    assert_eq!(page.items[0].id, "res_two");
}

#[test]
fn rejects_invalid_pagination() {
    let (_dir, db) = open_db();
    let conn = db.connection().unwrap();

    let negative = service::list(
        &conn,
        Some(LocalResourceQuery {
            offset: Some(-1),
            limit: None,
        }),
    )
    .unwrap_err();
    assert_eq!(negative.code, ErrorCode::InvalidInput);

    let too_large = service::list(
        &conn,
        Some(LocalResourceQuery {
            offset: None,
            limit: Some(501),
        }),
    )
    .unwrap_err();
    assert_eq!(too_large.code, ErrorCode::InvalidInput);
}

#[test]
fn links_subtitles_with_a_trimmed_language_and_ignores_language_on_primary() {
    let (_dir, mut db) = open_db();
    let film = movie_id(&mut db, "Perfect Days");
    insert_resource(&db, "res_one", "Perfect Days.mp4", true);

    let mut conn = db.connection().unwrap();
    service::link(
        &mut conn,
        LinkResourceInput {
            resource_id: "res_one".to_string(),
            media_item_id: film.clone(),
            kind: Some(ResourceLinkKind::Subtitle),
            subtitle_language: Some("  en-GB  ".to_string()),
        },
    )
    .unwrap();
    service::link(
        &mut conn,
        LinkResourceInput {
            resource_id: "res_one".to_string(),
            media_item_id: film.clone(),
            kind: Some(ResourceLinkKind::Primary),
            subtitle_language: Some("ignored".to_string()),
        },
    )
    .unwrap();

    let links = super::repository::links_for(&conn, "res_one").unwrap();
    assert_eq!(links.len(), 2);
    let subtitle = links
        .iter()
        .find(|link| link.kind == ResourceLinkKind::Subtitle)
        .unwrap();
    assert_eq!(subtitle.subtitle_language.as_deref(), Some("en-GB"));
    let primary = links
        .iter()
        .find(|link| link.kind == ResourceLinkKind::Primary)
        .unwrap();
    assert_eq!(primary.subtitle_language, None);
}

#[test]
fn rejects_duplicate_and_unknown_links() {
    let (_dir, mut db) = open_db();
    let film = movie_id(&mut db, "Perfect Days");
    insert_resource(&db, "res_one", "Perfect Days.mp4", true);

    let mut conn = db.connection().unwrap();
    let input = LinkResourceInput {
        resource_id: "res_one".to_string(),
        media_item_id: film,
        kind: None,
        subtitle_language: None,
    };
    service::link(&mut conn, input).unwrap();

    let unknown_title = service::link(
        &mut conn,
        LinkResourceInput {
            resource_id: "res_one".to_string(),
            media_item_id: "med_missing".to_string(),
            kind: None,
            subtitle_language: None,
        },
    )
    .unwrap_err();
    assert_eq!(unknown_title.code, ErrorCode::NotFound);

    let unknown_resource = service::link(
        &mut conn,
        LinkResourceInput {
            resource_id: "res_missing".to_string(),
            media_item_id: "med_placeholder".to_string(),
            kind: None,
            subtitle_language: None,
        },
    )
    .unwrap_err();
    assert_eq!(unknown_resource.code, ErrorCode::NotFound);
}

#[test]
fn links_reject_duplicates_and_unlink_removes_only_the_link() {
    let (_dir, mut db) = open_db();
    let film = movie_id(&mut db, "Perfect Days");
    insert_resource(&db, "res_one", "Perfect Days.mp4", true);

    let mut conn = db.connection().unwrap();
    let link_input = LinkResourceInput {
        resource_id: "res_one".to_string(),
        media_item_id: film.clone(),
        kind: None,
        subtitle_language: None,
    };
    service::link(&mut conn, link_input).unwrap();

    let duplicate = service::link(
        &mut conn,
        LinkResourceInput {
            resource_id: "res_one".to_string(),
            media_item_id: film.clone(),
            kind: None,
            subtitle_language: None,
        },
    )
    .unwrap_err();
    assert_eq!(duplicate.code, ErrorCode::Conflict);

    service::unlink(
        &mut conn,
        UnlinkResourceInput {
            resource_id: "res_one".to_string(),
            media_item_id: film.clone(),
            kind: ResourceLinkKind::Primary,
        },
    )
    .unwrap();

    let listed = service::list(&conn, None).unwrap();
    assert_eq!(listed.total, 1);
    assert!(listed.items[0].links.is_empty());

    // Unlinking does not remove the library entry.
    let entry = library_service::get(&conn, &film).unwrap();
    match entry {
        crate::library::models::MediaItemDetail::Movie { title, .. } => {
            assert_eq!(title, "Perfect Days");
        }
        _ => panic!("library entry changed media type"),
    }

    let missing = service::unlink(
        &mut conn,
        UnlinkResourceInput {
            resource_id: "res_one".to_string(),
            media_item_id: film,
            kind: ResourceLinkKind::Primary,
        },
    )
    .unwrap_err();
    assert_eq!(missing.code, ErrorCode::NotFound);
}

#[test]
fn rejects_invalid_identifiers_and_languages() {
    let (_dir, mut db) = open_db();
    let film = movie_id(&mut db, "Perfect Days");
    insert_resource(&db, "res_one", "Perfect Days.mp4", true);
    let mut conn = db.connection().unwrap();

    let blank = service::link(
        &mut conn,
        LinkResourceInput {
            resource_id: "  ".to_string(),
            media_item_id: film.clone(),
            kind: None,
            subtitle_language: None,
        },
    )
    .unwrap_err();
    assert_eq!(blank.code, ErrorCode::InvalidInput);

    let long_language = service::link(
        &mut conn,
        LinkResourceInput {
            resource_id: "res_one".to_string(),
            media_item_id: film,
            kind: Some(ResourceLinkKind::Subtitle),
            subtitle_language: Some("x".repeat(36)),
        },
    )
    .unwrap_err();
    assert_eq!(long_language.code, ErrorCode::InvalidInput);

    let control = service::unlink(
        &mut conn,
        UnlinkResourceInput {
            resource_id: "res_\u{0007}".to_string(),
            media_item_id: "med_one".to_string(),
            kind: ResourceLinkKind::Primary,
        },
    )
    .unwrap_err();
    assert_eq!(control.code, ErrorCode::InvalidInput);
}

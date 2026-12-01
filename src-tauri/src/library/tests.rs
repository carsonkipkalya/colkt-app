use std::path::PathBuf;
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::{SystemTime, UNIX_EPOCH};

use rusqlite::params;

use super::models::{
    BookStatus, CreateMediaItemInput, EditionFormat, EditionInput, EpisodeInput, ListQuery,
    ListSort, MediaItemDetail, MediaType, MovieStatus, Patch, SeasonInput, ShowStatus,
    UpdateMediaItemInput,
};
use super::service;
use crate::db::Database;
use crate::error::ErrorCode;

static COUNTER: AtomicU64 = AtomicU64::new(0);

struct TempDir(PathBuf);

impl TempDir {
    fn new() -> Self {
        let unique = format!(
            "colkt-library-test-{}-{}-{}",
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

fn movie_input(title: &str) -> CreateMediaItemInput {
    CreateMediaItemInput::Movie {
        title: title.to_string(),
        description: Some("A quiet film about ordinary light.".to_string()),
        release_year: Some(2023),
        runtime_seconds: Some(5_400),
    }
}

fn show_input(title: &str) -> CreateMediaItemInput {
    CreateMediaItemInput::TvShow {
        title: title.to_string(),
        description: None,
        release_year: Some(2022),
        seasons: Some(vec![SeasonInput {
            season_number: 1,
            title: Some("Season one".to_string()),
            episodes: Some(vec![
                EpisodeInput {
                    episode_number: 1,
                    title: "Pilot".to_string(),
                    description: Some("The first one.".to_string()),
                    runtime_seconds: Some(2_700),
                },
                EpisodeInput {
                    episode_number: 2,
                    title: "Second".to_string(),
                    description: None,
                    runtime_seconds: None,
                },
            ]),
        }]),
    }
}

fn book_input(title: &str) -> CreateMediaItemInput {
    CreateMediaItemInput::Book {
        title: title.to_string(),
        description: Some("A book about a house that is also a world.".to_string()),
        first_published_year: Some(1969),
        editions: Some(vec![EditionInput {
            title: Some("Ace edition".to_string()),
            publisher: Some("Ace Books".to_string()),
            publication_year: Some(1987),
            isbn13: Some("9780441478125".to_string()),
            format: EditionFormat::Physical,
        }]),
    }
}

fn detail_id(detail: &MediaItemDetail) -> String {
    match detail {
        MediaItemDetail::Movie { id, .. }
        | MediaItemDetail::TvShow { id, .. }
        | MediaItemDetail::Book { id, .. } => id.clone(),
    }
}

#[test]
fn creates_lists_updates_and_deletes_a_movie() {
    let (_dir, db) = open_db();
    let mut conn = db.connection().unwrap();

    let created = service::create(&mut conn, movie_input("Perfect Days")).unwrap();
    let id = detail_id(&created);

    match &created {
        MediaItemDetail::Movie {
            title,
            runtime_seconds,
            tracking,
            local_resources,
            ..
        } => {
            assert_eq!(title, "Perfect Days");
            assert_eq!(*runtime_seconds, Some(5_400));
            assert!(matches!(
                tracking,
                Some(tracking) if tracking.status == MovieStatus::WantToWatch
            ));
            assert!(local_resources.is_empty());
        }
        other => panic!("expected a movie, got {other:?}"),
    }

    let value = serde_json::to_value(&created).unwrap();
    assert_eq!(value["mediaType"], "movie");
    assert_eq!(value["runtimeSeconds"], 5_400);
    assert_eq!(value["tracking"]["status"], "want_to_watch");
    assert!(value["localResources"].is_array());

    let listed = service::list(&conn, None).unwrap();
    assert_eq!(listed.total, 1);
    assert_eq!(listed.items.len(), 1);
    assert_eq!(listed.items[0].id, id);
    assert_eq!(listed.items[0].media_type, MediaType::Movie);
    assert!(!listed.items[0].has_local_files);

    let updated = service::update(
        &mut conn,
        UpdateMediaItemInput {
            id: id.clone(),
            title: Patch(Some(Some("Perfect Days (2023)".to_string()))),
            description: Patch(Some(None)),
            release_year: Patch(Some(Some(2024))),
            poster_uri: Patch(None),
            runtime_seconds: Patch(Some(None)),
            first_published_year: Patch(None),
        },
    )
    .unwrap();

    let value = serde_json::to_value(&updated).unwrap();
    assert_eq!(value["title"], "Perfect Days (2023)");
    assert!(value["description"].is_null());
    assert_eq!(value["releaseYear"], 2024);
    assert!(value["runtimeSeconds"].is_null());

    let deleted = service::delete(&mut conn, &id).unwrap();
    assert!(deleted.ok);
    assert_eq!(service::list(&conn, None).unwrap().total, 0);
    assert_eq!(
        service::get(&conn, &id).unwrap_err().code,
        ErrorCode::NotFound
    );
}

#[test]
fn creates_a_show_with_nested_seasons_and_episodes() {
    let (_dir, db) = open_db();
    let mut conn = db.connection().unwrap();

    let created = service::create(&mut conn, show_input("Severance")).unwrap();

    match &created {
        MediaItemDetail::TvShow {
            seasons, tracking, ..
        } => {
            assert_eq!(seasons.len(), 1);
            assert_eq!(seasons[0].season_number, 1);
            assert_eq!(seasons[0].title.as_deref(), Some("Season one"));
            assert_eq!(seasons[0].episodes.len(), 2);
            assert_eq!(seasons[0].episodes[0].title.as_deref(), Some("Pilot"));
            assert_eq!(seasons[0].episodes[1].episode_number, 2);
            assert!(matches!(
                tracking,
                Some(tracking) if tracking.status == ShowStatus::WantToWatch
            ));
        }
        other => panic!("expected a show, got {other:?}"),
    }

    let value = serde_json::to_value(&created).unwrap();
    assert_eq!(value["mediaType"], "tv_show");
    assert_eq!(value["seasons"][0]["seasonNumber"], 1);
    assert_eq!(value["seasons"][0]["episodes"][0]["episodeNumber"], 1);
}

#[test]
fn creates_a_book_with_editions_and_reading_defaults() {
    let (_dir, db) = open_db();
    let mut conn = db.connection().unwrap();

    let created = service::create(&mut conn, book_input("The Left Hand of Darkness")).unwrap();

    match &created {
        MediaItemDetail::Book {
            first_published_year,
            editions,
            tracking,
            ..
        } => {
            assert_eq!(*first_published_year, Some(1969));
            assert_eq!(editions.len(), 1);
            assert_eq!(editions[0].publisher.as_deref(), Some("Ace Books"));
            assert_eq!(editions[0].format, Some(EditionFormat::Physical));
            assert!(matches!(
                tracking,
                Some(tracking) if tracking.status == BookStatus::WantToRead
            ));
        }
        other => panic!("expected a book, got {other:?}"),
    }

    let value = serde_json::to_value(&created).unwrap();
    assert_eq!(value["mediaType"], "book");
    assert_eq!(value["firstPublishedYear"], 1969);
    assert_eq!(value["editions"][0]["format"], "physical");
}

#[test]
fn list_filters_searches_sorts_and_paginates() {
    let (_dir, db) = open_db();
    let mut conn = db.connection().unwrap();

    service::create(&mut conn, movie_input("Arrival")).unwrap();
    service::create(&mut conn, movie_input("Zodiac")).unwrap();
    service::create(&mut conn, book_input("Piranesi")).unwrap();

    let all = service::list(&conn, None).unwrap();
    assert_eq!(all.total, 3);
    assert_eq!(all.items.len(), 3);

    let films = service::list(
        &conn,
        Some(ListQuery {
            media_type: Some(MediaType::Movie),
            ..Default::default()
        }),
    )
    .unwrap();
    assert_eq!(films.total, 2);
    assert!(
        films
            .items
            .iter()
            .all(|item| item.media_type == MediaType::Movie)
    );

    let search = service::list(
        &conn,
        Some(ListQuery {
            search: Some("PIRA".to_string()),
            ..Default::default()
        }),
    )
    .unwrap();
    assert_eq!(search.total, 1);
    assert_eq!(search.items[0].title, "Piranesi");

    let first_page = service::list(
        &conn,
        Some(ListQuery {
            sort: Some(ListSort::Title),
            limit: Some(1),
            offset: Some(1),
            ..Default::default()
        }),
    )
    .unwrap();
    assert_eq!(first_page.total, 3);
    assert_eq!(first_page.items.len(), 1);
    assert_eq!(first_page.items[0].title, "Piranesi");
}

#[test]
fn detail_reports_linked_local_resources_and_delete_keeps_the_resource() {
    let (_dir, db) = open_db();
    let mut conn = db.connection().unwrap();

    let created = service::create(&mut conn, movie_input("Aftersun")).unwrap();
    let id = detail_id(&created);

    conn.execute(
        "INSERT INTO local_resource
             (id, platform_kind, identifier, display_name, size_bytes, mime_hint,
              available, last_seen_at, created_at)
         VALUES ('resource-1', 'file_path', '/media/Aftersun.mkv', 'Aftersun.mkv',
                 4187593113, 'video/x-matroska', 1,
                 '2026-12-01T10:00:00.000Z', '2026-12-01T10:00:00.000Z')",
        [],
    )
    .unwrap();
    conn.execute(
        "INSERT INTO media_resource_link
             (id, media_item_id, local_resource_id, kind, subtitle_language, confirmed_at)
         VALUES ('link-1', ?1, 'resource-1', 'primary', NULL, '2026-12-01T10:00:00.000Z')",
        params![id],
    )
    .unwrap();

    let listed = service::list(&conn, None).unwrap();
    assert!(listed.items[0].has_local_files);

    let detail = service::get(&conn, &id).unwrap();
    match detail {
        MediaItemDetail::Movie {
            local_resources, ..
        } => {
            assert_eq!(local_resources.len(), 1);
            assert_eq!(local_resources[0].id, "resource-1");
            assert_eq!(
                local_resources[0].display_name.as_deref(),
                Some("Aftersun.mkv")
            );
            assert!(local_resources[0].available);
        }
        other => panic!("expected a movie, got {other:?}"),
    }

    service::delete(&mut conn, &id).unwrap();

    let links: i64 = conn
        .query_row("SELECT COUNT(*) FROM media_resource_link", [], |row| {
            row.get(0)
        })
        .unwrap();
    let resources: i64 = conn
        .query_row("SELECT COUNT(*) FROM local_resource", [], |row| row.get(0))
        .unwrap();
    assert_eq!(links, 0, "removing an entry must remove its links");
    assert_eq!(
        resources, 1,
        "removing an entry must not delete the local resource record"
    );
}

#[test]
fn rejects_invalid_create_input() {
    let (_dir, db) = open_db();
    let mut conn = db.connection().unwrap();

    let err = service::create(
        &mut conn,
        CreateMediaItemInput::Movie {
            title: "   ".to_string(),
            description: None,
            release_year: None,
            runtime_seconds: None,
        },
    )
    .unwrap_err();
    assert_eq!(err.code, ErrorCode::InvalidInput);

    let err = service::create(
        &mut conn,
        CreateMediaItemInput::Movie {
            title: "Arrival".to_string(),
            description: None,
            release_year: Some(0),
            runtime_seconds: None,
        },
    )
    .unwrap_err();
    assert_eq!(err.code, ErrorCode::InvalidInput);

    let err = service::create(
        &mut conn,
        CreateMediaItemInput::Movie {
            title: "Arrival".to_string(),
            description: None,
            release_year: None,
            runtime_seconds: Some(-1),
        },
    )
    .unwrap_err();
    assert_eq!(err.code, ErrorCode::InvalidInput);
}

#[test]
fn rejects_duplicate_season_numbers_without_writing() {
    let (_dir, db) = open_db();
    let mut conn = db.connection().unwrap();

    let err = service::create(
        &mut conn,
        CreateMediaItemInput::TvShow {
            title: "Duplicate Seasons".to_string(),
            description: None,
            release_year: None,
            seasons: Some(vec![
                SeasonInput {
                    season_number: 1,
                    title: None,
                    episodes: None,
                },
                SeasonInput {
                    season_number: 1,
                    title: None,
                    episodes: None,
                },
            ]),
        },
    )
    .unwrap_err();

    assert_eq!(err.code, ErrorCode::InvalidInput);
    assert_eq!(service::list(&conn, None).unwrap().total, 0);
}

#[test]
fn rejects_type_specific_updates_for_the_wrong_media_type() {
    let (_dir, db) = open_db();
    let mut conn = db.connection().unwrap();

    let created = service::create(&mut conn, movie_input("Arrival")).unwrap();
    let id = detail_id(&created);

    let err = service::update(
        &mut conn,
        UpdateMediaItemInput {
            id: id.clone(),
            title: Patch(None),
            description: Patch(None),
            release_year: Patch(None),
            poster_uri: Patch(None),
            runtime_seconds: Patch(None),
            first_published_year: Patch(Some(Some(1969))),
        },
    )
    .unwrap_err();
    assert_eq!(err.code, ErrorCode::InvalidInput);

    let err = service::update(
        &mut conn,
        UpdateMediaItemInput {
            id: "missing".to_string(),
            title: Patch(Some(Some("Ghost".to_string()))),
            description: Patch(None),
            release_year: Patch(None),
            poster_uri: Patch(None),
            runtime_seconds: Patch(None),
            first_published_year: Patch(None),
        },
    )
    .unwrap_err();
    assert_eq!(err.code, ErrorCode::NotFound);
}

#[test]
fn update_payload_distinguishes_omitted_fields_from_explicit_nulls() {
    let input: UpdateMediaItemInput = serde_json::from_value(serde_json::json!({
        "id": "med_1",
        "description": null
    }))
    .unwrap();

    assert_eq!(input.description, Patch(Some(None)));
    assert_eq!(input.release_year, Patch(None));
    assert_eq!(input.runtime_seconds, Patch(None));
}

#[test]
fn list_query_validation_rejects_bad_paging() {
    let (_dir, db) = open_db();
    let conn = db.connection().unwrap();

    let err = service::list(
        &conn,
        Some(ListQuery {
            limit: Some(0),
            ..Default::default()
        }),
    )
    .unwrap_err();
    assert_eq!(err.code, ErrorCode::InvalidInput);

    let err = service::list(
        &conn,
        Some(ListQuery {
            offset: Some(-1),
            ..Default::default()
        }),
    )
    .unwrap_err();
    assert_eq!(err.code, ErrorCode::InvalidInput);
}

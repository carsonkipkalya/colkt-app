use std::path::PathBuf;
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::{SystemTime, UNIX_EPOCH};

use super::models::{
    BookTrackingPatch, EpisodeTrackingPatch, MovieTrackingPatch, ShowTrackingPatch,
};
use super::service;
use crate::db::Database;
use crate::error::ErrorCode;
use crate::library::models::{
    BookStatus, CreateMediaItemInput, EditionFormat, EditionInput, EpisodeInput, MovieStatus,
    Patch, ReadingFormat, SeasonInput, ShowStatus,
};
use crate::library::service as library_service;

static COUNTER: AtomicU64 = AtomicU64::new(0);

struct TempDir(PathBuf);

impl TempDir {
    fn new() -> Self {
        let unique = format!(
            "colkt-tracking-test-{}-{}-{}",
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

struct Fixture {
    movie_id: String,
    show_id: String,
    first_episode_id: String,
    second_episode_id: String,
    book_id: String,
}

fn fixture(db: &mut Database) -> Fixture {
    let mut conn = db.connection().unwrap();
    let movie = library_service::create(
        &mut conn,
        CreateMediaItemInput::Movie {
            title: "Perfect Days".to_string(),
            description: None,
            release_year: Some(2023),
            runtime_seconds: Some(5_400),
        },
    )
    .unwrap();

    let show = library_service::create(
        &mut conn,
        CreateMediaItemInput::TvShow {
            title: "Station Eleven".to_string(),
            description: None,
            release_year: Some(2021),
            seasons: Some(vec![SeasonInput {
                season_number: 1,
                title: Some("Season one".to_string()),
                episodes: Some(vec![
                    EpisodeInput {
                        episode_number: 1,
                        title: "Wheel of Fire".to_string(),
                        description: None,
                        runtime_seconds: Some(2_700),
                    },
                    EpisodeInput {
                        episode_number: 2,
                        title: "A Hawk from a Handsaw".to_string(),
                        description: None,
                        runtime_seconds: Some(2_800),
                    },
                ]),
            }]),
        },
    )
    .unwrap();

    let book = library_service::create(
        &mut conn,
        CreateMediaItemInput::Book {
            title: "Piranesi".to_string(),
            description: None,
            first_published_year: Some(2020),
            editions: Some(vec![EditionInput {
                title: Some("Bloomsbury edition".to_string()),
                publisher: Some("Bloomsbury".to_string()),
                publication_year: Some(2020),
                isbn13: None,
                format: EditionFormat::Physical,
            }]),
        },
    )
    .unwrap();

    let (movie_id, show_id, book_id, episodes) = match (&movie, &show, &book) {
        (
            crate::library::models::MediaItemDetail::Movie { id: movie_id, .. },
            crate::library::models::MediaItemDetail::TvShow {
                id: show_id,
                seasons,
                ..
            },
            crate::library::models::MediaItemDetail::Book { id: book_id, .. },
        ) => (
            movie_id.clone(),
            show_id.clone(),
            book_id.clone(),
            seasons[0]
                .episodes
                .iter()
                .map(|episode| episode.id.clone())
                .collect::<Vec<_>>(),
        ),
        _ => panic!("fixture created unexpected media types"),
    };

    Fixture {
        movie_id,
        show_id,
        first_episode_id: episodes[0].clone(),
        second_episode_id: episodes[1].clone(),
        book_id,
    }
}

#[test]
fn updates_movie_tracking_with_patch_semantics() {
    let (_dir, mut db) = open_db();
    let fixture = fixture(&mut db);
    let mut conn = db.connection().unwrap();

    let updated = service::update_movie(
        &mut conn,
        MovieTrackingPatch {
            media_item_id: fixture.movie_id.clone(),
            status: Some(MovieStatus::Watching),
            playback_seconds: Some(1_200.0),
            duration_seconds: Patch(Some(Some(5_400.0))),
            rating_10: Patch(Some(Some(9))),
        },
    )
    .unwrap();

    assert_eq!(updated.status, MovieStatus::Watching);
    assert_eq!(updated.playback_seconds, 1_200.0);
    assert_eq!(updated.duration_seconds, Some(5_400.0));
    assert_eq!(updated.rating_10, Some(9));

    // Omitted fields stay unchanged; explicit null clears a nullable one.
    let updated = service::update_movie(
        &mut conn,
        MovieTrackingPatch {
            media_item_id: fixture.movie_id.clone(),
            status: None,
            playback_seconds: Some(2_000.0),
            duration_seconds: Patch(None),
            rating_10: Patch(Some(None)),
        },
    )
    .unwrap();

    assert_eq!(updated.status, MovieStatus::Watching);
    assert_eq!(updated.playback_seconds, 2_000.0);
    assert_eq!(updated.duration_seconds, Some(5_400.0));
    assert_eq!(updated.rating_10, None);

    let value = serde_json::to_value(&updated).unwrap();
    assert_eq!(value["status"], "watching");
    assert_eq!(value["playbackSeconds"], 2_000.0);
}

#[test]
fn rejects_invalid_movie_tracking() {
    let (_dir, mut db) = open_db();
    let fixture = fixture(&mut db);
    let mut conn = db.connection().unwrap();

    let rating = service::update_movie(
        &mut conn,
        MovieTrackingPatch {
            media_item_id: fixture.movie_id.clone(),
            status: None,
            playback_seconds: None,
            duration_seconds: Patch(None),
            rating_10: Patch(Some(Some(11))),
        },
    )
    .unwrap_err();
    assert_eq!(rating.code, ErrorCode::InvalidInput);

    let playback = service::update_movie(
        &mut conn,
        MovieTrackingPatch {
            media_item_id: fixture.movie_id.clone(),
            status: None,
            playback_seconds: Some(-1.0),
            duration_seconds: Patch(None),
            rating_10: Patch(None),
        },
    )
    .unwrap_err();
    assert_eq!(playback.code, ErrorCode::InvalidInput);

    let wrong_type = service::update_movie(
        &mut conn,
        MovieTrackingPatch {
            media_item_id: fixture.book_id.clone(),
            status: Some(MovieStatus::Watching),
            playback_seconds: None,
            duration_seconds: Patch(None),
            rating_10: Patch(None),
        },
    )
    .unwrap_err();
    assert_eq!(wrong_type.code, ErrorCode::InvalidInput);

    let missing = service::update_movie(
        &mut conn,
        MovieTrackingPatch {
            media_item_id: "med_missing".to_string(),
            status: None,
            playback_seconds: None,
            duration_seconds: Patch(None),
            rating_10: Patch(None),
        },
    )
    .unwrap_err();
    assert_eq!(missing.code, ErrorCode::NotFound);
}

#[test]
fn tracks_episodes_and_reports_show_progress() {
    let (_dir, mut db) = open_db();
    let fixture = fixture(&mut db);
    let mut conn = db.connection().unwrap();

    let progress = service::show_progress(&conn, &fixture.show_id).unwrap();
    assert_eq!(progress.total, 2);
    assert_eq!(progress.watched, 0);
    assert_eq!(
        progress.next_episode_id.as_deref(),
        Some(fixture.first_episode_id.as_str())
    );
    assert_eq!(progress.next_season_number, Some(1));
    assert_eq!(progress.next_episode_number, Some(1));

    let watched = service::update_episode(
        &mut conn,
        EpisodeTrackingPatch {
            episode_id: fixture.first_episode_id.clone(),
            watched: Some(true),
            playback_seconds: Some(2_700.0),
            duration_seconds: Patch(Some(Some(2_700.0))),
        },
    )
    .unwrap();
    assert!(watched.watched);
    assert!(watched.watched_at.is_some());

    let progress = service::show_progress(&conn, &fixture.show_id).unwrap();
    assert_eq!(progress.watched, 1);
    assert_eq!(
        progress.next_episode_id.as_deref(),
        Some(fixture.second_episode_id.as_str())
    );
    assert_eq!(progress.next_episode_number, Some(2));

    // Rewatching keeps the original watched timestamp.
    let rewatched = service::update_episode(
        &mut conn,
        EpisodeTrackingPatch {
            episode_id: fixture.first_episode_id.clone(),
            watched: Some(true),
            playback_seconds: Some(10.0),
            duration_seconds: Patch(None),
        },
    )
    .unwrap();
    assert_eq!(rewatched.watched_at, watched.watched_at);
    assert_eq!(rewatched.playback_seconds, 10.0);

    service::update_episode(
        &mut conn,
        EpisodeTrackingPatch {
            episode_id: fixture.first_episode_id.clone(),
            watched: Some(false),
            playback_seconds: None,
            duration_seconds: Patch(None),
        },
    )
    .unwrap();
    let progress = service::show_progress(&conn, &fixture.show_id).unwrap();
    assert_eq!(progress.watched, 0);

    let missing = service::update_episode(
        &mut conn,
        EpisodeTrackingPatch {
            episode_id: "ep_missing".to_string(),
            watched: Some(true),
            playback_seconds: None,
            duration_seconds: Patch(None),
        },
    )
    .unwrap_err();
    assert_eq!(missing.code, ErrorCode::NotFound);
}

#[test]
fn updates_book_tracking_and_validates_editions() {
    let (_dir, mut db) = open_db();
    let fixture = fixture(&mut db);
    let mut conn = db.connection().unwrap();

    let updated = service::update_book(
        &mut conn,
        BookTrackingPatch {
            media_item_id: fixture.book_id.clone(),
            status: Some(BookStatus::Reading),
            current_page: Patch(Some(Some(120))),
            progress_percent: Patch(Some(Some(42.5))),
            rating_stars: Patch(Some(Some(4))),
            format_kind: Patch(Some(Some(ReadingFormat::Physical))),
            preferred_edition_id: Patch(None),
        },
    )
    .unwrap();

    assert_eq!(updated.status, BookStatus::Reading);
    assert_eq!(updated.current_page, Some(120));
    assert_eq!(updated.progress_percent, Some(42.5));
    assert_eq!(updated.rating_stars, Some(4));
    assert_eq!(updated.format_kind, Some(ReadingFormat::Physical));

    let value = serde_json::to_value(&updated).unwrap();
    assert_eq!(value["formatKind"], "physical");
    assert_eq!(value["ratingStars"], 4);

    let too_many_stars = service::update_book(
        &mut conn,
        BookTrackingPatch {
            media_item_id: fixture.book_id.clone(),
            status: None,
            current_page: Patch(None),
            progress_percent: Patch(None),
            rating_stars: Patch(Some(Some(6))),
            format_kind: Patch(None),
            preferred_edition_id: Patch(None),
        },
    )
    .unwrap_err();
    assert_eq!(too_many_stars.code, ErrorCode::InvalidInput);

    let bad_progress = service::update_book(
        &mut conn,
        BookTrackingPatch {
            media_item_id: fixture.book_id.clone(),
            status: None,
            current_page: Patch(None),
            progress_percent: Patch(Some(Some(101.0))),
            rating_stars: Patch(None),
            format_kind: Patch(None),
            preferred_edition_id: Patch(None),
        },
    )
    .unwrap_err();
    assert_eq!(bad_progress.code, ErrorCode::InvalidInput);

    let unknown_edition = service::update_book(
        &mut conn,
        BookTrackingPatch {
            media_item_id: fixture.book_id.clone(),
            status: None,
            current_page: Patch(None),
            progress_percent: Patch(None),
            rating_stars: Patch(None),
            format_kind: Patch(None),
            preferred_edition_id: Patch(Some(Some("bed_missing".to_string()))),
        },
    )
    .unwrap_err();
    assert_eq!(unknown_edition.code, ErrorCode::InvalidInput);
}

#[test]
fn updates_show_tracking_and_lists_tracked_items() {
    let (_dir, mut db) = open_db();
    let fixture = fixture(&mut db);
    let mut conn = db.connection().unwrap();

    service::update_show(
        &mut conn,
        ShowTrackingPatch {
            media_item_id: fixture.show_id.clone(),
            status: Some(ShowStatus::Watching),
            rating_10: Patch(Some(Some(8))),
        },
    )
    .unwrap();

    service::update_movie(
        &mut conn,
        MovieTrackingPatch {
            media_item_id: fixture.movie_id.clone(),
            status: Some(MovieStatus::Completed),
            playback_seconds: Some(5_400.0),
            duration_seconds: Patch(Some(Some(5_400.0))),
            rating_10: Patch(Some(Some(10))),
        },
    )
    .unwrap();

    let tracked = service::list_tracked(&conn).unwrap();
    assert_eq!(tracked.items.len(), 3);

    let movie = tracked
        .items
        .iter()
        .find_map(|item| match item {
            super::models::TrackedItem::Movie {
                id,
                status,
                rating_10,
                ..
            } if id == &fixture.movie_id => Some((*status, *rating_10)),
            _ => None,
        })
        .expect("movie should be tracked");
    assert_eq!(movie, (MovieStatus::Completed, Some(10)));

    let show = tracked
        .items
        .iter()
        .find_map(|item| match item {
            super::models::TrackedItem::TvShow {
                id,
                status,
                total_episodes,
                watched_episodes,
                next_episode_number,
                ..
            } if id == &fixture.show_id => Some((
                *status,
                *total_episodes,
                *watched_episodes,
                *next_episode_number,
            )),
            _ => None,
        })
        .expect("show should be tracked");
    assert_eq!(show, (ShowStatus::Watching, 2, 0, Some(1)));

    let value = serde_json::to_value(&tracked.items).unwrap();
    let types: Vec<&str> = value
        .as_array()
        .unwrap()
        .iter()
        .map(|item| item["mediaType"].as_str().unwrap())
        .collect();
    assert!(types.contains(&"tv_show"));
    assert!(types.contains(&"movie"));
    assert!(types.contains(&"book"));
    let show_json = value
        .as_array()
        .unwrap()
        .iter()
        .find(|item| item["mediaType"] == "tv_show")
        .unwrap();
    assert_eq!(show_json["nextEpisodeNumber"], 1);
}

use rusqlite::{Connection, OptionalExtension, params};

use crate::error::{AppError, ErrorCode};
use crate::library::models::{BookStatus, MovieStatus, ReadingFormat, ShowStatus};
use crate::library::repository::{self, now};

use super::models::{EpisodeTracking, ShowProgress, TrackedItem};

const HAS_LOCAL_FILES: &str = "EXISTS (
    SELECT 1 FROM media_resource_link link
    JOIN local_resource resource ON resource.id = link.local_resource_id
    WHERE link.media_item_id = mi.id AND resource.available = 1
)";

pub(crate) fn movie_tracking(
    conn: &Connection,
    media_item_id: &str,
) -> Result<Option<crate::library::models::MovieTracking>, AppError> {
    repository::movie_tracking(conn, media_item_id)
}

pub(crate) fn show_tracking(
    conn: &Connection,
    media_item_id: &str,
) -> Result<Option<crate::library::models::ShowTracking>, AppError> {
    repository::show_tracking(conn, media_item_id)
}

pub(crate) fn book_tracking(
    conn: &Connection,
    media_item_id: &str,
) -> Result<Option<crate::library::models::BookTracking>, AppError> {
    repository::book_tracking(conn, media_item_id)
}

pub(crate) fn media_type(
    conn: &Connection,
    media_item_id: &str,
) -> Result<crate::library::models::MediaType, AppError> {
    Ok(repository::load_common(conn, media_item_id)?.media_type)
}

pub(crate) fn update_movie(
    conn: &Connection,
    media_item_id: &str,
    status: MovieStatus,
    playback_seconds: f64,
    duration_seconds: Option<f64>,
    rating_10: Option<i32>,
) -> Result<(), AppError> {
    let updated = conn.execute(
        "UPDATE movie_tracking
         SET status = ?2, playback_seconds = ?3, duration_seconds = ?4,
             rating_10 = ?5, updated_at = ?6
         WHERE media_item_id = ?1",
        params![
            media_item_id,
            status.as_str(),
            playback_seconds,
            duration_seconds,
            rating_10,
            now(conn)?
        ],
    )?;
    if updated == 0 {
        return Err(tracking_missing("Movie tracking is not available"));
    }
    Ok(())
}

pub(crate) fn update_show(
    conn: &Connection,
    media_item_id: &str,
    status: ShowStatus,
    rating_10: Option<i32>,
) -> Result<(), AppError> {
    let updated = conn.execute(
        "UPDATE show_tracking
         SET status = ?2, rating_10 = ?3, updated_at = ?4
         WHERE media_item_id = ?1",
        params![media_item_id, status.as_str(), rating_10, now(conn)?],
    )?;
    if updated == 0 {
        return Err(tracking_missing("Show tracking is not available"));
    }
    Ok(())
}

#[allow(clippy::too_many_arguments)]
pub(crate) fn update_book(
    conn: &Connection,
    media_item_id: &str,
    status: BookStatus,
    current_page: Option<i64>,
    progress_percent: Option<f64>,
    rating_stars: Option<i32>,
    format_kind: Option<ReadingFormat>,
    preferred_edition_id: Option<&str>,
) -> Result<(), AppError> {
    let updated = conn.execute(
        "UPDATE book_tracking
         SET status = ?2, current_page = ?3, progress_percent = ?4,
             rating_stars = ?5, format_kind = ?6, preferred_edition_id = ?7,
             updated_at = ?8
         WHERE media_item_id = ?1",
        params![
            media_item_id,
            status.as_str(),
            current_page,
            progress_percent,
            rating_stars,
            format_kind.map(ReadingFormat::as_str),
            preferred_edition_id,
            now(conn)?
        ],
    )?;
    if updated == 0 {
        return Err(tracking_missing("Book tracking is not available"));
    }
    Ok(())
}

pub(crate) fn edition_belongs_to_book(
    conn: &Connection,
    book_work_id: &str,
    edition_id: &str,
) -> Result<bool, AppError> {
    Ok(conn
        .query_row(
            "SELECT 1 FROM book_edition WHERE id = ?1 AND book_work_id = ?2",
            params![edition_id, book_work_id],
            |_| Ok(()),
        )
        .optional()?
        .is_some())
}

pub(crate) fn episode_exists(conn: &Connection, episode_id: &str) -> Result<bool, AppError> {
    Ok(conn
        .query_row("SELECT 1 FROM episode WHERE id = ?1", [episode_id], |_| {
            Ok(())
        })
        .optional()?
        .is_some())
}

pub(crate) fn episode_tracking(
    conn: &Connection,
    episode_id: &str,
) -> Result<Option<EpisodeTracking>, AppError> {
    let row = conn
        .query_row(
            "SELECT episode_id, watched, watched_at, playback_seconds,
                    duration_seconds, updated_at
             FROM episode_tracking WHERE episode_id = ?1",
            [episode_id],
            |row| {
                Ok((
                    row.get::<_, String>(0)?,
                    row.get::<_, i64>(1)?,
                    row.get::<_, Option<String>>(2)?,
                    row.get::<_, f64>(3)?,
                    row.get::<_, Option<f64>>(4)?,
                    row.get::<_, String>(5)?,
                ))
            },
        )
        .optional()?;

    row.map(
        |(episode_id, watched, watched_at, playback_seconds, duration_seconds, updated_at)| {
            Ok(EpisodeTracking {
                episode_id,
                watched: watched != 0,
                watched_at,
                playback_seconds,
                duration_seconds,
                updated_at,
            })
        },
    )
    .transpose()
}

pub(crate) fn save_episode_tracking(
    conn: &Connection,
    episode_id: &str,
    watched: bool,
    watched_at: Option<&str>,
    playback_seconds: f64,
    duration_seconds: Option<f64>,
) -> Result<(), AppError> {
    conn.execute(
        "INSERT INTO episode_tracking
             (episode_id, watched, watched_at, playback_seconds, duration_seconds, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6)
         ON CONFLICT(episode_id) DO UPDATE SET
             watched = excluded.watched,
             watched_at = excluded.watched_at,
             playback_seconds = excluded.playback_seconds,
             duration_seconds = excluded.duration_seconds,
             updated_at = excluded.updated_at",
        params![
            episode_id,
            i64::from(watched as u8),
            watched_at,
            playback_seconds,
            duration_seconds,
            now(conn)?
        ],
    )?;
    Ok(())
}

pub(crate) fn show_progress(conn: &Connection, tv_show_id: &str) -> Result<ShowProgress, AppError> {
    let (total, watched) = conn.query_row(
        "SELECT COUNT(*),
                COALESCE(SUM(CASE WHEN COALESCE(et.watched, 0) = 1 THEN 1 ELSE 0 END), 0)
         FROM episode e
         JOIN season s ON s.id = e.season_id
         LEFT JOIN episode_tracking et ON et.episode_id = e.id
         WHERE s.tv_show_id = ?1",
        [tv_show_id],
        |row| Ok((row.get::<_, i64>(0)?, row.get::<_, i64>(1)?)),
    )?;

    let next = conn
        .query_row(
            "SELECT e.id, s.season_number, e.episode_number
             FROM episode e
             JOIN season s ON s.id = e.season_id
             LEFT JOIN episode_tracking et ON et.episode_id = e.id
             WHERE s.tv_show_id = ?1 AND COALESCE(et.watched, 0) = 0
             ORDER BY s.season_number ASC, e.episode_number ASC
             LIMIT 1",
            [tv_show_id],
            |row| {
                Ok((
                    row.get::<_, String>(0)?,
                    row.get::<_, i32>(1)?,
                    row.get::<_, i32>(2)?,
                ))
            },
        )
        .optional()?;

    Ok(match next {
        Some((id, season_number, episode_number)) => ShowProgress {
            watched,
            total,
            next_episode_id: Some(id),
            next_season_number: Some(season_number),
            next_episode_number: Some(episode_number),
        },
        None => ShowProgress {
            watched,
            total,
            next_episode_id: None,
            next_season_number: None,
            next_episode_number: None,
        },
    })
}

pub(crate) fn list_tracked(conn: &Connection) -> Result<Vec<TrackedItem>, AppError> {
    let sql = format!(
        "SELECT * FROM (
             SELECT mi.id, mi.media_type, mi.title, mi.poster_uri, mi.release_year,
                    {HAS_LOCAL_FILES} AS has_local_files,
                    mt.status, mt.playback_seconds, mt.duration_seconds, mt.rating_10,
                    NULL AS current_page, NULL AS progress_percent,
                    NULL AS rating_stars, NULL AS format_kind,
                    NULL AS preferred_edition_id,
                    mt.updated_at
             FROM movie_tracking mt
             JOIN media_item mi ON mi.id = mt.media_item_id
             UNION ALL
             SELECT mi.id, mi.media_type, mi.title, mi.poster_uri, mi.release_year,
                    {HAS_LOCAL_FILES} AS has_local_files,
                    st.status, NULL, NULL, st.rating_10,
                    NULL, NULL, NULL, NULL, NULL, st.updated_at
             FROM show_tracking st
             JOIN media_item mi ON mi.id = st.media_item_id
             UNION ALL
             SELECT mi.id, mi.media_type, mi.title, mi.poster_uri, mi.release_year,
                    {HAS_LOCAL_FILES} AS has_local_files,
                    bt.status, NULL, NULL, NULL,
                    bt.current_page, bt.progress_percent, bt.rating_stars,
                    bt.format_kind, bt.preferred_edition_id, bt.updated_at
             FROM book_tracking bt
             JOIN media_item mi ON mi.id = bt.media_item_id
         )
         ORDER BY updated_at DESC, id ASC"
    );

    let mut statement = conn.prepare(&sql)?;
    let rows = statement.query_map([], |row| {
        Ok((
            row.get::<_, String>(0)?,
            row.get::<_, String>(1)?,
            row.get::<_, String>(2)?,
            row.get::<_, Option<String>>(3)?,
            row.get::<_, Option<i32>>(4)?,
            row.get::<_, i64>(5)?,
            row.get::<_, String>(6)?,
            row.get::<_, Option<f64>>(7)?,
            row.get::<_, Option<f64>>(8)?,
            row.get::<_, Option<i32>>(9)?,
            row.get::<_, Option<i64>>(10)?,
            row.get::<_, Option<f64>>(11)?,
            row.get::<_, Option<i32>>(12)?,
            row.get::<_, Option<String>>(13)?,
            row.get::<_, Option<String>>(14)?,
            row.get::<_, String>(15)?,
        ))
    })?;

    let mut items = Vec::new();
    for row in rows {
        let (
            id,
            media_type,
            title,
            poster_uri,
            release_year,
            has_local_files,
            status,
            playback_seconds,
            duration_seconds,
            rating_10,
            current_page,
            progress_percent,
            rating_stars,
            format_kind,
            preferred_edition_id,
            updated_at,
        ) = row?;
        let has_local_files = has_local_files != 0;

        items.push(match media_type.as_str() {
            "movie" => TrackedItem::Movie {
                id,
                title,
                poster_uri,
                release_year,
                has_local_files,
                status: MovieStatus::from_db(&status)?,
                playback_seconds: playback_seconds.unwrap_or(0.0),
                duration_seconds,
                rating_10,
                updated_at,
            },
            "tv_show" => {
                let progress = show_progress(conn, &id)?;
                TrackedItem::TvShow {
                    id,
                    title,
                    poster_uri,
                    release_year,
                    has_local_files,
                    status: ShowStatus::from_db(&status)?,
                    rating_10,
                    watched_episodes: progress.watched,
                    total_episodes: progress.total,
                    next_episode_id: progress.next_episode_id,
                    next_season_number: progress.next_season_number,
                    next_episode_number: progress.next_episode_number,
                    updated_at,
                }
            }
            "book" => TrackedItem::Book {
                id,
                title,
                poster_uri,
                release_year,
                has_local_files,
                status: BookStatus::from_db(&status)?,
                current_page,
                progress_percent,
                rating_stars,
                format_kind: format_kind
                    .as_deref()
                    .map(ReadingFormat::from_db)
                    .transpose()?,
                preferred_edition_id,
                updated_at,
            },
            _ => {
                return Err(AppError::new(
                    ErrorCode::Internal,
                    "stored media type is not supported",
                ));
            }
        });
    }

    Ok(items)
}

fn tracking_missing(message: &str) -> AppError {
    AppError::new(ErrorCode::NotFound, message)
}

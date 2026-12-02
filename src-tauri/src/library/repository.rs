use rusqlite::{Connection, OptionalExtension, params};

use crate::error::{AppError, ErrorCode};

use super::models::{
    BookEdition, BookStatus, BookTracking, EditionFormat, Episode, ListQuery, ListSort,
    LocalResourceSummary, MediaItemDetail, MediaItemList, MediaItemSummary, MediaType, MovieStatus,
    MovieTracking, ReadingFormat, ResourceLinkKind, Season, ShowStatus, ShowTracking,
};

/// Common `media_item` row used by detail and update operations.
pub(crate) struct MediaRecord {
    pub id: String,
    pub media_type: MediaType,
    pub title: String,
    pub description: Option<String>,
    pub release_year: Option<i32>,
    pub poster_uri: Option<String>,
    pub added_at: String,
    pub updated_at: String,
}

pub(crate) fn now(conn: &Connection) -> Result<String, AppError> {
    Ok(
        conn.query_row("SELECT strftime('%Y-%m-%dT%H:%M:%fZ', 'now')", [], |row| {
            row.get(0)
        })?,
    )
}

pub(crate) fn load_common(conn: &Connection, id: &str) -> Result<MediaRecord, AppError> {
    let row = conn
        .query_row(
            "SELECT id, media_type, title, description, release_year, poster_uri,
                    added_at, updated_at
             FROM media_item WHERE id = ?1",
            [id],
            |row| {
                Ok((
                    row.get::<_, String>(0)?,
                    row.get::<_, String>(1)?,
                    row.get::<_, String>(2)?,
                    row.get::<_, Option<String>>(3)?,
                    row.get::<_, Option<i32>>(4)?,
                    row.get::<_, Option<String>>(5)?,
                    row.get::<_, String>(6)?,
                    row.get::<_, String>(7)?,
                ))
            },
        )
        .optional()?;

    match row {
        Some((
            id,
            media_type,
            title,
            description,
            release_year,
            poster_uri,
            added_at,
            updated_at,
        )) => Ok(MediaRecord {
            id,
            media_type: MediaType::from_db(&media_type)?,
            title,
            description,
            release_year,
            poster_uri,
            added_at,
            updated_at,
        }),
        None => Err(AppError::new(
            ErrorCode::NotFound,
            "Library entry not found",
        )),
    }
}

#[allow(clippy::too_many_arguments)]
pub(crate) fn insert_media_item(
    conn: &Connection,
    id: &str,
    media_type: MediaType,
    title: &str,
    description: Option<&str>,
    release_year: Option<i32>,
    poster_uri: Option<&str>,
    timestamp: &str,
) -> Result<(), AppError> {
    conn.execute(
        "INSERT INTO media_item
             (id, media_type, title, description, release_year, poster_uri,
              added_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?7)",
        params![
            id,
            media_type.as_str(),
            title,
            description,
            release_year,
            poster_uri,
            timestamp
        ],
    )?;
    Ok(())
}

pub(crate) fn insert_movie(
    conn: &Connection,
    media_item_id: &str,
    runtime_seconds: Option<i64>,
) -> Result<(), AppError> {
    conn.execute(
        "INSERT INTO movie (media_item_id, runtime_seconds) VALUES (?1, ?2)",
        params![media_item_id, runtime_seconds],
    )?;
    Ok(())
}

pub(crate) fn insert_movie_tracking(
    conn: &Connection,
    media_item_id: &str,
    timestamp: &str,
) -> Result<(), AppError> {
    conn.execute(
        "INSERT INTO movie_tracking (media_item_id, updated_at) VALUES (?1, ?2)",
        params![media_item_id, timestamp],
    )?;
    Ok(())
}

pub(crate) fn insert_tv_show(conn: &Connection, media_item_id: &str) -> Result<(), AppError> {
    conn.execute(
        "INSERT INTO tv_show (media_item_id) VALUES (?1)",
        [media_item_id],
    )?;
    Ok(())
}

pub(crate) fn insert_show_tracking(
    conn: &Connection,
    media_item_id: &str,
    timestamp: &str,
) -> Result<(), AppError> {
    conn.execute(
        "INSERT INTO show_tracking (media_item_id, updated_at) VALUES (?1, ?2)",
        params![media_item_id, timestamp],
    )?;
    Ok(())
}

pub(crate) fn insert_season(
    conn: &Connection,
    id: &str,
    tv_show_id: &str,
    season_number: i32,
    title: Option<&str>,
) -> Result<(), AppError> {
    conn.execute(
        "INSERT INTO season (id, tv_show_id, season_number, title)
         VALUES (?1, ?2, ?3, ?4)",
        params![id, tv_show_id, season_number, title],
    )?;
    Ok(())
}

#[allow(clippy::too_many_arguments)]
pub(crate) fn insert_episode(
    conn: &Connection,
    id: &str,
    season_id: &str,
    episode_number: i32,
    title: &str,
    description: Option<&str>,
    runtime_seconds: Option<i64>,
) -> Result<(), AppError> {
    conn.execute(
        "INSERT INTO episode
             (id, season_id, episode_number, title, description, runtime_seconds)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
        params![
            id,
            season_id,
            episode_number,
            title,
            description,
            runtime_seconds
        ],
    )?;
    Ok(())
}

pub(crate) fn insert_book_work(
    conn: &Connection,
    media_item_id: &str,
    first_published_year: Option<i32>,
) -> Result<(), AppError> {
    conn.execute(
        "INSERT INTO book_work (media_item_id, first_published_year)
         VALUES (?1, ?2)",
        params![media_item_id, first_published_year],
    )?;
    Ok(())
}

pub(crate) fn insert_book_tracking(
    conn: &Connection,
    media_item_id: &str,
    timestamp: &str,
) -> Result<(), AppError> {
    conn.execute(
        "INSERT INTO book_tracking (media_item_id, updated_at) VALUES (?1, ?2)",
        params![media_item_id, timestamp],
    )?;
    Ok(())
}

#[allow(clippy::too_many_arguments)]
pub(crate) fn insert_book_edition(
    conn: &Connection,
    id: &str,
    book_work_id: &str,
    title: Option<&str>,
    publisher: Option<&str>,
    publication_year: Option<i32>,
    isbn13: Option<&str>,
    format: EditionFormat,
) -> Result<(), AppError> {
    conn.execute(
        "INSERT INTO book_edition
             (id, book_work_id, title, publisher, publication_year, isbn_13, format)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
        params![
            id,
            book_work_id,
            title,
            publisher,
            publication_year,
            isbn13,
            format.as_str()
        ],
    )?;
    Ok(())
}

pub(crate) fn list(
    conn: &Connection,
    query: &ListQuery,
    offset: i64,
    limit: i64,
) -> Result<MediaItemList, AppError> {
    let media_type = query.media_type.map(MediaType::as_str);
    let search = query
        .search
        .as_deref()
        .map(str::trim)
        .filter(|value| !value.is_empty());

    let order = match query.sort.unwrap_or(ListSort::Added) {
        ListSort::Title => "COALESCE(mi.sort_title, mi.title) COLLATE NOCASE ASC, mi.id ASC",
        ListSort::Added => "mi.added_at DESC, mi.id ASC",
        ListSort::Recent => "mi.updated_at DESC, mi.id ASC",
    };

    let sql = format!(
        "SELECT mi.id, mi.media_type, mi.title, mi.poster_uri, mi.release_year,
                EXISTS (
                    SELECT 1
                    FROM media_resource_link link
                    JOIN local_resource resource
                        ON resource.id = link.local_resource_id
                    WHERE link.media_item_id = mi.id AND resource.available = 1
                ) AS has_local_files
         FROM media_item mi
         WHERE (?1 IS NULL OR mi.media_type = ?1)
           AND (
                ?2 IS NULL
                OR LOWER(mi.title) LIKE '%' || LOWER(?2) || '%'
                OR LOWER(COALESCE(mi.description, '')) LIKE '%' || LOWER(?2) || '%'
           )
         ORDER BY {order}
         LIMIT ?3 OFFSET ?4"
    );

    let mut statement = conn.prepare(&sql)?;
    let rows = statement.query_map(params![media_type, search, limit, offset], |row| {
        Ok((
            row.get::<_, String>(0)?,
            row.get::<_, String>(1)?,
            row.get::<_, String>(2)?,
            row.get::<_, Option<String>>(3)?,
            row.get::<_, Option<i32>>(4)?,
            row.get::<_, i64>(5)?,
        ))
    })?;

    let mut items = Vec::new();
    for row in rows {
        let (id, media_type, title, poster_uri, release_year, has_local_files) = row?;
        items.push(MediaItemSummary {
            id,
            media_type: MediaType::from_db(&media_type)?,
            title,
            poster_uri,
            release_year,
            has_local_files: has_local_files != 0,
        });
    }

    let total = conn.query_row(
        "SELECT COUNT(*)
         FROM media_item mi
         WHERE (?1 IS NULL OR mi.media_type = ?1)
           AND (
                ?2 IS NULL
                OR LOWER(mi.title) LIKE '%' || LOWER(?2) || '%'
                OR LOWER(COALESCE(mi.description, '')) LIKE '%' || LOWER(?2) || '%'
           )",
        params![media_type, search],
        |row| row.get::<_, i64>(0),
    )?;

    Ok(MediaItemList { items, total })
}

pub(crate) fn get_detail(conn: &Connection, id: &str) -> Result<MediaItemDetail, AppError> {
    let record = load_common(conn, id)?;
    let local_resources = local_resources(conn, id)?;

    match record.media_type {
        MediaType::Movie => {
            let runtime_seconds = conn
                .query_row(
                    "SELECT runtime_seconds FROM movie WHERE media_item_id = ?1",
                    [id],
                    |row| row.get::<_, Option<i64>>(0),
                )
                .optional()?
                .flatten();
            Ok(MediaItemDetail::Movie {
                id: record.id,
                title: record.title,
                description: record.description,
                release_year: record.release_year,
                poster_uri: record.poster_uri,
                added_at: record.added_at,
                updated_at: record.updated_at,
                runtime_seconds,
                tracking: movie_tracking(conn, id)?,
                local_resources,
            })
        }
        MediaType::TvShow => Ok(MediaItemDetail::TvShow {
            id: record.id,
            title: record.title,
            description: record.description,
            release_year: record.release_year,
            poster_uri: record.poster_uri,
            added_at: record.added_at,
            updated_at: record.updated_at,
            seasons: seasons(conn, id)?,
            tracking: show_tracking(conn, id)?,
            local_resources,
        }),
        MediaType::Book => {
            let first_published_year = conn
                .query_row(
                    "SELECT first_published_year FROM book_work WHERE media_item_id = ?1",
                    [id],
                    |row| row.get::<_, Option<i32>>(0),
                )
                .optional()?
                .flatten();
            Ok(MediaItemDetail::Book {
                id: record.id,
                title: record.title,
                description: record.description,
                release_year: record.release_year,
                first_published_year,
                poster_uri: record.poster_uri,
                added_at: record.added_at,
                updated_at: record.updated_at,
                editions: editions(conn, id)?,
                tracking: book_tracking(conn, id)?,
                local_resources,
            })
        }
    }
}

fn local_resources(
    conn: &Connection,
    media_item_id: &str,
) -> Result<Vec<LocalResourceSummary>, AppError> {
    let mut statement = conn.prepare(
        "SELECT resource.id, link.kind, resource.display_name, resource.size_bytes,
                resource.mime_hint, resource.available
         FROM media_resource_link link
         JOIN local_resource resource ON resource.id = link.local_resource_id
         WHERE link.media_item_id = ?1
         ORDER BY link.confirmed_at ASC, resource.id ASC",
    )?;
    let rows = statement.query_map([media_item_id], |row| {
        Ok((
            row.get::<_, String>(0)?,
            row.get::<_, String>(1)?,
            row.get::<_, Option<String>>(2)?,
            row.get::<_, Option<i64>>(3)?,
            row.get::<_, Option<String>>(4)?,
            row.get::<_, i64>(5)?,
        ))
    })?;

    let mut resources = Vec::new();
    for row in rows {
        let (id, kind, display_name, size_bytes, mime_hint, available) = row?;
        resources.push(LocalResourceSummary {
            id,
            kind: ResourceLinkKind::from_db(&kind)?,
            display_name,
            size_bytes,
            mime_hint,
            available: available != 0,
        });
    }
    Ok(resources)
}

pub(crate) fn movie_tracking(
    conn: &Connection,
    id: &str,
) -> Result<Option<MovieTracking>, AppError> {
    let row = conn
        .query_row(
            "SELECT media_item_id, status, playback_seconds, duration_seconds,
                    rating_10, updated_at
             FROM movie_tracking WHERE media_item_id = ?1",
            [id],
            |row| {
                Ok((
                    row.get::<_, String>(0)?,
                    row.get::<_, String>(1)?,
                    row.get::<_, f64>(2)?,
                    row.get::<_, Option<f64>>(3)?,
                    row.get::<_, Option<i32>>(4)?,
                    row.get::<_, String>(5)?,
                ))
            },
        )
        .optional()?;

    row.map(
        |(media_item_id, status, playback_seconds, duration_seconds, rating_10, updated_at)| {
            Ok(MovieTracking {
                media_item_id,
                status: MovieStatus::from_db(&status)?,
                playback_seconds,
                duration_seconds,
                rating_10,
                updated_at,
            })
        },
    )
    .transpose()
}

pub(crate) fn show_tracking(conn: &Connection, id: &str) -> Result<Option<ShowTracking>, AppError> {
    let row = conn
        .query_row(
            "SELECT media_item_id, status, rating_10, updated_at
             FROM show_tracking WHERE media_item_id = ?1",
            [id],
            |row| {
                Ok((
                    row.get::<_, String>(0)?,
                    row.get::<_, String>(1)?,
                    row.get::<_, Option<i32>>(2)?,
                    row.get::<_, String>(3)?,
                ))
            },
        )
        .optional()?;

    row.map(|(media_item_id, status, rating_10, updated_at)| {
        Ok(ShowTracking {
            media_item_id,
            status: ShowStatus::from_db(&status)?,
            rating_10,
            updated_at,
        })
    })
    .transpose()
}

pub(crate) fn book_tracking(conn: &Connection, id: &str) -> Result<Option<BookTracking>, AppError> {
    let row = conn
        .query_row(
            "SELECT media_item_id, status, current_page, progress_percent,
                    rating_stars, format_kind, preferred_edition_id, updated_at
             FROM book_tracking WHERE media_item_id = ?1",
            [id],
            |row| {
                Ok((
                    row.get::<_, String>(0)?,
                    row.get::<_, String>(1)?,
                    row.get::<_, Option<i64>>(2)?,
                    row.get::<_, Option<f64>>(3)?,
                    row.get::<_, Option<i32>>(4)?,
                    row.get::<_, Option<String>>(5)?,
                    row.get::<_, Option<String>>(6)?,
                    row.get::<_, String>(7)?,
                ))
            },
        )
        .optional()?;

    row.map(
        |(
            media_item_id,
            status,
            current_page,
            progress_percent,
            rating_stars,
            format_kind,
            preferred_edition_id,
            updated_at,
        )| {
            Ok(BookTracking {
                media_item_id,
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
            })
        },
    )
    .transpose()
}

fn seasons(conn: &Connection, tv_show_id: &str) -> Result<Vec<Season>, AppError> {
    let mut statement = conn.prepare(
        "SELECT id, season_number, title
         FROM season WHERE tv_show_id = ?1
         ORDER BY season_number ASC",
    )?;
    let rows = statement.query_map([tv_show_id], |row| {
        Ok((
            row.get::<_, String>(0)?,
            row.get::<_, i32>(1)?,
            row.get::<_, Option<String>>(2)?,
        ))
    })?;

    let mut seasons = Vec::new();
    for row in rows {
        let (id, season_number, title) = row?;
        let episodes = episodes(conn, &id)?;
        seasons.push(Season {
            id,
            season_number,
            title,
            episodes,
        });
    }
    Ok(seasons)
}

fn episodes(conn: &Connection, season_id: &str) -> Result<Vec<Episode>, AppError> {
    let mut statement = conn.prepare(
        "SELECT id, episode_number, title, description, runtime_seconds
         FROM episode WHERE season_id = ?1
         ORDER BY episode_number ASC",
    )?;
    let rows = statement.query_map([season_id], |row| {
        Ok(Episode {
            id: row.get(0)?,
            episode_number: row.get(1)?,
            title: row.get(2)?,
            description: row.get(3)?,
            runtime_seconds: row.get(4)?,
        })
    })?;
    Ok(rows.collect::<Result<_, _>>()?)
}

fn editions(conn: &Connection, book_work_id: &str) -> Result<Vec<BookEdition>, AppError> {
    let mut statement = conn.prepare(
        "SELECT id, title, publisher, publication_year, isbn_13, format
         FROM book_edition WHERE book_work_id = ?1
         ORDER BY COALESCE(publication_year, 0) ASC, id ASC",
    )?;
    let rows = statement.query_map([book_work_id], |row| {
        Ok((
            row.get::<_, String>(0)?,
            row.get::<_, Option<String>>(1)?,
            row.get::<_, Option<String>>(2)?,
            row.get::<_, Option<i32>>(3)?,
            row.get::<_, Option<String>>(4)?,
            row.get::<_, Option<String>>(5)?,
        ))
    })?;

    let mut editions = Vec::new();
    for row in rows {
        let (id, title, publisher, publication_year, isbn13, format) = row?;
        editions.push(BookEdition {
            id,
            title,
            publisher,
            publication_year,
            isbn13,
            format: format.as_deref().map(EditionFormat::from_db).transpose()?,
        });
    }
    Ok(editions)
}

#[allow(clippy::too_many_arguments)]
pub(crate) fn update_media_item(
    conn: &Connection,
    id: &str,
    title: &str,
    description: Option<&str>,
    release_year: Option<i32>,
    poster_uri: Option<&str>,
    timestamp: &str,
) -> Result<(), AppError> {
    conn.execute(
        "UPDATE media_item
         SET title = ?2, description = ?3, release_year = ?4, poster_uri = ?5,
             updated_at = ?6
         WHERE id = ?1",
        params![id, title, description, release_year, poster_uri, timestamp],
    )?;
    Ok(())
}

pub(crate) fn update_movie_runtime(
    conn: &Connection,
    media_item_id: &str,
    runtime_seconds: Option<i64>,
) -> Result<(), AppError> {
    conn.execute(
        "UPDATE movie SET runtime_seconds = ?2 WHERE media_item_id = ?1",
        params![media_item_id, runtime_seconds],
    )?;
    Ok(())
}

pub(crate) fn update_book_first_published(
    conn: &Connection,
    media_item_id: &str,
    first_published_year: Option<i32>,
) -> Result<(), AppError> {
    conn.execute(
        "UPDATE book_work SET first_published_year = ?2 WHERE media_item_id = ?1",
        params![media_item_id, first_published_year],
    )?;
    Ok(())
}

pub(crate) fn delete(conn: &Connection, id: &str) -> Result<(), AppError> {
    let removed = conn.execute("DELETE FROM media_item WHERE id = ?1", [id])?;
    if removed == 0 {
        return Err(AppError::new(
            ErrorCode::NotFound,
            "Library entry not found",
        ));
    }
    Ok(())
}

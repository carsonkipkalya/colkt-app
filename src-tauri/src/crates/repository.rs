use rusqlite::{Connection, OptionalExtension, params};
use serde_json::Value;

use crate::error::{AppError, ErrorCode};
use crate::library::models::{MediaItemSummary, MediaType};
use crate::library::repository::now;

use super::models::Crate;

pub(crate) fn list(conn: &Connection) -> Result<Vec<Crate>, AppError> {
    let mut statement = conn.prepare(
        "SELECT c.id, c.name, c.description, c.allowed_media_types,
                (SELECT COUNT(*) FROM crate_membership cm WHERE cm.crate_id = c.id)
         FROM crate c
         ORDER BY c.created_at ASC, c.id ASC",
    )?;
    let rows = statement.query_map([], |row| {
        Ok((
            row.get::<_, String>(0)?,
            row.get::<_, String>(1)?,
            row.get::<_, Option<String>>(2)?,
            row.get::<_, String>(3)?,
            row.get::<_, i64>(4)?,
        ))
    })?;

    let mut crates = Vec::new();
    for row in rows {
        let (id, name, description, allowed_json, item_count) = row?;
        crates.push(Crate {
            id,
            name,
            description,
            allowed_media_types: parse_types(&allowed_json)?,
            item_count,
        });
    }
    Ok(crates)
}

pub(crate) fn get(conn: &Connection, id: &str) -> Result<Option<Crate>, AppError> {
    let row = conn
        .query_row(
            "SELECT c.id, c.name, c.description, c.allowed_media_types,
                    (SELECT COUNT(*) FROM crate_membership cm WHERE cm.crate_id = c.id)
             FROM crate c WHERE c.id = ?1",
            [id],
            |row| {
                Ok((
                    row.get::<_, String>(0)?,
                    row.get::<_, String>(1)?,
                    row.get::<_, Option<String>>(2)?,
                    row.get::<_, String>(3)?,
                    row.get::<_, i64>(4)?,
                ))
            },
        )
        .optional()?;

    row.map(|(id, name, description, allowed_json, item_count)| {
        Ok(Crate {
            id,
            name,
            description,
            allowed_media_types: parse_types(&allowed_json)?,
            item_count,
        })
    })
    .transpose()
}

pub(crate) fn create(
    conn: &Connection,
    id: &str,
    name: &str,
    description: Option<&str>,
    allowed: &[MediaType],
) -> Result<(), AppError> {
    let timestamp = now(conn)?;
    conn.execute(
        "INSERT INTO crate
             (id, name, description, allowed_media_types, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?5)",
        params![id, name, description, encode_types(allowed), timestamp],
    )?;
    Ok(())
}

pub(crate) fn update(
    conn: &Connection,
    id: &str,
    name: &str,
    description: Option<&str>,
    allowed: &[MediaType],
) -> Result<(), AppError> {
    conn.execute(
        "UPDATE crate
         SET name = ?2, description = ?3, allowed_media_types = ?4, updated_at = ?5
         WHERE id = ?1",
        params![id, name, description, encode_types(allowed), now(conn)?],
    )?;
    Ok(())
}

pub(crate) fn delete(conn: &Connection, id: &str) -> Result<(), AppError> {
    let removed = conn.execute("DELETE FROM crate WHERE id = ?1", [id])?;
    if removed == 0 {
        return Err(AppError::new(ErrorCode::NotFound, "Crate not found"));
    }
    Ok(())
}

pub(crate) fn list_items(
    conn: &Connection,
    crate_id: &str,
) -> Result<Vec<MediaItemSummary>, AppError> {
    let mut statement = conn.prepare(
        "SELECT mi.id, mi.media_type, mi.title, mi.poster_uri, mi.release_year,
                EXISTS (
                    SELECT 1 FROM media_resource_link link
                    JOIN local_resource resource ON resource.id = link.local_resource_id
                    WHERE link.media_item_id = mi.id AND resource.available = 1
                ) AS has_local_files
         FROM crate_membership cm
         JOIN media_item mi ON mi.id = cm.media_item_id
         WHERE cm.crate_id = ?1
         ORDER BY COALESCE(cm.position, 0) ASC, cm.added_at ASC, mi.title COLLATE NOCASE ASC",
    )?;
    let rows = statement.query_map([crate_id], |row| {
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
    Ok(items)
}

pub(crate) fn add_item(
    conn: &Connection,
    crate_id: &str,
    media_item_id: &str,
) -> Result<(), AppError> {
    let timestamp = now(conn)?;
    conn.execute(
        "INSERT INTO crate_membership
             (crate_id, media_item_id, added_at, position)
         VALUES (
             ?1, ?2, ?3,
             (SELECT COALESCE(MAX(position), 0) + 1
              FROM crate_membership WHERE crate_id = ?1)
         )
         ON CONFLICT(crate_id, media_item_id) DO NOTHING",
        params![crate_id, media_item_id, timestamp],
    )?;
    Ok(())
}

pub(crate) fn remove_item(
    conn: &Connection,
    crate_id: &str,
    media_item_id: &str,
) -> Result<(), AppError> {
    conn.execute(
        "DELETE FROM crate_membership WHERE crate_id = ?1 AND media_item_id = ?2",
        params![crate_id, media_item_id],
    )?;
    Ok(())
}

pub(crate) fn media_type(conn: &Connection, media_item_id: &str) -> Result<MediaType, AppError> {
    Ok(crate::library::repository::load_common(conn, media_item_id)?.media_type)
}

pub(crate) fn ensure_members_allowed(
    conn: &Connection,
    crate_id: &str,
    allowed: &[MediaType],
) -> Result<(), AppError> {
    let mut statement = conn.prepare(
        "SELECT mi.media_type
         FROM crate_membership cm
         JOIN media_item mi ON mi.id = cm.media_item_id
         WHERE cm.crate_id = ?1",
    )?;
    let rows = statement.query_map([crate_id], |row| row.get::<_, String>(0))?;
    for row in rows {
        let media_type = MediaType::from_db(&row?)?;
        if !allowed.contains(&media_type) {
            return Err(AppError::new(
                ErrorCode::InvalidInput,
                "A crate member uses a media type that would no longer be allowed",
            ));
        }
    }
    Ok(())
}

fn encode_types(types: &[MediaType]) -> String {
    let values: Vec<&str> = types.iter().map(|media_type| media_type.as_str()).collect();
    serde_json::to_string(&values).unwrap_or_else(|_| "[]".to_string())
}

fn parse_types(value: &str) -> Result<Vec<MediaType>, AppError> {
    let parsed: Value = serde_json::from_str(value)
        .map_err(|_| AppError::new(ErrorCode::Internal, "stored crate data is not valid"))?;
    let Some(items) = parsed.as_array() else {
        return Err(AppError::new(
            ErrorCode::Internal,
            "stored crate data is not valid",
        ));
    };
    items
        .iter()
        .map(|item| {
            let raw = item.as_str().ok_or_else(|| {
                AppError::new(ErrorCode::Internal, "stored crate data is not valid")
            })?;
            MediaType::from_db(raw)
        })
        .collect()
}

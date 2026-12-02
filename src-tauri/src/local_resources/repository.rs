use rusqlite::{Connection, OptionalExtension, params};

use crate::error::AppError;
use crate::library::models::{MediaType, ResourceLinkKind};
use crate::library::repository::now;

use super::models::{LocalResource, LocalResourceLink, PlatformKind};

pub(crate) fn list(
    conn: &Connection,
    offset: i64,
    limit: i64,
) -> Result<(Vec<LocalResource>, i64), AppError> {
    let total = conn.query_row("SELECT COUNT(*) FROM local_resource", [], |row| {
        row.get::<_, i64>(0)
    })?;

    let mut statement = conn.prepare(
        "SELECT id, platform_kind, display_name, size_bytes, mime_hint,
                available, last_seen_at, created_at
         FROM local_resource
         ORDER BY created_at DESC, id ASC
         LIMIT ?1 OFFSET ?2",
    )?;
    let rows = statement.query_map(params![limit, offset], |row| {
        Ok((
            row.get::<_, String>(0)?,
            row.get::<_, String>(1)?,
            row.get::<_, Option<String>>(2)?,
            row.get::<_, Option<i64>>(3)?,
            row.get::<_, Option<String>>(4)?,
            row.get::<_, i64>(5)?,
            row.get::<_, Option<String>>(6)?,
            row.get::<_, String>(7)?,
        ))
    })?;

    let mut items = Vec::new();
    for row in rows {
        let (
            id,
            platform_kind,
            display_name,
            size_bytes,
            mime_hint,
            available,
            last_seen_at,
            created_at,
        ) = row?;
        let links = links_for(conn, &id)?;
        items.push(LocalResource {
            id,
            platform_kind: PlatformKind::from_db(&platform_kind)?,
            display_name,
            size_bytes,
            mime_hint,
            available: available != 0,
            last_seen_at,
            created_at,
            links,
        });
    }

    Ok((items, total))
}

pub(crate) fn links_for(
    conn: &Connection,
    resource_id: &str,
) -> Result<Vec<LocalResourceLink>, AppError> {
    let mut statement = conn.prepare(
        "SELECT link.id, link.media_item_id, item.title, item.media_type,
                link.kind, link.subtitle_language, link.confirmed_at
         FROM media_resource_link link
         JOIN media_item item ON item.id = link.media_item_id
         WHERE link.local_resource_id = ?1
         ORDER BY link.confirmed_at ASC, link.id ASC",
    )?;
    let rows = statement.query_map([resource_id], |row| {
        Ok((
            row.get::<_, String>(0)?,
            row.get::<_, String>(1)?,
            row.get::<_, String>(2)?,
            row.get::<_, String>(3)?,
            row.get::<_, String>(4)?,
            row.get::<_, Option<String>>(5)?,
            row.get::<_, String>(6)?,
        ))
    })?;

    let mut links = Vec::new();
    for row in rows {
        let (id, media_item_id, media_title, media_type, kind, subtitle_language, confirmed_at) =
            row?;
        links.push(LocalResourceLink {
            id,
            media_item_id,
            media_title,
            media_type: MediaType::from_db(&media_type)?,
            kind: ResourceLinkKind::from_db(&kind)?,
            subtitle_language,
            confirmed_at,
        });
    }
    Ok(links)
}

pub(crate) fn resource_exists(conn: &Connection, id: &str) -> Result<bool, AppError> {
    Ok(conn
        .query_row("SELECT 1 FROM local_resource WHERE id = ?1", [id], |_| {
            Ok(())
        })
        .optional()?
        .is_some())
}

pub(crate) fn link_exists(
    conn: &Connection,
    resource_id: &str,
    media_item_id: &str,
    kind: ResourceLinkKind,
) -> Result<bool, AppError> {
    Ok(conn
        .query_row(
            "SELECT 1 FROM media_resource_link
             WHERE local_resource_id = ?1 AND media_item_id = ?2 AND kind = ?3",
            params![resource_id, media_item_id, kind.as_str()],
            |_| Ok(()),
        )
        .optional()?
        .is_some())
}

#[allow(clippy::too_many_arguments)]
pub(crate) fn insert_link(
    conn: &Connection,
    id: &str,
    resource_id: &str,
    media_item_id: &str,
    kind: ResourceLinkKind,
    subtitle_language: Option<&str>,
) -> Result<(), AppError> {
    conn.execute(
        "INSERT INTO media_resource_link
             (id, media_item_id, local_resource_id, kind, subtitle_language, confirmed_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
        params![
            id,
            media_item_id,
            resource_id,
            kind.as_str(),
            subtitle_language,
            now(conn)?
        ],
    )?;
    Ok(())
}

pub(crate) fn delete_link(
    conn: &Connection,
    resource_id: &str,
    media_item_id: &str,
    kind: ResourceLinkKind,
) -> Result<usize, AppError> {
    Ok(conn.execute(
        "DELETE FROM media_resource_link
         WHERE local_resource_id = ?1 AND media_item_id = ?2 AND kind = ?3",
        params![resource_id, media_item_id, kind.as_str()],
    )?)
}

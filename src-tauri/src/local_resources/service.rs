use rusqlite::Connection;

use crate::error::{AppError, ErrorCode};
use crate::library::ids::new_id;
use crate::library::models::ResourceLinkKind;

use super::{
    models::{LinkResourceInput, LocalResourceList, LocalResourceQuery, UnlinkResourceInput},
    repository,
};

const MAX_ID_LENGTH: usize = 200;
const MAX_LANGUAGE_LENGTH: usize = 35;
const DEFAULT_PAGE_SIZE: i64 = 200;
const MAX_PAGE_SIZE: i64 = 500;

pub fn list(
    conn: &Connection,
    query: Option<LocalResourceQuery>,
) -> Result<LocalResourceList, AppError> {
    let query = query.unwrap_or_default();
    let offset = query.offset.unwrap_or(0);
    if offset < 0 {
        return Err(invalid_input("Offset cannot be negative"));
    }
    let limit = query.limit.unwrap_or(DEFAULT_PAGE_SIZE);
    if !(1..=MAX_PAGE_SIZE).contains(&limit) {
        return Err(invalid_input("Limit must be between 1 and 500"));
    }

    let (items, total) = repository::list(conn, offset, limit)?;
    Ok(LocalResourceList { items, total })
}

pub fn link(conn: &mut Connection, input: LinkResourceInput) -> Result<(), AppError> {
    validate_id(&input.resource_id, "Resource identifier")?;
    validate_id(&input.media_item_id, "Library identifier")?;

    let tx = conn.transaction()?;
    if !repository::resource_exists(&tx, &input.resource_id)? {
        return Err(AppError::new(
            ErrorCode::NotFound,
            "That local file is not indexed",
        ));
    }
    crate::library::repository::load_common(&tx, &input.media_item_id)?;

    let kind = input.kind.unwrap_or(ResourceLinkKind::Primary);
    if repository::link_exists(&tx, &input.resource_id, &input.media_item_id, kind)? {
        return Err(AppError::new(
            ErrorCode::Conflict,
            "That file is already linked to this title",
        ));
    }

    let subtitle_language = if kind == ResourceLinkKind::Subtitle {
        optional_language(input.subtitle_language.as_deref())?
    } else {
        None
    };

    repository::insert_link(
        &tx,
        &new_id("lnk"),
        &input.resource_id,
        &input.media_item_id,
        kind,
        subtitle_language.as_deref(),
    )?;
    tx.commit()?;
    Ok(())
}

pub fn unlink(conn: &mut Connection, input: UnlinkResourceInput) -> Result<(), AppError> {
    validate_id(&input.resource_id, "Resource identifier")?;
    validate_id(&input.media_item_id, "Library identifier")?;

    let removed =
        repository::delete_link(conn, &input.resource_id, &input.media_item_id, input.kind)?;
    if removed == 0 {
        return Err(AppError::new(
            ErrorCode::NotFound,
            "That link does not exist",
        ));
    }
    Ok(())
}

fn validate_id(value: &str, field: &str) -> Result<(), AppError> {
    let trimmed = value.trim();
    if trimmed.is_empty() {
        return Err(invalid_input(format!("{field} is required")));
    }
    if trimmed.chars().count() > MAX_ID_LENGTH || trimmed.chars().any(char::is_control) {
        return Err(invalid_input(format!("{field} is not valid")));
    }
    Ok(())
}

fn optional_language(value: Option<&str>) -> Result<Option<String>, AppError> {
    let Some(value) = value else {
        return Ok(None);
    };
    let trimmed = value.trim();
    if trimmed.is_empty() {
        return Ok(None);
    }
    if trimmed.chars().count() > MAX_LANGUAGE_LENGTH || trimmed.chars().any(char::is_control) {
        return Err(invalid_input("Subtitle language is not valid"));
    }
    Ok(Some(trimmed.to_string()))
}

fn invalid_input(message: impl Into<String>) -> AppError {
    AppError::new(ErrorCode::InvalidInput, message)
}

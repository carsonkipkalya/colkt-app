use rusqlite::Connection;

use crate::error::{AppError, ErrorCode};
use crate::library::models::MediaType;

use super::{
    models::{Crate, CrateItems, CrateList, CratePatch, CreateCrateInput},
    repository,
};

const MAX_ID_LENGTH: usize = 200;
const MAX_NAME_LENGTH: usize = 200;
const MAX_DESCRIPTION_LENGTH: usize = 5_000;

pub fn list(conn: &Connection) -> Result<CrateList, AppError> {
    Ok(CrateList {
        crates: repository::list(conn)?,
    })
}

pub fn create(conn: &mut Connection, input: CreateCrateInput) -> Result<Crate, AppError> {
    let name = required_text(&input.name, "Crate name", MAX_NAME_LENGTH)?;
    let description = optional_text(
        input.description.as_deref(),
        "Description",
        MAX_DESCRIPTION_LENGTH,
    )?;
    let allowed = normalise_types(input.allowed_media_types)?;

    let tx = conn.transaction()?;
    let id = crate::library::ids::new_id("crate");
    repository::create(&tx, &id, &name, description.as_deref(), &allowed)?;
    let created = repository::get(&tx, &id)?
        .ok_or_else(|| AppError::new(ErrorCode::Internal, "Crate was not saved"))?;
    tx.commit()?;
    Ok(created)
}

pub fn update(conn: &mut Connection, input: CratePatch) -> Result<Crate, AppError> {
    validate_id(&input.id)?;
    let tx = conn.transaction()?;
    let current = repository::get(&tx, &input.id)?
        .ok_or_else(|| AppError::new(ErrorCode::NotFound, "Crate not found"))?;

    let name = match input.name.0 {
        None => current.name,
        Some(None) => return Err(invalid_input("Crate name cannot be cleared")),
        Some(Some(value)) => required_text(&value, "Crate name", MAX_NAME_LENGTH)?,
    };

    let description = match input.description.0 {
        None => current.description,
        Some(None) => None,
        Some(Some(value)) => optional_text(Some(&value), "Description", MAX_DESCRIPTION_LENGTH)?,
    };

    let allowed = match input.allowed_media_types.0 {
        None => current.allowed_media_types,
        Some(None) => return Err(invalid_input("A crate must allow at least one media type")),
        Some(Some(value)) => normalise_types(value)?,
    };
    repository::ensure_members_allowed(&tx, &input.id, &allowed)?;

    repository::update(&tx, &input.id, &name, description.as_deref(), &allowed)?;
    let updated = repository::get(&tx, &input.id)?
        .ok_or_else(|| AppError::new(ErrorCode::Internal, "Crate was not saved"))?;
    tx.commit()?;
    Ok(updated)
}

pub fn delete(conn: &mut Connection, id: &str) -> Result<(), AppError> {
    validate_id(id)?;
    repository::delete(conn, id)
}

pub fn list_items(conn: &Connection, crate_id: &str) -> Result<CrateItems, AppError> {
    validate_id(crate_id)?;
    if repository::get(conn, crate_id)?.is_none() {
        return Err(AppError::new(ErrorCode::NotFound, "Crate not found"));
    }
    Ok(CrateItems {
        items: repository::list_items(conn, crate_id)?,
    })
}

pub fn add_item(
    conn: &mut Connection,
    crate_id: &str,
    media_item_id: &str,
) -> Result<(), AppError> {
    validate_id(crate_id)?;
    validate_id(media_item_id)?;
    let tx = conn.transaction()?;
    let crate_record = repository::get(&tx, crate_id)?
        .ok_or_else(|| AppError::new(ErrorCode::NotFound, "Crate not found"))?;
    let media_type = repository::media_type(&tx, media_item_id)?;
    if !crate_record.allowed_media_types.contains(&media_type) {
        return Err(invalid_input("This crate does not allow that media type"));
    }
    repository::add_item(&tx, crate_id, media_item_id)?;
    tx.commit()?;
    Ok(())
}

pub fn remove_item(
    conn: &mut Connection,
    crate_id: &str,
    media_item_id: &str,
) -> Result<(), AppError> {
    validate_id(crate_id)?;
    validate_id(media_item_id)?;
    repository::remove_item(conn, crate_id, media_item_id)
}

fn normalise_types(types: Vec<MediaType>) -> Result<Vec<MediaType>, AppError> {
    if types.is_empty() {
        return Err(invalid_input("A crate must allow at least one media type"));
    }
    let mut seen = Vec::new();
    for media_type in types {
        if !seen.contains(&media_type) {
            seen.push(media_type);
        }
    }
    Ok(seen)
}

fn validate_id(id: &str) -> Result<(), AppError> {
    let trimmed = id.trim();
    if trimmed.is_empty() {
        return Err(invalid_input("Identifier is required"));
    }
    if trimmed.chars().count() > MAX_ID_LENGTH || trimmed.chars().any(char::is_control) {
        return Err(invalid_input("Identifier is not valid"));
    }
    Ok(())
}

fn required_text(value: &str, field: &str, max: usize) -> Result<String, AppError> {
    let trimmed = value.trim();
    if trimmed.is_empty() {
        return Err(invalid_input(format!("{field} is required")));
    }
    if trimmed.chars().count() > max {
        return Err(invalid_input(format!("{field} is too long")));
    }
    if trimmed.chars().any(char::is_control) {
        return Err(invalid_input(format!(
            "{field} contains unsupported characters"
        )));
    }
    Ok(trimmed.to_string())
}

fn optional_text(value: Option<&str>, field: &str, max: usize) -> Result<Option<String>, AppError> {
    let Some(value) = value else {
        return Ok(None);
    };
    let trimmed = value.trim();
    if trimmed.is_empty() {
        return Ok(None);
    }
    if trimmed.chars().count() > max {
        return Err(invalid_input(format!("{field} is too long")));
    }
    if trimmed.chars().any(char::is_control) {
        return Err(invalid_input(format!(
            "{field} contains unsupported characters"
        )));
    }
    Ok(Some(trimmed.to_string()))
}

fn invalid_input(message: impl Into<String>) -> AppError {
    AppError::new(ErrorCode::InvalidInput, message)
}

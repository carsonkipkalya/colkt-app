use serde::Deserialize;
use serde::de::DeserializeOwned;
use serde_json::Value;
use tauri::State;

use crate::db::Database;
use crate::error::{AppError, ErrorCode};
use crate::library::models::{
    CreateMediaItemInput, MediaItemDetail, MediaItemList, MutationResult, UpdateMediaItemInput,
};
use crate::library::service;

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct IdInput {
    id: String,
}

/// Parses command payloads in the backend so malformed input consistently
/// produces the structured `invalid_input` error instead of an opaque Tauri
/// argument-deserialisation failure.
fn parse<T: DeserializeOwned>(value: Value) -> Result<T, AppError> {
    serde_json::from_value(value)
        .map_err(|_| AppError::new(ErrorCode::InvalidInput, "Request data is not valid"))
}

#[tauri::command]
pub fn list_media_items(
    db: State<'_, Database>,
    query: Option<Value>,
) -> Result<MediaItemList, AppError> {
    let query = query.map(parse).transpose()?;
    let conn = db.connection()?;
    service::list(&conn, query)
}

#[tauri::command]
pub fn get_media_item(db: State<'_, Database>, input: Value) -> Result<MediaItemDetail, AppError> {
    let input: IdInput = parse(input)?;
    let conn = db.connection()?;
    service::get(&conn, &input.id)
}

#[tauri::command]
pub fn create_media_item(
    db: State<'_, Database>,
    input: Value,
) -> Result<MediaItemDetail, AppError> {
    let input: CreateMediaItemInput = parse(input)?;
    let mut conn = db.connection()?;
    service::create(&mut conn, input)
}

#[tauri::command]
pub fn update_media_item(
    db: State<'_, Database>,
    input: Value,
) -> Result<MediaItemDetail, AppError> {
    let input: UpdateMediaItemInput = parse(input)?;
    let mut conn = db.connection()?;
    service::update(&mut conn, input)
}

#[tauri::command]
pub fn delete_media_item(
    db: State<'_, Database>,
    input: Value,
) -> Result<MutationResult, AppError> {
    let input: IdInput = parse(input)?;
    let mut conn = db.connection()?;
    service::delete(&mut conn, &input.id)
}

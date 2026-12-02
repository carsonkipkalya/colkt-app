use serde::Deserialize;
use serde::de::DeserializeOwned;
use serde_json::Value;
use tauri::State;

use crate::crates::models::{Crate, CrateItems, CrateList, CratePatch, CreateCrateInput};
use crate::crates::service as crate_service;
use crate::db::Database;
use crate::error::{AppError, ErrorCode};
use crate::tracking::models::{
    BookTrackingPatch, EpisodeTracking, EpisodeTrackingPatch, MovieTrackingPatch, ShowProgress,
    ShowTrackingPatch, TrackedItemList,
};
use crate::tracking::service as tracking_service;

fn parse<T: DeserializeOwned>(value: Value) -> Result<T, AppError> {
    serde_json::from_value(value)
        .map_err(|_| AppError::new(ErrorCode::InvalidInput, "Request data is not valid"))
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct IdInput {
    id: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct CrateItemInput {
    crate_id: String,
    media_item_id: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct CrateIdInput {
    crate_id: String,
}

#[tauri::command]
pub fn update_movie_tracking(
    db: State<'_, Database>,
    input: Value,
) -> Result<crate::library::models::MovieTracking, AppError> {
    let input: MovieTrackingPatch = parse(input)?;
    let mut conn = db.connection()?;
    tracking_service::update_movie(&mut conn, input)
}

#[tauri::command]
pub fn update_show_tracking(
    db: State<'_, Database>,
    input: Value,
) -> Result<crate::library::models::ShowTracking, AppError> {
    let input: ShowTrackingPatch = parse(input)?;
    let mut conn = db.connection()?;
    tracking_service::update_show(&mut conn, input)
}

#[tauri::command]
pub fn update_book_tracking(
    db: State<'_, Database>,
    input: Value,
) -> Result<crate::library::models::BookTracking, AppError> {
    let input: BookTrackingPatch = parse(input)?;
    let mut conn = db.connection()?;
    tracking_service::update_book(&mut conn, input)
}

#[tauri::command]
pub fn update_episode_tracking(
    db: State<'_, Database>,
    input: Value,
) -> Result<EpisodeTracking, AppError> {
    let input: EpisodeTrackingPatch = parse(input)?;
    let mut conn = db.connection()?;
    tracking_service::update_episode(&mut conn, input)
}

#[tauri::command]
pub fn get_show_progress(db: State<'_, Database>, input: Value) -> Result<ShowProgress, AppError> {
    let input: IdInput = parse(input)?;
    let conn = db.connection()?;
    tracking_service::show_progress(&conn, &input.id)
}

#[tauri::command]
pub fn list_tracked_items(db: State<'_, Database>) -> Result<TrackedItemList, AppError> {
    let conn = db.connection()?;
    tracking_service::list_tracked(&conn)
}

#[tauri::command]
pub fn list_crates(db: State<'_, Database>) -> Result<CrateList, AppError> {
    let conn = db.connection()?;
    crate_service::list(&conn)
}

#[tauri::command]
pub fn create_crate(db: State<'_, Database>, input: Value) -> Result<Crate, AppError> {
    let input: CreateCrateInput = parse(input)?;
    let mut conn = db.connection()?;
    crate_service::create(&mut conn, input)
}

#[tauri::command]
pub fn update_crate(db: State<'_, Database>, input: Value) -> Result<Crate, AppError> {
    let input: CratePatch = parse(input)?;
    let mut conn = db.connection()?;
    crate_service::update(&mut conn, input)
}

#[tauri::command]
pub fn delete_crate(
    db: State<'_, Database>,
    input: Value,
) -> Result<crate::library::models::MutationResult, AppError> {
    let input: IdInput = parse(input)?;
    let mut conn = db.connection()?;
    crate_service::delete(&mut conn, &input.id)?;
    Ok(crate::library::models::MutationResult::ok())
}

#[tauri::command]
pub fn list_crate_items(db: State<'_, Database>, input: Value) -> Result<CrateItems, AppError> {
    let input: CrateIdInput = parse(input)?;
    let conn = db.connection()?;
    crate_service::list_items(&conn, &input.crate_id)
}

#[tauri::command]
pub fn add_to_crate(
    db: State<'_, Database>,
    input: Value,
) -> Result<crate::library::models::MutationResult, AppError> {
    let input: CrateItemInput = parse(input)?;
    let mut conn = db.connection()?;
    crate_service::add_item(&mut conn, &input.crate_id, &input.media_item_id)?;
    Ok(crate::library::models::MutationResult::ok())
}

#[tauri::command]
pub fn remove_from_crate(
    db: State<'_, Database>,
    input: Value,
) -> Result<crate::library::models::MutationResult, AppError> {
    let input: CrateItemInput = parse(input)?;
    let mut conn = db.connection()?;
    crate_service::remove_item(&mut conn, &input.crate_id, &input.media_item_id)?;
    Ok(crate::library::models::MutationResult::ok())
}

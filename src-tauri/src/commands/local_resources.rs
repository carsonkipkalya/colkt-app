use serde::de::DeserializeOwned;
use serde_json::Value;
use tauri::State;

use crate::db::Database;
use crate::error::{AppError, ErrorCode};
use crate::library::models::MutationResult;
use crate::local_resources::models::{LinkResourceInput, LocalResourceList, UnlinkResourceInput};
use crate::local_resources::service;

fn parse<T: DeserializeOwned>(value: Value) -> Result<T, AppError> {
    serde_json::from_value(value)
        .map_err(|_| AppError::new(ErrorCode::InvalidInput, "Request data is not valid"))
}

#[tauri::command]
pub fn list_local_resources(
    db: State<'_, Database>,
    query: Option<Value>,
) -> Result<LocalResourceList, AppError> {
    let query = query.map(parse).transpose()?;
    let conn = db.connection()?;
    service::list(&conn, query)
}

#[tauri::command]
pub fn link_local_resource(
    db: State<'_, Database>,
    input: Value,
) -> Result<MutationResult, AppError> {
    let input: LinkResourceInput = parse(input)?;
    let mut conn = db.connection()?;
    service::link(&mut conn, input)?;
    Ok(MutationResult::ok())
}

#[tauri::command]
pub fn unlink_local_resource(
    db: State<'_, Database>,
    input: Value,
) -> Result<MutationResult, AppError> {
    let input: UnlinkResourceInput = parse(input)?;
    let mut conn = db.connection()?;
    service::unlink(&mut conn, input)?;
    Ok(MutationResult::ok())
}

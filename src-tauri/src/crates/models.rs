//! Serialisable models for crate commands.

use serde::{Deserialize, Serialize};

use crate::library::models::{MediaItemSummary, MediaType, Patch};

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Crate {
    pub id: String,
    pub name: String,
    pub description: Option<String>,
    pub allowed_media_types: Vec<MediaType>,
    pub item_count: i64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CrateList {
    pub crates: Vec<Crate>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateCrateInput {
    pub name: String,
    pub description: Option<String>,
    pub allowed_media_types: Vec<MediaType>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CratePatch {
    pub id: String,
    #[serde(default)]
    pub name: Patch<String>,
    #[serde(default)]
    pub description: Patch<String>,
    #[serde(default)]
    pub allowed_media_types: Patch<Vec<MediaType>>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CrateItems {
    pub items: Vec<MediaItemSummary>,
}

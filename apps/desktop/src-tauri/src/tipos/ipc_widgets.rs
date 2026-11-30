//! Comandos IPC: widgets (a.8) (docs/tipos.ts, sección 10).

use super::*;
use serde::{Deserialize, Serialize};
use ts_rs::TS;

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[ts(export, export_to = "index.ts")]
pub struct WidgetCatalogEntry {
    pub r#type: AddableWidgetType,
    pub name: String,
    pub description: String,
    pub enabled: bool,
    pub disabled_reason: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[ts(export, export_to = "index.ts")]
pub struct WidgetCatalog {
    pub external: Vec<WidgetCatalogEntry>,
    pub local: Vec<WidgetCatalogEntry>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[ts(export, export_to = "index.ts")]
pub struct WidgetSetActiveParams {
    pub widget_id: Uuid,
    pub active: bool,
}

/// PW-12 (S13): los ajustes de un widget en el tema aplicado.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[ts(export, export_to = "index.ts")]
pub struct WidgetSettings {
    pub widget_id: Uuid,
    /// `theme` (Paleta del tema), `palette` (Otra paleta) o `free` (Colores libres).
    pub appearance_mode: String,
    pub palette_id: Option<String>,
    /// Los colores que pinta el widget; `null` con la paleta del tema.
    pub colors: Option<ThemeColors>,
    /// 0, 25, 50, 75 o 100.
    #[ts(type = "number")]
    pub opacity_pct: i64,
    /// `null`: igual que el tema.
    pub font_size: Option<FontSize>,
    /// `h23` o `h12`, solo si la persona lo eligió; `null`: el formato de Windows.
    pub hour_cycle: Option<String>,
    /// `monday` o `sunday`, solo si la persona lo eligió.
    pub week_start: Option<String>,
}

/// PW-12: lo que cambia de los ajustes; los campos que no llegan quedan como están.
#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize, TS)]
#[ts(export, export_to = "index.ts")]
pub struct WidgetPatch {
    #[serde(default)]
    #[ts(optional)]
    pub appearance_mode: Option<String>,
    #[serde(default)]
    #[ts(optional)]
    pub palette_id: Option<String>,
    #[serde(default)]
    #[ts(optional)]
    pub colors: Option<ThemeColors>,
    #[serde(default)]
    #[ts(optional, type = "number")]
    pub opacity_pct: Option<i64>,
    /// `theme`, `small`, `medium` o `large`.
    #[serde(default)]
    #[ts(optional)]
    pub font_size: Option<String>,
    #[serde(default)]
    #[ts(optional)]
    pub hour_cycle: Option<String>,
    #[serde(default)]
    #[ts(optional)]
    pub week_start: Option<String>,
}

/// IPC-WID-10 `widget_settings_set` (PW-12).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[ts(export, export_to = "index.ts")]
pub struct WidgetSettingsSetParams {
    pub widget_id: Uuid,
    pub patch: WidgetPatch,
}

/// IPC-WID-08 `weather_city_search` (HE-04-HU05-ET18; P29): el texto del campo Ciudad.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[ts(export, export_to = "index.ts")]
pub struct WeatherCitySearchParams {
    pub query: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[ts(export, export_to = "index.ts")]
pub struct WidgetAddParams {
    pub r#type: AddableWidgetType,
    pub config: WidgetConfig,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[ts(export, export_to = "index.ts")]
#[serde(untagged)]
pub enum WidgetConfigureParamsConfig {
    WeatherConfig(WeatherConfig),
    TextConfig(TextConfig),
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[ts(export, export_to = "index.ts")]
pub struct WidgetConfigureParams {
    pub widget_id: Uuid,
    pub config: WidgetConfigureParamsConfig,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[ts(export, export_to = "index.ts")]
pub struct WidgetDeleteParams {
    pub widget_id: Uuid,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[ts(export, export_to = "index.ts")]
pub struct WidgetDataParams {
    pub widget_id: Uuid,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[ts(export, export_to = "index.ts")]
pub enum WidgetDataStatus {
    #[serde(rename = "ok")]
    Ok,
    #[serde(rename = "error")]
    Error,
    #[serde(rename = "offline")]
    Offline,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[ts(export, export_to = "index.ts")]
pub struct WeatherData {
    pub city: String,
    pub temperature_c: f64,
    pub condition_code: String,
    pub condition_text: String,
    /// `true` de día y `false` de noche en la ciudad (RD-97). Falta si la consulta o el dato guardado no lo traen.
    #[ts(optional)]
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub is_day: Option<bool>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[ts(export, export_to = "index.ts")]
pub struct Headline {
    pub title: String,
    pub source: String,
    pub url: String,
    pub published_at: Instant,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[ts(export, export_to = "index.ts")]
pub struct NewsData {
    pub headlines: Vec<Headline>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[ts(export, export_to = "index.ts")]
#[serde(untagged)]
pub enum WidgetDataPayload {
    WeatherData(WeatherData),
    NewsData(NewsData),
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[ts(export, export_to = "index.ts")]
pub struct WidgetData {
    pub status: WidgetDataStatus,
    pub payload: Option<WidgetDataPayload>,
    pub fetched_at: Option<Instant>,
}

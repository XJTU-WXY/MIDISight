use serde::{Deserialize, Serialize};
use std::fs;
use std::io;
use std::path::PathBuf;

fn default_show_chord_name() -> bool {
    true
}

fn default_chord_font_family() -> String {
    "-apple-system, BlinkMacSystemFont, \"Segoe UI\", \"PingFang SC\", \"Microsoft YaHei\", sans-serif"
        .to_string()
}

fn default_chord_font_size() -> f32 {
    22.0
}

fn default_chord_color() -> String {
    "#262626".to_string()
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct AppConfig {
    pub midi_device: Option<String>,
    pub key_signature: String,
    pub opacity: f32,

    #[serde(default)]
    pub window_x: Option<i32>,
    #[serde(default)]
    pub window_y: Option<i32>,
    #[serde(default)]
    pub window_width: Option<u32>,
    #[serde(default)]
    pub window_height: Option<u32>,

    #[serde(default = "default_show_chord_name")]
    pub show_chord_name: bool,
    #[serde(default = "default_chord_font_family")]
    pub chord_font_family: String,
    #[serde(default = "default_chord_font_size")]
    pub chord_font_size: f32,
    #[serde(default = "default_chord_color")]
    pub chord_color: String,
}

impl Default for AppConfig {
    fn default() -> Self {
        AppConfig {
            midi_device: None,
            key_signature: "C".to_string(),
            opacity: 0.55,
            window_x: None,
            window_y: None,
            window_width: None,
            window_height: None,
            show_chord_name: default_show_chord_name(),
            chord_font_family: default_chord_font_family(),
            chord_font_size: default_chord_font_size(),
            chord_color: default_chord_color(),
        }
    }
}


fn config_path() -> PathBuf {
    std::env::current_exe()
        .ok()
        .and_then(|exe| exe.parent().map(|dir| dir.join("config.json")))
        .unwrap_or_else(|| PathBuf::from("config.json"))
}


pub fn load_config() -> AppConfig {
    let path = config_path();
    match fs::read_to_string(&path) {
        Ok(contents) => serde_json::from_str(&contents).unwrap_or_default(),
        Err(_) => AppConfig::default(),
    }
}

pub fn save_config(config: &AppConfig) -> io::Result<()> {
    let path = config_path();
    let contents = serde_json::to_string_pretty(config)
        .map_err(|e| io::Error::new(io::ErrorKind::InvalidData, e))?;
    fs::write(path, contents)
}

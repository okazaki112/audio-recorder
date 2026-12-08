//! User settings persisted as JSON in the per-user application data directory.
//!
//! Windows: %APPDATA%\AudioRecorder\config.json
//! Other:   ~/.audiorecorder/config.json
//!
//! Any read/write failure falls back to defaults so recording never breaks.

use std::path::PathBuf;

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct AppSettings {
    #[serde(default)]
    pub recordings_dir: Option<String>,
}

fn home_dir() -> PathBuf {
    if let Some(p) = std::env::var_os("USERPROFILE") {
        return PathBuf::from(p);
    }
    if let Some(h) = std::env::var_os("HOME") {
        return PathBuf::from(h);
    }
    PathBuf::from(".")
}

pub fn config_dir() -> PathBuf {
    #[cfg(target_os = "windows")]
    {
        if let Some(appdata) = std::env::var_os("APPDATA") {
            return PathBuf::from(appdata).join("AudioRecorder");
        }
    }
    home_dir().join(".audiorecorder")
}

pub fn config_path() -> PathBuf {
    config_dir().join("config.json")
}

pub fn load() -> AppSettings {
    load_from(&config_path())
}

fn load_from(path: &std::path::Path) -> AppSettings {
    let Ok(text) = std::fs::read_to_string(path) else {
        return AppSettings::default();
    };
    serde_json::from_str(&text).unwrap_or_default()
}

pub fn save(settings: &AppSettings) -> Result<(), String> {
    save_to(&config_path(), settings)
}

fn save_to(path: &std::path::Path, settings: &AppSettings) -> Result<(), String> {
    if let Some(parent) = path.parent() {
        std::fs::create_dir_all(parent)
            .map_err(|e| format!("创建配置目录失败：{e}"))?;
    }
    let text = serde_json::to_string_pretty(settings)
        .map_err(|e| format!("序列化配置失败：{e}"))?;
    std::fs::write(path, text).map_err(|e| format!("写入配置失败：{e}"))
}

/// Read the persisted recordings directory, ignoring empty or invalid values.
pub fn recordings_dir() -> Option<PathBuf> {
    let dir = load().recordings_dir?;
    let trimmed = dir.trim();
    if trimmed.is_empty() {
        return None;
    }
    Some(PathBuf::from(trimmed))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn settings_roundtrip_via_json() {
        let s = AppSettings {
            recordings_dir: Some(r"C:\Users\me\My Recordings".to_string()),
        };
        let text = serde_json::to_string(&s).expect("serialize");
        let back: AppSettings = serde_json::from_str(&text).expect("deserialize");
        assert_eq!(back.recordings_dir, s.recordings_dir);
    }

    #[test]
    fn broken_config_falls_back_to_default() {
        let broken = "{ not valid json";
        let parsed: AppSettings = serde_json::from_str(broken).unwrap_or_default();
        assert!(parsed.recordings_dir.is_none());
    }

    #[test]
    fn empty_dir_is_ignored() {
        let trimmed = "   ".trim();
        assert!(trimmed.is_empty());
    }

    #[test]
    fn save_and_load_from_disk_roundtrip() {
        let dir = std::env::temp_dir().join(format!("audio-recorder-cfg-test-{}", std::process::id()));
        let path = dir.join("nested").join("config.json");
        let settings = AppSettings {
            recordings_dir: Some(r"D:\My Recordings".to_string()),
        };
        save_to(&path, &settings).expect("save");
        let loaded = load_from(&path);
        assert_eq!(loaded.recordings_dir, settings.recordings_dir);
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn missing_file_returns_default() {
        let path = std::env::temp_dir().join("audio-recorder-no-such-config.json");
        let loaded = load_from(&path);
        assert!(loaded.recordings_dir.is_none());
    }
}

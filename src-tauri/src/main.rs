// Prevents an additional console window from appearing on Windows in release builds.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod config;
mod midi;
#[cfg(target_os = "windows")]

use config::AppConfig;
use midi::MidiCommand;
use std::sync::mpsc::Sender;
use std::sync::Mutex;
use tauri::{
    AppHandle, Emitter, Manager, PhysicalPosition, PhysicalSize, Position, Size, State,
    WindowEvent,
};

struct AppState {
    config: Mutex<AppConfig>,
    midi_tx: Mutex<Sender<MidiCommand>>,
}

#[tauri::command]
fn list_midi_devices() -> Vec<String> {
    midi::list_ports()
}

#[tauri::command]
fn get_config(state: State<AppState>) -> AppConfig {
    state.config.lock().unwrap().clone()
}

#[tauri::command]
fn update_config(app: AppHandle, state: State<AppState>, new_config: AppConfig) -> Result<(), String> {
    {
        let mut cfg = state.config.lock().map_err(|e| e.to_string())?;
        *cfg = new_config.clone();
    }

    config::save_config(&new_config).map_err(|e| e.to_string())?;

    {
        let tx = state.midi_tx.lock().map_err(|e| e.to_string())?;
        match new_config.midi_device.clone() {
            Some(device) => {
                let _ = tx.send(MidiCommand::Connect(device, app.clone()));
            }
            None => {
                let _ = tx.send(MidiCommand::Disconnect);
            }
        }
    }

    app.emit("config-updated", new_config).map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn open_settings_window(app: AppHandle) -> Result<(), String> {
    let window = app
        .get_webview_window("settings")
        .ok_or_else(|| "settings window is not available".to_string())?;
    window.show().map_err(|e| e.to_string())?;
    window.set_focus().map_err(|e| e.to_string())?;
    Ok(())
}

fn save_widget_geometry(app: &AppHandle) {
    let Some(window) = app.get_webview_window("widget") else {
        return;
    };
    let Ok(size) = window.inner_size() else {
        return;
    };
    let Ok(position) = window.outer_position() else {
        return;
    };

    let state = app.state::<AppState>();
    let mut cfg = match state.config.lock() {
        Ok(cfg) => cfg.clone(),
        Err(_) => return,
    };

    cfg.window_width = Some(size.width);
    cfg.window_height = Some(size.height);
    cfg.window_x = Some(position.x);
    cfg.window_y = Some(position.y);

    let _ = config::save_config(&cfg);
}

fn main() {
    let initial_config = config::load_config();
    let midi_tx = midi::spawn_midi_thread();
    let state_midi_tx = midi_tx.clone();
    let startup_config = initial_config.clone();

    tauri::Builder::default()
        .manage(AppState {
            config: Mutex::new(initial_config),
            midi_tx: Mutex::new(state_midi_tx),
        })
        .setup(move |app| {
            if let Some(device) = startup_config.midi_device.clone() {
                let _ = midi_tx.send(MidiCommand::Connect(device, app.handle().clone()));
            }

            if let Some(settings_window) = app.get_webview_window("settings") {
                let hideable = settings_window.clone();
                settings_window.on_window_event(move |event| {
                    if let WindowEvent::CloseRequested { api, .. } = event {
                        api.prevent_close();
                        let _ = hideable.hide();
                    }
                });
            }

            if let Some(widget_window) = app.get_webview_window("widget") {
                #[cfg(target_os = "windows")]

                if let (Some(width), Some(height)) =
                    (startup_config.window_width, startup_config.window_height)
                {
                    let _ = widget_window.set_size(Size::Physical(PhysicalSize { width, height }));
                }
                if let (Some(x), Some(y)) = (startup_config.window_x, startup_config.window_y) {
                    let _ = widget_window.set_position(Position::Physical(PhysicalPosition { x, y }));
                }

                let app_for_close = app.handle().clone();
                widget_window.on_window_event(move |event| {
                    if let WindowEvent::CloseRequested { .. } = event {
                        save_widget_geometry(&app_for_close);
                        if let Some(settings_window) = app_for_close.get_webview_window("settings") {
                            let _ = settings_window.destroy();
                        }
                    }
                });
            }

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            list_midi_devices,
            get_config,
            update_config,
            open_settings_window,
        ])
        .run(tauri::generate_context!())
        .expect("error while running the midi staff widget application");
}

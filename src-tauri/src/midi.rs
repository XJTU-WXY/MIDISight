use midir::{Ignore, MidiInput, MidiInputConnection};
use serde::Serialize;
use std::sync::mpsc::{channel, Sender};
use std::thread;
use tauri::{AppHandle, Emitter};

#[derive(Clone, Serialize)]
pub struct NoteOnPayload {
    pub note: u8,
    pub velocity: u8,
}

#[derive(Clone, Serialize)]
pub struct NoteOffPayload {
    pub note: u8,
}

pub enum MidiCommand {
    Connect(String, AppHandle),
    Disconnect,
}

pub fn list_ports() -> Vec<String> {
    let midi_in = match MidiInput::new("midi-staff-widget-list") {
        Ok(m) => m,
        Err(_) => return Vec::new(),
    };

    midi_in
        .ports()
        .iter()
        .filter_map(|port| midi_in.port_name(port).ok())
        .collect()
}

pub fn spawn_midi_thread() -> Sender<MidiCommand> {
    let (tx, rx) = channel::<MidiCommand>();

    thread::spawn(move || {
        let mut connection: Option<MidiInputConnection<()>> = None;

        for command in rx {
            match command {
                MidiCommand::Connect(device_name, app_handle) => {
                    drop(connection.take());
                    connection = try_connect(&device_name, app_handle);
                }
                MidiCommand::Disconnect => {
                    drop(connection.take());
                }
            }
        }

        drop(connection);
    });

    tx
}

fn try_connect(device_name: &str, app_handle: AppHandle) -> Option<MidiInputConnection<()>> {
    let mut midi_in = MidiInput::new("midi-staff-widget-input").ok()?;
    midi_in.ignore(Ignore::None);

    let ports = midi_in.ports();
    let target_port = ports
        .into_iter()
        .find(|port| midi_in.port_name(port).map(|n| n == device_name).unwrap_or(false))?;

    midi_in
        .connect(
            &target_port,
            "midi-staff-widget-read",
            move |_stamp, message, _| handle_message(message, &app_handle),
            (),
        )
        .ok()
}

fn handle_message(message: &[u8], app_handle: &AppHandle) {
    if message.len() < 3 {
        return;
    }

    let status = message[0] & 0xF0;
    let note = message[1];
    let velocity = message[2];

    match status {
        0x90 if velocity > 0 => {
            let _ = app_handle.emit("midi-note-on", NoteOnPayload { note, velocity });
        }
        0x80 | 0x90 => {
            let _ = app_handle.emit("midi-note-off", NoteOffPayload { note });
        }
        _ => {}
    }
}

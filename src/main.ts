import { listen } from "@tauri-apps/api/event";
import { invoke } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { StaffRenderer, type KeySpec } from "./staff-renderer";
import { spellingTableFor } from "./note-spelling";
import { detectChordName } from "./chord-detector";

interface AppConfig {
  midi_device: string | null;
  key_signature: string;
  opacity: number;
  show_chord_name: boolean;
  chord_font_family: string;
  chord_font_size: number;
  chord_color: string;
}

interface NoteOnPayload {
  note: number;
  velocity: number;
}

interface NoteOffPayload {
  note: number;
}

const KEY_SPECS: Record<string, KeySpec> = {
  C: { label: "C major (A minor)", vexKey: "C", accidentals: 0 },
  G: { label: "G major (E minor)", vexKey: "G", accidentals: 1 },
  D: { label: "D major (B minor)", vexKey: "D", accidentals: 2 },
  A: { label: "A major (F♯ minor)", vexKey: "A", accidentals: 3 },
  E: { label: "E major (C♯ minor)", vexKey: "E", accidentals: 4 },
  B: { label: "B major (G♯ minor)", vexKey: "B", accidentals: 5 },
  "F#": { label: "F♯ major (D♯ minor)", vexKey: "F#", accidentals: 6 },
  "C#": { label: "C♯ major (A♯ minor)", vexKey: "C#", accidentals: 7 },
  F: { label: "F major (D minor)", vexKey: "F", accidentals: -1 },
  Bb: { label: "B♭ major (G minor)", vexKey: "Bb", accidentals: -2 },
  Eb: { label: "E♭ major (C minor)", vexKey: "Eb", accidentals: -3 },
  Ab: { label: "A♭ major (F minor)", vexKey: "Ab", accidentals: -4 },
  Db: { label: "D♭ major (B♭ minor)", vexKey: "Db", accidentals: -5 },
  Gb: { label: "G♭ major (E♭ minor)", vexKey: "Gb", accidentals: -6 },
  Cb: { label: "C♭ major (A♭ minor)", vexKey: "Cb", accidentals: -7 },
};

const pressedNotes = new Map<number, number>();
let currentKeySpec: KeySpec = KEY_SPECS.C;

const staffContainer = document.getElementById("staff-container") as HTMLDivElement;
const chordNameEl = document.getElementById("chord-name") as HTMLElement;
const renderer = new StaffRenderer(staffContainer);

function rerender(): void {
  const notes = Array.from(pressedNotes.keys());
  renderer.render(notes, currentKeySpec);
  chordNameEl.textContent = detectChordName(notes, spellingTableFor(currentKeySpec.accidentals));
}

function applyConfig(cfg: AppConfig): void {
  currentKeySpec = KEY_SPECS[cfg.key_signature] ?? KEY_SPECS.C;
  document.documentElement.style.setProperty("--widget-opacity", String(cfg.opacity));

  chordNameEl.style.display = cfg.show_chord_name ? "block" : "none";
  chordNameEl.style.fontFamily = cfg.chord_font_family;
  chordNameEl.style.fontSize = `${cfg.chord_font_size}px`;
  chordNameEl.style.color = cfg.chord_color;

  rerender();
}

async function init(): Promise<void> {
  const cfg = await invoke<AppConfig>("get_config");
  applyConfig(cfg);

  await listen<NoteOnPayload>("midi-note-on", (event) => {
    pressedNotes.set(event.payload.note, event.payload.velocity);
    rerender();
  });

  await listen<NoteOffPayload>("midi-note-off", (event) => {
    pressedNotes.delete(event.payload.note);
    rerender();
  });

  await listen<AppConfig>("config-updated", (event) => {
    applyConfig(event.payload);
  });
}

document.querySelectorAll<HTMLElement>(".icon-btn").forEach((el) => {
  el.addEventListener("mousedown", (e) => e.stopPropagation());
});

document.getElementById("btn-close")?.addEventListener("click", () => {
  void getCurrentWindow().close();
});

document.getElementById("btn-settings")?.addEventListener("click", () => {
  void invoke("open_settings_window");
});

void init();

import { invoke } from "@tauri-apps/api/core";

interface AppConfig {
  midi_device: string | null;
  key_signature: string;
  opacity: number;
  show_chord_name: boolean;
  chord_font_family: string;
  chord_font_size: number;
  chord_color: string;
}

const KEY_OPTIONS: { value: string; label: string }[] = [
  { value: "C", label: "C major (A minor)" },
  { value: "G", label: "G major (E minor)" },
  { value: "D", label: "D major (B minor)" },
  { value: "A", label: "A major (F♯ minor)" },
  { value: "E", label: "E major (C♯ minor)" },
  { value: "B", label: "B major (G♯ minor)" },
  { value: "F#", label: "F♯ major (D♯ minor)" },
  { value: "C#", label: "C♯ major (A♯ minor)" },
  { value: "F", label: "F major (D minor)" },
  { value: "Bb", label: "B♭ major (G minor)" },
  { value: "Eb", label: "E♭ major (C minor)" },
  { value: "Ab", label: "A♭ major (F minor)" },
  { value: "Db", label: "D♭ major (B♭ minor)" },
  { value: "Gb", label: "G♭ major (E♭ minor)" },
  { value: "Cb", label: "C♭ major (A♭ minor)" }
];

const FONT_OPTIONS: { value: string; label: string }[] = [
  {
    value: '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif',
    label: "System Default",
  },
  { value: '"Microsoft YaHei", sans-serif', label: "Microsoft YaHei" },
  { value: '"PingFang SC", sans-serif', label: "PingFang SC" },
  { value: "Georgia, serif", label: "Georgia" },
  { value: '"Times New Roman", serif', label: "Times New Roman" },
  { value: '"Courier New", monospace', label: "Courier New" },
  { value: "Arial, sans-serif", label: "Arial" },
];

const deviceSelect = document.getElementById("midi-device") as HTMLSelectElement;
const keySelect = document.getElementById("key-signature") as HTMLSelectElement;
const opacityInput = document.getElementById("opacity") as HTMLInputElement;
const opacityValueEl = document.getElementById("opacity-value") as HTMLElement;
const refreshBtn = document.getElementById("refresh-btn") as HTMLButtonElement;
const emptyHint = document.getElementById("midi-empty-hint") as HTMLElement;

const chordVisibleInput = document.getElementById("chord-visible") as HTMLInputElement;
const chordFontSelect = document.getElementById("chord-font") as HTMLSelectElement;
const chordSizeInput = document.getElementById("chord-size") as HTMLInputElement;
const chordSizeValueEl = document.getElementById("chord-size-value") as HTMLElement;
const chordColorInput = document.getElementById("chord-color") as HTMLInputElement;

let currentConfig: AppConfig = {
  midi_device: null,
  key_signature: "C",
  opacity: 0.55,
  show_chord_name: true,
  chord_font_family: FONT_OPTIONS[0].value,
  chord_font_size: 17,
  chord_color: "#262626",
};
let saveTimer: number | undefined;

function populateKeySelect(): void {
  keySelect.innerHTML = "";
  for (const opt of KEY_OPTIONS) {
    const el = document.createElement("option");
    el.value = opt.value;
    el.textContent = opt.label;
    keySelect.appendChild(el);
  }
}

function populateFontSelect(): void {
  chordFontSelect.innerHTML = "";
  for (const opt of FONT_OPTIONS) {
    const el = document.createElement("option");
    el.value = opt.value;
    el.textContent = opt.label;
    chordFontSelect.appendChild(el);
  }
}

function updateOpacityLabel(): void {
  const pct = Math.round(parseFloat(opacityInput.value) * 100);
  opacityValueEl.textContent = `${pct}%`;
}

function updateChordSizeLabel(): void {
  chordSizeValueEl.textContent = `${chordSizeInput.value}px`;
}

function selectFontValue(value: string): void {
  const match = FONT_OPTIONS.find((opt) => opt.value === value);
  chordFontSelect.value = match ? match.value : FONT_OPTIONS[0].value;
}

async function refreshDevices(): Promise<void> {
  const devices = await invoke<string[]>("list_midi_devices");
  deviceSelect.innerHTML = "";

  if (devices.length === 0) {
    emptyHint.hidden = false;
    deviceSelect.disabled = true;
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "(No available devices)";
    deviceSelect.appendChild(placeholder);
    return;
  }

  emptyHint.hidden = true;
  deviceSelect.disabled = false;

  const noneOpt = document.createElement("option");
  noneOpt.value = "";
  noneOpt.textContent = "(None)";
  deviceSelect.appendChild(noneOpt);

  for (const name of devices) {
    const el = document.createElement("option");
    el.value = name;
    el.textContent = name;
    deviceSelect.appendChild(el);
  }

  deviceSelect.value = currentConfig.midi_device ?? "";
}

function scheduleSave(): void {
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    void saveConfig();
  }, 150);
}

async function saveConfig(): Promise<void> {
  currentConfig = {
    midi_device: deviceSelect.value === "" ? null : deviceSelect.value,
    key_signature: keySelect.value,
    opacity: parseFloat(opacityInput.value),
    show_chord_name: chordVisibleInput.checked,
    chord_font_family: chordFontSelect.value,
    chord_font_size: parseFloat(chordSizeInput.value),
    chord_color: chordColorInput.value,
  };
  await invoke("update_config", { newConfig: currentConfig });
}

async function init(): Promise<void> {
  populateKeySelect();
  populateFontSelect();
  currentConfig = await invoke<AppConfig>("get_config");

  keySelect.value = currentConfig.key_signature;
  opacityInput.value = String(currentConfig.opacity);
  updateOpacityLabel();

  chordVisibleInput.checked = currentConfig.show_chord_name;
  selectFontValue(currentConfig.chord_font_family);
  chordSizeInput.value = String(currentConfig.chord_font_size);
  updateChordSizeLabel();
  chordColorInput.value = currentConfig.chord_color;

  await refreshDevices();

  deviceSelect.addEventListener("change", scheduleSave);
  keySelect.addEventListener("change", scheduleSave);
  opacityInput.addEventListener("input", () => {
    updateOpacityLabel();
    scheduleSave();
  });
  refreshBtn.addEventListener("click", () => {
    void refreshDevices();
  });

  chordVisibleInput.addEventListener("change", scheduleSave);
  chordFontSelect.addEventListener("change", scheduleSave);
  chordSizeInput.addEventListener("input", () => {
    updateChordSizeLabel();
    scheduleSave();
  });
  chordColorInput.addEventListener("input", scheduleSave);
}

void init();
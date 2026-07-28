<div class="title" align=center>
    <img src="./doc/logo.png" width=450>
    <br>
    <p>
        <img src="https://img.shields.io/badge/license-%20%20GNU%20GPLv3%20-orange?style=plastic">
        <img src="https://img.shields.io/badge/Rust-%23000000.svg?e&logo=rust&logoColor=white">
    	  <img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=fff">
        <img src="https://img.shields.io/badge/Tauri-24C8D8?logo=tauri&logoColor=fff">
        <img src="https://img.shields.io/github/stars/XJTU-WXY/MIDISight?style=social">
    </p>
    [EN | <a href="./README_CN.md">简体中文</a>]
</div>


## 🚩 Introduction

A desktop widget built with Rust and Tauri that provides real-time MIDI input staff notation visualization and chord detection. It displays notes played from MIDI input devices (such as MIDI keyboards and digital pianos) on a standard grand staff in real time, along with real-time chord name detection and display, and supports changing key signature. It can be used as a demonstration tool for learning or teaching keyboard instruments.

## 💻 Demo

![](./doc/screenshot.png)

## 🔑 Usage

1. Use a MIDI routing solution (such as **loopMIDI** + **MIDI-OX**) to route your MIDI input simultaneously to two virtual MIDI ports.
2. In your DAW (or standalone software instrument), and in this application, configure the MIDI input device to use different virtual MIDI ports.
3. Select the desired key signature to update the staff accidentals, then play your MIDI input device.

## 📦 Build

```bash
# Install dependencies
npm install

# Run in development mode
npm run tauri dev

# Build the release version
npm run tauri build
```

## ⚖ License

This project is open-sourced under the [GNU General Public License v3.0](https://www.gnu.org/licenses/gpl-3.0.html).

*Open source leads the world to a brighter future!*
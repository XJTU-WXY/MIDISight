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
    [<a href="./README.md">EN</a> | 简体中文]
</div>

## 🚩 简介
一个基于 Rust + Tauri 开发的 MIDI 输入谱表可视化与和弦检测桌面挂件，将 MIDI 输入（如 MIDI 键盘、电钢琴等）的按键实时展示于标准大谱表中，配以实时和弦名判断与显示，支持调号更改。可作为学习或教学演示键盘类乐器的辅助工具。
## 💻 演示
![](./doc/screenshot.png)
## 🔑 使用方法
1. 使用一个 MIDI 路由方案（如 loopMIDI + MIDI-OX）将 MIDI 输入同时路由到两个虚拟端口。
2. 在 DAW （或独立软音源程序）和本程序中分别设置 MIDI 输入设备为不同的虚拟端口。
3. 选择调号，以改变谱表升降号，然后使用 MIDI 输入设备弹奏。

## 📦 构建 

```bash
# 安装依赖
npm install
# 开发模式运行
npm run tauri dev
# 编译Release版
npm run tauri build
```
## ⚖ 开源协议
本项目基于 [GNU General Public License v3.0](https://www.gnu.org/licenses/gpl-3.0.html) 开源。
  
*Open source leads the world to a brighter future!*
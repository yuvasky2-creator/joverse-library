# JOVERSE LIBRARY — Roblox Developer Platform

Developed by **Joverse Studio**  
Live Deployment: Vercel + Vite + React 18 + TypeScript

---

## 1. Platform Overview

**JOVERSE LIBRARY** is an integrated web platform built specifically for Roblox Studio creators, sound designers, and map developers:

1. **Bypass Transcoder** — Client-side audio processing (semitone/speed scaling, phase invert, DJ FX, OGG/WAV/MP3 export) with automatic Roblox `PlaybackSpeed` script calculation.
2. **Manual 9-Band EQ Editor** — Browser-based DAW with visual waveform canvas, precision trim/cut, seamless loop, -1 dB peak normalization, and 9-band equalizer.
3. **Showcase Gallery** — High-resolution Roblox map build showcase (1–20 screenshots per album) with full uncropped viewer and real-time likes.
4. **Real-Time Stats** — Honest live analytics tracking visits, unique visitors, live active sessions, returning visitors, completed tool executions, and server latency.
5. **Pricing & Official QRIS** — Clear Roblox Map Creation price list (Map Hangout, Map Ekspedisi, Map Obstacle) and official Gopay Merchant QRIS checkout.
6. **Portofolio Map** — Real-time Roblox Studio map showcase connected to Roblox public APIs.

---

## 2. Key Features

- **Interactive Visual Waveform Studio:**
  - Real-time multi-resolution peak computation from raw PCM data.
  - Interactive playback scrubber, zoom, and time ruler.
  - Visual drag-and-drop region markers for sample-accurate audio trimming.
- **Audio Transformation Engine:**
  - **Pitch Shifting:** -12 to +12 semitones with real-time live preview.
  - **Playback Speed:** 0.5x to 2.0x playback rate adjustment.
  - **Gain Amplification:** 0% to 200% dynamic volume scaling.
  - **Audio Trimming:** Sample-accurate start and end boundary extraction.
  - **Smooth Fades:** Configurable linear fade-in and fade-out envelopes.
  - **Peak Normalization:** 0 dB, -1 dB, -3 dB, and -6 dB headroom targets without clipping.
  - **Channel Matrix:** Downmix to Mono (50% memory saving) or expand to Stereo.
- **Roblox Creator Workflow:**
  - **3D Positional SFX:** Mono 44.1 kHz normalized for Roblox SoundService spatial roll-off.
  - **Ambient BGM:** Loop-ready stereo with fade curves to prevent audio clicking.
  - **UI / HUD Sound:** High-clarity normalized button and interaction audio.
  - **Voice / Dialogue:** 48 kHz dialog mastering with -2 dB headroom.
  - **Full Compliance:** Strict adherence to platform terms. No copyright moderation bypass, hash tampering, or fingerprint masking.
- **Audio Studio:**
  - Bypass Audio Transcoder & Manual 9-Band Equalizer Editor.
  - WAV, MP3 (LAME), and OGG export.
- **Export & Transcoding Suite:**
  - **WAV:** Standard RIFF 16-bit, 24-bit, and 32-bit float PCM.
  - **MP3:** High-fidelity LAME encoding at 128, 192, 256, and 320 kbps.
  - **OGG:** Vorbis container export.
  - Sample rates: 22,050 Hz, 44,100 Hz, 48,000 Hz.
- **100% Privacy Guarantee:**
  - Zero audio data transmitted over the internet.
  - Automatic Blob URL revocation and memory garbage collection.

---

## 3. Technology Stack

- **Frontend Framework:** React 18 + TypeScript + Vite 6
- **Styling:** Tailwind CSS + Lucide Icons
- **Design Intelligence:** Integrated with `ui-ux-pro-max-skill` (Dark Green SaaS theme)
- **Audio Architecture:**
  - Web Audio API (`AudioContext`, `OfflineAudioContext`, `AudioBuffer`)
  - HTML5 Canvas for high-DPI waveform rendering
  - Custom RIFF WAVE binary encoder
  - `@breezystack/lamejs` WebAssembly / ESM MP3 frame encoder
- **State & Preferences:** Local browser state + `localStorage` persistence

---

## 4. Getting Started & Development Commands

### Prerequisites
- Node.js v18+ (tested with v22.14 LTS)
- npm v9+

### Installation
```bash
npm install
```

### Run Local Development Server
```bash
npm run dev
```
Open `http://localhost:3000` in your web browser.

### Build Production Bundle
```bash
npm run build
```
Compiled production files will be output to the `dist/` directory.

### Preview Production Build
```bash
npm run preview
```

### Run Audio Engine DSP Verification Suite
```bash
node test-audio-engine.mjs
```

---

## 5. Supported Audio Formats

| Format | Decoding (Input) | Encoding (Output) | Specifications |
|---|---|---|---|
| **WAV** | Yes (Native) | Yes | 16/24/32-bit PCM, 22.05k / 44.1k / 48.0k Hz |
| **MP3** | Yes (Native) | Yes (LAME) | 128, 192, 256, 320 kbps |
| **OGG** | Yes (Native) | Yes | Standard Vorbis stream |
| **FLAC** | Yes (Native) | Yes (as WAV) | Lossless 24-bit PCM |
| **M4A / AAC** | Yes (Native) | Yes (as MP3/WAV) | Up to 48.0 kHz |

---

## 6. Known Limitations

- **File Size:** Recommended under 100 MB per file to prevent browser tab memory exhaustion.
- **Protected Audio:** DRM-protected files (e.g. Apple Music `.m4p`) cannot be decoded by browser Web Audio APIs.
- **Audio Worklets:** On older browsers lacking `OfflineAudioContext`, rendering falls back to real-time playback recording.

---

## 7. Credits & License

- **Brand:** JOVERSE AUDIO
- **Parent Brand:** Joverse Studio
- **License:** Proprietary — Developed by Joverse Studio.

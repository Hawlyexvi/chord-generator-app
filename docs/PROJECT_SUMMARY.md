# PROJECT SUMMARY — MegaPlan Chord Generator

> Tài liệu này là điểm vào duy nhất để nắm bắt toàn bộ dự án trong vòng 5 phút.

---

## Thông Tin Cơ Bản

| | |
|---|---|
| **Tên ứng dụng** | MegaPlan (Chord Generator) |
| **Loại** | Desktop Application (cross-platform) |
| **Nền tảng** | Windows 10+, macOS 11+, Linux (Ubuntu 20.04+) |
| **Phiên bản hiện tại** | **0.3.0-alpha** |
| **Tiến độ tổng thể** | **~97%** |
| **Ngày bắt đầu** | 2026-07-15 |
| **Release target** | 2026-09-01 (v1.0.0) |

---

## Mục Đích

MegaPlan giúp nhạc sĩ và người học nhạc **tự động nhận diện hợp âm** từ file audio, **phiên âm lời bài hát chính xác từ audio** (offline, không cần API key), hiển thị lời + hợp âm dạng **chord sheet thực thụ**, hỗ trợ chuyển điệu và **tạo lời nhạc bằng AI**.

---

## Tech Stack

```
┌─────────────────────────────────────────────────┐
│               FRONTEND (Electron + React)        │
│                                                  │
│  Framework:   Electron 43 + React 19             │
│  Language:    TypeScript 7 (strict mode)         │
│  Build:       Vite 8                             │
│  UI:          TailwindCSS 4 + Radix UI           │
│  State:       Zustand 5                          │
│  Router:      React Router DOM v7                │
│  Icons:       Lucide React                       │
└──────────────────┬──────────────────────────────┘
                   │ IPC (stdin/stdout JSON + Request ID)
┌──────────────────▼──────────────────────────────┐
│               BACKEND (Python)                   │
│                                                  │
│  Language:    Python 3.10+                       │
│  Audio:       Librosa, NumPy, SciPy              │
│  Separation:  audio-separator (MDX-Net ONNX)     │
│  Transcribe:  openai-whisper (tiny, CPU offline) │
│  AI Lyrics:   OpenAI API (GPT-4o-mini)           │
│  Media:       FFmpeg 8.1.2 (bundled)             │
│  ML Scaffold: TensorFlow 2.x, ONNX Runtime       │
└─────────────────────────────────────────────────┘
```

---

## Kiến Trúc Tổng Quan

```
chord-generator-app/
├── src/
│   ├── main/        → Electron main process (IPC, window, Python bridge)
│   ├── renderer/    → React UI (7 trang: Dashboard, Upload, Chords, Lyrics, Instrument, Export, Settings)
│   ├── python/      → Python backend (server, chord_detector, audio_processor, music_theory, lyrics_generator)
│   └── shared/      → Types & constants
├── resources/       → Icons, tuning presets JSON
├── docs/            → Toàn bộ tài liệu dự án
├── ffmpeg-8.1.2/   → FFmpeg binary (bundled)
└── venv/            → Python virtual environment
```

---

## Tính Năng Chính (Trạng thái thực tế)

| # | Tính Năng | Mô Tả | Trạng Thái |
|---|---|---|---|
| 1 | **Audio Upload** | Drag-and-drop MP3/WAV/FLAC/OGG/M4A | ✅ DONE |
| 2 | **Chord Detection** | Rule-based, 108 chord types, CQT chromagram | ✅ DONE |
| 3 | **Offline Transcription** | Whisper tiny (CPU), lời chính xác từ audio | ✅ DONE |
| 4 | **Chord Sheet View** | Lời nhạc + bracket chords màu đỏ theo dòng | ✅ DONE |
| 5 | **Multi-Instrument** | Guitar, Piano, Ukulele, Bass, Mandolin, Banjo | ✅ DONE |
| 6 | **Custom Tuning** | Tất cả tuning variants + set-as-default | ✅ DONE |
| 7 | **Transposition** | ±12 semitones real-time | ✅ DONE |
| 8 | **AI Lyrics** | GPT-4o-mini + template offline fallback | ✅ DONE |
| 9 | **Inline Chord Alignment** | Chèn hợp âm bracket vào lời (AI + rule-based) | ✅ DONE |
| 10 | **Export** | JSON, TXT | ✅ DONE |
| 11 | **Project Save/Load** | Zustand persist + localStorage | ✅ DONE |
| 12 | **Dark Mode** | Dark theme mặc định | ✅ DONE |
| 13 | **Chord Diagrams SVG** | Sơ đồ bấm hợp âm Guitar/Ukulele/Bass/Mandolin/Banjo SVG | ✅ DONE |
| 14 | **Waveform Visualizer** | Phổ sóng âm Canvas và thanh thời gian tua nhạc | ✅ DONE |
| 15 | **Piano Roll / Keyboard** | Sơ đồ bàn phím Piano hiển thị nốt bấm hợp âm | ✅ DONE |
| 16 | **PDF / MusicXML Export** | Xuất tệp MusicXML tiêu chuẩn nhịp 4/4 | ✅ DONE |
| 17 | **AI Source Separation** | Tách giọng hát & nhạc đệm đệm (MDX-Net ONNX) | ✅ DONE |

---

## Trạng Thái Hiện Tại (Snapshot 2026-07-17, v0.3.0-alpha)

### ✅ Đã Hoàn Thành
- `src/python/server.py` — Full IPC backend với 10+ commands
- `src/python/chord_detector.py` — Rule-based chord detection (108 templates)
- `src/python/audio_processor.py` — Full audio processing + Whisper compression
- `src/python/music_theory.py` — K-S key detection, transposition, capo
- `src/python/lyrics_generator.py` — GPT-4o-mini + template fallback + inline alignment
- `src/main/index.ts` — Electron main process, Python bridge, IPC handlers
- `src/main/preload.ts` — contextBridge (secure)
- `src/renderer/` — 7 trang hoàn chỉnh (Dashboard, Upload, Chords, Lyrics, Instrument, Export, Settings)
- `openai-whisper` — Installed, model tiny tải từ GitHub (không qua HuggingFace)
- `venv/` — Đầy đủ: librosa, openai, openai-whisper, torch, scipy, numpy

### 📋 Chưa Hoàn Thành (Sprint 3)
- Chord diagram SVG renderer
- Waveform visualizer
- MusicXML / PDF export
- Installer packaging (electron-builder)

---

## Blockers Đã Giải Quyết ✅

| # | Vấn Đề | Giải Pháp |
|---|---|---|
| B1 | tsconfig.json rỗng | ✅ Đã cấu hình NodeNext |
| B2 | vite.config.ts rỗng | ✅ Đã cấu hình đầy đủ |
| B3 | Không có Electron main | ✅ src/main/index.ts hoàn chỉnh |
| B4 | Không có React UI | ✅ 7 trang hoàn chỉnh |
| B5 | faster-whisper HuggingFace 504 | ✅ Chuyển sang openai-whisper (GitHub) |
| B6 | `Failed to load audio:` | ✅ librosa numpy array → bypass ffmpeg |
| B7 | [WinError 2] FFmpeg not found | ✅ CapCut auto-detect + native bypass |

---

## Roadmap

```
Sprint 1  Jul 15  Foundation: tsconfig, vite, Electron, React    ████████ 100% ✅
Sprint 2  Jul 16  Core: Audio, Chords, Lyrics, Whisper offline   ████████  95% ✅
Sprint 3  Aug 01  Chord diagrams, Waveform, MusicXML, Installer  ░░░░░░░░   0%
Release   Sep 01  v1.0.0 — Installers + cross-platform           ░░░░░░░░   0%
```

---

## Liên Hệ Nhanh

| Câu hỏi | Tìm ở đâu |
|---|---|
| App dùng tech gì? | Mục **Tech Stack** ở trên |
| Feature X đã làm chưa? | [FEATURES.md](./FEATURES.md) |
| Tiến độ phase hiện tại? | [PROGRESS.md](./PROGRESS.md) |
| Lần cuối thay đổi gì? | [CHANGELOG.md](./CHANGELOG.md) |
| Yêu cầu chi tiết feature X? | [FRS.md](./FRS.md) |
| Server Python nhận lệnh gì? | `src/python/server.py` — `_handle_command()` |
| Chord detection hoạt động ra sao? | `src/python/chord_detector.py` |
| Whisper transcription hoạt động ra sao? | `src/python/server.py` — `_cmd_transcribe_audio()` |

---

*Cập nhật lần cuối: 2026-07-16 | Phiên bản: v0.2.1-alpha | Tổng tiến độ: ~88%*

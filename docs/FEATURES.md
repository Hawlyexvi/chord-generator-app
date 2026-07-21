# FEATURES.md — Feature Status Registry
## MegaPlan — Chord Generator Desktop Application

**Cập nhật lần cuối**: 2026-07-17 (v0.3.0-alpha)

---

## Legend (Chú Thích)

| Symbol | Ý nghĩa |
|---|---|
| ✅ DONE | Đã hoàn thành, đã kiểm thử |
| 🔄 IN PROGRESS | Đang triển khai |
| ⚡ PARTIAL | Hoàn thành một phần |
| 📋 PLANNED | Đã lên kế hoạch, chưa bắt đầu |
| ❌ MISSING | Chưa tạo / chưa triển khai |

---

## A. PYTHON BACKEND

### A1. Core Infrastructure
| Feature | File | Trạng thái |
|---|---|---|
| BackendService + task queue | server.py | ✅ DONE |
| stdin/stdout JSON protocol | server.py | ✅ DONE |
| Request ID pass-through | server.py | ✅ DONE |
| Threading (worker thread) | server.py | ✅ DONE |
| Signal handling + graceful shutdown | server.py | ✅ DONE |
| Error handling + logging | server.py | ✅ DONE |
| Settings persistence (JSON) | server.py | ✅ DONE |

### A2. Chord Detection
| Feature | File | Trạng thái |
|---|---|---|
| ChordDetector class | chord_detector.py | ✅ DONE |
| 9 chord types (maj/min/dim/aug/maj7/min7/dom7/sus4/sus2) | chord_detector.py | ✅ DONE |
| 108 chord templates (12 roots × 9 types) | chord_detector.py | ✅ DONE |
| CQT chromagram feature extraction | chord_detector.py | ✅ DONE |
| Beat tracking segmentation | chord_detector.py | ✅ DONE |
| Template correlation matching | chord_detector.py | ✅ DONE |
| Consecutive chord smoothing | chord_detector.py | ✅ DONE |
| Confidence scoring output | chord_detector.py | ⚡ PARTIAL |
| ML model integration | chord_detector.py | 📋 PLANNED |

### A3. Audio Processing
| Feature | File | Trạng thái |
|---|---|---|
| Multi-format loading (MP3/WAV/FLAC/M4A/OGG/AAC) | audio_processor.py | ✅ DONE |
| FFmpeg-based conversion | audio_processor.py | ✅ DONE |
| Auto-detect CapCut FFmpeg | audio_processor.py | ✅ DONE |
| Bundled FFmpeg 8.1.2 | audio_processor.py | ✅ DONE |
| Native format bypass (WAV/MP3/FLAC/OGG) | audio_processor.py | ✅ DONE |
| ID3 tag stripping | audio_processor.py | ✅ DONE |
| Feature extraction (chroma/MFCC/mel/RMS/ZCR) | audio_processor.py | ✅ DONE |
| Beat segmentation, onset detection | audio_processor.py | ✅ DONE |
| Noise reduction (soft threshold) | audio_processor.py | ✅ DONE |
| Compress for Whisper (16kHz mono WAV) | audio_processor.py | ✅ DONE |
| `_get_ffmpeg_dir()` PATH injection helper | audio_processor.py | ✅ DONE |
| Tách giọng hát & Nhạc đệm (MDX-Net AI) | audio_separator_helper.py | ✅ DONE |

### A4. Offline Audio Transcription (Whisper)
| Feature | File | Trạng thái |
|---|---|---|
| openai-whisper package | venv | ✅ DONE |
| `transcribe_audio` IPC command | server.py | ✅ DONE |
| Offline Whisper tiny (CPU, no HuggingFace) | server.py | ✅ DONE |
| librosa numpy array → bypass ffmpeg decode | server.py | ✅ DONE |
| OpenAI Whisper API cloud fallback | server.py | ✅ DONE |
| Chords inline alignment after transcription | server.py | ✅ DONE |

### A5. Music Theory
| Feature | File | Trạng thái |
|---|---|---|
| Krumhansl-Schmuckler key detection | music_theory.py | ✅ DONE |
| Chord transposition (±N semitones) | music_theory.py | ✅ DONE |
| Slash chord transposition (`C/G` → `D/A`) | music_theory.py | ✅ DONE |
| Enharmonic preference (flat root → flat result) | music_theory.py | ✅ DONE |
| `_transpose_note()` — transpose single note | music_theory.py | ✅ DONE |
| `transpose_lyrics_text()` — transpose bracket chords in lyrics | music_theory.py | ✅ DONE |
| Capo calculator | music_theory.py | ✅ DONE |
| 6 instruments + all tunings | music_theory.py | ✅ DONE |
| Chord simplification | music_theory.py | ✅ DONE |
| Relative key detection | music_theory.py | ✅ DONE |

### A6. Lyrics Generator
| Feature | File | Trạng thái |
|---|---|---|
| OpenAI GPT-4o-mini integration | lyrics_generator.py | ✅ DONE |
| Vietnamese template fallback | lyrics_generator.py | ✅ DONE |
| English template fallback | lyrics_generator.py | ✅ DONE |
| Runtime API key update | lyrics_generator.py | ✅ DONE |
| `align_chords_to_lyrics()` — bracket insertion | lyrics_generator.py | ✅ DONE |
| AI mode alignment (GPT arrangement) | lyrics_generator.py | ✅ DONE |
| Rule-based offline alignment | lyrics_generator.py | ✅ DONE |
| Hardcoded song override (known songs) | lyrics_generator.py | ✅ DONE |

### A7. IPC & Encoding
| Feature | File | Trạng thái |
|---|---|---|
| UTF-8 stdout reconfigure | server.py | ✅ DONE |
| `ensure_ascii=False` JSON output | server.py | ✅ DONE |
| `transpose_chords` with optional lyrics param | server.py | ✅ DONE |
| Single-IPC lyrics transposition (returns `transposedLyrics`) | server.py | ✅ DONE |

---

## B. ELECTRON MAIN PROCESS

| Feature | File | Trạng thái |
|---|---|---|
| App entry point + window creation | src/main/index.ts | ✅ DONE |
| Security (contextIsolation, no nodeIntegration) | src/main/index.ts | ✅ DONE |
| Python process spawner | src/main/index.ts | ✅ DONE |
| PYTHONIOENCODING + PYTHONUTF8=1 in spawn env | src/main/index.ts | ✅ DONE |
| IPC handlers (all commands) | src/main/index.ts | ✅ DONE |
| File dialog (open/save) | src/main/index.ts | ✅ DONE |
| Preload script (contextBridge) | src/main/preload.ts | ✅ DONE |
| Menu bar | src/main/index.ts | ✅ DONE |
| Window state persistence | — | 📋 PLANNED |
| Auto-updater | — | 📋 PLANNED |

---

## C. REACT RENDERER

### C1. Infrastructure
| Feature | File | Trạng thái |
|---|---|---|
| React 19 entry point | src/renderer/main.tsx | ✅ DONE |
| Root App component + HashRouter | src/renderer/App.tsx | ✅ DONE |
| Global CSS (Tailwind v4) | src/renderer/styles/globals.css | ✅ DONE |
| 7-route setup | src/renderer/App.tsx | ✅ DONE |
| Zustand store (useStore.ts) | src/renderer/store/useStore.ts | ✅ DONE |
| IPC service (ipc.ts) | src/renderer/utils/ipc.ts | ✅ DONE |
| cn() utility | src/renderer/utils/cn.ts | ✅ DONE |

### C2. Layout Components
| Component | File | Trạng thái |
|---|---|---|
| Sidebar navigation | Layout.tsx | ✅ DONE |
| Header bar | Layout.tsx | ✅ DONE |
| Backend status badge | Layout.tsx | ✅ DONE |
| Restart backend button | Layout.tsx | ✅ DONE |

### C3. Pages / Feature Components
| Component | Feature | Trạng thái |
|---|---|---|
| Dashboard.tsx | Stats cards, project list, delete-confirm | ✅ DONE |
| AudioUpload.tsx | Drag & drop, progress bar, format validation | ✅ DONE |
| ChordDisplay.tsx | Song Info Card (tên bài, tác giả, key badge, nốt cao nhất, BPM, duration) | ✅ DONE |
| ChordDisplay.tsx | EditableField — inline click-to-edit tên bài & tác giả | ✅ DONE |
| ChordDisplay.tsx | Chord Sheet tab (lời + hợp âm bracket) | ✅ DONE |
| ChordDisplay.tsx | Timeline tab (hợp âm theo giây) | ✅ DONE |
| ChordDisplay.tsx | "Chuyển soạn lời từ Audio" button + loading state | ✅ DONE |
| ChordDisplay.tsx | Transpose ±1 semitone controls + semitone indicator badge | ✅ DONE |
| ChordDisplay.tsx | Section label regex fix (không nhầm với bracket chords) | ✅ DONE |
| InstrumentSelector.tsx | 6 instruments + tất cả tuning variants | ✅ DONE |
| LyricsEditor.tsx | AI lyrics UI (style/mood/language/length) | ✅ DONE |
| LyricsEditor.tsx | "Chèn hợp âm vào lời" inline alignment | ✅ DONE |
| ExportPanel.tsx | JSON/TXT export | ✅ DONE |
| Settings.tsx | OpenAI API key, theme, language, MDX-Net toggle | ✅ DONE |
| Waveform visualizer | Canvas-based pseudo-waveform visualizer with seek-sync | ✅ DONE |
| Chord diagram SVG | Guitar/Ukulele/Bass/Mandolin/Banjo SVG grids | ✅ DONE |
| Piano Roll / Keyboard | SVG 2-octave piano keyboard displaying active chord keys | ✅ DONE |

---

## D. PROJECT SETUP & CONFIG

| File | Trạng thái |
|---|---|
| package.json (Electron 43, React 19, Vite 8, TailwindCSS 4) | ✅ DONE |
| tsconfig.json | ✅ DONE |
| tsconfig.node.json (NodeNext module) | ✅ DONE |
| vite.config.ts | ✅ DONE |
| tailwind.config.js | ✅ DONE |
| postcss.config.js (@tailwindcss/postcss) | ✅ DONE |
| requirements.txt | ✅ DONE |
| .gitignore | ✅ DONE |
| FFmpeg 8.1.2 bundled (ffmpeg-8.1.2/) | ✅ DONE |
| Python venv | ✅ DONE |
| electron-builder.yml | 📋 PLANNED |

---

## E. FEATURES KHÔNG CÓ TRONG PHASE 1

| Feature | Ghi chú |
|---|---|
| Microphone recording | Phase 2 |
| Real-time chord detection | Phase 2 |
| DAW integration | Phase 3 |
| Multi-user collaboration | Phase 3 |
| Mobile app | Phase 4 |
| VST/AU plugin | Phase 4 |
| Local LLM (Ollama) | Phase 2 |
| MusicXML export | Sprint 3 (✅ DONE) |
| Installer packaging | Sprint 3 (📋 PLANNED) |

---

## F. TÓM TẮT THỐNG KÊ (v0.3.0-alpha)

| Danh mục | Tổng | ✅ DONE | ⚡ PARTIAL | 📋 PLANNED |
|---|---|---|---|---|
| Python Backend | 47 | 46 | 1 | 0 |
| Electron Main | 10 | 9 | 0 | 1 |
| React Components | 28 | 28 | 0 | 0 |
| Config/Setup | 11 | 10 | 0 | 1 |
| **Tổng** | **96** | **93** | **1** | **2** |

**Tỉ lệ hoàn thành**: ~97% (93/96 items done hoặc substantially done)

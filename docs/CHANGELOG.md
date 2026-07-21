# CHANGELOG.md — Nhật Ký Thay Đổi
## MegaPlan — Chord Generator Desktop Application

Tất cả các thay đổi đáng chú ý sẽ được ghi lại ở đây.

Định dạng dựa trên [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

---

## [0.3.0-alpha] — 2026-07-17 (Sprint 3 — Sơ đồ hợp âm & Tách nguồn nhạc AI)

### Added — Sơ đồ hợp âm SVG đa nhạc cụ
- **`src/renderer/utils/chordVoicings.ts`** — Cơ sở dữ liệu thế bấm dây cho Guitar, Ukulele, Bass, Mandolin, Banjo và cấu tạo nốt piano keys.
- **`src/renderer/components/ChordDiagram.tsx`** — Component vẽ trực tiếp sơ đồ bấm phím dây hoặc bàn phím piano bằng SVG sắc nét.
- **`src/renderer/components/ChordDiagramsList.tsx`** — Danh sách hiển thị sơ đồ các hợp âm xuất hiện kèm tab chuyển đổi nhanh giữa các nhạc cụ.

### Added — Tách giọng hát & Nhạc đệm bằng AI (MDX-Net)
- **`src/python/audio_separator_helper.py`** — Trình chạy mô hình deep learning MDX-Net ONNX (`UVR-MDX-NET-Inst_HQ_3.onnx`) bóc tách âm thanh thành track Vocals & Instruments.
- **`src/renderer/components/Settings.tsx`** — Thêm công tắc cấu hình bật/tắt bóc tách nguồn nhạc MDX-Net.
- **`src/renderer/components/ChordDisplay.tsx`** — Tích hợp bộ điều khiển phát nhạc Multi-Track phát riêng biệt Cả bài / Giọng ca / Nhạc đệm đồng bộ playhead và chuyển luồng liền mạch (seamless track swapping).
- **`src/python/server.py`** — Chạy nhận diện hợp âm trên file nhạc đệm sạch, chạy chuyển soạn lời (Whisper) trên file giọng ca sĩ sạch, trả về đường dẫn bóc tách qua IPC.

### Added — Xuất bản MusicXML & Capo Đề xuất
- **`src/renderer/utils/musicxml.ts`** — Định dạng tiến trình hợp âm và đo nhịp 4/4 sang chuẩn XML nhạc lý.
- **`src/renderer/components/ExportPanel.tsx`** — Kích hoạt nút xuất bản file MusicXML.
- **`src/renderer/components/ChordDisplay.tsx`** — Hiển thị nhãn đề xuất Capo thông minh khi nâng điệu (+N semitones).

### Fixed — Lỗi Electron & Windows venv
- **`src/main/index.ts`** — Khắc phục lỗi chặn tệp cục bộ bằng cách đăng ký `media://` custom protocol handler.
- **`src/python/audio_separator_helper.py`** — Sử dụng cài đặt `audio-separator --no-deps` tránh lỗi Cython build `diffq-fixed` trên Windows, đồng thời mượn FFmpeg từ CapCut để cung cấp DLLs cho ONNX Runtime.

---

## [0.2.2-alpha] — 2026-07-17 (Sprint 2 — UI Polish & Engine Upgrade)

### Added — Song Info Card (ChordDisplay header)
- **`src/renderer/components/ChordDisplay.tsx`** — Thêm Song Info Card thay thế header tối giản:
  - **Tên bài hát** — Hiển thị tên file import, có thể chỉnh sửa inline bằng cách click (EditableField)
  - **Tác giả** — Trường mới, nhập tên tác giả/composer, lưu vào project state
  - **Key badge** — Hiển thị tông bản nhạc dạng `Cm minor` (indigo) hoặc `A major` (amber) với màu sắc phân biệt
  - **Nốt cao nhất** — Tự động tính từ danh sách hợp âm unique, hiển thị badge màu hồng đỏ
  - **BPM** — Tempo phát hiện từ audio
  - **Duration** — Thời lượng format `M:SS`
  - **Chord count** — Số lượng hợp âm unique
  - **Semitone indicator** — Badge xuất hiện khi đã chuyển điệu (ví dụ: `+2 semitone`)
- **`src/renderer/store/useStore.ts`** — Thêm field `artist: string` vào `Project` interface và `createProject` defaults

### Added — EditableField component
- **`src/renderer/components/ChordDisplay.tsx`** — Component `EditableField` nhúng inline:
  - Click vào text → chuyển thành input field
  - Enter / nút ✓ → lưu giá trị mới
  - Escape / nút ✗ → hủy chỉnh sửa
  - Hiển thị icon bút chì khi hover
  - Lưu ngay vào Zustand store, persist qua localStorage

### Improved — Chord Transposition Engine (music_theory.py)
- **`src/python/music_theory.py`** — Nâng cấp toàn diện engine transpose theo thuật toán Chords-Transposer:
  - **Slash chord support**: `C/G +2 → D/A`, `Am/E → Bm/F#` (transpose cả root lẫn bass note)
  - **Enharmonic preservation**: Root dùng flat (`Bb`, `Ab`) → kết quả ưu tiên flat
  - **Method mới `_transpose_note()`**: tách riêng logic transpose note đơn lẻ, dùng lại được
  - **Method mới `transpose_lyrics_text()`**: transpose toàn bộ bracket chords `[X]` trong chuỗi lyrics
  - Fix `IndexError` trong `_parse_chord()` khi chord chỉ có 1 ký tự

### Improved — IPC Transposition (single round-trip)
- **`src/python/server.py`** — `_cmd_transpose_chords` nhận thêm optional `lyrics` param, trả về `transposedLyrics`
- **`src/renderer/utils/ipc.ts`** — `transposeChords()` nhận optional `lyrics?: string`, trả về `transposedLyrics?: string`
- **`src/renderer/store/useStore.ts`** — `transposeChords` action giảm từ 2 IPC round-trips xuống còn 1: Python transpose cả chord list lẫn lyrics text cùng lúc

### Fixed — UTF-8 Encoding (Windows Mojibake)
- **`src/main/index.ts`** — Thêm `PYTHONIOENCODING=utf-8` và `PYTHONUTF8=1` vào môi trường spawn Python — fix vĩnh viễn mojibake trên Windows
- **`src/python/server.py`** — Thêm `sys.stdout/stdin/stderr.reconfigure(encoding='utf-8')` ngay sau import
- **`src/python/server.py`** — Đổi `json.dumps(response)` → `json.dumps(response, ensure_ascii=False)` để giữ nguyên ký tự tiếng Việt thay vì escape thành `\uXXXX`

### Fixed — Section Label Detection in Chord Sheet
- **`src/renderer/components/ChordDisplay.tsx`** — Sửa regex phát hiện section labels (`[Verse]`, `[Chorus]`) không nhầm lẫn với bracket chords bắt đầu bằng `[A-G]`

---

## [0.2.1-alpha] — 2026-07-16 (Sprint 2 Hotfix)

### Fixed
- **`src/python/server.py`** — Sửa lỗi `Failed to load audio:` khi phiên âm offline:
  - Thay thế `faster-whisper` (tải từ HuggingFace — bị timeout) bằng `openai-whisper` (tải từ GitHub Releases của OpenAI)
  - Thêm `_get_ffmpeg_dir()` trong `AudioProcessor` để inject ffmpeg vào PATH cho whisper
  - Sử dụng `librosa.load()` → numpy array → `model.transcribe(array)` — **bypass hoàn toàn ffmpeg trong quá trình decode**, tránh lỗi PATH
  - Cascade fallback: `openai-whisper` (ưu tiên) → `faster-whisper` → báo lỗi
- **`src/python/audio_processor.py`** — Thêm helper `_get_ffmpeg_dir()` trả về thư mục chứa ffmpeg binary tốt nhất (CapCut → bundled → system)

### Added
- **`openai-whisper` package** — Cài vào venv, tải model `tiny` (~75MB) từ OpenAI GitHub releases lần đầu, chạy offline hoàn toàn sau đó

---

## [0.2.0-alpha] — 2026-07-16 (Sprint 2)

### Added — Offline Audio Transcription (Phiên âm audio offline)
- **`src/python/server.py`** — Thêm command `transcribe_audio`:
  - Nén audio → 16kHz mono WAV bằng FFmpeg
  - Phiên âm offline bằng Whisper `tiny` CPU (không cần API key)
  - Phiên âm cloud bằng OpenAI Whisper API nếu có API key
  - Tự động căn chỉnh hợp âm vào lời nhạc sau khi phiên âm
- **`src/python/audio_processor.py`** — Thêm `compress_for_whisper()` (output 16kHz mono WAV)
- **`src/renderer/utils/ipc.ts`** — Thêm `transcribeAudio(filePath, chords)` method
- **`src/renderer/store/useStore.ts`** — Thêm action `transcribeAudio`

### Added — Chord Sheet View (Trang lời + hợp âm)
- **`src/renderer/components/ChordDisplay.tsx`** — Hoàn toàn thiết kế lại:
  - Tab **"Bản hợp âm"** (Chord Sheet): hiển thị lời nhạc + hợp âm bracket `[Am]`, `[G]` màu đỏ/hồng nổi bật theo từng dòng
  - Tab **"Dòng thời gian"** (Timeline): danh sách hợp âm theo giây như trước
  - Nút **"Chuyển soạn lời từ Audio"** — trigger Whisper transcription offline
  - Nút **"Chuyển soạn lại"** — cho phép re-transcribe bất cứ lúc nào
  - Loading spinner trong lúc model đang phiên âm

### Added — Python Backend Infrastructure
- **`src/python/audio_processor.py`** — Full implementation:
  - FFmpeg-based format conversion (MP3/FLAC/M4A/OGG/AAC → WAV)
  - Auto-detects bundled FFmpeg 8.1.2 + CapCut FFmpeg fallback
  - Feature extraction: chromagram, MFCC, mel spectrogram, RMS, ZCR
  - Beat segmentation, onset detection, tempo detection
  - Noise reduction (soft thresholding)
- **`src/python/lyrics_generator.py`** — Full AI lyrics generator:
  - OpenAI GPT-4o-mini integration (optional)
  - Vietnamese + English template fallback lyrics (happy/sad moods)
  - Runtime API key update
  - `align_chords_to_lyrics()` — tự động chèn hợp âm dạng bracket vào lời nhạc
- **`src/python/music_theory.py`** — Full implementation:
  - Krumhansl-Schmuckler key detection algorithm
  - Chord transposition (±N semitones)
  - Capo calculator
  - 6 instruments + all tuning variants
  - Chord simplification, relative key detection
- **`src/python/server.py`** — Enhanced with:
  - Request ID pass-through (enables promise resolution in renderer)
  - Commands: `get_audio_metadata`, `get_settings`, `save_settings`, `get_available_models`, `align_chords_to_lyrics`, `transcribe_audio`
  - Graceful fallback stubs if Python imports fail
  - Settings persistence to `src/python/settings.json`

### Added — React Frontend (7 trang hoạt động hoàn chỉnh)
- **`src/renderer/App.tsx`** — HashRouter + Routes (required for Electron)
- **`src/renderer/utils/ipc.ts`** — Full IPC service via `window.electronAPI`:
  - Promise-based với timeout 60s
  - Crash handler rejects all pending requests
- **`src/renderer/store/useStore.ts`** — Zustand store:
  - Full project CRUD, processAudio, generateLyrics, transposeChords, alignChordsToLyrics, transcribeAudio
  - Settings persistence (API key stripped from localStorage)
- **`src/renderer/components/Layout.tsx`** — Sidebar + header:
  - NavLink active highlighting, backend status badge, restart backend button
- **`src/renderer/components/Dashboard.tsx`** — Project management:
  - Stats cards, recent projects list với delete-confirm
- **`src/renderer/components/AudioUpload.tsx`** — Drag & drop:
  - Animated progress bar, format validation, auto-navigate to chord display
- **`src/renderer/components/ChordDisplay.tsx`** — Chord Sheet + Timeline tabs
- **`src/renderer/components/InstrumentSelector.tsx`** — 6 instruments, tất cả tuning variants
- **`src/renderer/components/LyricsEditor.tsx`** — AI lyrics UI:
  - Style/mood/language/length selector, editable textarea, copy/save
- **`src/renderer/components/ExportPanel.tsx`** — JSON/TXT export
- **`src/renderer/components/Settings.tsx`** — OpenAI API key, theme, language

### Fixed
- `postcss.config.js` — Switched to `@tailwindcss/postcss` plugin (TailwindCSS v4)
- `tsconfig.node.json` — Fixed `module: NodeNext`, `moduleResolution: NodeNext`
- `src/main/preload.ts` — Fixed type mismatch in `onCrashed`/`onError` callbacks
- `src/python/chord_detector.py` — Fixed AttributeError: property init order; NumPy 2.x float cast via `.item()`
- `src/python/audio_processor.py` — Native format bypass (WAV/MP3/FLAC/OGG); [WinError 2] FFmpeg not found fix

### Build Status
- ✅ `npm run build:main` — TypeScript → `dist/main/` (no errors)
- ✅ `npm run build:renderer` — Vite → `dist/renderer/` (326KB JS, 41KB CSS)
- ✅ `npm run dev` — Electron app runs end-to-end

---

## [0.1.0-alpha] — 2026-07-15

### Added
- **Python Backend Server** (`src/python/server.py`)
  - BackendService với multi-threading
  - JSON IPC protocol qua stdin/stdout
  - Command handlers: process_audio, generate_lyrics, transpose_chords, get_tuning
  - Signal handling và graceful shutdown

- **Chord Detector** (`src/python/chord_detector.py`)
  - ChordDetector class
  - 9 loại chord: major, minor, diminished, augmented, maj7, min7, dom7, sus4, sus2
  - 108 chord templates (12 roots x 9 types)
  - CQT chromagram generation
  - Beat tracking segmentation
  - Rule-based template matching + chord smoothing

- **Project Structure**
  - package.json với đầy đủ npm dependencies
  - TailwindCSS 4 config
  - FFmpeg 8.1.2 binary bundled
  - Python virtual environment

- **Documentation** (2026-07-16)
  - BRD.md, SRS.md, FRS.md, FEATURES.md, PROGRESS.md, CHANGELOG.md

### Known Issues (đã giải quyết ở v0.2.0)
- tsconfig.json rỗng — TypeScript không compile
- vite.config.ts rỗng — Build system không hoạt động
- Không có Electron main process, không có React renderer

---

## Phiên Bản Dự Kiến

| Version | Target Date | Nội dung |
|---|---|---|
| 0.2.1-alpha | 2026-07-16 | ✅ Hotfix: offline transcription (openai-whisper, bypass FFmpeg PATH) |
| 0.2.0-alpha | 2026-07-16 | ✅ Foundation: Electron + React end-to-end, Chord Sheet, Whisper offline |
| 0.3.0-alpha | 2026-08-01 | Chord diagrams SVG, Waveform visualizer |
| 0.4.0-beta | 2026-08-15 | MusicXML export, Installer packaging |
| 1.0.0 | 2026-09-01 | Release candidate |

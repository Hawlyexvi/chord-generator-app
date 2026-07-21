# SRS — Software Requirements Specification
## MegaPlan — Chord Generator Desktop Application

**Phiên bản**: 1.1.0  
**Ngày tạo**: 2026-07-16  
**Cập nhật**: 2026-07-16 (v0.2.1-alpha)  
**Trạng thái**: Active — Ứng dụng đang hoạt động end-to-end  
**Chuẩn tham chiếu**: IEEE 830-1998

---

## 1. Giới Thiệu

### 1.1 Mục Đích
Tài liệu này mô tả đầy đủ các yêu cầu phần mềm cho ứng dụng MegaPlan Chord Generator, bao gồm yêu cầu chức năng, phi chức năng, ràng buộc hệ thống và giao diện ngoài.

### 1.2 Phạm Vi
Hệ thống bao gồm:
- **Electron Desktop App**: UI chạy trên Windows, macOS, Linux
- **Python Backend**: Xử lý audio và nhận diện hợp âm
- **AI Integration**: Kết nối OpenAI API cho tạo lời nhạc
- **FFmpeg**: Xử lý định dạng audio

### 1.3 Thuật Ngữ

| Thuật ngữ | Định nghĩa |
|---|---|
| Chord | Hợp âm - tập hợp >= 3 nốt nhạc cùng lúc |
| Chromagram | Biểu đồ phân bổ năng lượng theo 12 lớp pitch |
| Transcribe | Quá trình chuyển nhạc từ audio sang ký hiệu |
| Tuning | Cấu hình cao độ các dây của nhạc cụ |
| Transposition | Chuyển điệu - dịch chuyển toàn bộ bài nhạc |
| BPM | Beats Per Minute - nhịp độ bài nhạc |
| IPC | Inter-Process Communication |
| MIDI | Musical Instrument Digital Interface |

### 1.4 Tổng Quan
- **Mục 2**: Mô tả tổng thể hệ thống
- **Mục 3**: Yêu cầu chức năng
- **Mục 4**: Yêu cầu phi chức năng
- **Mục 5**: Yêu cầu giao diện ngoài
- **Mục 6**: Ràng buộc thiết kế

---

## 2. Mô Tả Tổng Thể

### 2.1 Bối Cảnh Sản Phẩm

```
+------------------+     IPC/stdin-stdout     +------------------+
|  Electron App    | <----------------------> |  Python Backend  |
|  (Main Process)  |                          |  (Child Process) |
+--------+---------+                          +--------+---------+
         |                                             |
    IPC bridge                                    Libraries:
         |                                        - Librosa
+--------+---------+                             - NumPy/SciPy
| React Renderer   |                             - TensorFlow
| (UI Process)     |                             - music21
+------------------+                          +------------------+
                                              |   FFmpeg         |
                                              |   (subprocess)   |
                                              +------------------+
```

### 2.2 Chức Năng Sản Phẩm (Product Functions)

1. **F01 - Audio Input**: Upload và xử lý file audio
2. **F02 - Melody Input**: Nhập giai điệu thủ công
3. **F03 - Chord Detection**: Nhận diện hợp âm tự động
4. **F04 - Chord Display**: Hiển thị sơ đồ hợp âm
5. **F05 - Multi-Instrument**: Hỗ trợ đa nhạc cụ
6. **F06 - Tuning System**: Quản lý cấu hình dây
7. **F07 - Transposition**: Chuyển điệu
8. **F08 - Lyrics Generation**: Tạo lời nhạc AI
9. **F09 - Export**: Xuất tài liệu
10. **F10 - Project Management**: Lưu/tải project

### 2.3 Người Dùng (User Classes)

| Loại người dùng | Mô tả | Kỳ vọng |
|---|---|---|
| Beginner | Người học nhạc mới bắt đầu | UI đơn giản, hướng dẫn rõ ràng |
| Intermediate | Nhạc sĩ có kinh nghiệm | Đầy đủ tính năng, nhanh |
| Advanced | Nhà soạn nhạc chuyên nghiệp | Tuỳ chỉnh sâu, xuất nhiều định dạng |

### 2.4 Môi Trường Hoạt Động

| Nền tảng | Phiên bản tối thiểu |
|---|---|
| Windows | 10 (64-bit) |
| macOS | 11 (Big Sur) |
| Linux | Ubuntu 20.04 / Debian 11 |
| Node.js | 18 LTS |
| Python | 3.10+ |
| RAM | 4GB (khuyến nghị 8GB) |
| CPU | Dual-core 2GHz+ |
| Disk | 2GB free |

---

## 3. Yêu Cầu Chức Năng (Functional Requirements)

### 3.1 Module F01 — Audio Input

#### FR-01-01: Upload File Audio
- **Mô tả**: Hệ thống cho phép người dùng upload file audio qua drag-and-drop hoặc file picker.
- **Input**: File audio (MP3, WAV, FLAC, OGG, M4A)
- **Output**: Thông tin file (tên, kích thước, thời lượng, sample rate)
- **Điều kiện tiên quyết**: File tồn tại và có định dạng hợp lệ
- **Điều kiện hậu**: File được load vào bộ nhớ và sẵn sàng xử lý

#### FR-01-02: Hiển Thị Waveform
- **Mô tả**: Sau khi upload, hiển thị biểu đồ sóng âm
- **Loại biểu đồ**: Waveform canvas-based hoặc SVG
- **Tương tác**: Click để seek đến vị trí trong audio

#### FR-01-03: Trích Xuất Metadata
- **Mô tả**: Trích xuất và hiển thị: duration, sample rate, bit depth, file size, format
- **Thư viện**: Librosa (Python backend)

#### FR-01-04: Tiền Xử Lý Audio
- **Normalize**: Chuẩn hóa biên độ
- **Mono conversion**: Chuyển stereo sang mono
- **Resample**: Về 22050 Hz
- **Noise reduction**: Giảm nhiễu bằng spectral subtraction

#### FR-01-05: Validation
- Báo lỗi nếu file > 100MB
- Báo lỗi nếu định dạng không hỗ trợ
- Báo lỗi nếu file bị corrupt

---

### 3.2 Module F02 — Melody Input

#### FR-02-01: Piano Roll Interface
- **Mô tả**: Canvas-based piano roll để nhập nốt nhạc bằng click/drag
- **Dải nốt**: C2 đến C7
- **Độ phân giải**: 1/16 nhịp

#### FR-02-02: Text Input
- **Mô tả**: Nhập chuỗi nốt nhạc dạng text, ví dụ: "C4 D4 E4 G4"
- **Định dạng**: `[Note][Octave] [duration?]`
- **Validate**: Kiểm tra tên nốt hợp lệ

#### FR-02-03: Import/Export MIDI
- **Mô tả**: Import file MIDI (.mid) để load melody; Export melody sang MIDI

#### FR-02-04: Undo/Redo
- **Mô tả**: Ctrl+Z / Ctrl+Y cho các thao tác chỉnh sửa melody
- **Giới hạn**: 50 bước lịch sử

---

### 3.3 Module F03 — Chord Detection

#### FR-03-01: Rule-Based Detection
- FFT frequency analysis
- Chromagram generation (12 pitch classes)
- Template matching với 108 loại chord (12 notes x 9 types)
- Beat tracking và segmentation
- Key detection (Krumhansl-Schmuckler)

#### FR-03-02: AI-Based Detection (Optional)
- Load TensorFlow model nếu có
- Confidence threshold: 0.7
- Fallback về rule-based nếu confidence thấp

#### FR-03-03: Hybrid Integration
- So sánh kết quả rule-based và AI
- Confidence-weighted selection
- Temporal smoothing (loại bỏ chord thay đổi quá nhanh)

#### FR-03-04: Output Format
```json
{
  "chords": [
    {"chord": "C", "time": 0.0, "duration": 1.5},
    {"chord": "Am", "time": 1.5, "duration": 1.5}
  ],
  "tempo": 120.0,
  "key": "C",
  "duration": 180.0,
  "total_chords": 48
}
```

---

### 3.4 Module F04 — Chord Display

#### FR-04-01: Chord Diagram — String Instruments
- SVG-based fretboard
- Tối đa 24 frets
- Finger positions (numbered circles 1-4)
- Open string (O) và muted string (X)
- Barre chord indicator

#### FR-04-02: Chord Diagram — Piano
- 88-key keyboard visualization
- Highlighted keys cho từng chord
- Chord name + quality label

#### FR-04-03: Chord List View
- Timeline hiển thị chord theo thời gian
- Scrollable list với chord name, time, duration
- Click để jump đến vị trí trong audio

#### FR-04-04: Difficulty Indicator
- Badge "Easy" / "Medium" / "Hard" dựa trên:
  - Số ngón tay cần dùng
  - Có barre chord không
  - Độ giãn tay tối đa

---

### 3.5 Module F05 — Multi-Instrument Support

#### FR-05-01: Supported Instruments
| Nhạc cụ | Biến thể |
|---|---|
| Guitar | 6-string, 7-string, 12-string |
| Piano | Standard 88-key |
| Ukulele | Soprano, Concert, Tenor, Baritone |
| Bass | 4-string, 5-string, 6-string |
| Mandolin | Standard |
| Banjo | 5-string, 6-string |

#### FR-05-02: Chord Mapping Algorithm
- Generate tất cả các fingering có thể cho từng chord
- Rank theo playability score:
  - Số barre chords (trừ điểm)
  - Độ giãn ngón (trừ điểm)
  - Số ngón dùng (ưu tiên ít hơn)
- Filter theo skill level

#### FR-05-03: Instrument Selector UI
- Dropdown/grid chọn nhạc cụ
- Icon minh họa cho từng nhạc cụ
- Tự động cập nhật chord diagrams khi đổi nhạc cụ

---

### 3.6 Module F06 — Tuning System

#### FR-06-01: Built-in Tunings
```
Guitar:
  - Standard: E2 A2 D3 G3 B3 E4
  - Drop D:   D2 A2 D3 G3 B3 E4
  - Open G:   D2 G2 D3 G3 B3 D4
  - DADGAD:   D2 A2 D3 G3 A3 D4
  - Half-step down: Eb2 Ab2 Db3 Gb3 Bb3 Eb4

Ukulele:
  - Standard (GCEA): G4 C4 E4 A4
  - Baritone (DGBE): D3 G3 B3 E4

Bass:
  - Standard: E1 A1 D2 G2
  - Drop D:   D1 A1 D2 G2
```

#### FR-06-02: Custom Tuning Editor
- UI cho phép nhập từng dây
- Validate: không trùng frequency, trong range hợp lệ
- Save với tên tùy chỉnh
- Load từ file .json

#### FR-06-03: Tuning Persistence
- Lưu custom tunings vào local storage
- Export/import tuning presets

---

### 3.7 Module F07 — Transposition

#### FR-07-01: Key Transposition
- UI slider/input: -12 đến +12 semitones
- Hoặc chọn target key (C, C#, D, ... B)
- Capo position calculator

#### FR-07-02: Chord Remapping
- Tự động đổi tên chord (C -> D khi +2 semitones)
- Giữ nguyên chord quality (maj7 stays maj7)
- Cập nhật tất cả chord diagrams

---

### 3.8 Module F08 — Lyrics Generation

#### FR-08-01: AI Lyrics Generation
- Integrate OpenAI API (GPT-4)
- Parameters:
  - Style: Pop, Rock, Folk, Jazz, Blues, Country
  - Mood: Happy, Sad, Energetic, Melancholic, Romantic
  - Language: Vietnamese, English, Bilingual
  - Length: Short (1 verse), Medium (2 verses), Long (full song)
  - Rhyme scheme: AABB, ABAB, Free verse

#### FR-08-02: Lyrics Editor
- Rich text editor với chord placement markers
- Visual timeline chord/lyric alignment
- LRC format import/export

#### FR-08-03: Lyrics Sync
- Algorithm align lyrics to chord changes
- Manual drag-and-drop adjustment
- Word-level timing precision

---

### 3.9 Module F09 — Export

#### FR-09-01: PDF Export
- Layout có chord diagrams và lyrics
- Configurable font size và layout
- Include: title, tempo, key, instrument info

#### FR-09-02: JSON Export
```json
{
  "version": "1.0",
  "audio_file": "song.mp3",
  "detected_chords": [...],
  "instrument": "guitar",
  "tuning": {...},
  "lyrics": {...},
  "metadata": {
    "key": "C",
    "tempo": 120,
    "time_signature": "4/4"
  }
}
```

#### FR-09-03: TXT Export
- Plain text chord sheet
- Format: [Chord] Lyric line

#### FR-09-04: MusicXML Export
- Standard MusicXML 3.1 format
- Tương thích với MuseScore, Finale, Sibelius

---

### 3.10 Module F10 — Project Management

#### FR-10-01: Save Project
- Lưu toàn bộ state vào file .mgp (JSON format)
- Auto-save mỗi 5 phút

#### FR-10-02: Load Project
- Mở file .mgp
- Restore toàn bộ state

#### FR-10-03: Recent Files
- Track 10 project gần nhất
- Quick access từ welcome screen

#### FR-10-04: Settings Panel
- Default instrument
- Default tuning
- OpenAI API key (encrypted)
- Theme: Light/Dark/System
- Language: VI/EN
- Processing quality: Fast/Balanced/Best

---

## 4. Yêu Cầu Phi Chức Năng (Non-Functional Requirements)

### 4.1 Hiệu Năng (Performance)
| Metric | Target |
|---|---|
| Thời gian xử lý audio 3 phút | < 30 giây |
| Thời gian khởi động app | < 5 giây |
| RAM sử dụng bình thường | < 500MB |
| RAM tối đa (xử lý file lớn) | < 2GB |
| UI response time | < 100ms |
| Chord diagram render | < 50ms |

### 4.2 Độ Tin Cậy (Reliability)
- Crash rate: < 0.1% per session
- Recovery từ Python crash: tự động restart
- Tự động lưu khi app crash
- Log file cho debug

### 4.3 Khả Năng Sử Dụng (Usability)
- Onboarding tutorial cho người dùng mới
- Keyboard shortcuts cho tất cả hành động chính
- Tooltip cho mọi control
- Undo/redo cho mọi thao tác người dùng
- Hỗ trợ screen reader (WCAG 2.1 AA)

### 4.4 Bảo Mật (Security)
- API key lưu bằng OS keychain (không plain text)
- Không upload audio lên bất kỳ server nào
- Sandboxed Electron renderer
- Context isolation bật

### 4.5 Khả Năng Bảo Trì (Maintainability)
- Code coverage >= 70%
- TypeScript strict mode
- Tài liệu code (JSDoc/docstrings)
- Error logging chi tiết

### 4.6 Khả Năng Mở Rộng (Scalability)
- Plugin architecture cho nhạc cụ mới
- Pluggable AI backend (OpenAI, Ollama, local)
- Modular Python backend

---

## 5. Yêu Cầu Giao Diện Ngoài (External Interface Requirements)

### 5.1 Giao Diện Người Dùng
- **Kích thước tối thiểu**: 1200x800 px
- **Responsive**: Hỗ trợ resize và fullscreen
- **Theme**: Dark mode mặc định
- **Font**: Inter (Google Fonts)
- **Màu sắc chính**: Hệ màu tím-xanh (indigo)

### 5.2 Giao Diện Phần Cứng
- Không yêu cầu phần cứng đặc biệt
- Tương thích trackpad, mouse, keyboard

### 5.3 Giao Diện Phần Mềm
- **OS**: Windows 10+, macOS 11+, Ubuntu 20.04+
- **Node.js**: >= 18 LTS
- **Python**: >= 3.10

### 5.4 Giao Diện Truyền Thông
- **OpenAI API**: HTTPS REST
- **IPC**: JSON qua stdin/stdout (Electron <> Python)

---

## 6. Ràng Buộc Thiết Kế (Design Constraints)

- Electron framework (không web app)
- Python được đóng gói bằng PyInstaller (hoặc bundled interpreter)
- FFmpeg bundled (không require system FFmpeg)
- Không sử dụng native addons (N-API) trừ trường hợp bắt buộc
- SQLite cho local data nếu cần database

---

## 7. Ma Trận Truy Xuất Yêu Cầu (RTM)

| FR ID | Mô tả ngắn | BR tương ứng | Trạng thái |
|---|---|---|---|
| FR-01-01 | Upload audio (drag-and-drop, file picker) | BR-01 | ✅ Done |
| FR-01-03 | Trích xuất metadata audio | BR-01, BR-05 | ✅ Done |
| FR-01-04 | Tiền xử lý audio (normalize, mono, resample) | BR-01, BR-05 | ✅ Done |
| FR-01-05 | Nén audio → 16kHz WAV cho Whisper | BR-07 | ✅ Done |
| FR-01-02 | Hiển thị waveform | BR-01 | 📋 Sprint 3 |
| FR-03-01 | Rule-based chord detection (108 templates) | BR-01 | ✅ Done |
| FR-03-02 | AI-based chord detection (ML model) | BR-01 | 📋 Planned |
| FR-03-03 | Temporal smoothing | BR-01 | ✅ Done |
| FR-04-01 | Chord Sheet view (lời + bracket chords) | BR-02 | ✅ Done |
| FR-04-02 | Timeline view (chords theo giây) | BR-02 | ✅ Done |
| FR-04-03 | Chord diagram SVG (string/piano) | BR-02 | 📋 Sprint 3 |
| FR-05-01 | Multi-instrument (6 loại) | BR-02 | ✅ Done |
| FR-06-01 | Built-in tunings (tất cả variants) | BR-03 | ✅ Done |
| FR-06-02 | Custom tuning + set-as-default | BR-03 | ✅ Done |
| FR-07-01 | Transposition ±12 semitones | BR-02 | ✅ Done |
| FR-07-02 | Capo calculator | BR-02 | ✅ Done |
| FR-08-01 | AI lyrics (GPT-4o-mini) | BR-06 | ✅ Done |
| FR-08-02 | Template lyrics offline | BR-06 | ✅ Done |
| FR-08-03 | Inline chord alignment (AI + rule-based) | BR-06 | ✅ Done |
| FR-09-01 | PDF export | BR-04 | 📋 Sprint 3 |
| FR-09-02 | JSON export | BR-04 | ✅ Done |
| FR-09-03 | TXT export | BR-04 | ✅ Done |
| FR-09-04 | MusicXML export | BR-04 | 📋 Sprint 3 |
| FR-10-01 | Project save/load (localStorage persist) | BR-01 | ✅ Done |
| FR-11-01 | Offline audio transcription (Whisper tiny) | BR-07 | ✅ Done |
| FR-11-02 | Cloud transcription (OpenAI Whisper API) | BR-07 | ✅ Done |

### FR-11: Phiên Âm Audio Offline (Mới — v0.2.1)

#### FR-11-01: Offline Whisper Transcription
- **Mô tả**: Hệ thống chuyển đổi audio sang lời bài hát chính xác bằng mô hình Whisper tiny chạy local trên CPU.
- **Thư viện**: `openai-whisper` (tải model từ GitHub Releases, không qua HuggingFace)
- **Input**: File audio bất kỳ định dạng hỗ trợ
- **Output**: Văn bản lời bài hát (string)
- **Điều kiện**: Không cần internet sau lần tải model đầu (~75MB)
- **Phương pháp**: `librosa.load()` → numpy array → `model.transcribe(array)` (bypass ffmpeg)

#### FR-11-02: Cloud Whisper Transcription
- **Mô tả**: Sử dụng OpenAI Whisper API nếu có API key
- **Model**: `whisper-1`
- **Ưu tiên**: API cloud → Whisper local (cascade fallback)

---

*Tài liệu SRS cập nhật lần cuối: 2026-07-16 (v0.2.1-alpha). Mọi thay đổi phải được sign-off bởi Product Owner.*

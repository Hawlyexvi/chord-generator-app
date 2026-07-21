# MegaPlan — Chord Generator App
## Tài Liệu Dự Án

---

## Danh Sách Tài Liệu

| File | Mô tả | Cập nhật |
|---|---|---|
| [PROJECT_SUMMARY.md](./PROJECT_SUMMARY.md) | **Tóm tắt dự án** — Điểm đọc đầu tiên, bao quát toàn bộ trong 5 phút | 2026-07-16 |
| [BRD.md](./BRD.md) | Business Requirements Document — Yêu cầu kinh doanh | 2026-07-16 |
| [SRS.md](./SRS.md) | Software Requirements Specification — Yêu cầu phần mềm chi tiết | 2026-07-16 |
| [FRS.md](./FRS.md) | Functional Requirements Specification — Đặc tả tính năng kỹ thuật | 2026-07-16 |
| [FEATURES.md](./FEATURES.md) | Feature Status Registry — Danh sách tính năng đã/chưa có | 2026-07-17 |
| [PROGRESS.md](./PROGRESS.md) | Progress Tracking — Tiến độ từng phase | 2026-07-17 |
| [CHANGELOG.md](./CHANGELOG.md) | Changelog — Nhật ký thay đổi | 2026-07-17 |

---

## Tóm Tắt Nhanh

### Trạng thái hiện tại: **ALPHA v0.2.2** — Ứng dụng chạy được end-to-end

| Hạng mục | Trạng thái |
|---|---|
| Tiến độ tổng thể | **~93%** |
| Python backend | ✅ **DONE** — server, chord detector, audio processor, music theory, lyrics AI, UTF-8 encoding |
| Electron main process | ✅ **DONE** — IPC handlers, preload, Python bridge, PYTHONIOENCODING fix |
| React UI (7 trang) | ✅ **DONE** — Upload, Chords, Lyrics, Instrument, Export, Settings, Dashboard |
| Phiên âm audio offline | ✅ **DONE** — openai-whisper (tiny, CPU) không cần HuggingFace |
| Lời + hợp âm inline | ✅ **DONE** — Chord Sheet view với bracket chords màu đỏ bên trên lời |
| Song Info Card | ✅ **DONE** — Tên bài (editable), tác giả (editable), key, nốt cao nhất, BPM, duration |
| Transpose engine | ✅ **DONE** — Slash chords, enharmonic, lyrics text transpose, single IPC call |
| AI Features (OpenAI) | ✅ **DONE** — GPT-4o-mini lyrics, Whisper API transcription |
| UTF-8 encoding (Windows) | ✅ **DONE** — PYTHONIOENCODING + sys.stdout.reconfigure + ensure_ascii=False |
| Export | ✅ **PARTIAL** — JSON/TXT done, MusicXML planned |
| Installer packaging | 📋 **PLANNED** — Sprint 3 |

### Tính năng nổi bật đã hoạt động:
- 🎵 **Upload audio** (MP3/WAV/FLAC/M4A/OGG) → **tự động nhận diện hợp âm**
- 🎤 **Phiên âm lời bài hát từ audio** — dùng Whisper tiny chạy **offline hoàn toàn**
- 🎸 **Chord Sheet view** — lời nhạc + hợp âm bracket hiển thị như tài liệu chord sheet thực thụ
- 🎼 **Chuyển điệu** (transpose ±12 semitones) với cập nhật real-time, hỗ trợ slash chords
- 🎤 **Song Info Card** — tên bài/tác giả editable, key badge, nốt cao nhất tự động tính
- 🎹 **6 nhạc cụ**: Guitar/Ukulele/Bass/Mandolin/Banjo/Piano với đầy đủ tuning
- ✍️ **Tạo lời nhạc AI** (OpenAI GPT-4o-mini) hoặc template offline
- 💾 **Lưu/tải project** — Zustand persist + localStorage
- 🌏 **Tiếng Việt hiển thị đúng** trên Windows (UTF-8 end-to-end)

### Đọc theo thứ tự:
1. **PROJECT_SUMMARY** — Nắm bức tranh tổng thể (5 phút)
2. **BRD** — Hiểu mục tiêu kinh doanh
3. **SRS** — Nắm yêu cầu hệ thống
4. **FRS** — Chi tiết kỹ thuật implementation
5. **FEATURES** — Xem tính năng nào đã/chưa làm
6. **PROGRESS** — Theo dõi tiến độ
7. **CHANGELOG** — Lịch sử thay đổi

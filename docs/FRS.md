# FRS — Functional Requirements Specification
## MegaPlan — Chord Generator Desktop Application

**Phiên bản**: 1.0.0  
**Ngày tạo**: 2026-07-16  
**Trạng thái**: Draft

---

## 1. Mục Đích Tài Liệu

Tài liệu FRS mô tả chi tiết các tính năng ở mức độ implementation, bao gồm luồng xử lý (flowchart), cấu trúc dữ liệu, API contract giữa các module, và giao diện người dùng chi tiết. FRS là cầu nối giữa SRS (yêu cầu) và code thực tế.

---

## 2. Kiến Trúc Hệ Thống

### 2.1 Component Diagram

```
+-------------------------------------------------+
|              ELECTRON MAIN PROCESS              |
|  +------------+  +-----------+  +------------+ |
|  | Window Mgr |  | IPC Core  |  | Python Mgr | |
|  +------------+  +-----------+  +------------+ |
|                       |                         |
+-----------------------|-----------------------+ |
                         | IPC                    |
+------------------------|------------------------+
|              ELECTRON RENDERER (React)          |
|  +----------+ +----------+ +-----------+       |
|  | AudioUI  | | ChordUI  | | LyricsUI  |       |
|  +----------+ +----------+ +-----------+       |
|  +---------+  +----------+  +-----------+      |
|  | Stores  |  | Hooks    |  | Utils     |      |
|  +---------+  +----------+  +-----------+      |
+-------------------------------------------------+
                         |
                    stdin/stdout JSON
                         |
+------------------------+------------------------+
|              PYTHON BACKEND SERVICE             |
|  +----------------+  +---------------------+   |
|  | ChordDetector  |  | LyricsGenerator     |   |
|  +----------------+  +---------------------+   |
|  +----------------+  +---------------------+   |
|  | MusicTheory    |  | AudioProcessor      |   |
|  +----------------+  +---------------------+   |
+-------------------------------------------------+
```

### 2.2 Data Flow — Audio Processing

```
User uploads MP3
      |
      v
[Electron: read file path]
      |
      v
[IPC: send {type: "process_audio", filePath: "..."}]
      |
      v
[Python: BackendService._handle_process_audio]
      |
      v
[Librosa: load audio, sr=22050, mono=True]
      |
      v
[Chromagram Generation: librosa.feature.chroma_cqt]
      |
      v
[Beat Tracking: librosa.beat.beat_track]
      |
      v
[Per-beat Chord Detection]
   |        |
   v        v
[Rule-    [ML Model
 based]    if available]
   |        |
   v        v
[Confidence Weighting + Merge]
      |
      v
[Smooth: remove consecutive duplicates]
      |
      v
[Key Detection: MusicTheory.detect_key]
      |
      v
[Return JSON via stdout]
      |
      v
[React: Update chordStore + audioStore]
      |
      v
[Render: ChordList + ChordDiagrams]
```

---

## 3. Đặc Tả Chi Tiết Tính Năng

### Feature 1: Audio Upload (F01)

#### 1.1 UI Specification

**Component**: `AudioUpload.tsx`

```
+------------------------------------------+
|          AUDIO UPLOAD ZONE               |
|                                          |
|    [Icon: Music Note]                    |
|                                          |
|    Drop audio file here                  |
|    or click to browse                    |
|                                          |
|    Supported: MP3, WAV, FLAC, OGG, M4A  |
|    Max size: 100MB                       |
+------------------------------------------+

State: isDragActive -> border changes to accent color
State: isUploaded -> show file info + waveform
State: isError -> show error message in red
```

#### 1.2 File Info Panel

```
+------------------------------------------+
| [Icon] song_name.mp3            [X Clear]|
|                                          |
| Duration: 3:42    Sample rate: 44100 Hz  |
| Bit depth: 16     Size: 8.2 MB          |
| Format: MP3                              |
+------------------------------------------+
| [==============================] 00:00   |
| [Play] [Pause] [Stop]                    |
+------------------------------------------+
```

#### 1.3 IPC Contract

**Request (Renderer -> Main)**:
```typescript
interface ProcessAudioRequest {
  type: 'process_audio';
  filePath: string;
  options?: {
    targetSampleRate?: number; // default 22050
    normalize?: boolean;       // default true
    monoConvert?: boolean;     // default true
  }
}
```

**Response (Python -> Main -> Renderer)**:
```typescript
interface ProcessAudioResponse {
  type: 'process_audio_result';
  success: boolean;
  chords?: ChordResult[];
  key?: string;
  tempo?: number;
  duration?: number;
  error?: string;
}

interface ChordResult {
  chord: string;     // e.g. "Cmaj7"
  time: number;      // seconds from start
  duration: number;  // seconds
  confidence?: number; // 0-1
}
```

---

### Feature 2: Chord Detection (F03)

#### 2.1 Algorithm Detail

**Step 1: Load Audio**
```python
y, sr = librosa.load(audio_path, sr=22050, mono=True)
y = librosa.util.normalize(y)
```

**Step 2: Chromagram**
```python
# CQT-based chromagram (more musically meaningful)
chroma = librosa.feature.chroma_cqt(y=y, sr=sr, hop_length=512)
# Shape: (12, T) where 12 = pitch classes, T = time frames
```

**Step 3: Beat Tracking**
```python
tempo, beat_frames = librosa.beat.beat_track(y=y, sr=sr, hop_length=512)
```

**Step 4: Per-beat Chord Detection**
```python
for i in range(len(beat_frames) - 1):
    segment_chroma = np.mean(chroma[:, beat_frames[i]:beat_frames[i+1]], axis=1)
    chord = detect_from_chroma(segment_chroma)
```

**Step 5: Template Matching**
```python
# Templates: 12 roots x 9 types = 108 templates
chord_types = {
  'maj': [0, 4, 7],
  'min': [0, 3, 7],
  'dim': [0, 3, 6],
  'aug': [0, 4, 8],
  'maj7': [0, 4, 7, 11],
  'min7': [0, 3, 7, 10],
  'dom7': [0, 4, 7, 10],
  'sus4': [0, 5, 7],
  'sus2': [0, 2, 7],
}

# Correlation-based matching
score = np.correlate(chroma_vector, template)[0]
```

**Step 6: Smoothing**
```python
# Remove consecutive duplicates
# Apply median filter for stability
```

#### 2.2 Chord Template Matrix

| Root | maj | min | dim | aug | maj7 | min7 | 7 | sus4 | sus2 |
|---|---|---|---|---|---|---|---|---|---|
| C | C | Cm | Cdim | Caug | Cmaj7 | Cm7 | C7 | Csus4 | Csus2 |
| C# | C# | C#m | ... | ... | ... | ... | ... | ... | ... |
| ... | ... | ... | ... | ... | ... | ... | ... | ... | ... |
| B | B | Bm | Bdim | Baug | Bmaj7 | Bm7 | B7 | Bsus4 | Bsus2 |

---

### Feature 3: Chord Diagram Renderer (F04)

#### 3.1 SVG Structure — Guitar Diagram

```
Chord: "C major"

    X O O O O
    +-+-+-+-+-+
    |1| | | | |  <- Fret 1 (index finger barre or individual)
    +-+-+-+-+-+
    |2|3| | | |  <- Fret 2
    +-+-+-+-+-+
    | | | | | |  <- Fret 3
    +-+-+-+-+-+
    E A D G B E  <- String names
```

**SVG Parameters**:
```typescript
interface ChordDiagramConfig {
  width: number;         // 120px default
  height: number;        // 150px default
  fretCount: number;     // 5 visible frets
  stringCount: number;   // depends on instrument
  dotRadius: number;     // 8px
  startFret: number;     // 1 for open chords, N for higher positions
}
```

#### 3.2 Finger Position Data Structure

```typescript
interface ChordVoicing {
  name: string;          // "C"
  quality: string;       // "major"
  instrument: string;    // "guitar"
  tuning: string;        // "standard"
  positions: StringPosition[];
  barres?: BarrePosition[];
  startFret: number;
  difficulty: 'easy' | 'medium' | 'hard';
}

interface StringPosition {
  string: number;    // 1-6 (1=high E for guitar)
  fret: number;      // 0=open, -1=muted, N=fret number
  finger?: number;   // 1=index, 2=middle, 3=ring, 4=pinky
}

interface BarrePosition {
  fret: number;
  fromString: number;
  toString: number;
  finger: number;
}
```

---

### Feature 4: Tuning System (F06)

#### 4.1 Tuning Data Format

```typescript
interface Tuning {
  id: string;            // UUID
  instrument: string;    // "guitar"
  name: string;          // "Standard"
  strings: NoteString[]; // Low to high
  frets: number;         // 24
  isCustom: boolean;
  createdAt?: Date;
}

interface NoteString {
  note: string;   // "E"
  octave: number; // 2
  midi: number;   // MIDI note number (40 for E2)
}
```

#### 4.2 Custom Tuning Editor UI

```
+------------------------------------------+
| Custom Tuning Editor           [Save][X] |
|                                          |
| Name: [My Drop D              ]          |
| Instrument: [Guitar v]                   |
|                                          |
| Strings (low to high):                   |
| String 6: [D v] Octave: [2 v] MIDI: 38  |
| String 5: [A v] Octave: [2 v] MIDI: 45  |
| String 4: [D v] Octave: [3 v] MIDI: 50  |
| String 3: [G v] Octave: [3 v] MIDI: 55  |
| String 2: [B v] Octave: [3 v] MIDI: 59  |
| String 1: [E v] Octave: [4 v] MIDI: 64  |
|                                          |
| [Play Tuning] [Reset to Standard]        |
+------------------------------------------+
```

#### 4.3 Validation Rules
- Không có 2 dây cùng MIDI note
- MIDI range: 28 (E1) đến 84 (C6)
- Tên không được để trống
- Tối đa 7 dây

---

### Feature 5: Transposition (F07)

#### 5.1 Algorithm

```typescript
function transposeChord(chord: string, semitones: number): string {
  const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  
  // Parse chord: extract root + quality
  const match = chord.match(/^([A-G][#b]?)(.*)$/);
  if (!match) return chord;
  
  const [, root, quality] = match;
  
  // Find current index
  const currentIndex = notes.indexOf(root.replace('b', '#_enharmonic'));
  
  // Calculate new index
  const newIndex = ((currentIndex + semitones) % 12 + 12) % 12;
  
  // Return transposed chord
  return notes[newIndex] + quality;
}
```

#### 5.2 UI

```
+-----------------------------------------+
| Transposition                           |
|                                         |
| [-] [-6][-5][-4][-3][-2][-1][0][+1][+2][+3][+4][+5][+6] [+]
|                                         |
| Target Key: [D  v]                      |
| Capo Position: 2nd fret                 |
|                                         |
| Original: C - Am - F - G               |
| Transposed: D - Bm - G - A             |
+-----------------------------------------+
```

---

### Feature 6: AI Lyrics Generation (F08)

#### 6.1 Prompt Template

```python
LYRICS_PROMPT = """
You are a professional songwriter. Create original song lyrics based on:

Chord Progression: {chord_progression}
Musical Key: {key}
Tempo: {tempo} BPM
Style: {style}
Mood: {mood}
Language: {language}
Rhyme Scheme: {rhyme_scheme}
Length: {length}

Requirements:
- Lyrics should naturally fit the chord progression
- Maintain consistent rhyme scheme
- Create vivid, evocative imagery
- Each section should match the emotional tone of the chords

Format output as:
[Verse 1]
...
[Chorus]
...
[Verse 2]
...
[Bridge]
...
[Outro]
...
"""
```

#### 6.2 Parameters UI

```
+------------------------------------------+
| AI Lyrics Generator                      |
|                                          |
| Style:   [Pop v]                         |
| Mood:    [Happy v]                       |
| Language:[Vietnamese v]                  |
| Length:  [Medium (2 verses) v]           |
| Rhyme:   [ABAB v]                        |
|                                          |
| API Key: [**************] [Edit]         |
|                                          |
| [Generate Lyrics]                        |
|                                          |
| Status: Ready                            |
+------------------------------------------+
```

#### 6.3 API Integration

```typescript
interface LyricsGenerationRequest {
  chordProgression: string[];
  key: string;
  tempo: number;
  style: 'pop' | 'rock' | 'folk' | 'jazz' | 'blues' | 'country';
  mood: 'happy' | 'sad' | 'energetic' | 'melancholic' | 'romantic';
  language: 'vi' | 'en' | 'bilingual';
  rhymeScheme: 'AABB' | 'ABAB' | 'free';
  length: 'short' | 'medium' | 'long';
}

interface LyricsGenerationResponse {
  lyrics: string;
  sections: LyricsSection[];
  wordCount: number;
  estimatedDuration: number; // seconds
}
```

---

### Feature 7: Export (F09)

#### 7.1 PDF Layout Specification

```
+----------------------------------+
| [App Logo]   SONG TITLE          |
|              Key: C | BPM: 120   |
|              Instrument: Guitar  |
+----------------------------------+
|                                  |
| [C diagram] [Am diagram] [F diag]|
|                                  |
+----------------------------------+
| [Verse 1]                        |
|  C              Am               |
|  Hello darkness my old friend    |
|  F               G               |
|  I've come to talk with you again|
+----------------------------------+
| Page 1 of N              MegaPlan|
+----------------------------------+
```

#### 7.2 Export Formats Summary

| Format | Library | Use Case |
|---|---|---|
| PDF | jsPDF + html2canvas | Printing, sharing |
| JSON | Native JSON.stringify | Backup, import |
| TXT | String template | Simple reading |
| MusicXML | music21 (Python) | DAW import |

---

### Feature 8: Project Management (F10)

#### 8.1 Project File Format (.mgp)

```json
{
  "version": "1.0",
  "appVersion": "1.0.0",
  "createdAt": "2026-07-16T01:00:00Z",
  "updatedAt": "2026-07-16T02:00:00Z",
  "metadata": {
    "title": "My Song",
    "key": "C",
    "tempo": 120,
    "timeSignature": "4/4",
    "duration": 180.5
  },
  "audio": {
    "originalPath": "/path/to/song.mp3",
    "processedAt": "2026-07-16T01:05:00Z"
  },
  "chords": [
    {"chord": "C", "time": 0.0, "duration": 2.0},
    {"chord": "Am", "time": 2.0, "duration": 2.0}
  ],
  "instrument": {
    "type": "guitar",
    "variant": "6-string",
    "tuning": {
      "name": "Standard",
      "strings": ["E2", "A2", "D3", "G3", "B3", "E4"]
    }
  },
  "transposition": {
    "semitones": 0,
    "capoFret": 0
  },
  "lyrics": {
    "text": "[Verse 1]\n...",
    "sync": []
  },
  "settings": {
    "difficulty": "intermediate",
    "showDiagrams": true
  }
}
```

---

## 4. Zustand Store Structure

### 4.1 audioStore

```typescript
interface AudioState {
  // State
  filePath: string | null;
  fileName: string | null;
  duration: number;
  sampleRate: number;
  isProcessing: boolean;
  processingProgress: number; // 0-100
  error: string | null;
  waveformData: Float32Array | null;
  
  // Actions
  setFile: (path: string) => void;
  processAudio: () => Promise<void>;
  clearAudio: () => void;
  setProgress: (progress: number) => void;
}
```

### 4.2 chordStore

```typescript
interface ChordState {
  // State
  chords: ChordResult[];
  key: string | null;
  tempo: number;
  transpositionSemitones: number;
  transposedChords: ChordResult[];
  
  // Actions
  setChords: (chords: ChordResult[]) => void;
  setTransposition: (semitones: number) => void;
  clearChords: () => void;
}
```

### 4.3 instrumentStore

```typescript
interface InstrumentState {
  // State
  selectedInstrument: InstrumentType;
  selectedVariant: string;
  selectedTuning: Tuning;
  customTunings: Tuning[];
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  
  // Actions
  setInstrument: (instrument: InstrumentType) => void;
  setTuning: (tuning: Tuning) => void;
  addCustomTuning: (tuning: Tuning) => void;
  deleteCustomTuning: (id: string) => void;
}
```

### 4.4 lyricsStore

```typescript
interface LyricsState {
  // State
  lyrics: string;
  isGenerating: boolean;
  generationParams: LyricsGenerationRequest;
  syncPoints: LyricSyncPoint[];
  
  // Actions
  generateLyrics: () => Promise<void>;
  setLyrics: (lyrics: string) => void;
  addSyncPoint: (point: LyricSyncPoint) => void;
}
```

---

## 5. IPC Channel Definitions

### 5.1 Channels

```typescript
// src/shared/channels.ts
export const IPC_CHANNELS = {
  // Audio
  PROCESS_AUDIO: 'process-audio',
  AUDIO_PROGRESS: 'audio-progress',
  
  // Chords
  GET_INSTRUMENT_MAPPINGS: 'get-instrument-mappings',
  TRANSPOSE_CHORDS: 'transpose-chords',
  
  // Tunings
  GET_TUNING: 'get-tuning',
  SAVE_TUNING: 'save-tuning',
  
  // Lyrics
  GENERATE_LYRICS: 'generate-lyrics',
  
  // System
  PING: 'ping',
  GET_APP_VERSION: 'get-app-version',
  SHOW_SAVE_DIALOG: 'show-save-dialog',
  SHOW_OPEN_DIALOG: 'show-open-dialog',
  READ_FILE: 'read-file',
  WRITE_FILE: 'write-file',
} as const;
```

---

## 6. Error Handling Strategy

### 6.1 Error Categories

| Code | Category | Action |
|---|---|---|
| E001 | File not found | Show toast, clear upload state |
| E002 | Invalid audio format | Show toast with supported formats |
| E003 | Audio too large (>100MB) | Show size limit message |
| E004 | Python process crashed | Auto-restart, show warning |
| E005 | OpenAI API error | Show error + suggest retry |
| E006 | No internet for AI | Show offline warning |
| E007 | Model load failed | Fallback to rule-based |
| E008 | Export write error | Show path selection dialog |

### 6.2 Error UI Patterns

```
Toast (2-3 seconds): Non-critical info
Banner:              Persistent warnings
Modal:               Critical errors requiring action
Inline:              Form validation errors
```

---

## 7. Testing Specification

### 7.1 Unit Tests

| Module | Test Cases |
|---|---|
| chord_detector.py | Template matching accuracy, smoothing algorithm |
| music_theory.py | Transpose logic, key detection |
| chords.ts (utils) | Chord name parsing, transposition |
| instruments.ts | Fingering generation |

### 7.2 Integration Tests

| Flow | Expected Result |
|---|---|
| Upload MP3 -> detect chords | Return valid chord list |
| Select guitar -> change to piano | Chord diagrams update |
| Transpose +2 semitones | All chord names shifted correctly |
| Generate lyrics | Non-empty lyric string returned |
| Save project -> load project | All state restored |

### 7.3 Performance Benchmarks

| Test | Target | Method |
|---|---|---|
| 3-min MP3 processing | < 30s | Automated timing |
| App startup | < 5s | Electron ready event |
| Chord diagram render | < 50ms | React profiler |
| Export PDF | < 10s | Timing measurement |

---

*FRS v1.0 — Cần sign-off từ Tech Lead và Product Manager trước khi bắt đầu Sprint 1.*

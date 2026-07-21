import React, { useState, useRef, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Music2,
  ChevronUp,
  ChevronDown,
  Clock,
  Key,
  Activity,
  Upload,
  AlertCircle,
  Loader2,
  Wand2,
  FileText,
  LayoutGrid,
  User,
  ArrowUpCircle,
  Pencil,
  Check,
  X,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { cn } from '../utils/cn'
import { useStore } from '../store/useStore'
import { ChordDiagramsList } from './ChordDiagramsList'

// ── Helpers ─────────────────────────────────────────────────────────

// Chromatic scale for highest-note calculation
const NOTE_ORDER = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const FLAT_TO_SHARP: Record<string, string> = {
  Db: 'C#', Eb: 'D#', Fb: 'E', Gb: 'F#', Ab: 'G#', Bb: 'A#', Cb: 'B',
}

function rootNoteOf(chord: string): string {
  const m = chord.match(/^([A-G][#b]?)/)
  if (!m) return ''
  const root = m[1]
  return FLAT_TO_SHARP[root] ?? root
}

function highestNote(chords: string[]): string {
  let best = -1
  let bestNote = ''
  for (const c of chords) {
    const root = rootNoteOf(c)
    const idx = NOTE_ORDER.indexOf(root)
    if (idx > best) { best = idx; bestNote = root }
  }
  return bestNote
}

function formatKey(key: string): string {
  const m = key.match(/^([A-G][#b]?)\s*(major|minor)?/i)
  if (!m) return key
  const root = m[1]
  const quality = (m[2] || '').toLowerCase()
  return quality === 'minor' ? `${root}m` : root
}

function formatTime(seconds: number): string {
  if (isNaN(seconds) || seconds === Infinity) return '00:00'
  const min = Math.floor(seconds / 60)
  const sec = Math.floor(seconds % 60)
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
}

// ── Inline editable field ──────────────────────────────────────
function EditableField({
  value,
  placeholder,
  onSave,
  className = '',
}: {
  value: string
  placeholder: string
  onSave: (v: string) => void
  className?: string
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)

  const commit = () => { onSave(draft.trim()); setEditing(false) }
  const cancel = () => { setDraft(value); setEditing(false) }

  if (editing) {
    return (
      <span className="inline-flex items-center gap-1">
        <input
          autoFocus
          value={draft}
          onChange={e => setDraft(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') cancel() }}
          placeholder={placeholder}
          className={cn('bg-transparent border-b border-violet-500 focus:outline-none text-slate-100 placeholder-slate-600', className)}
        />
        <button onClick={commit} className="text-violet-400 hover:text-violet-300"><Check className="w-3.5 h-3.5" /></button>
        <button onClick={cancel} className="text-slate-500 hover:text-slate-300"><X className="w-3.5 h-3.5" /></button>
      </span>
    )
  }
  return (
    <span
      className={cn('group inline-flex items-center gap-1.5 cursor-pointer', className)}
      onClick={() => { setDraft(value); setEditing(true) }}
      title="Nhấn để chỉnh sửa"
    >
      {value ? <span>{value}</span> : <span className="text-slate-600 italic">{placeholder}</span>}
      <Pencil className="w-3 h-3 text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
    </span>
  )
}

export function ChordDisplay() {
  const navigate = useNavigate()
  const {
    currentProject,
    transposeChords,
    isProcessing,
    transcribeAudio,
    settings,
    updateCurrentProject,
  } = useStore()
  const isOffline = !settings?.openai_api_key
  const [semitones, setSemitones] = useState(0)
  const [transposing, setTransposing] = useState(false)
  const [transcribing, setTranscribing] = useState(false)
  const [transcribeLang, setTranscribeLang] = useState<string>('vi')
  const [transcribeElapsed, setTranscribeElapsed] = useState(0)
  const [viewMode, setViewMode] = useState<'sheet' | 'timeline'>(
    currentProject?.lyrics ? 'sheet' : 'timeline'
  )
  const [error, setError] = useState<string | null>(null)

  // ── Audio Playback & Waveform Sync ──────────────────
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [audioDuration, setAudioDuration] = useState(0)
  const [volume, setVolume] = useState(0.8)
  const [isMuted, setIsMuted] = useState(false)
  const [activeTrack, setActiveTrack] = useState<'mix' | 'vocals' | 'instruments'>('mix')

  const hasSeparatedTracks = !!(currentProject?.vocalsPath && currentProject?.instrumentsPath)

  // Map local audio path to media:// protocol URL dynamically based on activeTrack
  const audioUrl = useMemo(() => {
    if (!currentProject) return ''
    if (activeTrack === 'vocals' && currentProject.vocalsPath) {
      return `media://${currentProject.vocalsPath}`
    }
    if (activeTrack === 'instruments' && currentProject.instrumentsPath) {
      return `media://${currentProject.instrumentsPath}`
    }
    return currentProject.filePath ? `media://${currentProject.filePath}` : ''
  }, [activeTrack, currentProject?.filePath, currentProject?.vocalsPath, currentProject?.instrumentsPath])

  // Force reload and sync playhead on audioUrl change (track swap)
  const prevUrlRef = useRef(audioUrl)
  useEffect(() => {
    if (prevUrlRef.current !== audioUrl) {
      const audio = audioRef.current
      if (audio) {
        const lastTime = currentTime
        const wasPlaying = isPlaying
        
        audio.load()
        audio.currentTime = lastTime
        
        if (wasPlaying) {
          audio.play().catch(err => console.log('Seamless transition play error:', err))
        }
      }
      prevUrlRef.current = audioUrl
    }
  }, [audioUrl])

  // Deterministic pseudo-waveform generator
  const barHeights = useMemo(() => {
    if (!currentProject) return []
    const count = 120
    const seed = currentProject.id + currentProject.name
    const heights: number[] = []
    let s = 0
    for (let i = 0; i < seed.length; i++) {
      s += seed.charCodeAt(i)
    }
    const random = () => {
      const x = Math.sin(s++) * 10000
      return x - Math.floor(x)
    }

    for (let i = 0; i < count; i++) {
      const base = 0.15 + random() * 0.7
      const bell = Math.sin((i / count) * Math.PI)
      heights.push(base * (0.4 + 0.6 * bell))
    }

    // Add peak indicators at chord change times
    const duration = currentProject.duration || 120
    if (currentProject.chords && duration > 0) {
      currentProject.chords.forEach(c => {
        const ratio = c.time / duration
        const index = Math.floor(ratio * count)
        if (index >= 0 && index < count) {
          heights[index] = Math.min(1.0, heights[index] + 0.4)
          if (index > 0) heights[index - 1] = Math.min(0.9, heights[index - 1] + 0.2)
          if (index < count - 1) heights[index + 1] = Math.min(0.9, heights[index + 1] + 0.2)
        }
      })
    }
    return heights
  }, [currentProject?.id, currentProject?.name, currentProject?.chords, currentProject?.duration])

  // Canvas drawing loop
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || barHeights.length === 0) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, canvas.width, canvas.height)

    const barCount = barHeights.length
    const gap = 2
    const totalGapsWidth = gap * (barCount - 1)
    const barWidth = (canvas.width - totalGapsWidth) / barCount

    const duration = audioDuration || currentProject?.duration || 1

    barHeights.forEach((h, i) => {
      const barTime = (i / barCount) * duration
      const isPlayed = barTime <= currentTime

      const height = h * (canvas.height - 4)
      const y = canvas.height - height
      const x = i * (barWidth + gap)

      if (isPlayed) {
        ctx.fillStyle = '#a78bfa' // violet-400
      } else {
        ctx.fillStyle = '#334155' // slate-700
      }

      ctx.beginPath()
      if (ctx.roundRect) {
        ctx.roundRect(x, y, barWidth, height, 1.5)
      } else {
        ctx.rect(x, y, barWidth, height)
      }
      ctx.fill()
    })
  }, [currentTime, audioDuration, barHeights, currentProject?.duration])

  // Sync volume with element
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume
    }
  }, [volume, isMuted])

  // Scroll to active chord in timeline view
  const activeChordIndex = useMemo(() => {
    if (!currentProject) return -1
    return currentProject.chords.findIndex(c => currentTime >= c.time && currentTime < c.time + c.duration)
  }, [currentProject?.chords, currentTime])

  useEffect(() => {
    if (viewMode === 'timeline' && activeChordIndex !== -1) {
      const element = document.getElementById(`chord-card-${activeChordIndex}`)
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
      }
    }
  }, [activeChordIndex, viewMode])

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime)
    }
  }

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setAudioDuration(audioRef.current.duration)
      // Check if we need to restore the previous playhead time
      if (Math.abs(audioRef.current.currentTime - currentTime) > 0.1) {
        audioRef.current.currentTime = currentTime
      }
      if (isPlaying) {
        audioRef.current.play().catch(err => console.log('Swapped track play error:', err))
      }
    }
  }

  const handlePlayPause = () => {
    if (!audioRef.current) return
    if (isPlaying) {
      audioRef.current.pause()
      setIsPlaying(false)
    } else {
      audioRef.current.play().catch(err => console.log('Playback error:', err))
      setIsPlaying(true)
    }
  }

  const handleStop = () => {
    if (!audioRef.current) return
    audioRef.current.pause()
    audioRef.current.currentTime = 0
    setIsPlaying(false)
    setCurrentTime(0)
  }

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const clickX = e.clientX - rect.left
    const ratio = clickX / rect.width
    const duration = audioDuration || currentProject?.duration || 1
    const newTime = ratio * duration
    if (audioRef.current) {
      audioRef.current.currentTime = newTime
      setCurrentTime(newTime)
    }
  }

  if (!currentProject || currentProject.chords.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-8 animate-fade-in">
        <Music2 className="w-12 h-12 text-slate-600 mb-4" />
        <h3 className="text-lg font-semibold text-slate-300 mb-2">Chưa có hợp âm</h3>
        <p className="text-slate-500 text-sm mb-6">Upload file audio để phân tích hợp âm.</p>
        <button
          onClick={() => navigate('/upload')}
          className="flex items-center gap-2 px-4 py-2.5 bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium rounded-lg transition-colors"
        >
          <Upload className="w-4 h-4" />
          Tải nhạc lên
        </button>
      </div>
    )
  }

  const handleTranspose = async (delta: number) => {
    const newSemitones = semitones + delta
    setTransposing(true)
    try {
      await transposeChords(delta)
      setSemitones(newSemitones)
    } finally {
      setTransposing(false)
    }
  }

  const handleTranscribe = async () => {
    setTranscribing(true)
    setTranscribeElapsed(0)
    setError(null)
    const start = Date.now()
    const timer = setInterval(() => {
      setTranscribeElapsed(Math.floor((Date.now() - start) / 1000))
    }, 1000)
    try {
      await transcribeAudio(transcribeLang || undefined)
      setViewMode('sheet')
    } catch (err: any) {
      setError(err?.message || String(err))
    } finally {
      clearInterval(timer)
      setTranscribing(false)
    }
  }

  const transcribeStatusMsg = transcribing
    ? transcribeElapsed < 8
      ? (isOffline ? '⏳ Load model Whisper...' : '⏳ Kết nối API...')
      : `🎙️ Đang chuyển soạn 30s đầu... ${transcribeElapsed}s / ~120s`
    : null

  const LangSelector = () => (
    <select
      id="select-transcribe-lang"
      value={transcribeLang}
      onChange={e => setTranscribeLang(e.target.value)}
      disabled={transcribing || isProcessing}
      className="text-xs px-2 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 focus:outline-none focus:border-violet-500 disabled:opacity-40"
      title="Chọn ngôn ngữ lời bài hát để Whisper nhận diện chính xác hơn"
    >
      <option value="vi">🇻🇳 Tiếng Việt</option>
      <option value="en">🇺🇸 English</option>
      <option value="">🌐 Tự động</option>
    </select>
  )

  const uniqueChords = [...new Set(currentProject.chords.map((c) => c.chord))]
  const topNote = highestNote(uniqueChords)
  const displayKey = formatKey(currentProject.key)
  const isMinorKey = currentProject.key.toLowerCase().includes('minor')
  const durationMin = Math.floor(currentProject.duration / 60)
  const durationSec = Math.round(currentProject.duration % 60)
  const durationStr = durationMin > 0
    ? `${durationMin}:${String(durationSec).padStart(2, '0')}`
    : `${durationSec}s`
  const keyBadgeClass = isMinorKey
    ? 'bg-indigo-900/50 border-indigo-700/60 text-indigo-300'
    : 'bg-amber-900/40 border-amber-700/60 text-amber-300'

  const renderChordSheet = (text: string) => {
    if (!text) return null
    let chordInstanceIndex = 0

    return text.split('\n').map((line, idx) => {
      const trimmed = line.strip ? line.strip() : line.trim()
      if (!trimmed) {
        return <div key={idx} className="h-4" />
      }

      // Section title like [Verse 1] or [Chorus]
      if (trimmed.startsWith('[') && (trimmed.endsWith(']') || trimmed.includes(':'))) {
        return (
          <div key={idx} className="text-slate-500 font-bold text-xs uppercase tracking-widest mt-6 mb-2">
            {trimmed}
          </div>
        )
      }

      // Parse bracketed chords (e.g. [F], [Em]) and render them aligned above the lyrics
      const parts = line.split(/(\[[A-G][^\]]*\])/g)
      const segments: { chord: string; text: string; globalIndex?: number }[] = []
      let currentChord = ""

      for (const part of parts) {
        if (part.startsWith('[') && part.endsWith(']')) {
          currentChord = part.slice(1, -1)
        } else {
          segments.push({
            chord: currentChord,
            text: part,
            ...(currentChord ? { globalIndex: chordInstanceIndex++ } : {})
          })
          currentChord = ""
        }
      }

      if (currentChord) {
        segments.push({
          chord: currentChord,
          text: "",
          globalIndex: chordInstanceIndex++
        })
      }

      const hasChords = segments.some(s => s.chord)

      return (
        <div key={idx} className={cn(
          "min-h-[1.5rem] py-0.5 flex flex-wrap items-end",
          hasChords ? "pt-5" : ""
        )}>
          {segments.map((seg, sIdx) => {
            if (seg.chord) {
              const isActive = seg.globalIndex === activeChordIndex
              return (
                <span key={sIdx} className="inline-flex flex-col relative align-bottom">
                  <span className={cn(
                    "absolute -top-5 left-0 text-xs font-bold font-mono select-all leading-none transition-all duration-200",
                    isActive
                      ? "text-white bg-rose-600 px-1.5 py-0.5 rounded shadow-lg shadow-rose-600/40 -translate-y-0.5 scale-110 font-black z-10"
                      : "text-rose-500"
                  )}>
                    {seg.chord}
                  </span>
                  <span className="text-slate-300 font-sans text-sm tracking-wide whitespace-pre">
                    {seg.text}
                  </span>
                </span>
              )
            }
            return (
              <span key={sIdx} className="text-slate-300 font-sans text-sm tracking-wide whitespace-pre align-bottom">
                {seg.text}
              </span>
            )
          })}
        </div>
      )
    })
  }

  return (
    <div className="p-8 max-w-5xl animate-slide-up">

      {/* ── Song Info Card ──────────────────────────────────────── */}
      <div className="mb-6 p-5 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 border border-slate-700/60 shadow-xl shadow-black/30">
        <div className="flex flex-col sm:flex-row sm:items-start gap-4">

          {/* Album-art placeholder */}
          <div className="flex-shrink-0 w-16 h-16 rounded-xl bg-gradient-to-br from-violet-600/30 to-indigo-600/30 border border-violet-700/30 flex items-center justify-center">
            <Music2 className="w-7 h-7 text-violet-400" />
          </div>

          {/* Title + artist + meta */}
          <div className="flex-1 min-w-0">
            {/* Song title — inline editable */}
            <h2 className="text-xl font-bold text-slate-100 mb-0.5 leading-tight">
              <EditableField
                value={currentProject.name}
                placeholder="Tên bài hát"
                onSave={name => updateCurrentProject({ name })}
                className="text-xl font-bold"
              />
            </h2>

            {/* Artist — inline editable */}
            <p className="text-sm text-slate-400 mb-3 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-slate-600 flex-shrink-0" />
              <EditableField
                value={currentProject.artist || ''}
                placeholder="Nhập tên tác giả..."
                onSave={artist => updateCurrentProject({ artist })}
                className="text-sm text-slate-400"
              />
            </p>

            {/* Stats row */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Key badge */}
              <span className={cn(
                'flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold tracking-wide',
                keyBadgeClass
              )}>
                <Key className="w-3 h-3" />
                {displayKey}
                <span className="opacity-60 font-normal">{isMinorKey ? 'minor' : 'major'}</span>
              </span>

              {/* Highest vocal note */}
              {currentProject.highestVocalNote && currentProject.highestVocalNote !== 'Unknown' && (
                <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-emerald-700/50 bg-emerald-900/30 text-xs font-bold text-emerald-300" title="Nốt giọng hát cao nhất phát hiện qua phân tích âm tần">
                  <ArrowUpCircle className="w-3 h-3" />
                  Hát cao nhất: <span className="font-mono">{currentProject.highestVocalNote}</span>
                </span>
              )}

              {/* Highest instrument note */}
              {topNote && (
                <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-rose-700/50 bg-rose-900/30 text-xs font-bold text-rose-300" title="Hợp âm có nốt gốc cao nhất trong phần đệm">
                  <Music2 className="w-3 h-3" />
                  Đệm cao nhất: <span className="font-mono">{topNote}</span>
                </span>
              )}

              {/* Chord progression cadence loop */}
              {currentProject.chordProgression && (
                <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-violet-700/50 bg-violet-900/30 text-xs font-bold text-violet-300" title="Vòng hợp âm đặc trưng lặp lại nhiều nhất">
                  <LayoutGrid className="w-3 h-3" />
                  Vòng hợp âm: <span className="font-mono">{currentProject.chordProgression}</span>
                </span>
              )}

              {/* BPM */}
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-700 bg-slate-800/50 text-xs text-slate-400">
                <Activity className="w-3 h-3" />
                {Math.round(currentProject.tempo)} BPM
              </span>

              {/* Duration */}
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-700 bg-slate-800/50 text-xs text-slate-400">
                <Clock className="w-3 h-3" />
                {durationStr}
              </span>

              {/* Chord count */}
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-700 bg-slate-800/50 text-xs text-slate-400">
                <Music2 className="w-3 h-3" />
                {uniqueChords.length} hợp âm
              </span>

              {/* Transpose indicator */}
              {semitones !== 0 && (
                <span className={cn(
                  'flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-bold',
                  semitones > 0
                    ? 'border-violet-700/50 bg-violet-900/30 text-violet-300'
                    : 'border-indigo-700/50 bg-indigo-900/30 text-indigo-300'
                )}>
                  {semitones > 0 ? `+${semitones}` : semitones} semitone
                </span>
              )}

              {/* Capo Recommendation */}
              {semitones > 0 && (
                <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-amber-700/50 bg-amber-950/40 text-xs font-bold text-amber-300 animate-pulse" title="Đặt kẹp Capo ngăn này và chơi thế bấm tông gốc để nghe đúng cao độ hiện tại">
                  Capo ngăn {semitones}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Control row (Transpose & View Toggle) ───────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 p-4 rounded-xl bg-slate-900 border border-slate-800">
        {/* Transpose control */}
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Chuyển điệu:</span>
          <div className="flex items-center gap-2">
            <button
              id="btn-transpose-down"
              onClick={() => handleTranspose(-1)}
              disabled={transposing || isProcessing}
              className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-slate-300 disabled:opacity-40 transition-colors"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
            <span className={cn(
              'w-12 text-center text-sm font-mono font-bold rounded-lg px-2 py-1',
              semitones === 0 ? 'text-slate-400' : semitones > 0 ? 'text-violet-400' : 'text-indigo-400'
            )}>
              {semitones > 0 ? `+${semitones}` : semitones}
            </span>
            <button
              id="btn-transpose-up"
              onClick={() => handleTranspose(1)}
              disabled={transposing || isProcessing}
              className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-slate-300 disabled:opacity-40 transition-colors"
            >
              <ChevronUp className="w-4 h-4" />
            </button>
          </div>
          {semitones !== 0 && (
            <button
              onClick={() => { handleTranspose(-semitones); setSemitones(0) }}
              className="text-xs text-slate-500 hover:text-slate-300 px-2 py-1 rounded bg-slate-800 border border-slate-700 transition-colors"
            >
              Reset
            </button>
          )}
          {transposing && <span className="text-xs text-violet-400 animate-pulse">Đang chuyển...</span>}
        </div>

        {/* View toggle tabs */}
        <div className="flex p-0.5 rounded-lg bg-slate-950 border border-slate-800 self-start sm:self-auto">
          <button
            onClick={() => setViewMode('sheet')}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors',
              viewMode === 'sheet' ? 'bg-slate-800 text-slate-100' : 'text-slate-400 hover:text-slate-200'
            )}
          >
            <FileText className="w-3.5 h-3.5" />
            Bản hợp âm lời nhạc
          </button>
          <button
            onClick={() => setViewMode('timeline')}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors',
              viewMode === 'timeline' ? 'bg-slate-800 text-slate-100' : 'text-slate-400 hover:text-slate-200'
            )}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Dòng thời gian
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-950/40 border border-red-800/50 text-sm text-red-400">
          {error}
        </div>
      )}

      {/* Main Display Area */}
      <div className="mb-8">
        {viewMode === 'sheet' ? (
          <div>
            {currentProject.lyrics ? (
              <div className="space-y-3">
                <div className="flex flex-col items-end gap-2">
                  <div className="flex items-center gap-2">
                    <LangSelector />
                    <button
                      id="btn-re-transcribe"
                      onClick={handleTranscribe}
                      disabled={transcribing || isProcessing}
                      className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 disabled:opacity-40 transition-colors"
                      title={isOffline ? "Chạy Whisper cục bộ ngoại tuyến không cần mạng" : "Gọi OpenAI Whisper để lấy lời hát chính xác từ file nhạc của bạn"}
                    >
                      {transcribing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : '🎙️'}
                      <span>{transcribing ? 'Đang chuyển soạn...' : 'Chuyển soạn lại'}</span>
                    </button>
                  </div>
                  {transcribing && (
                    <div className="w-64">
                      <div className="flex justify-between items-center text-[10px] text-slate-400 mb-1 font-medium">
                        <span>{transcribeElapsed < 5 ? (isOffline ? '⏳ Nạp model Whisper...' : '⏳ Kết nối API...') : '🎙️ Đang chuyển soạn 30s đầu...'}</span>
                        <span>{Math.min(Math.round((transcribeElapsed / 25) * 100), 99)}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-850 rounded-full overflow-hidden border border-slate-800">
                        <div
                          className="h-full bg-gradient-to-r from-violet-500 to-indigo-500 rounded-full transition-all duration-300 ease-out"
                          style={{ width: `${Math.min(Math.round((transcribeElapsed / 25) * 100), 99)}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
                <div className="p-6 rounded-xl bg-slate-900 border border-slate-800 overflow-x-auto min-h-[300px]">
                  {renderChordSheet(currentProject.lyrics)}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center p-12 rounded-xl bg-slate-900 border border-slate-800 text-center min-h-[300px]">
                <Wand2 className="w-10 h-10 text-slate-600 mb-3" />
                <h4 className="text-slate-300 font-semibold text-sm mb-1">Chưa có lời nhạc đi kèm hợp âm</h4>
                <p className="text-slate-500 text-xs mb-4 max-w-sm">
                  Chuyển soạn audio sang lyrics bằng OpenAI Whisper.
                  <br />
                  <span className="text-violet-400 font-medium">✨ Ngoại tuyến tự động khi không có API Key!</span>
                </p>
                <div className="flex items-center gap-2 mb-4">
                  <span className="text-xs text-slate-500">Ngôn ngữ:</span>
                  <LangSelector />
                </div>
                <button
                  id="btn-transcribe-audio"
                  onClick={handleTranscribe}
                  disabled={transcribing || isProcessing}
                  className="flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold rounded-lg shadow-lg shadow-violet-900/20 transition-all"
                >
                  {transcribing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : '✨'}
                  {transcribing ? 'Đang chuyển soạn lời...' : 'Chuyển soạn lời hát từ Audio'}
                </button>
                {transcribing && (
                  <div className="mt-4 w-64">
                    <div className="flex justify-between items-center text-[10px] text-slate-400 mb-1 font-medium">
                      <span>{transcribeElapsed < 5 ? (isOffline ? '⏳ Nạp model Whisper...' : '⏳ Kết nối API...') : '🎙️ Đang chuyển soạn 30s đầu...'}</span>
                      <span>{Math.min(Math.round((transcribeElapsed / 25) * 100), 99)}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-850 rounded-full overflow-hidden border border-slate-800">
                      <div
                        className="h-full bg-gradient-to-r from-violet-500 to-indigo-500 rounded-full transition-all duration-300 ease-out"
                        style={{ width: `${Math.min(Math.round((transcribeElapsed / 25) * 100), 99)}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div>
            <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-widest mb-4">Timeline hợp âm</h3>
            <div className="space-y-2 max-h-96 overflow-y-auto pr-2">
              {currentProject.chords.map((chord, idx) => (
                <div
                  key={idx}
                  id={`chord-card-${idx}`}
                  className={cn(
                    "flex items-center gap-4 p-3 rounded-lg bg-slate-900 border transition-all duration-200",
                    idx === activeChordIndex
                      ? "border-violet-500 bg-violet-950/25 shadow-md shadow-violet-950/20 scale-[1.01]"
                      : "border-slate-800 hover:border-slate-700"
                  )}
                >
                  <div className="w-16 h-10 rounded-lg bg-gradient-to-br from-violet-600 to-indigo-500 flex items-center justify-center flex-shrink-0 shadow-md shadow-violet-900/30">
                    <span className="text-white font-bold text-sm">{chord.chord}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-violet-600/40 rounded-full"
                        style={{ width: `${Math.min((chord.duration / 4) * 100, 100)}%` }}
                      />
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-xs text-slate-400 font-mono">
                      {chord.time.toFixed(1)}s
                    </p>
                    <p className="text-[10px] text-slate-600 font-mono">
                      {chord.duration.toFixed(1)}s
                    </p>
                  </div>
                  {chord.confidence !== undefined && (
                    <div className={cn(
                      'text-[10px] px-1.5 py-0.5 rounded font-medium flex-shrink-0',
                      chord.confidence > 0.7 ? 'bg-emerald-900/50 text-emerald-400' :
                      chord.confidence > 0.4 ? 'bg-amber-900/50 text-amber-400' :
                                               'bg-slate-800 text-slate-500'
                    )}>
                      {Math.round(chord.confidence * 100)}%
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* SVG Chord Diagrams Grid (Guitar/Piano/Ukulele/etc.) */}
      <div className="mb-16">
        <ChordDiagramsList />
      </div>

      {/* Hidden HTML5 Audio Element */}
      {audioUrl && (
        <audio
          ref={audioRef}
          src={audioUrl}
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onEnded={() => setIsPlaying(false)}
        />
      )}

      {/* Persistent Glassmorphic Sticky Audio Player Bar */}
      {currentProject.filePath && (
        <div className="fixed bottom-0 left-0 right-0 z-50 bg-slate-950/85 backdrop-blur-md border-t border-slate-800/80 p-4 shadow-2xl transition-all duration-300 animate-slide-up">
          <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-center gap-4">
            
            {/* Playback Controls & Info */}
            <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-start">
              <div className="flex items-center gap-2">
                <button
                  onClick={handlePlayPause}
                  className="w-10 h-10 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white flex items-center justify-center shadow-lg shadow-violet-900/30 active:scale-95 transition-all duration-150"
                  title={isPlaying ? "Tạm dừng" : "Phát nhạc"}
                >
                  {isPlaying ? <Pause className="w-4 h-4 fill-white" /> : <Play className="w-4 h-4 fill-white translate-x-0.5" />}
                </button>
                <button
                  onClick={handleStop}
                  className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center border border-slate-700/50 transition-colors"
                  title="Dừng phát"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Song name info */}
              <div className="text-left ml-2 hidden sm:block max-w-[150px] md:max-w-[200px]">
                <p className="text-xs font-bold text-slate-200 truncate">{currentProject.name}</p>
                <p className="text-[10px] text-slate-500 truncate">{currentProject.artist || 'Chưa rõ tác giả'}</p>
              </div>
            </div>

            {/* Track Selector Toggles (Mix / Vocals / Instruments) */}
            {hasSeparatedTracks && (
              <div className="flex items-center bg-slate-905 border border-slate-800/80 p-0.5 rounded-lg text-[10px] font-bold flex-shrink-0 gap-0.5 shadow-inner shadow-black/40">
                <button
                  onClick={() => setActiveTrack('mix')}
                  className={cn(
                    "px-2.5 py-1 rounded-md transition-all duration-200",
                    activeTrack === 'mix'
                      ? "bg-violet-600 text-white shadow-md shadow-violet-900/30"
                      : "text-slate-400 hover:text-slate-200"
                  )}
                >
                  🌐 Cả bài
                </button>
                <button
                  onClick={() => setActiveTrack('vocals')}
                  className={cn(
                    "px-2.5 py-1 rounded-md transition-all duration-200",
                    activeTrack === 'vocals'
                      ? "bg-rose-600 text-white shadow-md shadow-rose-900/30"
                      : "text-slate-400 hover:text-slate-200"
                  )}
                >
                  🎙️ Ca sĩ
                </button>
                <button
                  onClick={() => setActiveTrack('instruments')}
                  className={cn(
                    "px-2.5 py-1 rounded-md transition-all duration-200",
                    activeTrack === 'instruments'
                      ? "bg-emerald-600 text-white shadow-md shadow-emerald-900/30"
                      : "text-slate-400 hover:text-slate-200"
                  )}
                >
                  🎸 Nhạc đệm
                </button>
              </div>
            )}

            {/* Waveform Canvas in center */}
            <div className="flex-1 w-full relative flex items-center h-9">
              <canvas
                ref={canvasRef}
                width={650}
                height={36}
                onClick={handleCanvasClick}
                className="w-full h-9 bg-slate-900/30 hover:bg-slate-900/50 rounded-lg cursor-pointer border border-slate-800/60 transition-colors"
              />
            </div>

            {/* Time Slider & Volume controls */}
            <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end">
              {/* Time display */}
              <div className="text-xs font-mono text-slate-400">
                {formatTime(currentTime)} / {formatTime(audioDuration || currentProject.duration || 0)}
              </div>

              {/* Volume Slider */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsMuted(!isMuted)}
                  className="text-slate-400 hover:text-slate-200 transition-colors"
                >
                  {isMuted || volume === 0 ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-violet-400" />}
                </button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={isMuted ? 0 : volume}
                  onChange={(e) => {
                    setVolume(parseFloat(e.target.value))
                    setIsMuted(false)
                  }}
                  className="w-16 md:w-20 accent-violet-500 bg-slate-800 rounded-lg appearance-none h-1 cursor-pointer"
                />
              </div>
            </div>

          </div>
        </div>
      )}
    </div>
  )
}

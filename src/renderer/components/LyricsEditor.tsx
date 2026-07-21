import React, { useState } from 'react'
import { Loader2, Wand2, Copy, Check, AlertTriangle, Upload } from 'lucide-react'
import { cn } from '../utils/cn'
import { useStore } from '../store/useStore'
import { useNavigate } from 'react-router-dom'

const STYLES = [
  { id: 'pop',     label: 'Pop',     emoji: '🎤' },
  { id: 'rock',    label: 'Rock',    emoji: '🎸' },
  { id: 'folk',    label: 'Folk',    emoji: '🪕' },
  { id: 'jazz',    label: 'Jazz',    emoji: '🎷' },
  { id: 'blues',   label: 'Blues',   emoji: '🎺' },
  { id: 'country', label: 'Country', emoji: '🤠' },
]

const MOODS = [
  { id: 'happy',       label: 'Vui tươi',    emoji: '😊' },
  { id: 'sad',         label: 'Buồn',        emoji: '😢' },
  { id: 'energetic',   label: 'Sôi nổi',    emoji: '⚡' },
  { id: 'melancholic', label: 'Hoài niệm',  emoji: '🌙' },
  { id: 'romantic',    label: 'Lãng mạn',   emoji: '💝' },
  { id: 'calm',        label: 'Nhẹ nhàng',  emoji: '🌸' },
]

const LANGUAGES = [
  { id: 'vi', label: 'Tiếng Việt' },
  { id: 'en', label: 'English' },
  { id: 'bilingual', label: 'Song ngữ' },
]

const LENGTHS = [
  { id: 'short',  label: 'Ngắn (1 verse)' },
  { id: 'medium', label: 'Vừa (2 verse + chorus)' },
  { id: 'long',   label: 'Dài (full)' },
]

export function LyricsEditor() {
  const navigate = useNavigate()
  const { currentProject, generateLyrics, isProcessing, updateCurrentProject, alignChordsToLyrics, transcribeAudio, settings } = useStore()
  const isOffline = !settings?.openai_api_key

  const [style, setStyle] = useState('pop')
  const [mood, setMood] = useState('happy')
  const [language, setLanguage] = useState('vi')
  const [length, setLength] = useState('medium')
  const [editedLyrics, setEditedLyrics] = useState(currentProject?.lyrics ?? '')
  const [generating, setGenerating] = useState(false)
  const [transcribing, setTranscribing] = useState(false)
  const [transcribeElapsed, setTranscribeElapsed] = useState(0)
  const [alignLoading, setAlignLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  if (!currentProject) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-8">
        <Wand2 className="w-12 h-12 text-slate-600 mb-4" />
        <h3 className="text-lg font-semibold text-slate-300 mb-2">Chưa có dự án</h3>
        <p className="text-slate-500 text-sm mb-6">Upload file audio trước để tạo lời nhạc.</p>
        <button onClick={() => navigate('/upload')} className="flex items-center gap-2 px-4 py-2.5 bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium rounded-lg transition-colors">
          <Upload className="w-4 h-4" /> Tải nhạc lên
        </button>
      </div>
    )
  }

  const handleGenerate = async () => {
    setGenerating(true)
    setError(null)
    try {
      const lyrics = await generateLyrics({ style, mood, language })
      setEditedLyrics(lyrics)
    } catch (err) {
      setError(String(err))
    } finally {
      setGenerating(false)
    }
  }

  const handleSaveLyrics = () => {
    updateCurrentProject({ lyrics: editedLyrics })
  }

  const handleAlignChords = async () => {
    setAlignLoading(true)
    setError(null)
    try {
      // Temporarily save current state of lyrics
      updateCurrentProject({ lyrics: editedLyrics })
      const aligned = await alignChordsToLyrics()
      setEditedLyrics(aligned)
    } catch (err) {
      setError(String(err))
    } finally {
      setAlignLoading(false)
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
      const aligned = await transcribeAudio()
      setEditedLyrics(aligned)
    } catch (err: any) {
      setError(err?.message || String(err))
    } finally {
      clearInterval(timer)
      setTranscribing(false)
    }
  }

  const handleCopy = async () => {
    await navigator.clipboard.writeText(editedLyrics)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="p-8 max-w-5xl animate-slide-up">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-slate-100 mb-2">Lời nhạc AI</h2>
        <p className="text-slate-400 text-sm">
          Tạo lời nhạc tự động dựa trên hợp âm từ bản nhạc: <strong className="text-slate-300">{currentProject.name}</strong>
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Controls */}
        <div className="space-y-6">
          {/* Style */}
          <div>
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-widest block mb-3">Phong cách</label>
            <div className="grid grid-cols-3 gap-2">
              {STYLES.map(({ id, label, emoji }) => (
                <button key={id} id={`btn-style-${id}`} onClick={() => setStyle(id)}
                  className={cn('p-3 rounded-lg border text-sm font-medium transition-all text-left', style === id ? 'bg-violet-950/60 border-violet-600 text-violet-200' : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700')}>
                  <span className="text-xl block mb-1">{emoji}</span>{label}
                </button>
              ))}
            </div>
          </div>

          {/* Mood */}
          <div>
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-widest block mb-3">Tâm trạng</label>
            <div className="grid grid-cols-3 gap-2">
              {MOODS.map(({ id, label, emoji }) => (
                <button key={id} id={`btn-mood-${id}`} onClick={() => setMood(id)}
                  className={cn('p-3 rounded-lg border text-sm font-medium transition-all text-left', mood === id ? 'bg-indigo-950/60 border-indigo-600 text-indigo-200' : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700')}>
                  <span className="text-xl block mb-1">{emoji}</span>{label}
                </button>
              ))}
            </div>
          </div>

          {/* Language & Length */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-widest block mb-2">Ngôn ngữ</label>
              <div className="space-y-1.5">
                {LANGUAGES.map(({ id, label }) => (
                  <button key={id} id={`btn-lang-${id}`} onClick={() => setLanguage(id)}
                    className={cn('w-full text-left px-3 py-2 rounded-lg text-sm border transition-all', language === id ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700')}>
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-widest block mb-2">Độ dài</label>
              <div className="space-y-1.5">
                {LENGTHS.map(({ id, label }) => (
                  <button key={id} id={`btn-length-${id}`} onClick={() => setLength(id)}
                    className={cn('w-full text-left px-3 py-2 rounded-lg text-sm border transition-all', length === id ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700')}>
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Chord progression preview */}
          {currentProject.chords.length > 0 && (
            <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
              <p className="text-[10px] text-slate-500 uppercase tracking-widest mb-2">Hợp âm sẽ được dùng</p>
              <p className="text-sm text-slate-300 font-mono">
                {[...new Set(currentProject.chords.map((c) => c.chord))].slice(0, 8).join(' · ')}
                {currentProject.chords.length > 8 && ' ...'}
              </p>
            </div>
          )}

          {/* Generate button */}
          <button
            id="btn-generate-lyrics"
            onClick={handleGenerate}
            disabled={generating || transcribing || isProcessing}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-semibold text-sm shadow-lg shadow-violet-900/40 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
            {generating ? 'Đang tạo lời nhạc...' : 'Tạo lời nhạc (Viết mới)'}
          </button>

          {/* Transcribe from audio button */}
          <button
            onClick={handleTranscribe}
            disabled={transcribing || isProcessing}
            className="w-full flex items-center justify-center gap-2 py-2 bg-violet-900/40 text-violet-300 border border-violet-850 hover:bg-violet-850 hover:text-white disabled:opacity-40 rounded-lg text-xs font-semibold transition-colors"
          >
            {transcribing ? <Loader2 className="w-4 h-4 animate-spin" /> : '🎙️'}
            {transcribing ? 'Đang chuyển soạn lời...' : 'Dịch từ Audio (Lời chính xác)'}
          </button>

          {transcribing && (
            <div className="w-full mt-2 bg-slate-900 border border-slate-800 p-3 rounded-xl">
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

          {error && (
            <div className="p-3 rounded-lg bg-red-950/40 border border-red-800/50 flex items-start gap-2 text-sm text-red-400">
              <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Lyrics editor */}
        <div className="flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Lời nhạc</label>
            <div className="flex gap-2">
              <button
                id="btn-align-chords"
                onClick={handleAlignChords}
                disabled={!editedLyrics || alignLoading || currentProject.chords.length === 0}
                className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-indigo-900/50 text-indigo-300 border border-indigo-700/50 hover:bg-indigo-850 hover:text-white disabled:opacity-40 transition-colors"
                title="Chèn các hợp âm đã phân tích vào vị trí phù hợp trong lời bài hát"
              >
                {alignLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : '🎵'}
                <span>Chèn hợp âm vào lời</span>
              </button>
              <button id="btn-copy-lyrics" onClick={handleCopy} disabled={!editedLyrics} className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-700 disabled:opacity-40 transition-colors">
                {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                {copied ? 'Đã copy' : 'Copy'}
              </button>
              <button id="btn-save-lyrics" onClick={handleSaveLyrics} disabled={!editedLyrics} className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-violet-900/50 text-violet-300 border border-violet-700/50 hover:bg-violet-800/50 disabled:opacity-40 transition-colors">
                Lưu
              </button>
            </div>
          </div>
          <textarea
            id="lyrics-textarea"
            value={editedLyrics}
            onChange={(e) => setEditedLyrics(e.target.value)}
            placeholder="Lời nhạc sẽ xuất hiện ở đây sau khi tạo..."
            className="flex-1 min-h-[400px] p-4 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 text-sm font-mono leading-relaxed resize-none focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600 transition-colors placeholder:text-slate-600"
          />
        </div>
      </div>
    </div>
  )
}

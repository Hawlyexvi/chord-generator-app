import React, { useState, useEffect } from 'react'
import {
  FileDown, FileJson, FileText, Music, Loader2, CheckCircle2, Upload,
  FileImage, Copy, Check, Eye,
} from 'lucide-react'
import { cn } from '../utils/cn'
import { useStore } from '../store/useStore'
import { IPCService } from '../utils/ipc'
import { useNavigate } from 'react-router-dom'
import { generateMusicXML } from '../utils/musicxml'
import { generatePDF } from '../utils/pdfExport'

type ExportFormat = 'json' | 'txt' | 'musicxml' | 'pdf'

interface ExportOption {
  id: ExportFormat
  label: string
  ext: string
  icon: React.ElementType
  description: string
  available: boolean
  badge?: string
}

const EXPORT_OPTIONS: ExportOption[] = [
  {
    id: 'pdf',
    label: 'PDF Chord Sheet',
    ext: 'pdf',
    icon: FileImage,
    description: 'Chord sheet in đẹp, có lời nhạc và hợp âm — có thể in trực tiếp',
    available: true,
    badge: 'MỚI',
  },
  {
    id: 'json',
    label: 'JSON',
    ext: 'json',
    icon: FileJson,
    description: 'Dữ liệu hợp âm đầy đủ, dùng cho lập trình',
    available: true,
  },
  {
    id: 'txt',
    label: 'Text',
    ext: 'txt',
    icon: FileText,
    description: 'Danh sách hợp âm dạng văn bản đơn giản',
    available: true,
  },
  {
    id: 'musicxml',
    label: 'MusicXML',
    ext: 'xml',
    icon: Music,
    description: 'Định dạng nhạc phổ, mở trong MuseScore / Sibelius',
    available: true,
  },
]

export function ExportPanel() {
  const navigate = useNavigate()
  const { currentProject } = useStore()
  const [selectedFormat, setSelectedFormat] = useState<ExportFormat>('pdf')
  const [exporting, setExporting] = useState(false)
  const [success, setSuccess] = useState(false)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [previewContent, setPreviewContent] = useState<string>('')

  // ── Preview generation ──────────────────────────────────
  useEffect(() => {
    if (!currentProject || selectedFormat === 'pdf' || selectedFormat === 'musicxml') {
      if (selectedFormat === 'pdf') setPreviewContent('(PDF — lưu file để xem)')
      if (selectedFormat === 'musicxml') setPreviewContent(generateTextContent('musicxml'))
      return
    }
    setPreviewContent(generateTextContent(selectedFormat))
  }, [selectedFormat, currentProject])

  if (!currentProject) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-8">
        <FileDown className="w-12 h-12 text-slate-600 mb-4" />
        <h3 className="text-lg font-semibold text-slate-300 mb-2">Chưa có dữ liệu để xuất</h3>
        <p className="text-slate-500 text-sm mb-6">Upload và phân tích file audio trước.</p>
        <button
          onClick={() => navigate('/upload')}
          className="flex items-center gap-2 px-4 py-2.5 bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium rounded-lg transition-colors"
        >
          <Upload className="w-4 h-4" /> Tải nhạc lên
        </button>
      </div>
    )
  }

  // ── Content generators ──────────────────────────────────
  function generateTextContent(format: ExportFormat): string {
    const { chords, key, tempo, name, artist, duration, lyrics, instrument } = currentProject!
    if (format === 'json') {
      return JSON.stringify({
        project: name,
        artist: artist || undefined,
        key,
        tempo: Math.round(tempo),
        instrument,
        duration: Math.round(duration),
        chords,
        lyrics: lyrics || undefined,
        exportedAt: new Date().toISOString(),
      }, null, 2)
    }
    if (format === 'txt') {
      const lines = [
        `Project: ${name}`,
        artist ? `Artist:  ${artist}` : '',
        `Key:     ${key}`,
        `Tempo:   ${Math.round(tempo)} BPM`,
        `Inst:    ${instrument}`,
        `Chords:  ${chords.length}`,
        '',
        '=== CHORD TIMELINE ===',
        ...chords.map((c) => `[${c.time.toFixed(1)}s]  ${c.chord.padEnd(8)} (${c.duration.toFixed(1)}s)`),
      ]
      if (lyrics) lines.push('', '=== LYRICS ===', lyrics)
      return lines.filter(Boolean).join('\n')
    }
    if (format === 'musicxml') {
      return generateMusicXML(name, artist || '', key, tempo, chords, duration)
    }
    return ''
  }

  // ── Export handler ──────────────────────────────────────
  const handleExport = async () => {
    setExporting(true)
    setError(null)
    setSuccess(false)
    try {
      const opt = EXPORT_OPTIONS.find((o) => o.id === selectedFormat)!
      const { name, artist, key, tempo, duration, chords, lyrics, instrument } = currentProject!

      if (selectedFormat === 'pdf') {
        // Generate PDF blob then save via IPC
        const blob = generatePDF(name, artist || '', key, tempo, duration, chords, lyrics || '', instrument)
        const savePath = await IPCService.saveFile({
          defaultPath: `${name}.pdf`,
          filters: [{ name: 'PDF', extensions: ['pdf'] }],
        })
        if (!savePath) { setExporting(false); return }

        // Convert blob to base64 then write via Electron
        const arrayBuf = await blob.arrayBuffer()
        const uint8 = new Uint8Array(arrayBuf)
        const binary = Array.from(uint8).map((b) => String.fromCharCode(b)).join('')
        const base64 = btoa(binary)

        // Write file via IPC (main process handles Buffer)
        await window.electronAPI!.fs.writeBinaryFile(savePath, base64)
        setSuccess(true)
        setTimeout(() => setSuccess(false), 3000)
        return
      }

      const content = generateTextContent(selectedFormat)
      const savePath = await IPCService.saveFile({
        defaultPath: `${name}.${opt.ext}`,
        filters: [{ name: opt.label, extensions: [opt.ext] }],
      })
      if (!savePath) { setExporting(false); return }
      await IPCService.writeFile(savePath, content)
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    } catch (err) {
      setError(String(err))
    } finally {
      setExporting(false)
    }
  }

  // ── Copy to clipboard ───────────────────────────────────
  const handleCopy = async () => {
    if (selectedFormat === 'pdf') return
    const content = generateTextContent(selectedFormat)
    await navigator.clipboard.writeText(content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const canCopy = selectedFormat !== 'pdf'
  const selectedOpt = EXPORT_OPTIONS.find((o) => o.id === selectedFormat)!

  return (
    <div className="p-6 max-w-5xl animate-slide-up">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-100 mb-1">Xuất file</h2>
        <p className="text-slate-400 text-sm">Xuất dữ liệu hợp âm và lời nhạc sang các định dạng khác nhau.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ── Left: Options ───────────────────────────── */}
        <div className="space-y-4">
          {/* Project summary */}
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
            <p className="text-sm font-semibold text-slate-200 mb-1">{currentProject.name}</p>
            {currentProject.artist && (
              <p className="text-xs text-slate-500 mb-2">{currentProject.artist}</p>
            )}
            <div className="flex flex-wrap gap-3 text-xs text-slate-500">
              <span className="flex items-center gap-1">🎵 {currentProject.chords.length} hợp âm</span>
              <span className="flex items-center gap-1">🎼 {currentProject.key}</span>
              <span className="flex items-center gap-1">♩ {Math.round(currentProject.tempo)} BPM</span>
              {currentProject.lyrics && <span className="flex items-center gap-1 text-emerald-400">✓ Lời nhạc</span>}
            </div>
          </div>

          {/* Format selection */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Định dạng</h3>
            {EXPORT_OPTIONS.map(({ id, label, icon: Icon, description, available, badge }) => (
              <button
                key={id}
                id={`btn-export-${id}`}
                disabled={!available}
                onClick={() => available && setSelectedFormat(id)}
                className={cn(
                  'w-full flex items-center gap-4 p-3.5 rounded-xl border text-left transition-all',
                  !available
                    ? 'opacity-40 cursor-not-allowed bg-slate-900 border-slate-800'
                    : selectedFormat === id
                    ? 'bg-violet-950/40 border-violet-700 shadow-lg shadow-violet-900/20'
                    : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                )}
              >
                <div className={cn('w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0',
                  selectedFormat === id ? 'bg-violet-900' : 'bg-slate-800')}>
                  <Icon className={cn('w-4 h-4', selectedFormat === id ? 'text-violet-400' : 'text-slate-500')} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-slate-200 text-sm">{label}</p>
                    {badge && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-violet-900/60 text-violet-300 border border-violet-700/50 font-semibold tracking-wide">
                        {badge}
                      </span>
                    )}
                    {!available && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-600 border border-slate-700">Sắp ra</span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{description}</p>
                </div>
                {selectedFormat === id && available && (
                  <div className="w-4 h-4 rounded-full bg-violet-600 flex items-center justify-center flex-shrink-0">
                    <CheckCircle2 className="w-3 h-3 text-white" />
                  </div>
                )}
              </button>
            ))}
          </div>

          {/* Action buttons */}
          <div className="flex gap-2">
            <button
              id="btn-export"
              onClick={handleExport}
              disabled={exporting || !selectedOpt.available}
              className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-violet-900/30"
            >
              {exporting
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : success
                ? <CheckCircle2 className="w-4 h-4" />
                : <FileDown className="w-4 h-4" />}
              {exporting ? 'Đang xuất...' : success ? 'Đã xuất thành công!' : `Lưu ${selectedOpt.label}`}
            </button>

            {canCopy && (
              <button
                id="btn-copy"
                onClick={handleCopy}
                title="Copy to clipboard"
                className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 transition-all"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>
            )}
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-950/40 border border-red-800/50 text-sm text-red-400">
              {error}
            </div>
          )}
        </div>

        {/* ── Right: Preview ───────────────────────────── */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Eye className="w-3.5 h-3.5 text-slate-500" />
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Xem trước</h3>
          </div>
          <div className="relative rounded-xl bg-slate-950 border border-slate-800 overflow-hidden h-[420px]">
            {selectedFormat === 'pdf' ? (
              /* PDF preview (visual mockup) */
              <div className="h-full flex flex-col items-center justify-center gap-3 p-6 text-center">
                <div className="w-full max-w-[200px] bg-slate-900 border border-slate-700 rounded-lg shadow-xl p-4 text-left">
                  {/* Mockup header */}
                  <div className="border-b border-violet-800/50 pb-2 mb-2">
                    <p className="text-xs font-bold text-slate-200 truncate">{currentProject.name}</p>
                    {currentProject.artist && (
                      <p className="text-[10px] text-slate-500 truncate">{currentProject.artist}</p>
                    )}
                    <div className="flex gap-1 mt-1 flex-wrap">
                      {[currentProject.key, `${Math.round(currentProject.tempo)} BPM`].map((v) => (
                        <span key={v} className="text-[8px] bg-slate-800 text-slate-400 px-1 rounded">{v}</span>
                      ))}
                    </div>
                  </div>
                  {/* Mockup chords */}
                  <div className="flex flex-wrap gap-1 mb-2">
                    {currentProject.chords.slice(0, 12).map((c, i) => (
                      <span key={i} className="text-[9px] font-bold text-violet-300">{c.chord}</span>
                    ))}
                    {currentProject.chords.length > 12 && (
                      <span className="text-[9px] text-slate-600">+{currentProject.chords.length - 12}</span>
                    )}
                  </div>
                  {/* Mockup lyrics */}
                  {currentProject.lyrics && (
                    <div className="space-y-0.5">
                      {currentProject.lyrics.split('\n').slice(0, 6).map((l, i) => (
                        <div key={i} className="h-[4px] rounded-full bg-slate-700 opacity-60"
                          style={{ width: `${Math.min(100, 40 + (l.length * 1.5))}%` }} />
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1.5 text-slate-500">
                  <FileImage className="w-3.5 h-3.5" />
                  <span className="text-xs">PDF Chord Sheet — nhấn Lưu để xuất</span>
                </div>
              </div>
            ) : (
              /* Text-based preview */
              <pre className="h-full overflow-auto p-4 text-[10px] font-mono text-slate-400 leading-relaxed whitespace-pre-wrap break-all">
                {previewContent}
              </pre>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

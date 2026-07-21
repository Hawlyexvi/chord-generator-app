import React, { useCallback, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Upload,
  Music,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  FileAudio,
  X,
  Info,
} from 'lucide-react'
import { cn } from '../utils/cn'
import { useStore } from '../store/useStore'
import { IPCService } from '../utils/ipc'

const SUPPORTED_FORMATS = ['mp3', 'wav', 'flac', 'ogg', 'm4a', 'aac']
const MAX_FILE_MB = 100

type UploadStatus = 'idle' | 'uploading' | 'processing' | 'done' | 'error'

interface FileInfo {
  name: string
  sizeMB: number
  format: string
  path: string
}

export function AudioUpload() {
  const navigate = useNavigate()
  const { processAudio, backendStatus, isProcessing, errorMessage, clearError } = useStore()

  const [status, setStatus] = useState<UploadStatus>('idle')
  const [fileInfo, setFileInfo] = useState<FileInfo | null>(null)
  const [isDragOver, setIsDragOver] = useState(false)
  const [progress, setProgress] = useState(0)
  const [localError, setLocalError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // ── File handling ───────────────────────────────────

  const validateFile = (file: File): string | null => {
    const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
    if (!SUPPORTED_FORMATS.includes(ext)) {
      return `Định dạng .${ext} không hỗ trợ. Chấp nhận: ${SUPPORTED_FORMATS.join(', ')}`
    }
    const sizeMB = file.size / 1024 / 1024
    if (sizeMB > MAX_FILE_MB) {
      return `File quá lớn (${sizeMB.toFixed(1)} MB). Tối đa ${MAX_FILE_MB} MB`
    }
    return null
  }

  const handleFile = useCallback(
    async (filePath: string, fileName: string, fileSize: number) => {
      clearError()
      setLocalError(null)
      const ext = fileName.split('.').pop()?.toLowerCase() ?? ''
      const sizeMB = fileSize / 1024 / 1024

      setFileInfo({ name: fileName, sizeMB, format: ext, path: filePath })
      setStatus('processing')
      setProgress(10)

      // Simulate progress steps
      const progressInterval = setInterval(() => {
        setProgress((p) => (p < 85 ? p + 5 : p))
      }, 800)

      try {
        await processAudio(filePath)
        clearInterval(progressInterval)
        setProgress(100)
        setStatus('done')
        setTimeout(() => navigate('/chords'), 1200)
      } catch (err) {
        clearInterval(progressInterval)
        setLocalError(String(err))
        setStatus('error')
      }
    },
    [processAudio, navigate, clearError]
  )

  // ── Dialog open ─────────────────────────────────────

  const openFileDialog = async () => {
    const path = await IPCService.openAudioFile()
    if (!path) return
    const name = path.split(/[\\/]/).pop() ?? 'unknown'
    const meta = await IPCService.getAudioMetadata(path).catch(() => ({ metadata: {} }))
    const size = (meta.metadata?.file_size_mb as number ?? 0) * 1024 * 1024
    await handleFile(path, name, size)
  }

  // ── Drag & drop ─────────────────────────────────────

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(true)
  }
  const onDragLeave = () => setIsDragOver(false)
  const onDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
    const file = e.dataTransfer.files[0]
    if (!file) return
    const validErr = validateFile(file)
    if (validErr) { setLocalError(validErr); return }
    // In Electron, File has a .path property (Node.js path)
    const path = (file as File & { path?: string }).path ?? file.name
    await handleFile(path, file.name, file.size)
  }

  const reset = () => {
    setStatus('idle')
    setFileInfo(null)
    setLocalError(null)
    setProgress(0)
    clearError()
  }

  const error = localError || errorMessage

  return (
    <div className="p-8 max-w-3xl animate-slide-up">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-slate-100 mb-2">Tải nhạc lên</h2>
        <p className="text-slate-400 text-sm">
          Upload file audio để AI phân tích hợp âm tự động.
        </p>
      </div>

      {/* Backend warning */}
      {backendStatus !== 'connected' && backendStatus !== 'unavailable' && (
        <div className="mb-6 p-3 rounded-lg bg-amber-950/40 border border-amber-800/50 flex items-center gap-2 text-sm text-amber-400">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          Python backend chưa kết nối — kết quả phân tích có thể không khả dụng.
        </div>
      )}

      {/* Drop zone */}
      {(status === 'idle' || status === 'error') && (
        <div
          id="drop-zone"
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          onClick={openFileDialog}
          className={cn(
            'border-2 border-dashed rounded-2xl p-16 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-200',
            isDragOver
              ? 'border-violet-500 bg-violet-950/20 scale-[1.01]'
              : 'border-slate-700 bg-slate-900/40 hover:border-violet-600 hover:bg-violet-950/10'
          )}
        >
          <div className={cn(
            'w-16 h-16 rounded-2xl flex items-center justify-center mb-5 transition-colors',
            isDragOver ? 'bg-violet-600' : 'bg-slate-800'
          )}>
            <Upload className={cn('w-8 h-8 transition-colors', isDragOver ? 'text-white' : 'text-slate-500')} />
          </div>
          <h3 className="text-lg font-semibold text-slate-200 mb-1.5">
            {isDragOver ? 'Thả file vào đây' : 'Kéo thả hoặc click để chọn'}
          </h3>
          <p className="text-sm text-slate-500 mb-5">Tối đa {MAX_FILE_MB} MB</p>
          <div className="flex gap-2 flex-wrap justify-center">
            {SUPPORTED_FORMATS.map((fmt) => (
              <span key={fmt} className="px-2 py-1 rounded bg-slate-800 text-slate-500 text-xs font-mono border border-slate-700 uppercase">
                {fmt}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Processing state */}
      {(status === 'processing' || status === 'uploading') && fileInfo && (
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-8">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-12 h-12 rounded-xl bg-violet-900/50 flex items-center justify-center flex-shrink-0">
              <FileAudio className="w-6 h-6 text-violet-400" />
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-slate-100 truncate">{fileInfo.name}</p>
              <p className="text-sm text-slate-500">
                {fileInfo.sizeMB.toFixed(1)} MB · {fileInfo.format.toUpperCase()}
              </p>
            </div>
          </div>

          {/* Progress bar */}
          <div className="mb-3">
            <div className="flex justify-between text-xs text-slate-500 mb-2">
              <span>
                {progress < 30 ? 'Đang tải file...' :
                 progress < 60 ? 'Phân tích âm thanh...' :
                 progress < 90 ? 'Nhận diện hợp âm...' :
                                  'Hoàn thành!'}
              </span>
              <span>{progress}%</span>
            </div>
            <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-violet-600 to-indigo-500 rounded-full transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-2 text-sm text-slate-400">
            <Loader2 className="w-4 h-4 animate-spin text-violet-400" />
            Đang phân tích hợp âm với AI...
          </div>
        </div>
      )}

      {/* Success */}
      {status === 'done' && fileInfo && (
        <div className="rounded-2xl bg-emerald-950/30 border border-emerald-800/50 p-8 flex items-center gap-4">
          <CheckCircle2 className="w-10 h-10 text-emerald-400 flex-shrink-0" />
          <div>
            <p className="font-semibold text-emerald-300 text-lg">Phân tích hoàn thành!</p>
            <p className="text-sm text-emerald-400/70 mt-1">Đang chuyển đến trang hợp âm...</p>
          </div>
        </div>
      )}

      {/* Error */}
      {status === 'error' && error && (
        <div className="mt-4 rounded-xl bg-red-950/40 border border-red-800/50 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="font-medium text-red-300">Phân tích thất bại</p>
            <p className="text-sm text-red-400/70 mt-1 break-words">{error}</p>
          </div>
          <button onClick={reset} className="text-red-500 hover:text-red-300">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Info box */}
      <div className="mt-6 p-4 rounded-xl bg-slate-900 border border-slate-800 flex items-start gap-3">
        <Info className="w-4 h-4 text-slate-500 flex-shrink-0 mt-0.5" />
        <div className="text-xs text-slate-500 space-y-1">
          <p>File audio sẽ được xử lý cục bộ trên máy tính của bạn — không upload lên internet.</p>
          <p>FFmpeg 8.1.2 đã được tích hợp sẵn, hỗ trợ chuyển đổi định dạng tự động.</p>
        </div>
      </div>

      {/* Hidden file input (fallback) */}
      <input
        ref={fileInputRef}
        type="file"
        accept={SUPPORTED_FORMATS.map((f) => `.${f}`).join(',')}
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0]
          if (!file) return
          const validErr = validateFile(file)
          if (validErr) { setLocalError(validErr); return }
          const path = (file as File & { path?: string }).path ?? file.name
          await handleFile(path, file.name, file.size)
        }}
      />
    </div>
  )
}

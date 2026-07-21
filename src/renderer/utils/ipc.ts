/**
 * IPC Service — communicates with Python backend via Electron contextBridge.
 *
 * Design:
 *  1. Renderer calls IPCService.processAudio(path)
 *  2. IPC sends { type: 'process_audio', id: 'req_1', filePath: path } to main
 *  3. Main writes JSON line to Python stdin
 *  4. Python responds with { type: 'process_audio_result', id: 'req_1', ... }
 *  5. Main forwards to renderer via 'python-response' event
 *  6. IPC resolves the pending promise
 */

// ── Types ─────────────────────────────────────────────
export interface Chord {
  chord: string
  time: number
  duration: number
  confidence?: number
}

export interface AudioProcessingResult {
  chords: Chord[]
  key: string
  tempo: number
  duration: number
  total_chords: number
  highestVocalNote?: string
  chordProgression?: string
  metadata?: Record<string, unknown>
  vocalsPath?: string
  instrumentsPath?: string
}

export interface LyricsResult {
  lyrics: string
  method: 'openai' | 'template' | string
}

export interface InstrumentMapping {
  instrument: string
  tunings: Record<string, string[]>
  default_tuning: string
  string_count: number
}

export interface TuningResult {
  instrument: string
  tuning_name: string
  tuning: string[]
  available_tunings: string[]
}

export interface AppSettings {
  default_instrument: string
  default_tuning: string
  default_style: string
  default_mood: string
  default_language: string
  theme: 'dark' | 'light' | 'system'
  openai_api_key: string
  use_local_llm: boolean
  ollama_model?: string
  ollama_base_url?: string
  [key: string]: unknown
}

type PendingRequest = {
  resolve: (value: unknown) => void
  reject: (reason: unknown) => void
  timeoutId: ReturnType<typeof setTimeout>
}

// ── Service class ─────────────────────────────────────
class IPCServiceClass {
  private requestCounter = 0
  private pendingRequests = new Map<string, PendingRequest>()
  private initialized = false
  private REQUEST_TIMEOUT = 60_000 // 60s

  initialize(): void {
    if (this.initialized) return

    window.electronAPI?.python.onResponse((data) => {
      const response = data as Record<string, unknown>
      const id = response.id as string | undefined
      if (!id) return

      const pending = this.pendingRequests.get(id)
      if (!pending) return

      clearTimeout(pending.timeoutId)
      this.pendingRequests.delete(id)

      if (response.error) {
        pending.reject(new Error(String(response.error)))
      } else {
        pending.resolve(response)
      }
    })

    window.electronAPI?.python.onCrashed(() => {
      // Reject all pending requests on crash
      for (const [id, pending] of this.pendingRequests) {
        clearTimeout(pending.timeoutId)
        pending.reject(new Error('Python backend crashed'))
        this.pendingRequests.delete(id)
      }
    })

    this.initialized = true
  }

  cleanup(): void {
    window.electronAPI?.removeAllListeners('python-response')
    window.electronAPI?.removeAllListeners('python-crashed')
    for (const [, pending] of this.pendingRequests) {
      clearTimeout(pending.timeoutId)
      pending.reject(new Error('IPCService cleaned up'))
    }
    this.pendingRequests.clear()
    this.initialized = false
  }

  private send<T>(type: string, payload: Record<string, unknown> = {}, timeout: number = this.REQUEST_TIMEOUT): Promise<T> {
    if (!window.electronAPI) {
      return Promise.reject(new Error('Electron API not available (running in browser?)'))
    }
    if (!this.initialized) this.initialize()

    return new Promise<T>((resolve, reject) => {
      const id = `req_${++this.requestCounter}_${Date.now()}`

      const timeoutId = setTimeout(() => {
        this.pendingRequests.delete(id)
        reject(new Error(`Request timeout after ${timeout / 1000}s: ${type}`))
      }, timeout)

      this.pendingRequests.set(id, {
        resolve: resolve as (value: unknown) => void,
        reject,
        timeoutId,
      })

      window.electronAPI!.python.send({ type, id, ...payload }).catch((err: any) => {
        clearTimeout(timeoutId)
        this.pendingRequests.delete(id)
        reject(err)
      })
    })
  }

  // ── Public API ───────────────────────────────────────

  async ping(): Promise<boolean> {
    try {
      await this.send<{ status: string }>('ping')
      return true
    } catch {
      return false
    }
  }

  async processAudio(filePath: string): Promise<AudioProcessingResult> {
    return this.send<AudioProcessingResult>('process_audio', { filePath }, 180_000) // 3 minutes timeout
  }

  async generateLyrics(options: {
    chordProgression: string[]
    style?: string
    mood?: string
    language?: string
    rhymeScheme?: string
    length?: string
    key?: string
    tempo?: number
  }): Promise<LyricsResult> {
    return this.send<LyricsResult>('generate_lyrics', options, 120_000) // 2 minutes timeout
  }

  async getInstrumentMappings(instrument: string): Promise<InstrumentMapping> {
    return this.send<InstrumentMapping>('get_instrument_mappings', { instrument })
  }

  async transposeChords(chords: string[], semitones: number, lyrics?: string): Promise<{
    original: string[]
    transposed: string[]
    semitones: number
    transposedLyrics?: string
  }> {
    return this.send('transpose_chords', { chords, semitones, ...(lyrics !== undefined ? { lyrics } : {}) })
  }

  async getTuning(instrument: string, tuning: string): Promise<TuningResult> {
    return this.send<TuningResult>('get_tuning', { instrument, tuning })
  }

  async saveTuning(instrument: string, name: string, notes: string[]): Promise<{ saved: boolean }> {
    return this.send('save_tuning', { instrument, name, notes })
  }

  async detectKey(filePath: string): Promise<{ key: string }> {
    return this.send('detect_key', { filePath })
  }

  async getSettings(): Promise<AppSettings> {
    const result = await this.send<{ settings: AppSettings }>('get_settings')
    return result.settings
  }

  async saveSettings(settings: Partial<AppSettings>): Promise<{ saved: boolean }> {
    return this.send('save_settings', { settings })
  }

  async getAudioMetadata(filePath: string): Promise<{ metadata: Record<string, unknown> }> {
    return this.send('get_audio_metadata', { filePath })
  }

  async alignChordsToLyrics(chords: any[], lyrics: string): Promise<{ alignedLyrics: string }> {
    return this.send('align_chords_to_lyrics', { chords, lyrics })
  }

  async transcribeAudio(filePath: string, chords: any[], duration: number, language?: string, vocalsPath?: string): Promise<{ lyrics: string; alignedLyrics: string }> {
    // 5 min timeout: plenty of headroom for slow CPUs, though 10s chunk finishes in 15-40s
    return this.send('transcribe_audio', { filePath, chords, duration, language: language || null, ...(vocalsPath ? { vocalsPath } : {}) }, 300_000)
  }

  // ── File dialogs (via Electron main, not Python) ──────

  async openAudioFile(): Promise<string | null> {
    if (!window.electronAPI) return null
    return window.electronAPI.dialog.openFile([
      { name: 'Audio Files', extensions: ['mp3', 'wav', 'flac', 'ogg', 'm4a', 'aac'] },
    ])
  }

  async saveFile(options?: Record<string, unknown>): Promise<string | null> {
    if (!window.electronAPI) return null
    return window.electronAPI.dialog.saveFile(options)
  }

  async readFile(path: string): Promise<string> {
    if (!window.electronAPI) throw new Error('No Electron API')
    const result = await window.electronAPI.fs.readFile(path)
    if (!result.success) throw new Error(result.error)
    return result.data!
  }

  async writeFile(path: string, content: string): Promise<void> {
    if (!window.electronAPI) throw new Error('No Electron API')
    const result = await window.electronAPI.fs.writeFile(path, content)
    if (!result.success) throw new Error(result.error)
  }

  async restartPython(): Promise<void> {
    await window.electronAPI?.python.restart()
  }
}

// ── Singleton export ──────────────────────────────────
export const IPCService = new IPCServiceClass()

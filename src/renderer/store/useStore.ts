/**
 * Zustand store — global application state.
 */
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { IPCService, type Chord, type AppSettings } from '../utils/ipc'

// ── Domain types ──────────────────────────────────────
export interface Project {
  id: string
  name: string
  artist: string
  filePath?: string
  chords: Chord[]
  key: string
  tempo: number
  duration: number
  instrument: string
  tuning: string
  lyrics: string
  highestVocalNote?: string
  chordProgression?: string
  vocalsPath?: string
  instrumentsPath?: string
  createdAt: string
  updatedAt: string
}

// ── State & actions ───────────────────────────────────
export interface AppState {
  // Status
  isInitialized: boolean
  isProcessing: boolean
  backendStatus: 'connecting' | 'connected' | 'error' | 'unavailable'
  appVersion: string
  errorMessage: string | null

  // Data
  projects: Project[]
  currentProject: Project | null
  settings: AppSettings

  // ── Actions ────────────────────────────────────────
  initialize: () => Promise<void>
  setBackendStatus: (s: AppState['backendStatus']) => void

  // Projects
  createProject: (name: string) => Project
  setCurrentProject: (p: Project | null) => void
  updateCurrentProject: (updates: Partial<Project>) => void
  deleteProject: (id: string) => void
  saveProject: () => void

  // Processing
  processAudio: (filePath: string) => Promise<void>
  generateLyrics: (opts: {
    style: string
    mood: string
    language: string
    rhymeScheme?: string
  }) => Promise<string>
  alignChordsToLyrics: (lyrics?: string) => Promise<string>
  transcribeAudio: (language?: string) => Promise<string>
  transposeChords: (semitones: number) => Promise<void>

  // Settings
  updateSettings: (updates: Partial<AppSettings>) => Promise<void>

  // Misc
  setError: (msg: string | null) => void
  clearError: () => void
}

// ── Default settings ──────────────────────────────────
const DEFAULT_SETTINGS: AppSettings = {
  default_instrument: 'guitar',
  default_tuning: 'standard',
  default_style: 'pop',
  default_mood: 'happy',
  default_language: 'vi',
  theme: 'dark',
  openai_api_key: '',
  openai_api_base: '',
  use_local_llm: false,
  ollama_model: 'llama3',
  ollama_base_url: 'http://localhost:11434',
  enable_vocal_separation: false,
}

// ── Store ─────────────────────────────────────────────
export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      // ── Initial state ─────────────────────────────
      isInitialized: false,
      isProcessing: false,
      backendStatus: 'connecting',
      appVersion: '1.0.0',
      errorMessage: null,

      projects: [],
      currentProject: null,
      settings: DEFAULT_SETTINGS,

      // ── Initialize ────────────────────────────────
      initialize: async () => {
        if (!window.electronAPI) {
          set({ isInitialized: true, backendStatus: 'unavailable' })
          return
        }

        IPCService.initialize()

        // Get app version
        const version = await window.electronAPI.app.version().catch(() => '1.0.0')
        set({ appVersion: version })

        // Load settings from Python backend
        try {
          const settings = await IPCService.getSettings()
          set({ settings: { ...DEFAULT_SETTINGS, ...settings } })
        } catch {
          // Use defaults
        }

        set({ isInitialized: true })
      },

      setBackendStatus: (s) => set({ backendStatus: s }),

      // ── Projects ──────────────────────────────────
      createProject: (name) => {
        const { settings } = get()
        const project: Project = {
          id: `proj_${Date.now()}`,
          name,
          artist: '',
          chords: [],
          key: 'C major',
          tempo: 120,
          duration: 0,
          instrument: settings.default_instrument,
          tuning: settings.default_tuning,
          lyrics: '',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
        set((state) => ({
          projects: [project, ...state.projects],
          currentProject: project,
        }))
        return project
      },

      setCurrentProject: (p) => set({ currentProject: p }),

      updateCurrentProject: (updates) => {
        set((state) => {
          if (!state.currentProject) return state
          const updated = {
            ...state.currentProject,
            ...updates,
            updatedAt: new Date().toISOString(),
          }
          return {
            currentProject: updated,
            projects: state.projects.map((p) => (p.id === updated.id ? updated : p)),
          }
        })
      },

      deleteProject: (id) => {
        set((state) => ({
          projects: state.projects.filter((p) => p.id !== id),
          currentProject: state.currentProject?.id === id ? null : state.currentProject,
        }))
      },

      saveProject: () => {
        const { currentProject } = get()
        if (!currentProject) return
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === currentProject.id
              ? { ...currentProject, updatedAt: new Date().toISOString() }
              : p
          ),
        }))
      },

      // ── Processing ────────────────────────────────
      processAudio: async (filePath) => {
        set({ isProcessing: true, errorMessage: null })
        try {
          const result = await IPCService.processAudio(filePath)
          const { currentProject, createProject } = get()

          // Auto-create project if none exists
          let project = currentProject
          if (!project) {
            const filename = filePath.split(/[\\/]/).pop() ?? 'Untitled'
            project = createProject(filename.replace(/\.[^.]+$/, ''))
          }

          get().updateCurrentProject({
            filePath,
            chords: result.chords,
            key: result.key,
            tempo: result.tempo,
            duration: result.duration,
            highestVocalNote: result.highestVocalNote,
            chordProgression: result.chordProgression,
            vocalsPath: result.vocalsPath,
            instrumentsPath: result.instrumentsPath,
          })
        } catch (error) {
          set({ errorMessage: `Audio processing failed: ${String(error)}` })
          throw error
        } finally {
          set({ isProcessing: false })
        }
      },

      generateLyrics: async (opts) => {
        const { currentProject } = get()
        if (!currentProject) throw new Error('No active project')

        set({ isProcessing: true, errorMessage: null })
        try {
          const result = await IPCService.generateLyrics({
            chordProgression: currentProject.chords.map((c) => c.chord),
            key: currentProject.key,
            tempo: currentProject.tempo,
            ...opts,
          })
          get().updateCurrentProject({ lyrics: result.lyrics })
          return result.lyrics
        } catch (error) {
          set({ errorMessage: `Lyrics generation failed: ${String(error)}` })
          throw error
        } finally {
          set({ isProcessing: false })
        }
      },

      alignChordsToLyrics: async (lyrics?: string) => {
        const { currentProject } = get()
        if (!currentProject) throw new Error('No active project')
        const targetLyrics = lyrics || currentProject.lyrics
        if (!targetLyrics) throw new Error('No lyrics available to align')

        set({ isProcessing: true, errorMessage: null })
        try {
          const result = await IPCService.alignChordsToLyrics(
            currentProject.chords,
            targetLyrics
          )
          get().updateCurrentProject({ lyrics: result.alignedLyrics })
          return result.alignedLyrics
        } catch (error) {
          set({ errorMessage: `Chords alignment failed: ${String(error)}` })
          throw error
        } finally {
          set({ isProcessing: false })
        }
      },

      transcribeAudio: async (language?: string) => {
        const { currentProject } = get()
        if (!currentProject) throw new Error('No active project')
        if (!currentProject.filePath) throw new Error('No audio file loaded for this project')

        set({ isProcessing: true, errorMessage: null })
        try {
          const result = await IPCService.transcribeAudio(
            currentProject.filePath,
            currentProject.chords,
            currentProject.duration,
            language,
            currentProject.vocalsPath
          )
          // Automatically save the aligned lyrics with chords to the project
          get().updateCurrentProject({ lyrics: result.alignedLyrics || result.lyrics })
          get().saveProject()
          return result.lyrics
        } catch (error) {
          set({ errorMessage: `Transcription failed: ${String(error)}` })
          throw error
        } finally {
          set({ isProcessing: false })
        }
      },

      transposeChords: async (semitones) => {
        const { currentProject } = get()
        if (!currentProject) return

        const chordNames = currentProject.chords.map((c) => c.chord)
        const currentLyrics = currentProject.lyrics || ""

        // Single IPC call: Python transposes both chord list AND lyrics text at once
        const result = await IPCService.transposeChords(chordNames, semitones, currentLyrics || undefined)

        const transposedChords = currentProject.chords.map((c, i) => ({
          ...c,
          chord: result.transposed[i] ?? c.chord,
        }))

        get().updateCurrentProject({ 
          chords: transposedChords,
          lyrics: result.transposedLyrics ?? currentLyrics
        })
        get().saveProject()
      },

      // ── Settings ──────────────────────────────────
      updateSettings: async (updates) => {
        const newSettings = { ...get().settings, ...updates }
        set({ settings: newSettings })
        try {
          await IPCService.saveSettings(newSettings)
        } catch (error) {
          console.error('Failed to save settings:', error)
        }
      },

      // ── Error handling ────────────────────────────
      setError: (msg) => set({ errorMessage: msg }),
      clearError: () => set({ errorMessage: null }),
    }),
    {
      name: 'megaplan-storage',
      // Only persist non-sensitive data
      partialize: (state) => ({
        projects: state.projects,
        settings: {
          ...state.settings,
          openai_api_key: '', // Never persist API key to localStorage
        },
      }),
    }
  )
)

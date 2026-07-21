/**
 * Preload script — runs in a privileged context before page loads.
 * Uses contextBridge to safely expose Electron APIs to renderer.
 */
import { contextBridge, ipcRenderer } from 'electron'

// ── Type definitions ──────────────────────────────────
export type PythonCommand = Record<string, unknown> & { type: string }
export type PythonResponse = Record<string, unknown>

export interface ElectronAPI {
  // Python backend
  python: {
    send: (command: PythonCommand) => Promise<{ success: boolean; error?: string }>
    onResponse: (callback: (data: PythonResponse) => void) => void
    onCrashed: (callback: (data: unknown) => void) => void
    onError: (callback: (data: unknown) => void) => void
    restart: () => Promise<{ success: boolean }>
  }
  // App info
  app: {
    version: () => Promise<string>
    isDev: () => Promise<boolean>
    platform: () => Promise<string>
  }
  // File dialogs
  dialog: {
    openFile: (filters?: { name: string; extensions: string[] }[]) => Promise<string | null>
    saveFile: (options?: Record<string, unknown>) => Promise<string | null>
  }
  // File system
  fs: {
    readFile: (path: string) => Promise<{ data?: string; error?: string; success: boolean }>
    writeFile: (path: string, content: string) => Promise<{ error?: string; success: boolean }>
    writeBinaryFile: (path: string, base64Content: string) => Promise<{ error?: string; success: boolean }>
  }
  // Cleanup
  removeListener: (channel: string, callback: (...args: unknown[]) => void) => void
  removeAllListeners: (channel: string) => void
}

// ── Expose API via contextBridge ──────────────────────
contextBridge.exposeInMainWorld('electronAPI', {
  python: {
    send: (command: PythonCommand) =>
      ipcRenderer.invoke('python:send', command),

    onResponse: (callback: (data: PythonResponse) => void) => {
      const handler = (_event: Electron.IpcRendererEvent, data: PythonResponse) =>
        callback(data)
      ipcRenderer.on('python-response', handler)
    },

    onCrashed: (callback: (data: unknown) => void) => {
      ipcRenderer.on('python-crashed', (_event, data) => callback(data))
    },

    onError: (callback: (data: unknown) => void) => {
      ipcRenderer.on('python-error', (_event, data) => callback(data))
    },

    restart: () => ipcRenderer.invoke('python:restart'),
  },

  app: {
    version: () => ipcRenderer.invoke('app:version'),
    isDev: () => ipcRenderer.invoke('app:isDev'),
    platform: () => ipcRenderer.invoke('app:platform'),
  },

  dialog: {
    openFile: (filters?: { name: string; extensions: string[] }[]) =>
      ipcRenderer.invoke('dialog:openFile', filters),
    saveFile: (options?: Record<string, unknown>) =>
      ipcRenderer.invoke('dialog:saveFile', options),
  },

  fs: {
    readFile: (path: string) => ipcRenderer.invoke('fs:readFile', path),
    writeFile: (path: string, content: string) =>
      ipcRenderer.invoke('fs:writeFile', path, content),
    writeBinaryFile: (path: string, base64Content: string) =>
      ipcRenderer.invoke('fs:writeBinaryFile', path, base64Content),
  },

  removeListener: (channel: string, callback: (...args: unknown[]) => void) => {
    ipcRenderer.removeListener(channel, callback as Parameters<typeof ipcRenderer.removeListener>[1])
  },

  removeAllListeners: (channel: string) => {
    ipcRenderer.removeAllListeners(channel)
  },
} satisfies ElectronAPI)

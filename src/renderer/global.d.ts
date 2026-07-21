export interface PythonCommand extends Record<string, unknown> {
  type: string;
}

export type PythonResponse = Record<string, unknown>;

export interface ElectronAPI {
  python: {
    send: (command: PythonCommand) => Promise<{ success: boolean; error?: string }>
    onResponse: (callback: (data: PythonResponse) => void) => void
    onCrashed: (callback: (data: unknown) => void) => void
    onError: (callback: (data: unknown) => void) => void
    restart: () => Promise<{ success: boolean }>
  }
  app: {
    version: () => Promise<string>
    isDev: () => Promise<boolean>
    platform: () => Promise<string>
  }
  dialog: {
    openFile: (filters?: { name: string; extensions: string[] }[]) => Promise<string | null>
    saveFile: (options?: Record<string, unknown>) => Promise<string | null>
  }
  fs: {
    readFile: (path: string) => Promise<{ data?: string; error?: string; success: boolean }>
    writeFile: (path: string, content: string) => Promise<{ error?: string; success: boolean }>
    writeBinaryFile: (path: string, base64Content: string) => Promise<{ error?: string; success: boolean }>
  }
  removeListener: (channel: string, callback: (...args: unknown[]) => void) => void
  removeAllListeners: (channel: string) => void
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

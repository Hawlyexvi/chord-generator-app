import { app, BrowserWindow, ipcMain, dialog, protocol, net } from 'electron'
import path from 'path'
import { spawn, ChildProcess } from 'child_process'
import fs from 'fs'
import { pathToFileURL } from 'url'

// ── Environment detection ─────────────────────────────
const isDev = !app.isPackaged || process.env.NODE_ENV === 'development'

// ── Window reference ──────────────────────────────────
let mainWindow: BrowserWindow | null = null
let pythonProcess: ChildProcess | null = null

// ── Window creation ───────────────────────────────────
function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1100,
    minHeight: 700,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      webSecurity: !isDev,
    },
    title: 'MegaPlan — Chord Generator',
    show: false,
    backgroundColor: '#020617', // slate-950
    // titleBarStyle: 'hiddenInset', // macOS native title bar
  })

  // Load UI
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173').catch(() => {
      console.error('[Main] Could not load dev server. Is Vite running?')
    })
    mainWindow.webContents.openDevTools({ mode: 'detach' })
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'))
  }

  // Show when ready (avoids white flash)
  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
    mainWindow?.focus()
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

// ── Python backend ────────────────────────────────────
function startPythonBackend(): void {
  const scriptPath = isDev
    ? path.join(__dirname, '../../src/python/server.py')
    : path.join(process.resourcesPath, 'python', 'server.py')

  const workingDir = isDev
    ? path.join(__dirname, '../../src/python')
    : path.join(process.resourcesPath, 'python')

  // Check if script exists
  if (!fs.existsSync(scriptPath)) {
    console.warn('[Python] server.py not found at:', scriptPath)
    return
  }

  // Use venv python if available
  const venvPython = isDev
    ? path.join(__dirname, '../../venv/Scripts/python.exe') // Windows
    : path.join(process.resourcesPath, 'venv/Scripts/python.exe')
  const venvPythonUnix = isDev
    ? path.join(__dirname, '../../venv/bin/python3')
    : path.join(process.resourcesPath, 'venv/bin/python3')

  let pythonExec = 'python'
  if (fs.existsSync(venvPython)) {
    pythonExec = venvPython
  } else if (fs.existsSync(venvPythonUnix)) {
    pythonExec = venvPythonUnix
  } else if (process.platform !== 'win32') {
    pythonExec = 'python3'
  }

  const ffmpegBinDir = isDev
    ? path.resolve(workingDir, '../../ffmpeg-8.1.2/bin')
    : path.join(process.resourcesPath, 'ffmpeg-8.1.2/bin')
  const pathEnvVar = process.platform === 'win32' ? 'Path' : 'PATH'
  const currentPath = process.env[pathEnvVar] || ''
  const newPath = currentPath
    ? `${ffmpegBinDir}${path.delimiter}${currentPath}`
    : ffmpegBinDir

  try {
    pythonProcess = spawn(pythonExec, [scriptPath], {
      cwd: workingDir,
      stdio: ['pipe', 'pipe', 'pipe'],
      env: {
        ...process.env,
        [pathEnvVar]: newPath,
        PYTHONUNBUFFERED: '1',       // Force unbuffered output
        PYTHONIOENCODING: 'utf-8',   // Force UTF-8 for stdin/stdout/stderr on Windows
        PYTHONUTF8: '1',             // Python 3.7+ UTF-8 mode (applies globally)
        HF_ENDPOINT: 'https://hf-mirror.com',
      },
    })

    // Handle stdout (Python → Electron → Renderer) with proper line buffering
    let stdoutBuffer = ''
    pythonProcess.stdout?.on('data', (data: Buffer) => {
      stdoutBuffer += data.toString('utf8')
      const lines = stdoutBuffer.split('\n')
      stdoutBuffer = lines.pop() || '' // Keep last incomplete line

      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed) continue
        try {
          const parsed = JSON.parse(trimmed)
          mainWindow?.webContents.send('python-response', parsed)
        } catch {
          // Non-JSON log from Python
          if (isDev) console.log('[Python]', trimmed)
        }
      }
    })

    pythonProcess.stderr?.on('data', (data: Buffer) => {
      console.error('[Python stderr]', data.toString())
    })

    pythonProcess.on('error', (error) => {
      console.error('[Python] Spawn error:', error.message)
      mainWindow?.webContents.send('python-error', {
        type: 'spawn_error',
        message: error.message,
      })
    })

    pythonProcess.on('exit', (code, signal) => {
      console.log(`[Python] Process exited: code=${code}, signal=${signal}`)
      mainWindow?.webContents.send('python-crashed', { code, signal })
      pythonProcess = null
    })

    console.log('[Python] Backend started with:', pythonExec)
  } catch (error) {
    console.error('[Python] Failed to start backend:', error)
  }
}

// ── IPC Handlers ──────────────────────────────────────
function setupIPCHandlers(): void {
  // Send command to Python
  ipcMain.handle('python:send', async (_event, command: object) => {
    if (!pythonProcess?.stdin?.writable) {
      return { error: 'Python backend is not running', success: false }
    }
    try {
      pythonProcess.stdin.write(JSON.stringify(command) + '\n')
      return { success: true }
    } catch (error) {
      return { error: String(error), success: false }
    }
  })

  // App info
  ipcMain.handle('app:version', () => app.getVersion())
  ipcMain.handle('app:isDev', () => isDev)
  ipcMain.handle('app:platform', () => process.platform)

  // File dialogs
  ipcMain.handle('dialog:openFile', async (_event, filters?: Electron.FileFilter[]) => {
    if (!mainWindow) return null
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openFile'],
      filters: filters ?? [
        {
          name: 'Audio Files',
          extensions: ['mp3', 'wav', 'flac', 'ogg', 'm4a', 'aac'],
        },
      ],
    })
    return result.canceled ? null : result.filePaths[0]
  })

  ipcMain.handle('dialog:saveFile', async (_event, options?: Electron.SaveDialogOptions) => {
    if (!mainWindow) return null
    const result = await dialog.showSaveDialog(mainWindow, options ?? {})
    return result.canceled ? null : result.filePath
  })

  // File system
  ipcMain.handle('fs:readFile', async (_event, filePath: string) => {
    try {
      return { data: fs.readFileSync(filePath, 'utf-8'), success: true }
    } catch (error) {
      return { error: String(error), success: false }
    }
  })

  ipcMain.handle('fs:writeFile', async (_event, filePath: string, content: string) => {
    try {
      fs.writeFileSync(filePath, content, 'utf-8')
      return { success: true }
    } catch (error) {
      return { error: String(error), success: false }
    }
  })

  ipcMain.handle('fs:writeBinaryFile', async (_event, filePath: string, base64Content: string) => {
    try {
      const buffer = Buffer.from(base64Content, 'base64')
      fs.writeFileSync(filePath, buffer)
      return { success: true }
    } catch (error) {
      return { error: String(error), success: false }
    }
  })

  // Restart Python backend
  ipcMain.handle('python:restart', async () => {
    if (pythonProcess) {
      pythonProcess.kill()
      await new Promise((r) => setTimeout(r, 1000))
    }
    startPythonBackend()
    return { success: true }
  })
}

// ── App lifecycle ─────────────────────────────────────
app.whenReady().then(() => {
  // Register media:// custom protocol for local audio files (bypasses webSecurity block in production)
  protocol.handle('media', (request) => {
    try {
      const decodedUrl = decodeURIComponent(request.url)
      let filePath = decodedUrl.slice('media://'.length)
      if (filePath.startsWith('/')) {
        filePath = filePath.slice(1)
      }
      return net.fetch(pathToFileURL(filePath).toString())
    } catch (err) {
      console.error('Failed to handle media protocol:', err)
      return new Response('Error loading file', { status: 500 })
    }
  })

  createWindow()
  startPythonBackend()
  setupIPCHandlers()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('before-quit', () => {
  if (pythonProcess) {
    try {
      pythonProcess.stdin?.end()
      pythonProcess.kill('SIGTERM')
    } catch {
      // Ignore errors during shutdown
    }
  }
})

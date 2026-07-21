import React, { useEffect } from 'react'
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Layout } from './components/Layout'
import { Dashboard } from './components/Dashboard'
import { AudioUpload } from './components/AudioUpload'
import { ChordDisplay } from './components/ChordDisplay'
import { InstrumentSelector } from './components/InstrumentSelector'
import { LyricsEditor } from './components/LyricsEditor'
import { ExportPanel } from './components/ExportPanel'
import { Settings } from './components/Settings'
import { useStore } from './store/useStore'
import { IPCService } from './utils/ipc'
import { Loader2 } from 'lucide-react'

export default function App() {
  const { initialize, isInitialized, setBackendStatus } = useStore()

  useEffect(() => {
    // Initialize IPC and store
    IPCService.initialize()

    window.electronAPI?.python.onResponse((data) => {
      const response = data as { status?: string }
      if (response?.status === 'pong') {
        setBackendStatus('connected')
      }
    })

    window.electronAPI?.python.onCrashed(() => {
      setBackendStatus('error')
    })

    window.electronAPI?.python.onError(() => {
      setBackendStatus('error')
    })

    initialize().then(() => {
      // Ping backend after init
      if (window.electronAPI) {
        IPCService.ping().then((ok) => {
          setBackendStatus(ok ? 'connected' : 'error')
        })
      }
    })

    return () => {
      IPCService.cleanup()
    }
  }, [initialize, setBackendStatus])

  if (!isInitialized) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-950">
        <div className="text-center">
          <Loader2 className="w-10 h-10 text-violet-500 animate-spin mx-auto mb-4" />
          <p className="text-slate-400 text-sm">Đang khởi động MegaPlan…</p>
        </div>
      </div>
    )
  }

  return (
    <HashRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/upload" element={<AudioUpload />} />
          <Route path="/chords" element={<ChordDisplay />} />
          <Route path="/instruments" element={<InstrumentSelector />} />
          <Route path="/lyrics" element={<LyricsEditor />} />
          <Route path="/export" element={<ExportPanel />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </Layout>
    </HashRouter>
  )
}

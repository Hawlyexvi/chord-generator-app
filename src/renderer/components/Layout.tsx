import React from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  Upload,
  Music2,
  Guitar,
  BookOpen,
  FileDown,
  Settings,
  ChevronRight,
  Zap,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react'
import { cn } from '../utils/cn'
import { useStore } from '../store/useStore'
import { IPCService } from '../utils/ipc'

// ── Navigation ────────────────────────────────────────
const NAV = [
  { to: '/dashboard',   label: 'Dashboard',       icon: LayoutDashboard, available: true },
  { to: '/upload',      label: 'Tải nhạc',         icon: Upload,          available: true },
  { to: '/chords',      label: 'Hợp âm',           icon: Music2,          available: true },
  { to: '/instruments', label: 'Nhạc cụ',          icon: Guitar,          available: true },
  { to: '/lyrics',      label: 'Lời nhạc',         icon: BookOpen,        available: true },
  { to: '/export',      label: 'Xuất file',         icon: FileDown,        available: true },
  { to: '/settings',    label: 'Cài đặt',           icon: Settings,        available: true },
] as const

interface LayoutProps {
  children: React.ReactNode
}

export function Layout({ children }: LayoutProps) {
  const { backendStatus, setBackendStatus, appVersion } = useStore()
  const [restarting, setRestarting] = React.useState(false)
  const location = useLocation()

  const currentPage = NAV.find((n) => location.pathname.startsWith(n.to))?.label ?? 'MegaPlan'

  const handleRestartBackend = async () => {
    if (restarting) return
    setRestarting(true)
    setBackendStatus('connecting')
    try {
      await IPCService.restartPython()
      await new Promise((r) => setTimeout(r, 2500))
      const ok = await IPCService.ping()
      setBackendStatus(ok ? 'connected' : 'error')
    } catch {
      setBackendStatus('error')
    } finally {
      setRestarting(false)
    }
  }

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 overflow-hidden">
      {/* ── Sidebar ─────────────────────────────────── */}
      <aside className="w-64 flex-shrink-0 flex flex-col bg-slate-900 border-r border-slate-800">
        {/* Logo */}
        <div className="h-14 flex items-center gap-3 px-5 border-b border-slate-800">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-violet-900/50 flex-shrink-0">
            <Music2 className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="font-bold text-slate-100 leading-none text-[15px]">MegaPlan</p>
            <p className="text-[10px] text-slate-500 font-medium tracking-widest uppercase mt-0.5">Chord Generator</p>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          <p className="text-[10px] text-slate-600 font-semibold uppercase tracking-widest px-3 mb-2">Menu</p>
          {NAV.map(({ to, label, icon: Icon, available }) => (
            <NavLink
              key={to}
              to={to}
              id={`nav-${to.slice(1)}`}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group',
                  isActive
                    ? 'bg-violet-600 text-white shadow-md shadow-violet-900/50'
                    : available
                    ? 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
                    : 'text-slate-600 pointer-events-none opacity-40'
                )
              }
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              <span className="flex-1">{label}</span>
              <ChevronRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-40 transition-opacity" />
            </NavLink>
          ))}
        </nav>

        {/* Backend status */}
        <div className="p-3 border-t border-slate-800">
          <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg bg-slate-800/60">
            <BackendDot status={backendStatus} />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-slate-300 truncate">
                {backendStatus === 'connected'   ? 'Python kết nối'       :
                 backendStatus === 'connecting'  ? 'Đang kết nối...'       :
                 backendStatus === 'unavailable' ? 'Không có Electron'     :
                                                   'Backend lỗi'}
              </p>
              <p className="text-[10px] text-slate-600">Python 3.10+</p>
            </div>
            {backendStatus === 'error' && (
              <button
                id="btn-restart-backend"
                onClick={handleRestartBackend}
                disabled={restarting}
                title="Khởi động lại backend"
                className="text-slate-500 hover:text-violet-400 transition-colors flex-shrink-0"
              >
                <RefreshCw className={cn('w-3.5 h-3.5', restarting && 'animate-spin')} />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* ── Content ─────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <header className="h-14 flex items-center justify-between px-6 border-b border-slate-800 bg-slate-900/60 backdrop-blur flex-shrink-0">
          <h1 className="text-sm font-semibold text-slate-200">{currentPage}</h1>
          <div className="flex items-center gap-3">
            <BackendBadge status={backendStatus} onRestart={handleRestartBackend} />
            <span className="text-xs text-slate-600 font-mono">v{appVersion}</span>
          </div>
        </header>

        {/* Page */}
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  )
}

// ── Sub-components ────────────────────────────────────

function BackendDot({ status }: { status: string }) {
  return (
    <div className={cn('w-2 h-2 rounded-full flex-shrink-0', {
      'bg-emerald-400 animate-pulse': status === 'connected',
      'bg-amber-400 animate-pulse':  status === 'connecting',
      'bg-red-500':                  status === 'error',
      'bg-slate-600':                status === 'unavailable',
    })} />
  )
}

function BackendBadge({
  status,
  onRestart,
}: {
  status: string
  onRestart: () => void
}) {
  const config = {
    connected:   { label: 'AI Ready',        icon: CheckCircle2, cls: 'bg-emerald-950 text-emerald-400 border-emerald-800' },
    connecting:  { label: 'Khởi động...',    icon: Loader2,      cls: 'bg-amber-950  text-amber-400  border-amber-800' },
    error:       { label: 'Backend lỗi',     icon: AlertTriangle,cls: 'bg-red-950    text-red-400    border-red-800' },
    unavailable: { label: 'Browser mode',    icon: Zap,          cls: 'bg-slate-800  text-slate-400  border-slate-700' },
  }[status] ?? { label: status, icon: Zap, cls: 'bg-slate-800 text-slate-400 border-slate-700' }

  const Icon = config.icon

  return (
    <button
      onClick={status === 'error' ? onRestart : undefined}
      className={cn(
        'flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-all',
        config.cls,
        status === 'error' && 'hover:opacity-80 cursor-pointer'
      )}
    >
      <Icon className={cn('w-3 h-3', status === 'connecting' && 'animate-spin')} />
      {config.label}
    </button>
  )
}

import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Music,
  Upload,
  ArrowRight,
  FolderOpen,
  Clock,
  Trash2,
  Plus,
} from 'lucide-react'
import { cn } from '../utils/cn'
import { useStore } from '../store/useStore'

export function Dashboard() {
  const navigate = useNavigate()
  const { projects, currentProject, setCurrentProject, deleteProject, createProject, backendStatus } = useStore()
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)

  const handleOpenProject = (id: string) => {
    const project = projects.find((p) => p.id === id)
    if (project) {
      setCurrentProject(project)
      navigate('/chords')
    }
  }

  const handleNewProject = () => {
    navigate('/upload')
  }

  const handleDelete = (id: string) => {
    if (confirmDelete === id) {
      deleteProject(id)
      setConfirmDelete(null)
    } else {
      setConfirmDelete(id)
      setTimeout(() => setConfirmDelete(null), 3000)
    }
  }

  const stats = [
    { label: 'Tổng dự án', value: projects.length, icon: FolderOpen, color: 'violet' },
    { label: 'Dự án hiện tại', value: currentProject?.name ?? '—', icon: Music, color: 'indigo' },
    { label: 'Tổng hợp âm', value: projects.reduce((s, p) => s + p.chords.length, 0), icon: Music, color: 'emerald' },
  ]

  return (
    <div className="p-8 max-w-5xl animate-slide-up">
      {/* Header */}
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-slate-50 mb-2">Dashboard</h2>
        <p className="text-slate-400">Quản lý và mở các dự án hợp âm của bạn.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="p-5 rounded-xl bg-slate-900 border border-slate-800">
            <div className={cn('w-9 h-9 rounded-lg flex items-center justify-center mb-3', {
              'bg-violet-900/60 text-violet-400': color === 'violet',
              'bg-indigo-900/60 text-indigo-400':  color === 'indigo',
              'bg-emerald-900/60 text-emerald-400': color === 'emerald',
            })}>
              <Icon className="w-4 h-4" />
            </div>
            <p className="text-2xl font-bold text-slate-100 truncate">{String(value)}</p>
            <p className="text-xs text-slate-500 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="flex gap-3 mb-8">
        <button
          id="btn-new-project"
          onClick={handleNewProject}
          className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors shadow-lg shadow-violet-900/40"
        >
          <Plus className="w-4 h-4" />
          Dự án mới
        </button>
        {currentProject && (
          <button
            id="btn-continue-project"
            onClick={() => navigate('/chords')}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium transition-colors border border-slate-700"
          >
            <ArrowRight className="w-4 h-4" />
            Tiếp tục: {currentProject.name}
          </button>
        )}
      </div>

      {/* Projects list */}
      {projects.length === 0 ? (
        <EmptyState onNew={handleNewProject} />
      ) : (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-widest mb-3">Dự án gần đây</h3>
          {projects.map((project) => (
            <div
              key={project.id}
              className={cn(
                'group p-4 rounded-xl border transition-all duration-150 cursor-pointer hover:border-violet-700/60 hover:bg-slate-800/60',
                currentProject?.id === project.id
                  ? 'bg-violet-950/30 border-violet-700/50'
                  : 'bg-slate-900 border-slate-800'
              )}
              onClick={() => handleOpenProject(project.id)}
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center flex-shrink-0 group-hover:bg-violet-900/50 transition-colors">
                  <Music className="w-5 h-5 text-slate-500 group-hover:text-violet-400 transition-colors" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-slate-100 truncate">{project.name}</p>
                    {currentProject?.id === project.id && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-violet-900 text-violet-300 border border-violet-700 font-semibold uppercase tracking-wide flex-shrink-0">
                        Active
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
                    <span>{project.chords.length} hợp âm</span>
                    {project.key && <span>· {project.key}</span>}
                    {project.tempo > 0 && <span>· {Math.round(project.tempo)} BPM</span>}
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(project.updatedAt).toLocaleDateString('vi-VN')}
                    </span>
                  </div>
                </div>
                <button
                  id={`btn-delete-${project.id}`}
                  onClick={(e) => {
                    e.stopPropagation()
                    handleDelete(project.id)
                  }}
                  className={cn(
                    'p-1.5 rounded-lg transition-colors opacity-0 group-hover:opacity-100',
                    confirmDelete === project.id
                      ? 'bg-red-900 text-red-400'
                      : 'text-slate-600 hover:text-red-400 hover:bg-red-950/50'
                  )}
                  title={confirmDelete === project.id ? 'Click lần nữa để xóa' : 'Xóa dự án'}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function EmptyState({ onNew }: { onNew: () => void }) {
  return (
    <div className="text-center py-16">
      <div className="w-16 h-16 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center mx-auto mb-5">
        <Upload className="w-8 h-8 text-slate-600" />
      </div>
      <h3 className="text-lg font-semibold text-slate-300 mb-2">Chưa có dự án nào</h3>
      <p className="text-sm text-slate-500 mb-6">Upload file audio để bắt đầu phân tích hợp âm.</p>
      <button
        onClick={onNew}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors"
      >
        <Plus className="w-4 h-4" />
        Tạo dự án mới
      </button>
    </div>
  )
}

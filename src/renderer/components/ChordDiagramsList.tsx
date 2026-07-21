import React from 'react'
import { ChordDiagram } from './ChordDiagram'
import { useStore } from '../store/useStore'
import { cn } from '../utils/cn'

const INSTRUMENTS_TABS = [
  { id: 'guitar',   label: 'Guitar',    emoji: '🎸' },
  { id: 'piano',    label: 'Piano',     emoji: '🎹' },
  { id: 'ukulele',  label: 'Ukulele',   emoji: '🪗' },
  { id: 'bass',     label: 'Bass',      emoji: '🎵' },
  { id: 'mandolin', label: 'Mandolin',  emoji: '🎻' },
  { id: 'banjo',    label: 'Banjo',     emoji: '🪕' },
]

export function ChordDiagramsList() {
  const { currentProject, updateCurrentProject } = useStore()

  if (!currentProject || currentProject.chords.length === 0) {
    return null
  }

  // Get unique chords sorted alphabetically
  const uniqueChords = Array.from(
    new Set(currentProject.chords.map(c => c.chord))
  ).sort()

  const activeInstrument = currentProject.instrument || 'guitar'

  const handleInstrumentChange = (instId: string) => {
    updateCurrentProject({ instrument: instId })
  }

  return (
    <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-lg">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5 pb-4 border-b border-slate-800">
        <div>
          <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wider">
            Sơ đồ hợp âm ({uniqueChords.length})
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Thế bấm phím hoặc nốt piano cho tất cả các hợp âm trong bài hát.
          </p>
        </div>

        {/* Quick Instrument Tab Selector */}
        <div className="flex flex-wrap p-0.5 rounded-lg bg-slate-950 border border-slate-800/80">
          {INSTRUMENTS_TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => handleInstrumentChange(tab.id)}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-all duration-150',
                activeInstrument === tab.id
                  ? 'bg-slate-800 text-slate-100 shadow'
                  : 'text-slate-400 hover:text-slate-200'
              )}
            >
              <span className="text-sm leading-none">{tab.emoji}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Grid List of diagrams */}
      {uniqueChords.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {uniqueChords.map(chord => (
            <div key={chord} className="flex justify-center transition-all duration-200 hover:scale-[1.03]">
              <ChordDiagram instrument={activeInstrument} chordName={chord} />
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-6 text-xs text-slate-600 font-mono">
          Không tìm thấy hợp âm nào.
        </div>
      )}
    </div>
  )
}

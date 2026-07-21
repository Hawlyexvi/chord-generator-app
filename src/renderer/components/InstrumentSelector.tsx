import React, { useState } from 'react'
import { Guitar, Check } from 'lucide-react'
import { cn } from '../utils/cn'
import { useStore } from '../store/useStore'

const INSTRUMENTS = [
  { id: 'guitar',   label: 'Guitar',    emoji: '🎸', strings: 6,  desc: 'Guitar 6 dây tiêu chuẩn' },
  { id: 'piano',    label: 'Piano',     emoji: '🎹', strings: 88, desc: 'Piano 88 phím' },
  { id: 'ukulele',  label: 'Ukulele',   emoji: '🪗', strings: 4,  desc: 'Ukulele soprano/concert/tenor' },
  { id: 'bass',     label: 'Bass',      emoji: '🎵', strings: 4,  desc: 'Guitar bass 4 dây' },
  { id: 'mandolin', label: 'Mandolin',  emoji: '🎻', strings: 8,  desc: 'Mandolin 8 dây (4 cặp)' },
  { id: 'banjo',    label: 'Banjo',     emoji: '🪘', strings: 5,  desc: 'Banjo 5 dây open G' },
] as const

const TUNINGS: Record<string, { id: string; label: string; notes: string[] }[]> = {
  guitar: [
    { id: 'standard',       label: 'Standard (EADGBe)',      notes: ['E2','A2','D3','G3','B3','E4'] },
    { id: 'drop_d',         label: 'Drop D (DADGBe)',        notes: ['D2','A2','D3','G3','B3','E4'] },
    { id: 'open_g',         label: 'Open G (DGDGBd)',        notes: ['D2','G2','D3','G3','B3','D4'] },
    { id: 'dadgad',         label: 'DADGAD',                 notes: ['D2','A2','D3','G3','A3','D4'] },
    { id: 'half_step_down', label: 'Half Step Down (Eb)',    notes: ['Eb2','Ab2','Db3','Gb3','Bb3','Eb4'] },
  ],
  ukulele: [
    { id: 'standard', label: 'Standard (GCEA)', notes: ['G4','C4','E4','A4'] },
    { id: 'baritone', label: 'Baritone (DGBE)',  notes: ['D3','G3','B3','E4'] },
    { id: 'low_g',    label: 'Low G (gCEA)',     notes: ['G3','C4','E4','A4'] },
  ],
  bass: [
    { id: 'standard',    label: 'Standard (EADG)',     notes: ['E1','A1','D2','G2'] },
    { id: 'drop_d',      label: 'Drop D (DADG)',       notes: ['D1','A1','D2','G2'] },
    { id: 'five_string', label: '5-string (BEADG)',    notes: ['B0','E1','A1','D2','G2'] },
  ],
  mandolin: [
    { id: 'standard', label: 'Standard (GDAE)', notes: ['G3','D4','A4','E5'] },
  ],
  banjo: [
    { id: 'open_g',     label: 'Open G 5-string', notes: ['G4','D3','G3','B3','D4'] },
    { id: 'standard_6', label: 'Standard 6-string', notes: ['E2','A2','D3','G3','B3','E4'] },
  ],
  piano: [
    { id: 'standard', label: 'Standard 88-key', notes: ['A0'] },
  ],
}

export function InstrumentSelector() {
  const { currentProject, updateCurrentProject, updateSettings, settings } = useStore()
  const [selectedInstrument, setSelectedInstrument] = useState(
    currentProject?.instrument ?? settings.default_instrument ?? 'guitar'
  )
  const [selectedTuning, setSelectedTuning] = useState(
    currentProject?.tuning ?? settings.default_tuning ?? 'standard'
  )

  const tunings = TUNINGS[selectedInstrument] ?? []
  const currentTuning = tunings.find((t) => t.id === selectedTuning) ?? tunings[0]

  const handleSelectInstrument = (id: string) => {
    setSelectedInstrument(id)
    const firstTuning = TUNINGS[id]?.[0]?.id ?? 'standard'
    setSelectedTuning(firstTuning)
    if (currentProject) {
      updateCurrentProject({ instrument: id, tuning: firstTuning })
    }
  }

  const handleSelectTuning = (id: string) => {
    setSelectedTuning(id)
    if (currentProject) {
      updateCurrentProject({ tuning: id })
    }
  }

  const handleSetDefault = async () => {
    await updateSettings({
      default_instrument: selectedInstrument,
      default_tuning: selectedTuning,
    })
  }

  return (
    <div className="p-8 max-w-4xl animate-slide-up">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-slate-100 mb-2">Chọn nhạc cụ</h2>
        <p className="text-slate-400 text-sm">Chọn nhạc cụ và bộ dây để hiển thị sơ đồ hợp âm phù hợp.</p>
      </div>

      {/* Instrument grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-8">
        {INSTRUMENTS.map(({ id, label, emoji, strings, desc }) => (
          <button
            key={id}
            id={`btn-instrument-${id}`}
            onClick={() => handleSelectInstrument(id)}
            className={cn(
              'p-4 rounded-xl border text-left transition-all duration-150 group',
              selectedInstrument === id
                ? 'bg-violet-950/50 border-violet-600 shadow-lg shadow-violet-900/30'
                : 'bg-slate-900 border-slate-800 hover:border-slate-700 hover:bg-slate-800/60'
            )}
          >
            <div className="flex items-start justify-between mb-3">
              <span className="text-3xl leading-none">{emoji}</span>
              {selectedInstrument === id && (
                <div className="w-5 h-5 rounded-full bg-violet-600 flex items-center justify-center">
                  <Check className="w-3 h-3 text-white" />
                </div>
              )}
            </div>
            <p className="font-semibold text-slate-100 text-sm mb-0.5">{label}</p>
            <p className="text-xs text-slate-500">{desc}</p>
            <p className="text-[10px] text-slate-600 mt-1">{strings} dây</p>
          </button>
        ))}
      </div>

      {/* Tuning selector */}
      {tunings.length > 0 && (
        <div className="mb-8">
          <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-widest mb-4">Bộ dây</h3>
          <div className="space-y-2">
            {tunings.map((tuning) => (
              <button
                key={tuning.id}
                id={`btn-tuning-${tuning.id}`}
                onClick={() => handleSelectTuning(tuning.id)}
                className={cn(
                  'w-full flex items-center gap-4 p-4 rounded-xl border text-left transition-all duration-150',
                  selectedTuning === tuning.id
                    ? 'bg-violet-950/40 border-violet-700/60'
                    : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                )}
              >
                <div className={cn(
                  'w-4 h-4 rounded-full border-2 flex-shrink-0 flex items-center justify-center',
                  selectedTuning === tuning.id
                    ? 'border-violet-500 bg-violet-600'
                    : 'border-slate-600'
                )}>
                  {selectedTuning === tuning.id && (
                    <div className="w-1.5 h-1.5 rounded-full bg-white" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-200">{tuning.label}</p>
                  <div className="flex gap-1 mt-1.5">
                    {tuning.notes.map((note, i) => (
                      <span key={i} className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-500 font-mono border border-slate-700">
                        {note}
                      </span>
                    ))}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Current selection summary */}
      {currentTuning && (
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-200">
              {INSTRUMENTS.find((i) => i.id === selectedInstrument)?.label} · {currentTuning.label}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {currentTuning.notes.join(' – ')}
            </p>
          </div>
          <button
            id="btn-set-default"
            onClick={handleSetDefault}
            className="text-xs px-3 py-1.5 rounded-lg bg-violet-900/50 text-violet-300 border border-violet-700/50 hover:bg-violet-800/50 transition-colors"
          >
            Đặt làm mặc định
          </button>
        </div>
      )}
    </div>
  )
}

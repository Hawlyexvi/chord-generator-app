import React from 'react'
import { getChordVoicing, getChordNotes } from '../utils/chordVoicings'

interface ChordDiagramProps {
  instrument: string
  chordName: string
  width?: number
  height?: number
}

export function ChordDiagram({
  instrument,
  chordName,
  width = 130,
  height = 150,
}: ChordDiagramProps) {
  if (instrument === 'piano') {
    return <PianoDiagram chordName={chordName} width={width * 1.6} height={height} />
  }

  return <FrettedDiagram instrument={instrument} chordName={chordName} width={width} height={height} />
}

// ── Piano Visualizer (SVG Keyboard) ──────────────────────────────────
function PianoDiagram({ chordName, width, height }: { chordName: string; width: number; height: number }) {
  const notesInChord = getChordNotes(chordName)

  // We cover 2 octaves from C4 to B5 (14 white keys total)
  const WHITE_KEYS = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'A', 'B']
  const BLACK_KEYS_MAP = [
    { note: 'C#', offset: 1 },
    { note: 'D#', offset: 2 },
    { note: 'F#', offset: 4 },
    { note: 'G#', offset: 5 },
    { note: 'A#', offset: 6 },
    { note: 'C#', offset: 8 },
    { note: 'D#', offset: 9 },
    { note: 'F#', offset: 11 },
    { note: 'G#', offset: 12 },
    { note: 'A#', offset: 13 },
  ]

  const keyWidth = 14
  const keyHeight = 70
  const blackKeyWidth = 9
  const blackKeyHeight = 44

  const totalWidth = 14 * keyWidth
  const svgWidth = totalWidth + 10
  const svgHeight = keyHeight + 20

  return (
    <div className="flex flex-col items-center p-2 rounded-xl bg-slate-950 border border-slate-800/80 shadow-md">
      <div className="text-xs font-bold text-slate-300 font-mono mb-2 tracking-wide uppercase">{chordName}</div>
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        className="text-slate-100"
      >
        <g transform="translate(5, 5)">
          {/* White keys */}
          {WHITE_KEYS.map((note, idx) => {
            const isPressed = notesInChord.includes(note)
            const x = idx * keyWidth
            return (
              <g key={`w-${idx}`}>
                <rect
                  x={x}
                  y={0}
                  width={keyWidth}
                  height={keyHeight}
                  rx={2}
                  className={`${
                    isPressed
                      ? 'fill-violet-600 stroke-slate-900'
                      : 'fill-slate-800 hover:fill-slate-700 stroke-slate-950'
                  } transition-colors duration-150`}
                  strokeWidth={0.75}
                />
                {isPressed && (
                  <circle
                    cx={x + keyWidth / 2}
                    cy={keyHeight - 8}
                    r={2.5}
                    className="fill-white animate-pulse"
                  />
                )}
              </g>
            )
          })}

          {/* Black keys */}
          {BLACK_KEYS_MAP.map((k, idx) => {
            const isPressed = notesInChord.includes(k.note)
            const x = k.offset * keyWidth - blackKeyWidth / 2
            return (
              <g key={`b-${idx}`}>
                <rect
                  x={x}
                  y={0}
                  width={blackKeyWidth}
                  height={blackKeyHeight}
                  rx={1}
                  className={`${
                    isPressed
                      ? 'fill-rose-500 stroke-slate-950'
                      : 'fill-slate-950 stroke-slate-900'
                  } transition-colors duration-150`}
                  strokeWidth={0.5}
                />
                {isPressed && (
                  <circle
                    cx={x + blackKeyWidth / 2}
                    cy={blackKeyHeight - 6}
                    r={2}
                    className="fill-white"
                  />
                )}
              </g>
            )
          })}
        </g>
      </svg>
      <div className="text-[9px] text-slate-500 font-mono mt-1 tracking-wider">
        {notesInChord.join(' · ')}
      </div>
    </div>
  )
}

// ── Fretted Visualizer (Guitar, Ukulele, Bass, Mandolin, Banjo) ──────────
function FrettedDiagram({
  instrument,
  chordName,
  width,
  height,
}: {
  instrument: string
  chordName: string
  width: number
  height: number
}) {
  const voicing = getChordVoicing(instrument, chordName)
  const { frets, fingers } = voicing

  // Configuration based on instrument string counts
  const stringCount = frets.length
  const stringsLabelMap: Record<string, string[]> = {
    guitar: ['E', 'A', 'D', 'G', 'B', 'E'],
    ukulele: ['G', 'C', 'E', 'A'],
    bass: ['E', 'A', 'D', 'G'],
    mandolin: ['G', 'D', 'A', 'E'],
    banjo: ['G', 'D', 'G', 'B', 'D'],
  }
  const labels = stringsLabelMap[instrument] || stringsLabelMap.guitar

  // SVG grid sizing
  const gridWidth = 72
  const gridHeight = 84
  const startY = 24
  const startX = 24

  const stringSpacing = gridWidth / (stringCount - 1)
  const fretSpacing = gridHeight / 5 // Render 5 frets

  // Determine starting fret
  const nonZeroFrets = frets.filter(f => f > 0)
  const maxFret = nonZeroFrets.length > 0 ? Math.max(...nonZeroFrets) : 0
  const minFret = nonZeroFrets.length > 0 ? Math.min(...nonZeroFrets) : 1
  const startFret = maxFret > 4 ? minFret : 1

  return (
    <div className="flex flex-col items-center p-2 rounded-xl bg-slate-950 border border-slate-800/80 shadow-md">
      {/* Title */}
      <div className="text-xs font-bold text-slate-300 font-mono mb-1.5 tracking-wide uppercase">{chordName}</div>
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${gridWidth + startX * 2} ${gridHeight + startY + 20}`}
        className="overflow-visible"
      >
        <g>
          {/* Fret lines */}
          {Array.from({ length: 6 }).map((_, idx) => {
            const y = startY + idx * fretSpacing
            return (
              <line
                key={`fret-${idx}`}
                x1={startX}
                y1={y}
                x2={startX + gridWidth}
                y2={y}
                className="stroke-slate-800"
                strokeWidth={1}
              />
            )
          })}

          {/* Nut line (thick line at top if fret starts at 1) */}
          {startFret === 1 && (
            <line
              x1={startX - 0.5}
              y1={startY}
              x2={startX + gridWidth + 0.5}
              y2={startY}
              className="stroke-slate-400"
              strokeWidth={3.5}
              strokeLinecap="round"
            />
          )}

          {/* String lines */}
          {Array.from({ length: stringCount }).map((_, idx) => {
            const x = startX + idx * stringSpacing
            return (
              <line
                key={`str-${idx}`}
                x1={x}
                y1={startY}
                x2={x}
                y2={startY + gridHeight}
                className="stroke-slate-700/80"
                strokeWidth={1.25}
              />
            )
          })}

          {/* Start fret number label */}
          {startFret > 1 && (
            <text
              x={startX - 10}
              y={startY + fretSpacing / 2 + 3}
              className="text-[9px] font-mono font-bold fill-violet-400 text-right"
              textAnchor="end"
            >
              {startFret} fr
            </text>
          )}

          {/* Open / Muted labels above the fretboard */}
          {frets.map((fret, stringIdx) => {
            const x = startX + stringIdx * stringSpacing
            if (fret === -1) {
              // Muted string 'X'
              return (
                <g key={`mute-${stringIdx}`}>
                  <line
                    x1={x - 2.5}
                    y1={startY - 10}
                    x2={x + 2.5}
                    y2={startY - 5}
                    className="stroke-rose-500"
                    strokeWidth={1.5}
                  />
                  <line
                    x1={x + 2.5}
                    y1={startY - 10}
                    x2={x - 2.5}
                    y2={startY - 5}
                    className="stroke-rose-500"
                    strokeWidth={1.5}
                  />
                </g>
              )
            } else if (fret === 0) {
              // Open string 'O'
              return (
                <circle
                  key={`open-${stringIdx}`}
                  cx={x}
                  cy={startY - 7.5}
                  r={2.5}
                  className="fill-none stroke-emerald-400"
                  strokeWidth={1.25}
                />
              )
            }
            return null
          })}

          {/* Placed fingers (circles) */}
          {frets.map((fret, stringIdx) => {
            if (fret <= 0) return null
            const x = startX + stringIdx * stringSpacing
            // Fret placement offset
            const fretRelative = fret - startFret
            if (fretRelative < 0 || fretRelative >= 5) return null
            const y = startY + fretRelative * fretSpacing + fretSpacing / 2

            const finger = fingers ? fingers[stringIdx] : null

            return (
              <g key={`dot-${stringIdx}`}>
                <circle
                  cx={x}
                  cy={y}
                  r={6.5}
                  className="fill-violet-600 stroke-violet-500"
                  strokeWidth={1}
                />
                {finger && (
                  <text
                    x={x}
                    y={y + 3}
                    className="text-[9px] font-sans font-bold fill-white text-center"
                    textAnchor="middle"
                  >
                    {finger}
                  </text>
                )}
              </g>
            )
          })}

          {/* String labels at bottom */}
          {labels.map((lbl, idx) => {
            const x = startX + idx * stringSpacing
            return (
              <text
                key={`lbl-${idx}`}
                x={x}
                y={startY + gridHeight + 14}
                className="text-[8px] font-mono fill-slate-500"
                textAnchor="middle"
              >
                {lbl}
              </text>
            )
          })}
        </g>
      </svg>
    </div>
  )
}

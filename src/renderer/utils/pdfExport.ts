/**
 * PDF Export — Generates a printable chord sheet PDF using jsPDF.
 * Layout: Header (title, artist, key, BPM) → Chord Timeline → Chord Sheet (lyrics + chords)
 */
import { jsPDF } from 'jspdf'
import type { Chord } from './ipc'

// ── Colours (matched to app palette) ─────────────────────
const COLOR = {
  bg:          [2,   6,  23] as [number, number, number],   // slate-950
  surface:     [15,  23,  42] as [number, number, number],  // slate-900
  border:      [30,  41,  59] as [number, number, number],  // slate-800
  text:        [226, 232, 240] as [number, number, number], // slate-200
  muted:       [100, 116, 139] as [number, number, number], // slate-500
  accent:      [139,  92, 246] as [number, number, number], // violet-500
  accentLight: [196, 181, 253] as [number, number, number], // violet-300
  white:       [255, 255, 255] as [number, number, number],
}

// ── Helpers ────────────────────────────────────────────────
function formatTime(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function chordColor(doc: jsPDF) {
  doc.setTextColor(...COLOR.accentLight)
}

function textColor(doc: jsPDF) {
  doc.setTextColor(...COLOR.text)
}

function mutedColor(doc: jsPDF) {
  doc.setTextColor(...COLOR.muted)
}

function accentColor(doc: jsPDF) {
  doc.setTextColor(...COLOR.accent)
}

// ── Main export function ──────────────────────────────────
export function generatePDF(
  title: string,
  artist: string,
  key: string,
  tempo: number,
  duration: number,
  chords: Chord[],
  lyrics: string,
  instrument: string,
): Blob {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' })
  const PAGE_W = 210
  const PAGE_H = 297
  const MARGIN = 16
  const CONTENT_W = PAGE_W - MARGIN * 2

  let y = MARGIN

  // ── Background ──────────────────────────────────────────
  doc.setFillColor(...COLOR.bg)
  doc.rect(0, 0, PAGE_W, PAGE_H, 'F')

  // ── Header block ────────────────────────────────────────
  doc.setFillColor(...COLOR.surface)
  doc.roundedRect(MARGIN, y, CONTENT_W, 28, 3, 3, 'F')
  doc.setDrawColor(...COLOR.accent)
  doc.setLineWidth(0.5)
  doc.roundedRect(MARGIN, y, CONTENT_W, 28, 3, 3, 'S')

  // Left accent bar
  doc.setFillColor(...COLOR.accent)
  doc.roundedRect(MARGIN, y, 3, 28, 1, 1, 'F')

  // Title
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(18)
  textColor(doc)
  doc.text(title || 'Untitled', MARGIN + 7, y + 10)

  // Artist
  if (artist) {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)
    mutedColor(doc)
    doc.text(artist, MARGIN + 7, y + 17)
  }

  // Meta pills (right side)
  const pills = [
    { label: 'KEY', value: key.replace('major', '').replace('minor', 'm').trim() },
    { label: 'BPM', value: String(Math.round(tempo)) },
    { label: 'DUR', value: formatTime(duration) },
    { label: 'INST', value: instrument.toUpperCase() },
  ]
  let pillX = MARGIN + CONTENT_W - 6
  for (let i = pills.length - 1; i >= 0; i--) {
    const p = pills[i]
    const w = 22
    pillX -= w + 2
    doc.setFillColor(...COLOR.border)
    doc.roundedRect(pillX, y + 8, w, 12, 2, 2, 'F')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(6)
    accentColor(doc)
    doc.text(p.label, pillX + w / 2, y + 13, { align: 'center' })
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7)
    textColor(doc)
    doc.text(p.value, pillX + w / 2, y + 17.5, { align: 'center' })
  }

  y += 34

  // ── Section label helper ─────────────────────────────────
  const sectionLabel = (label: string) => {
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7)
    accentColor(doc)
    doc.text(label, MARGIN, y)
    doc.setDrawColor(...COLOR.accent)
    doc.setLineWidth(0.3)
    doc.line(MARGIN + doc.getTextWidth(label) + 2, y - 0.5, MARGIN + CONTENT_W, y - 0.5)
    y += 5
  }

  // ── Chord Timeline ──────────────────────────────────────
  if (chords.length > 0) {
    sectionLabel('CHORD TIMELINE')

    // Group chords into rows of 8
    const ROW_CHORDS = 8
    for (let i = 0; i < Math.min(chords.length, 80); i += ROW_CHORDS) {
      const row = chords.slice(i, i + ROW_CHORDS)
      const cellW = CONTENT_W / ROW_CHORDS

      row.forEach((c, j) => {
        const cx = MARGIN + j * cellW
        // Cell bg
        doc.setFillColor(...COLOR.surface)
        doc.roundedRect(cx + 0.5, y, cellW - 1, 10, 1, 1, 'F')

        // Time label
        doc.setFont('helvetica', 'normal')
        doc.setFontSize(5.5)
        mutedColor(doc)
        doc.text(formatTime(c.time), cx + cellW / 2, y + 3.5, { align: 'center' })

        // Chord name
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(8)
        chordColor(doc)
        doc.text(c.chord, cx + cellW / 2, y + 8, { align: 'center' })
      })

      y += 12
      if (y > PAGE_H - 40) {
        doc.addPage()
        doc.setFillColor(...COLOR.bg)
        doc.rect(0, 0, PAGE_W, PAGE_H, 'F')
        y = MARGIN
      }
    }
    y += 4
  }

  // ── Chord Sheet (Lyrics) ─────────────────────────────────
  if (lyrics) {
    sectionLabel('CHORD SHEET')

    const lines = lyrics.split('\n')
    doc.setFontSize(9)

    for (const rawLine of lines) {
      // Check page overflow
      if (y > PAGE_H - 20) {
        doc.addPage()
        doc.setFillColor(...COLOR.bg)
        doc.rect(0, 0, PAGE_W, PAGE_H, 'F')
        y = MARGIN
      }

      const trimmed = rawLine.trim()

      // Section headers like [Verse 1], [Chorus] — but NOT chord tags like [C], [Am]
      const isSectionHeader = /^\[(?!([A-G][#b]?)(m|maj|min|dim|aug|sus|7|9|11|13|add)?\d*\/?)/.test(trimmed)
        && /^\[[\w\s]+\]$/.test(trimmed)

      if (isSectionHeader) {
        y += 2
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(8)
        accentColor(doc)
        doc.text(trimmed, MARGIN, y)
        y += 6
        continue
      }

      if (!trimmed) {
        y += 3
        continue
      }

      // Parse inline chords: text with [chord] markers
      const chordPattern = /\[([A-G][^\]]*)\]/g
      const hasInlineChords = chordPattern.test(rawLine)

      if (hasInlineChords) {
        // Render chord names above the lyrics line
        let chordLineX = MARGIN
        let lyricsLineX = MARGIN
        const tempChordY = y
        const tempLyricsY = y + 5

        // Parse tokens
        const tokens: Array<{ type: 'chord' | 'text'; content: string }> = []
        let last = 0
        const re = /\[([A-G][^\]]*)\]/g
        let match
        while ((match = re.exec(rawLine)) !== null) {
          if (match.index > last) {
            tokens.push({ type: 'text', content: rawLine.slice(last, match.index) })
          }
          tokens.push({ type: 'chord', content: match[1] })
          last = match.index + match[0].length
        }
        if (last < rawLine.length) {
          tokens.push({ type: 'text', content: rawLine.slice(last) })
        }

        // Render tokens
        let curX = MARGIN
        doc.setFont('helvetica', 'normal')

        for (const tok of tokens) {
          if (tok.type === 'chord') {
            // Place chord above current position
            doc.setFont('helvetica', 'bold')
            doc.setFontSize(8)
            chordColor(doc)
            doc.text(tok.content, curX, tempChordY)
            // Advance by chord width (will align with next text)
          } else {
            // Lyrics text
            doc.setFont('helvetica', 'normal')
            doc.setFontSize(9)
            textColor(doc)
            doc.text(tok.content, curX, tempLyricsY)
            curX += doc.getTextWidth(tok.content)
          }

          // Keep chord and text X in sync
          if (tok.type === 'chord') {
            // chord doesn't advance X — it floats above the next text
          }
        }

        y += 13

      } else {
        // Plain lyrics line (no inline chords)
        doc.setFont('helvetica', 'normal')
        doc.setFontSize(9)
        textColor(doc)

        // Word-wrap long lines
        const wrapped = doc.splitTextToSize(rawLine, CONTENT_W)
        for (const wl of wrapped) {
          doc.text(wl, MARGIN, y)
          y += 5
          if (y > PAGE_H - 20) {
            doc.addPage()
            doc.setFillColor(...COLOR.bg)
            doc.rect(0, 0, PAGE_W, PAGE_H, 'F')
            y = MARGIN
          }
        }
      }
    }
  }

  // ── Footer ───────────────────────────────────────────────
  const pageCount = doc.getNumberOfPages()
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(6)
    mutedColor(doc)
    doc.text(
      `${title} — MegaPlan Chord Generator | Page ${p}/${pageCount}`,
      PAGE_W / 2,
      PAGE_H - 6,
      { align: 'center' }
    )
  }

  return doc.output('blob')
}

import { parseChordName } from './chordVoicings'

interface ChordResult {
  chord: string
  time: number
  duration: number
}

function getFifths(keyName: string): number {
  const k = keyName.toLowerCase()
  if (k.includes('c major') || k.includes('a minor') || k === 'c' || k === 'am') return 0
  if (k.includes('g major') || k.includes('e minor') || k === 'g' || k === 'em') return 1
  if (k.includes('d major') || k.includes('b minor') || k === 'd' || k === 'bm') return 2
  if (k.includes('a major') || k.includes('f# minor') || k === 'a' || k === 'f#m') return 3
  if (k.includes('e major') || k.includes('c# minor') || k === 'e' || k === 'c#m') return 4
  if (k.includes('b major') || k.includes('g# minor') || k === 'b' || k === 'g#m') return 5
  if (k.includes('f# major') || k.includes('d# minor') || k === 'f#' || k === 'd#m') return 6
  if (k.includes('c# major') || k.includes('a# minor') || k === 'c#' || k === 'a#m') return 7

  if (k.includes('f major') || k.includes('d minor') || k === 'f' || k === 'dm') return -1
  if (k.includes('bb major') || k.includes('g minor') || k === 'bb' || k === 'gm') return -2
  if (k.includes('eb major') || k.includes('c minor') || k === 'eb' || k === 'cm') return -3
  if (k.includes('ab major') || k.includes('f minor') || k === 'ab' || k === 'fm') return -4
  if (k.includes('db major') || k.includes('bb minor') || k === 'db' || k === 'bbm') return -5
  if (k.includes('gb major') || k.includes('eb minor') || k === 'gb' || k === 'ebm') return -6
  if (k.includes('cb major') || k.includes('ab minor') || k === 'cb' || k === 'abm') return -7
  return 0
}

function getXmlRoot(root: string): string {
  const step = root[0]
  const alter = root.includes('#') ? '1' : root.includes('b') ? '-1' : '0'
  let xml = `      <root>\n        <root-step>${step}</root-step>\n`
  if (alter !== '0') {
    xml += `        <root-alter>${alter}</root-alter>\n`
  }
  xml += '      </root>\n'
  return xml
}

function getXmlKind(quality: string): string {
  switch (quality) {
    case 'min': return 'minor'
    case '7': return 'dominant'
    case 'maj7': return 'major-seventh'
    case 'min7': return 'minor-seventh'
    case 'dim': return 'diminished'
    case 'aug': return 'augmented'
    case 'sus4': return 'suspended-fourth'
    case 'sus2': return 'suspended-second'
    default: return 'major'
  }
}

function getXmlBass(bass: string): string {
  const step = bass[0]
  const alter = bass.includes('#') ? '1' : bass.includes('b') ? '-1' : '0'
  let xml = `      <bass>\n        <bass-step>${step}</bass-step>\n`
  if (alter !== '0') {
    xml += `        <bass-alter>${alter}</bass-alter>\n`
  }
  xml += '      </bass>\n'
  return xml
}

export function generateMusicXML(
  songTitle: string,
  artist: string,
  keyName: string,
  tempoBpm: number,
  chords: ChordResult[],
  durationSeconds: number
): string {
  const bpm = tempoBpm || 120
  const beatsPerMeasure = 4
  const beatDuration = 60 / bpm
  const measureDuration = beatsPerMeasure * beatDuration

  // Total measures based on audio duration (min 1 measure)
  const totalMeasures = Math.max(1, Math.ceil(durationSeconds / measureDuration))
  const fifths = getFifths(keyName)
  const isMinor = keyName.toLowerCase().includes('minor') || keyName.toLowerCase().endsWith('m')

  // Group chords by measure
  const measuresChords: Record<number, { chord: string; beatInMeasure: number }[]> = {}
  for (let i = 1; i <= totalMeasures; i++) {
    measuresChords[i] = []
  }

  chords.forEach(c => {
    // Determine measure number (1-indexed)
    const mNum = Math.floor(c.time / measureDuration) + 1
    if (mNum <= totalMeasures) {
      // Find the beat within the 4/4 measure (1 to 4)
      const relativeTime = c.time % measureDuration
      const beatInMeasure = (relativeTime / beatDuration) + 1
      measuresChords[mNum].push({
        chord: c.chord,
        beatInMeasure: parseFloat(beatInMeasure.toFixed(2)),
      })
    }
  })

  // Start assembling XML string
  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 3.1 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">
<score-partwise version="3.1">
  <work>
    <work-title>${songTitle}</work-title>
  </work>
  <identification>
    <creator type="composer">${artist || 'Unknown Artist'}</creator>
    <encoding>
      <software>MegaPlan Chord Generator</software>
      <encoding-date>${new Date().toISOString().split('T')[0]}</encoding-date>
    </encoding>
  </identification>
  <part-list>
    <score-part id="P1">
      <part-name>Lead Sheet</part-name>
    </score-part>
  </part-list>
  <part id="P1">
`

  // Loop through all measures
  for (let m = 1; m <= totalMeasures; m++) {
    const list = measuresChords[m] || []
    xml += `    <measure number="${m}">\n`

    // Include attributes on measure 1
    if (m === 1) {
      xml += `      <attributes>
        <divisions>4</divisions>
        <key>
          <fifths>${fifths}</fifths>
          <mode>${isMinor ? 'minor' : 'major'}</mode>
        </key>
        <time>
          <beats>${beatsPerMeasure}</beats>
          <beat-type>4</beat-type>
        </time>
        <clef>
          <sign>G</sign>
          <line>2</line>
        </clef>
      </attributes>
      <direction placement="above">
        <direction-type>
          <metronome>
            <beat-unit>quarter</beat-unit>
            <per-minute>${Math.round(bpm)}</per-minute>
          </metronome>
        </direction-type>
        <sound tempo="${Math.round(bpm)}"/>
      </direction>\n`
    }

    // Write harmony symbols for each chord in the measure
    list.forEach(item => {
      const { root, quality } = parseChordName(item.chord)
      // Check if it is a slash chord
      const parts = item.chord.split('/')
      const hasBass = parts.length > 1
      const bassNote = hasBass ? parts[1].trim() : ''

      const rootXml = getXmlRoot(root)
      const kindXml = getXmlKind(quality)
      const bassXml = hasBass ? getXmlBass(bassNote) : ''

      // Offset relative to the start of the measure (divisions=4, so 4 ticks per beat)
      const offsetTicks = Math.round((item.beatInMeasure - 1) * 4)

      xml += `      <harmony font-family="Arial" font-size="12" default-y="30">\n`
      xml += rootXml
      xml += `        <kind>${kindXml}</kind>\n`
      if (hasBass) {
        xml += bassXml
      }
      xml += `        <offset>${offsetTicks}</offset>\n`
      xml += `      </harmony>\n`
    })

    // To display a valid measure, we fill it with a whole rest (duration = divisions * 4 = 16 ticks)
    xml += `      <note>
        <rest/>
        <duration>16</duration>
        <voice>1</voice>
        <type>whole</type>
      </note>\n`

    xml += `    </measure>\n`
  }

  xml += `  </part>\n</score-partwise>\n`
  return xml
}

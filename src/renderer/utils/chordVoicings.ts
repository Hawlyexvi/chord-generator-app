/**
 * Chord Voicings Database for Fretted Instruments
 */

export interface ChordVoicing {
  frets: number[] // -1 = muted (x), 0 = open (o), >0 = fret position (low to high string pitch)
  fingers?: (number | null)[] // 1=index, 2=middle, 3=ring, 4=pinky, null=none
}

export type ChordQuality = 'maj' | 'min' | '7' | 'maj7' | 'min7' | 'dim' | 'aug' | 'sus4' | 'sus2'

const CHROMATIC_SCALE = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

const FLAT_TO_SHARP: Record<string, string> = {
  Db: 'C#', Eb: 'D#', Gb: 'F#', Ab: 'G#', Bb: 'A#',
  Cb: 'B', Fb: 'E'
}

/**
 * Standard chord shapes database (absolute fret positions from lowest to highest pitch string)
 */
export const CHORD_SHAPES: Record<string, Record<string, Record<string, ChordVoicing>>> = {
  guitar: {
    C: {
      maj:  { frets: [-1, 3, 2, 0, 1, 0], fingers: [null, 3, 2, null, 1, null] },
      min:  { frets: [-1, 3, 5, 5, 4, 3], fingers: [null, 1, 3, 4, 2, 1] },
      '7':  { frets: [-1, 3, 2, 3, 1, 0], fingers: [null, 3, 2, 4, 1, null] },
      maj7: { frets: [-1, 3, 2, 0, 0, 0], fingers: [null, 3, 2, null, null, null] },
      min7: { frets: [-1, 3, 5, 3, 4, 3], fingers: [null, 1, 3, 1, 2, 1] },
      dim:  { frets: [-1, -1, 1, 2, 1, 2], fingers: [null, null, 1, 3, 2, 4] },
      aug:  { frets: [-1, 3, 2, 1, 1, 0], fingers: [null, 3, 2, 1, 1, null] },
      sus4: { frets: [-1, 3, 3, 0, 1, 1], fingers: [null, 3, 4, null, 1, 1] },
      sus2: { frets: [-1, 3, 0, 0, 3, 3], fingers: [null, 1, null, null, 3, 4] },
    },
    'C#': {
      maj:  { frets: [-1, 4, 6, 6, 6, 4], fingers: [null, 1, 2, 3, 4, 1] },
      min:  { frets: [-1, 4, 6, 6, 5, 4], fingers: [null, 1, 3, 4, 2, 1] },
      '7':  { frets: [-1, 4, 3, 4, 2, -1], fingers: [null, 3, 2, 4, 1, null] },
      maj7: { frets: [-1, 4, 6, 5, 6, 4], fingers: [null, 1, 3, 2, 4, 1] },
      min7: { frets: [-1, 4, 6, 4, 5, 4], fingers: [null, 1, 3, 1, 2, 1] },
      dim:  { frets: [-1, -1, 2, 3, 2, 3], fingers: [null, null, 1, 3, 2, 4] },
      aug:  { frets: [-1, 4, 3, 2, 2, -1], fingers: [null, 3, 2, 1, 1, null] },
      sus4: { frets: [-1, 4, 4, 6, 7, 4], fingers: [null, 1, 1, 3, 4, 1] },
      sus2: { frets: [-1, 4, 6, 6, 4, 4], fingers: [null, 1, 3, 4, 1, 1] },
    },
    D: {
      maj:  { frets: [-1, -1, 0, 2, 3, 2], fingers: [null, null, null, 1, 3, 2] },
      min:  { frets: [-1, -1, 0, 2, 3, 1], fingers: [null, null, null, 2, 3, 1] },
      '7':  { frets: [-1, -1, 0, 2, 1, 2], fingers: [null, null, null, 2, 1, 3] },
      maj7: { frets: [-1, -1, 0, 2, 2, 2], fingers: [null, null, null, 1, 1, 1] },
      min7: { frets: [-1, -1, 0, 2, 1, 1], fingers: [null, null, null, 2, 1, 1] },
      dim:  { frets: [-1, -1, 0, 1, 2, 1], fingers: [null, null, null, 1, 3, 2] },
      aug:  { frets: [-1, -1, 0, 3, 3, 2], fingers: [null, null, null, 2, 3, 1] },
      sus4: { frets: [-1, -1, 0, 2, 3, 3], fingers: [null, null, null, 1, 3, 4] },
      sus2: { frets: [-1, -1, 0, 2, 3, 0], fingers: [null, null, null, 1, 2, null] },
    },
    'D#': {
      maj:  { frets: [-1, -1, 1, 3, 4, 3], fingers: [null, null, 1, 2, 4, 3] },
      min:  { frets: [-1, -1, 1, 3, 4, 2], fingers: [null, null, 1, 3, 4, 2] },
      '7':  { frets: [-1, -1, 1, 3, 2, 3], fingers: [null, null, 1, 3, 2, 4] },
      maj7: { frets: [-1, -1, 1, 3, 3, 3], fingers: [null, null, 1, 3, 3, 3] },
      min7: { frets: [-1, -1, 1, 3, 2, 2], fingers: [null, null, 1, 3, 2, 2] },
      dim:  { frets: [-1, -1, 1, 2, 1, 2], fingers: [null, null, 1, 3, 2, 4] },
      aug:  { frets: [-1, -1, 1, 0, 0, 3], fingers: [null, null, 1, null, null, 3] },
      sus4: { frets: [-1, -1, 1, 3, 4, 4], fingers: [null, null, 1, 2, 3, 4] },
      sus2: { frets: [-1, -1, 1, 3, 4, 1], fingers: [null, null, 1, 3, 4, 1] },
    },
    E: {
      maj:  { frets: [0, 2, 2, 1, 0, 0], fingers: [null, 2, 3, 1, null, null] },
      min:  { frets: [0, 2, 2, 0, 0, 0], fingers: [null, 2, 3, null, null, null] },
      '7':  { frets: [0, 2, 0, 1, 0, 0], fingers: [null, 2, null, 1, null, null] },
      maj7: { frets: [0, 2, 1, 1, 0, 0], fingers: [null, 3, 1, 2, null, null] },
      min7: { frets: [0, 2, 0, 0, 0, 0], fingers: [null, 2, null, null, null, null] },
      dim:  { frets: [0, 1, 2, 0, 2, 0], fingers: [null, 1, 2, null, 3, null] },
      aug:  { frets: [0, 3, 2, 1, 1, 0], fingers: [null, 3, 2, 1, 1, null] },
      sus4: { frets: [0, 2, 2, 2, 0, 0], fingers: [null, 2, 3, 4, null, null] },
      sus2: { frets: [0, 2, 4, 4, 0, 0], fingers: [null, 1, 3, 4, null, null] },
    },
    F: {
      maj:  { frets: [1, 3, 3, 2, 1, 1], fingers: [1, 3, 4, 2, 1, 1] },
      min:  { frets: [1, 3, 3, 1, 1, 1], fingers: [1, 3, 4, 1, 1, 1] },
      '7':  { frets: [1, 3, 1, 2, 1, 1], fingers: [1, 3, 1, 2, 1, 1] },
      maj7: { frets: [-1, -1, 3, 2, 1, 0], fingers: [null, null, 3, 2, 1, null] },
      min7: { frets: [1, 3, 1, 1, 1, 1], fingers: [1, 3, 1, 1, 1, 1] },
      dim:  { frets: [-1, -1, 3, 4, 3, 4], fingers: [null, null, 1, 3, 2, 4] },
      aug:  { frets: [-1, -1, 3, 2, 2, 1], fingers: [null, null, 3, 2, 2, 1] },
      sus4: { frets: [1, 3, 3, 3, 1, 1], fingers: [1, 3, 4, 2, 1, 1] },
      sus2: { frets: [-1, -1, 3, 0, 1, 1], fingers: [null, null, 3, null, 1, 1] },
    },
    'F#': {
      maj:  { frets: [2, 4, 4, 3, 2, 2], fingers: [1, 3, 4, 2, 1, 1] },
      min:  { frets: [2, 4, 4, 2, 2, 2], fingers: [1, 3, 4, 1, 1, 1] },
      '7':  { frets: [2, 4, 2, 3, 2, 2], fingers: [1, 3, 1, 2, 1, 1] },
      maj7: { frets: [2, 4, 3, 3, 2, 2], fingers: [1, 4, 2, 3, 1, 1] },
      min7: { frets: [2, 4, 2, 2, 2, 2], fingers: [1, 3, 1, 1, 1, 1] },
      dim:  { frets: [-1, -1, 4, 5, 4, 5], fingers: [null, null, 1, 3, 2, 4] },
      aug:  { frets: [2, -1, 0, 3, 3, 2], fingers: [1, null, null, 3, 4, 2] },
      sus4: { frets: [2, 4, 4, 4, 2, 2], fingers: [1, 2, 3, 4, 1, 1] },
      sus2: { frets: [2, 4, 4, 2, 2, 4], fingers: [1, 2, 3, 1, 1, 4] },
    },
    G: {
      maj:  { frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, null, null, null, 3] },
      min:  { frets: [3, 5, 5, 3, 3, 3], fingers: [1, 3, 4, 1, 1, 1] },
      '7':  { frets: [3, 2, 0, 0, 0, 1], fingers: [3, 2, null, null, null, 1] },
      maj7: { frets: [3, 2, 0, 0, 0, 2], fingers: [3, 1, null, null, null, 2] },
      min7: { frets: [3, 5, 3, 3, 3, 3], fingers: [1, 3, 1, 1, 1, 1] },
      dim:  { frets: [-1, -1, 5, 6, 5, 6], fingers: [null, null, 1, 3, 2, 4] },
      aug:  { frets: [3, 2, 1, 0, 0, 3], fingers: [3, 2, 1, null, null, 4] },
      sus4: { frets: [3, -1, 0, 0, 1, 3], fingers: [3, null, null, null, 1, 4] },
      sus2: { frets: [3, 0, 0, 0, 3, 5], fingers: [1, null, null, null, 2, 4] },
    },
    'G#': {
      maj:  { frets: [4, 6, 6, 5, 4, 4], fingers: [1, 3, 4, 2, 1, 1] },
      min:  { frets: [4, 6, 6, 4, 4, 4], fingers: [1, 3, 4, 1, 1, 1] },
      '7':  { frets: [4, 6, 4, 5, 4, 4], fingers: [1, 3, 1, 2, 1, 1] },
      maj7: { frets: [4, 6, 5, 5, 4, 4], fingers: [1, 4, 2, 3, 1, 1] },
      min7: { frets: [4, 6, 4, 4, 4, 4], fingers: [1, 3, 1, 1, 1, 1] },
      dim:  { frets: [-1, -1, 6, 7, 6, 7], fingers: [null, null, 1, 3, 2, 4] },
      aug:  { frets: [4, 3, 2, 1, 1, 0], fingers: [4, 3, 2, 1, 1, null] },
      sus4: { frets: [4, 6, 6, 6, 4, 4], fingers: [1, 2, 3, 4, 1, 1] },
      sus2: { frets: [4, 6, 6, 4, 4, 6], fingers: [1, 2, 3, 1, 1, 4] },
    },
    A: {
      maj:  { frets: [-1, 0, 2, 2, 2, 0], fingers: [null, null, 1, 2, 3, null] },
      min:  { frets: [-1, 0, 2, 2, 1, 0], fingers: [null, null, 2, 3, 1, null] },
      '7':  { frets: [-1, 0, 2, 0, 2, 0], fingers: [null, null, 1, null, 2, null] },
      maj7: { frets: [-1, 0, 2, 1, 2, 0], fingers: [null, null, 2, 1, 3, null] },
      min7: { frets: [-1, 0, 2, 0, 1, 0], fingers: [null, null, 2, null, 1, null] },
      dim:  { frets: [-1, -1, 7, 8, 7, 8], fingers: [null, null, 1, 3, 2, 4] },
      aug:  { frets: [-1, 0, 3, 2, 2, 1], fingers: [null, null, 3, 2, 2, 1] },
      sus4: { frets: [-1, 0, 2, 2, 3, 0], fingers: [null, null, 1, 2, 4, null] },
      sus2: { frets: [-1, 0, 2, 2, 0, 0], fingers: [null, null, 1, 2, null, null] },
    },
    'A#': {
      maj:  { frets: [-1, 1, 3, 3, 3, 1], fingers: [null, 1, 2, 3, 4, 1] },
      min:  { frets: [-1, 1, 3, 3, 2, 1], fingers: [null, 1, 3, 4, 2, 1] },
      '7':  { frets: [-1, 1, 3, 1, 3, 1], fingers: [null, 1, 3, 1, 4, 1] },
      maj7: { frets: [-1, 1, 3, 2, 3, 1], fingers: [null, 1, 3, 2, 4, 1] },
      min7: { frets: [-1, 1, 3, 1, 2, 1], fingers: [null, 1, 3, 1, 2, 1] },
      dim:  { frets: [-1, -1, 8, 9, 8, 9], fingers: [null, null, 1, 3, 2, 4] },
      aug:  { frets: [-1, 1, 0, 3, 3, 2], fingers: [null, 1, null, 3, 4, 2] },
      sus4: { frets: [-1, 1, 3, 3, 4, 1], fingers: [null, 1, 2, 3, 4, 1] },
      sus2: { frets: [-1, 1, 3, 3, 1, 1], fingers: [null, 1, 3, 4, 1, 1] },
    },
    B: {
      maj:  { frets: [-1, 2, 4, 4, 4, 2], fingers: [null, 1, 2, 3, 4, 1] },
      min:  { frets: [-1, 2, 4, 4, 3, 2], fingers: [null, 1, 3, 4, 2, 1] },
      '7':  { frets: [-1, 2, 1, 2, 0, 2], fingers: [null, 2, 1, 3, null, 4] },
      maj7: { frets: [-1, 2, 4, 3, 4, 2], fingers: [null, 1, 3, 2, 4, 1] },
      min7: { frets: [-1, 2, 4, 2, 3, 2], fingers: [null, 1, 3, 1, 2, 1] },
      dim:  { frets: [-1, 2, 3, 2, 3, -1], fingers: [null, 1, 3, 2, 4, null] },
      aug:  { frets: [-1, 2, 1, 0, 0, 3], fingers: [null, 2, 1, null, null, 4] },
      sus4: { frets: [-1, 2, 4, 4, 5, 2], fingers: [null, 1, 2, 3, 4, 1] },
      sus2: { frets: [-1, 2, 4, 4, 2, 2], fingers: [null, 1, 3, 4, 1, 1] },
    }
  },
  ukulele: {
    C: {
      maj:  { frets: [0, 0, 0, 3], fingers: [null, null, null, 3] },
      min:  { frets: [0, 2, 3, 3], fingers: [null, 1, 2, 3] },
      '7':  { frets: [0, 0, 0, 1], fingers: [null, null, null, 1] },
      maj7: { frets: [0, 0, 0, 2], fingers: [null, null, null, 2] },
      min7: { frets: [3, 3, 3, 3], fingers: [1, 1, 1, 1] },
      dim:  { frets: [2, 3, 2, 3], fingers: [1, 3, 2, 4] },
      aug:  { frets: [1, 0, 0, 3], fingers: [1, null, null, 3] },
      sus4: { frets: [0, 0, 1, 3], fingers: [null, null, 1, 3] },
      sus2: { frets: [0, 2, 3, 5], fingers: [null, 1, 2, 4] },
    },
    'C#': {
      maj:  { frets: [1, 1, 1, 4], fingers: [1, 1, 1, 4] },
      min:  { frets: [1, 4, 4, 4], fingers: [1, 2, 3, 4] },
      '7':  { frets: [1, 1, 1, 2], fingers: [1, 1, 1, 2] },
      maj7: { frets: [1, 1, 1, 3], fingers: [1, 1, 1, 3] },
      min7: { frets: [4, 4, 4, 4], fingers: [1, 1, 1, 1] },
      dim:  { frets: [0, 1, 0, 1], fingers: [null, 1, null, 2] },
      aug:  { frets: [2, 1, 1, 0], fingers: [2, 1, 1, null] },
      sus4: { frets: [1, 1, 2, 4], fingers: [1, 1, 2, 4] },
      sus2: { frets: [1, 3, 4, 4], fingers: [1, 2, 3, 4] },
    },
    D: {
      maj:  { frets: [2, 2, 2, 0], fingers: [1, 2, 3, null] },
      min:  { frets: [2, 2, 1, 0], fingers: [2, 3, 1, null] },
      '7':  { frets: [2, 2, 2, 3], fingers: [1, 1, 1, 2] },
      maj7: { frets: [2, 2, 2, 4], fingers: [1, 1, 1, 3] },
      min7: { frets: [2, 2, 1, 3], fingers: [2, 3, 1, 4] },
      dim:  { frets: [1, 2, 1, 2], fingers: [1, 3, 2, 4] },
      aug:  { frets: [3, 2, 2, 1], fingers: [3, 2, 2, 1] },
      sus4: { frets: [2, 2, 3, 0], fingers: [1, 2, 3, null] },
      sus2: { frets: [2, 2, 0, 0], fingers: [1, 2, null, null] },
    },
    'D#': {
      maj:  { frets: [3, 3, 3, 1], fingers: [2, 3, 4, 1] },
      min:  { frets: [3, 3, 2, 1], fingers: [2, 3, 1, 1] },
      '7':  { frets: [3, 1, 3, 1], fingers: [2, 1, 3, 1] },
      maj7: { frets: [3, 2, 3, 1], fingers: [3, 2, 4, 1] },
      min7: { frets: [3, 1, 2, 1], fingers: [3, 1, 2, 1] },
      dim:  { frets: [2, 3, 2, 0], fingers: [1, 2, 1, null] },
      aug:  { frets: [0, 3, 3, 2], fingers: [null, 2, 3, 1] },
      sus4: { frets: [1, 3, 3, 1], fingers: [1, 2, 3, 1] },
      sus2: { frets: [0, 3, 1, 1], fingers: [null, 3, 1, 1] },
    },
    E: {
      maj:  { frets: [4, 4, 4, 2], fingers: [2, 3, 4, 1] },
      min:  { frets: [4, 4, 3, 2], fingers: [3, 4, 2, 1] },
      '7':  { frets: [1, 2, 0, 2], fingers: [1, 2, null, 3] },
      maj7: { frets: [1, 3, 0, 2], fingers: [1, 3, null, 2] },
      min7: { frets: [0, 2, 0, 2], fingers: [null, 1, null, 2] },
      dim:  { frets: [0, 1, 0, 1], fingers: [null, 1, null, 2] },
      aug:  { frets: [1, 0, 0, 3], fingers: [1, null, null, 3] },
      sus4: { frets: [4, 4, 5, 2], fingers: [2, 3, 4, 1] },
      sus2: { frets: [4, 4, 2, 2], fingers: [3, 4, 1, 1] },
    },
    F: {
      maj:  { frets: [2, 0, 1, 0], fingers: [2, null, 1, null] },
      min:  { frets: [1, 0, 1, 3], fingers: [1, null, 2, 4] },
      '7':  { frets: [2, 0, 1, 3], fingers: [2, null, 1, 4] },
      maj7: { frets: [2, 4, 1, 3], fingers: [2, 4, 1, 3] },
      min7: { frets: [1, 3, 1, 3], fingers: [1, 2, 1, 3] },
      dim:  { frets: [1, 2, 1, 2], fingers: [1, 3, 2, 4] },
      aug:  { frets: [2, 1, 1, 0], fingers: [2, 1, 1, null] },
      sus4: { frets: [3, 0, 1, 1], fingers: [3, null, 1, 1] },
      sus2: { frets: [0, 0, 1, 3], fingers: [null, null, 1, 3] },
    },
    'F#': {
      maj:  { frets: [3, 1, 2, 1], fingers: [3, 1, 2, 1] },
      min:  { frets: [2, 1, 2, 0], fingers: [2, 1, 3, null] },
      '7':  { frets: [3, 4, 2, 4], fingers: [2, 3, 1, 4] },
      maj7: { frets: [3, 5, 2, 4], fingers: [2, 4, 1, 3] },
      min7: { frets: [2, 4, 2, 4], fingers: [1, 3, 1, 4] },
      dim:  { frets: [2, 0, 2, 0], fingers: [1, null, 2, null] },
      aug:  { frets: [3, 2, 2, 1], fingers: [3, 2, 2, 1] },
      sus4: { frets: [4, 1, 2, 2], fingers: [3, 1, 2, 2] },
      sus2: { frets: [1, 1, 2, 4], fingers: [1, 1, 2, 4] },
    },
    G: {
      maj:  { frets: [0, 2, 3, 2], fingers: [null, 1, 3, 2] },
      min:  { frets: [0, 2, 3, 1], fingers: [null, 2, 3, 1] },
      '7':  { frets: [0, 2, 1, 2], fingers: [null, 2, 1, 3] },
      maj7: { frets: [0, 2, 2, 2], fingers: [null, 1, 1, 1] },
      min7: { frets: [0, 2, 1, 1], fingers: [null, 2, 1, 1] },
      dim:  { frets: [0, 1, 3, 1], fingers: [null, 1, 3, 2] },
      aug:  { frets: [0, 3, 3, 2], fingers: [null, 2, 3, 1] },
      sus4: { frets: [0, 2, 3, 3], fingers: [null, 1, 2, 3] },
      sus2: { frets: [0, 2, 3, 0], fingers: [null, 1, 2, null] },
    },
    'G#': {
      maj:  { frets: [5, 3, 4, 3], fingers: [3, 1, 2, 1] },
      min:  { frets: [4, 3, 4, 2], fingers: [3, 2, 4, 1] },
      '7':  { frets: [1, 3, 2, 3], fingers: [1, 3, 2, 4] },
      maj7: { frets: [1, 3, 3, 3], fingers: [1, 2, 3, 4] },
      min7: { frets: [1, 3, 2, 2], fingers: [1, 3, 2, 2] },
      dim:  { frets: [1, 2, 1, 2], fingers: [1, 3, 2, 4] },
      aug:  { frets: [1, 0, 0, 3], fingers: [1, null, null, 3] },
      sus4: { frets: [1, 3, 4, 3], fingers: [1, 2, 3, 2] },
      sus2: { frets: [3, 3, 4, 5], fingers: [1, 1, 2, 3] },
    },
    A: {
      maj:  { frets: [2, 1, 0, 0], fingers: [2, 1, null, null] },
      min:  { frets: [2, 0, 0, 0], fingers: [2, null, null, null] },
      '7':  { frets: [2, 1, 0, 0], fingers: [2, 1, null, null] },
      maj7: { frets: [1, 1, 0, 0], fingers: [1, 2, null, null] },
      min7: { frets: [2, 0, 3, 0], fingers: [1, null, 2, null] },
      dim:  { frets: [2, 3, 2, 3], fingers: [1, 3, 2, 4] },
      aug:  { frets: [2, 1, 1, 0], fingers: [2, 1, 1, null] },
      sus4: { frets: [2, 2, 0, 0], fingers: [1, 2, null, null] },
      sus2: { frets: [2, 4, 0, 0], fingers: [1, 3, null, null] },
    },
    'A#': {
      maj:  { frets: [3, 2, 1, 1], fingers: [3, 2, 1, 1] },
      min:  { frets: [3, 1, 1, 1], fingers: [3, 1, 1, 1] },
      '7':  { frets: [1, 2, 1, 1], fingers: [1, 2, 1, 1] },
      maj7: { frets: [3, 2, 1, 0], fingers: [3, 2, 1, null] },
      min7: { frets: [1, 1, 1, 1], fingers: [1, 1, 1, 1] },
      dim:  { frets: [0, 1, 0, 1], fingers: [null, 1, null, 2] },
      aug:  { frets: [3, 2, 2, 1], fingers: [3, 2, 2, 1] },
      sus4: { frets: [3, 3, 1, 1], fingers: [2, 3, 1, 1] },
      sus2: { frets: [3, 0, 1, 1], fingers: [3, null, 1, 1] },
    },
    B: {
      maj:  { frets: [4, 3, 2, 2], fingers: [3, 2, 1, 1] },
      min:  { frets: [4, 2, 2, 2], fingers: [3, 1, 1, 1] },
      '7':  { frets: [4, 3, 2, 0], fingers: [3, 2, 1, null] },
      maj7: { frets: [4, 3, 2, 1], fingers: [4, 3, 2, 1] },
      min7: { frets: [2, 2, 2, 2], fingers: [1, 1, 1, 1] },
      dim:  { frets: [1, 2, 1, 2], fingers: [1, 3, 2, 4] },
      aug:  { frets: [0, 3, 3, 2], fingers: [null, 2, 3, 1] },
      sus4: { frets: [4, 4, 2, 2], fingers: [2, 3, 1, 1] },
      sus2: { frets: [4, 1, 2, 2], fingers: [3, 1, 2, 2] },
    }
  },
  bass: {
    C:  { frets: [-1, 3, -1, -1] },
    'C#':{ frets: [-1, 4, -1, -1] },
    D:  { frets: [-1, 5, -1, -1] },
    'D#':{ frets: [-1, 6, -1, -1] },
    E:  { frets: [0, -1, -1, -1] },
    F:  { frets: [1, -1, -1, -1] },
    'F#':{ frets: [2, -1, -1, -1] },
    G:  { frets: [3, -1, -1, -1] },
    'G#':{ frets: [4, -1, -1, -1] },
    A:  { frets: [-1, 0, -1, -1] },
    'A#':{ frets: [-1, 1, -1, -1] },
    B:  { frets: [-1, 2, -1, -1] },
  },
  mandolin: {
    C: {
      maj:  { frets: [5, 2, 3, 0] },
      min:  { frets: [5, 1, 3, 3] },
      '7':  { frets: [5, 2, 1, 0] },
      maj7: { frets: [5, 2, 2, 0] },
      min7: { frets: [5, 1, 1, 3] },
      dim:  { frets: [2, 1, 3, 2] },
      aug:  { frets: [5, 2, 3, 4] },
      sus4: { frets: [5, 3, 3, 0] },
      sus2: { frets: [5, 2, 5, 0] },
    },
    'C#': {
      maj:  { frets: [6, 3, 4, 1] },
      min:  { frets: [6, 2, 4, 4] },
      '7':  { frets: [6, 3, 2, 1] },
      maj7: { frets: [6, 3, 3, 1] },
      min7: { frets: [6, 2, 2, 4] },
      dim:  { frets: [3, 2, 4, 3] },
      aug:  { frets: [6, 3, 4, 5] },
      sus4: { frets: [6, 4, 4, 1] },
      sus2: { frets: [6, 3, 6, 1] },
    },
    D: {
      maj:  { frets: [2, 0, 0, 2] },
      min:  { frets: [2, 0, 3, 1] },
      '7':  { frets: [2, 0, 3, 2] },
      maj7: { frets: [2, 0, 4, 2] },
      min7: { frets: [2, 0, 3, 1] },
      dim:  { frets: [1, 0, 2, 1] },
      aug:  { frets: [3, 0, 1, 2] },
      sus4: { frets: [2, 0, 0, 3] },
      sus2: { frets: [2, 0, 0, 0] },
    },
    'D#': {
      maj:  { frets: [3, 1, 1, 3] },
      min:  { frets: [3, 1, 4, 2] },
      '7':  { frets: [3, 1, 4, 3] },
      maj7: { frets: [3, 1, 5, 3] },
      min7: { frets: [3, 1, 4, 2] },
      dim:  { frets: [2, 1, 3, 2] },
      aug:  { frets: [4, 1, 2, 3] },
      sus4: { frets: [3, 1, 1, 4] },
      sus2: { frets: [3, 1, 1, 1] },
    },
    E: {
      maj:  { frets: [4, 2, 2, 0] },
      min:  { frets: [4, 2, 2, 3] },
      '7':  { frets: [1, 0, 2, 0] },
      maj7: { frets: [1, 1, 2, 0] },
      min7: { frets: [4, 2, 5, 0] },
      dim:  { frets: [3, 2, 1, 0] },
      aug:  { frets: [1, 2, 3, 0] },
      sus4: { frets: [4, 2, 2, 5] },
      sus2: { frets: [4, 2, 2, 2] },
    },
    F: {
      maj:  { frets: [5, 3, 0, 1] },
      min:  { frets: [1, 3, 3, 1] },
      '7':  { frets: [2, 1, 3, 1] },
      maj7: { frets: [2, 2, 3, 1] },
      min7: { frets: [1, 1, 3, 1] },
      dim:  { frets: [4, 3, 2, 1] },
      aug:  { frets: [2, 3, 4, 1] },
      sus4: { frets: [5, 3, 1, 1] },
      sus2: { frets: [5, 3, 3, 1] },
    },
    'F#': {
      maj:  { frets: [6, 4, 1, 2] },
      min:  { frets: [2, 4, 4, 2] },
      '7':  { frets: [3, 2, 4, 2] },
      maj7: { frets: [3, 3, 4, 2] },
      min7: { frets: [2, 2, 4, 2] },
      dim:  { frets: [5, 4, 3, 2] },
      aug:  { frets: [3, 4, 5, 2] },
      sus4: { frets: [6, 4, 2, 2] },
      sus2: { frets: [6, 4, 4, 2] },
    },
    G: {
      maj:  { frets: [0, 0, 2, 3] },
      min:  { frets: [0, 0, 1, 3] },
      '7':  { frets: [0, 0, 2, 1] },
      maj7: { frets: [0, 0, 2, 2] },
      min7: { frets: [0, 0, 1, 1] },
      dim:  { frets: [0, 2, 1, 3] },
      aug:  { frets: [0, 1, 2, 3] },
      sus4: { frets: [0, 0, 3, 3] },
      sus2: { frets: [0, 0, 2, 5] },
    },
    'G#': {
      maj:  { frets: [1, 1, 3, 4] },
      min:  { frets: [1, 1, 2, 4] },
      '7':  { frets: [1, 1, 3, 2] },
      maj7: { frets: [1, 1, 3, 3] },
      min7: { frets: [1, 1, 2, 2] },
      dim:  { frets: [1, 3, 2, 4] },
      aug:  { frets: [1, 2, 3, 4] },
      sus4: { frets: [1, 1, 4, 4] },
      sus2: { frets: [1, 1, 3, 6] },
    },
    A: {
      maj:  { frets: [2, 2, 4, 5] },
      min:  { frets: [2, 2, 3, 5] },
      '7':  { frets: [2, 2, 4, 3] },
      maj7: { frets: [2, 2, 4, 4] },
      min7: { frets: [2, 2, 3, 3] },
      dim:  { frets: [2, 4, 3, 5] },
      aug:  { frets: [2, 3, 4, 5] },
      sus4: { frets: [2, 2, 5, 5] },
      sus2: { frets: [2, 2, 4, 7] },
    },
    'A#': {
      maj:  { frets: [3, 3, 5, 6] },
      min:  { frets: [3, 3, 4, 6] },
      '7':  { frets: [3, 3, 5, 4] },
      maj7: { frets: [3, 3, 5, 5] },
      min7: { frets: [3, 3, 4, 4] },
      dim:  { frets: [3, 5, 4, 6] },
      aug:  { frets: [3, 4, 5, 6] },
      sus4: { frets: [3, 3, 6, 6] },
      sus2: { frets: [3, 3, 5, 8] },
    },
    B: {
      maj:  { frets: [4, 4, 6, 7] },
      min:  { frets: [4, 4, 5, 7] },
      '7':  { frets: [4, 4, 6, 5] },
      maj7: { frets: [4, 4, 6, 6] },
      min7: { frets: [4, 4, 5, 5] },
      dim:  { frets: [4, 6, 5, 7] },
      aug:  { frets: [4, 5, 6, 7] },
      sus4: { frets: [4, 4, 7, 7] },
      sus2: { frets: [4, 4, 6, 9] },
    }
  },
  banjo: {
    C: {
      maj:  { frets: [0, 2, 0, 1, 2] },
      min:  { frets: [0, 1, 0, 1, 1] },
      '7':  { frets: [0, 2, 0, 1, 0] },
      maj7: { frets: [0, 2, 0, 1, 4] },
      min7: { frets: [0, 1, 0, 1, 3] },
      dim:  { frets: [0, 1, 2, 1, 0] },
      aug:  { frets: [0, 2, 1, 1, 2] },
      sus4: { frets: [0, 3, 0, 1, 3] },
      sus2: { frets: [0, 0, 0, 1, 0] },
    },
    D: {
      maj:  { frets: [0, 0, 2, 3, 4] },
      min:  { frets: [0, 0, 2, 3, 3] },
      '7':  { frets: [0, 0, 2, 1, 0] },
      maj7: { frets: [0, 0, 2, 2, 4] },
      min7: { frets: [0, 0, 2, 1, 3] },
      dim:  { frets: [0, 0, 1, 0, 0] },
      aug:  { frets: [0, 0, 3, 3, 4] },
      sus4: { frets: [0, 0, 2, 3, 5] },
      sus2: { frets: [0, 0, 2, 3, 2] },
    },
    G: {
      maj:  { frets: [0, 0, 0, 0, 0] },
      min:  { frets: [0, 0, 0, 0, 1] },
      '7':  { frets: [0, 0, 0, 0, 3] },
      maj7: { frets: [0, 0, 0, 0, 4] },
      min7: { frets: [0, 0, 3, 0, 3] },
      dim:  { frets: [0, 0, 2, 2, 2] },
      aug:  { frets: [0, 0, 1, 0, 1] },
      sus4: { frets: [0, 0, 0, 1, 0] },
      sus2: { frets: [0, 0, 2, 0, 2] },
    }
  }
}

// Fallback for Banjo / Bass to ensure we never crash if key not present
const FALLBACK_VOICINGS: Record<string, ChordVoicing> = {
  guitar: { frets: [0, 0, 0, 0, 0, 0] },
  ukulele: { frets: [0, 0, 0, 0] },
  bass: { frets: [0, -1, -1, -1] },
  mandolin: { frets: [0, 0, 0, 0] },
  banjo: { frets: [0, 0, 0, 0, 0] }
}

/**
 * Normalizes a chord name to root and quality
 * @param chordName e.g., "C", "Am", "Cmaj7", "F#m7/E", "Db"
 */
export function parseChordName(chordName: string): { root: string; quality: ChordQuality } {
  const baseChord = chordName.split('/')[0].trim()

  const match = baseChord.match(/^([A-G][#b]?)(.*)$/)
  if (!match) {
    return { root: 'C', quality: 'maj' }
  }

  let root = match[1]
  const rest = match[2]

  if (FLAT_TO_SHARP[root]) {
    root = FLAT_TO_SHARP[root]
  }

  let quality: ChordQuality = 'maj'
  const restLower = rest.toLowerCase()

  if (restLower === 'm' || restLower === 'min' || restLower === 'minor') {
    quality = 'min'
  } else if (restLower === '7' || restLower === 'dom7') {
    quality = '7'
  } else if (restLower === 'maj7' || restLower === 'm7' && rest.includes('maj')) {
    quality = 'maj7'
  } else if (restLower === 'm7' || restLower === 'min7' || restLower === 'minor7') {
    quality = 'min7'
  } else if (restLower === 'dim' || restLower === 'dim7' || restLower === 'm7b5') {
    quality = 'dim'
  } else if (restLower === 'aug' || restLower === '+' || restLower === '5+') {
    quality = 'aug'
  } else if (restLower === 'sus4' || restLower === 'sus') {
    quality = 'sus4'
  } else if (restLower === 'sus2') {
    quality = 'sus2'
  } else if (restLower.startsWith('m')) {
    quality = 'min'
  }

  return { root, quality }
}

/**
 * Retrieves a chord voicing from the database.
 * If not found directly, tries to transpose from standard shapes.
 */
export function getChordVoicing(instrument: string, chordName: string): ChordVoicing {
  const { root, quality } = parseChordName(chordName)
  const instDb = CHORD_SHAPES[instrument] || CHORD_SHAPES.guitar

  if (instDb[root] && instDb[root][quality]) {
    return instDb[root][quality]
  }

  const rootIndex = CHROMATIC_SCALE.indexOf(root)
  if (rootIndex !== -1) {
    if (instrument === 'guitar') {
      return getGuitarVoicingFallback(root, quality)
    } else if (instrument === 'ukulele') {
      return getUkuleleVoicingFallback(root, quality)
    } else if (instrument === 'mandolin') {
      return getMandolinVoicingFallback(root, quality)
    }
  }

  return FALLBACK_VOICINGS[instrument] || FALLBACK_VOICINGS.guitar
}

function getGuitarVoicingFallback(root: string, quality: ChordQuality): ChordVoicing {
  const notes = CHROMATIC_SCALE
  const idx = notes.indexOf(root)
  
  const aShift = (idx - 9 + 12) % 12
  if (aShift > 0 && aShift < 10) {
    const aBase = CHORD_SHAPES.guitar.A[quality] || CHORD_SHAPES.guitar.A.maj
    return {
      frets: aBase.frets.map(f => f === -1 ? -1 : f === 0 ? aShift : f + aShift),
      fingers: aBase.fingers
    }
  }

  const eShift = (idx - 4 + 12) % 12
  const eBase = CHORD_SHAPES.guitar.E[quality] || CHORD_SHAPES.guitar.E.maj
  return {
    frets: eBase.frets.map(f => f === -1 ? -1 : f === 0 ? eShift : f + eShift),
    fingers: eBase.fingers
  }
}

function getUkuleleVoicingFallback(root: string, quality: ChordQuality): ChordVoicing {
  const idx = CHROMATIC_SCALE.indexOf(root)
  const gShift = (idx - 7 + 12) % 12
  const gBase = CHORD_SHAPES.ukulele.G[quality] || CHORD_SHAPES.ukulele.G.maj
  return {
    frets: gBase.frets.map(f => f === -1 ? -1 : f === 0 ? gShift : f + gShift),
    fingers: gBase.fingers
  }
}

function getMandolinVoicingFallback(root: string, quality: ChordQuality): ChordVoicing {
  const idx = CHROMATIC_SCALE.indexOf(root)
  const gShift = (idx - 7 + 12) % 12
  const gBase = CHORD_SHAPES.mandolin.G[quality] || CHORD_SHAPES.mandolin.G.maj
  return {
    frets: gBase.frets.map(f => f === -1 ? -1 : f === 0 ? gShift : f + gShift)
  }
}

/**
 * Calculates note names in a chord for piano display.
 */
export function getChordNotes(chordName: string): string[] {
  const { root, quality } = parseChordName(chordName)
  const rootIdx = CHROMATIC_SCALE.indexOf(root)
  if (rootIdx === -1) return []

  let intervals: number[] = [0, 4, 7]
  switch (quality) {
    case 'min':  intervals = [0, 3, 7]; break
    case '7':    intervals = [0, 4, 7, 10]; break
    case 'maj7': intervals = [0, 4, 7, 11]; break
    case 'min7': intervals = [0, 3, 7, 10]; break
    case 'dim':  intervals = [0, 3, 6]; break
    case 'aug':  intervals = [0, 4, 8]; break
    case 'sus4': intervals = [0, 5, 7]; break
    case 'sus2': intervals = [0, 2, 7]; break
  }

  return intervals.map(semitones => {
    const idx = (rootIdx + semitones) % 12
    return CHROMATIC_SCALE[idx]
  })
}

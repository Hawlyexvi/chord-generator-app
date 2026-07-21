"""
Music Theory Utilities
Provides key detection, chord transposition, and instrument mappings.
"""

import numpy as np  # type: ignore[import]
import librosa
from typing import List, Dict, Any, Optional, Tuple
import logging

logger = logging.getLogger(__name__)

# ── Note tables ───────────────────────────────────────
NOTES_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
NOTES_FLAT  = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']

# Enharmonic equivalents (flat → sharp index)
ENHARMONIC = {'Db': 1, 'Eb': 3, 'Gb': 6, 'Ab': 8, 'Bb': 10, 'Cb': 11, 'Fb': 4}

# Krumhansl-Schmuckler key profiles
KS_MAJOR = np.array([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88])
KS_MINOR = np.array([6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])

# Standard tunings
STANDARD_TUNINGS: Dict[str, Dict[str, List[str]]] = {
    'guitar': {
        'standard':       ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'],
        'drop_d':         ['D2', 'A2', 'D3', 'G3', 'B3', 'E4'],
        'open_g':         ['D2', 'G2', 'D3', 'G3', 'B3', 'D4'],
        'open_d':         ['D2', 'A2', 'D3', 'F#3', 'A3', 'D4'],
        'dadgad':         ['D2', 'A2', 'D3', 'G3', 'A3', 'D4'],
        'half_step_down': ['Eb2', 'Ab2', 'Db3', 'Gb3', 'Bb3', 'Eb4'],
        'full_step_down': ['D2', 'G2', 'C3', 'F3', 'A3', 'D4'],
    },
    'ukulele': {
        'standard':  ['G4', 'C4', 'E4', 'A4'],   # soprano/concert/tenor
        'baritone':  ['D3', 'G3', 'B3', 'E4'],
        'low_g':     ['G3', 'C4', 'E4', 'A4'],
    },
    'bass': {
        'standard': ['E1', 'A1', 'D2', 'G2'],
        'drop_d':   ['D1', 'A1', 'D2', 'G2'],
        'five_string': ['B0', 'E1', 'A1', 'D2', 'G2'],
    },
    'mandolin': {
        'standard': ['G3', 'D4', 'A4', 'E5'],  # pairs, listed once each
    },
    'banjo': {
        'open_g_5string': ['G4', 'D3', 'G3', 'B3', 'D4'],
        'standard_6string': ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'],
    },
    'piano': {
        'standard': ['A0'],  # Piano has 88 keys; this is just the lowest
    },
}


class MusicTheory:
    """Music theory utilities for chord analysis and transposition."""

    def __init__(self):
        self.standard_tunings = STANDARD_TUNINGS
        logger.info("MusicTheory initialized")

    # ── Key detection ─────────────────────────────────

    def detect_key(self, audio_input: Any) -> str:
        """
        Detect musical key of an audio file using Krumhansl-Schmuckler profiles.

        Args:
            audio_input: Path to audio file or pre-loaded audio data dict

        Returns:
            Key string like 'C major' or 'A minor'
        """
        try:
            if isinstance(audio_input, dict) and 'audio' in audio_input:
                y = audio_input['audio']
                sr = audio_input.get('sample_rate', 22050)
            else:
                y, sr = librosa.load(audio_input, sr=22050, mono=True)
            chroma = librosa.feature.chroma_cqt(y=y, sr=sr)
            chroma_mean = np.mean(chroma, axis=1)  # (12,) vector
            return self._ks_key_detection(chroma_mean)
        except Exception as e:
            logger.error(f"Key detection failed: {e}")
            return 'C major'

    def detect_key_from_chroma(self, chroma_mean: np.ndarray) -> str:
        """Detect key from an already-computed chroma vector."""
        return self._ks_key_detection(chroma_mean)

    def _ks_key_detection(self, chroma: np.ndarray) -> str:
        """Apply Krumhansl-Schmuckler algorithm to chromagram."""
        best_key = 'C major'
        best_corr = -np.inf

        for i in range(12):
            # Major
            rotated_major = np.roll(KS_MAJOR, i)
            corr_major = np.corrcoef(chroma, rotated_major)[0, 1]
            if corr_major > best_corr:
                best_corr = corr_major
                best_key = f'{NOTES_SHARP[i]} major'

            # Minor
            rotated_minor = np.roll(KS_MINOR, i)
            corr_minor = np.corrcoef(chroma, rotated_minor)[0, 1]
            if corr_minor > best_corr:
                best_corr = corr_minor
                best_key = f'{NOTES_SHARP[i]} minor'

        return best_key

    # ── Transposition ─────────────────────────────────

    def transpose_chord(self, chord: str, semitones: int) -> str:
        """
        Transpose a chord by given semitones.
        Handles slash chords (C/G), complex qualities (maj7, m7b5, sus4, dim, aug, add9, etc.)
        Enharmonic selection mirrors original notation (flat root → flat result).

        Args:
            chord: Chord name like 'C', 'Am', 'Cmaj7', 'F#m7', 'C/G', 'Am7/E'
            semitones: Number of semitones to shift (negative = down)

        Returns:
            Transposed chord name
        """
        if not chord or semitones == 0:
            return chord

        # Handle slash chords: transpose both root and bass note
        if '/' in chord:
            parts = chord.split('/', 1)
            root_part = self.transpose_chord(parts[0], semitones)
            bass_part = self._transpose_note(parts[1], semitones)
            return f'{root_part}/{bass_part}'

        # Parse root note (handle sharps and flats)
        root, quality = self._parse_chord(chord)
        if root is None:
            return chord

        # Detect if original root used flat notation (e.g. Bb, Ab, Eb)
        original_uses_flat = 'b' in root and root != 'B'

        new_root = self._transpose_note(root, semitones, prefer_flat=original_uses_flat)
        return new_root + quality

    def _transpose_note(self, note: str, semitones: int, prefer_flat: bool = False) -> str:
        """Transpose a single note name by semitones, with enharmonic preference."""
        note = note.strip()
        # Strip octave number if present (e.g. 'G2' -> 'G')
        base_note = note.rstrip('0123456789')
        note_idx = self._note_to_index(base_note)
        if note_idx is None:
            return note
        new_idx = (note_idx + semitones) % 12
        # Flat notation when: original note used flat, prefer_flat hint set, or landing on black key
        flat_black_keys = {1, 3, 6, 8, 10}  # C#/Db, D#/Eb, F#/Gb, G#/Ab, A#/Bb
        note_uses_flat = 'b' in base_note and base_note != 'B'
        use_flat = prefer_flat or note_uses_flat
        # Always use flat for black keys (consistent with music convention)
        if new_idx in flat_black_keys:
            return NOTES_FLAT[new_idx]
        return NOTES_SHARP[new_idx]

    def transpose_chords(self, chords: List[str], semitones: int) -> List[str]:
        """Transpose a list of chord names."""
        return [self.transpose_chord(c, semitones) for c in chords]

    def transpose_lyrics_text(self, lyrics: str, semitones: int) -> str:
        """
        Transpose all bracketed chords inside a lyrics text string.
        e.g. '[Cm] Sương lạnh [G] căm' -> '[Dm] Sương lạnh [A] căm' (when semitones=+2)

        Args:
            lyrics: Lyrics string with bracketed chords like [C], [Am/E], [F#m7]
            semitones: Number of semitones to shift

        Returns:
            Lyrics string with all bracketed chords transposed
        """
        if not lyrics or semitones == 0:
            return lyrics

        import re
        def replace_chord(match):
            chord_name = match.group(1)
            transposed = self.transpose_chord(chord_name, semitones)
            return f'[{transposed}]'

        return re.sub(r'\[([A-G][^\]]*)\]', replace_chord, lyrics)

    def transpose_chord_list_with_times(
        self,
        chord_list: List[Dict[str, Any]],
        semitones: int
    ) -> List[Dict[str, Any]]:
        """Transpose chord objects that have 'chord', 'time', 'duration' keys."""
        result = []
        for item in chord_list:
            new_item = dict(item)
            if 'chord' in new_item:
                new_item['chord'] = self.transpose_chord(item['chord'], semitones)
            result.append(new_item)
        return result

    def _parse_chord(self, chord: str) -> Tuple[Optional[str], str]:
        """Split chord into (root, quality). Returns (None, chord) if unparseable."""
        if not chord:
            return None, chord

        # Match root: letter + optional # or b
        for length in [2, 1]:
            if length > len(chord):
                continue
            root = chord[:length]
            if length == 2 and chord[1] not in ('#', 'b'):
                continue
            if chord[0] in 'ABCDEFG':
                return root, chord[length:]

        return None, chord

    def _note_to_index(self, note: str) -> Optional[int]:
        """Convert note name to 0-11 index."""
        if note in NOTES_SHARP:
            return NOTES_SHARP.index(note)
        if note in NOTES_FLAT:
            return NOTES_FLAT.index(note)
        if note in ENHARMONIC:
            return ENHARMONIC[note]
        return None

    # ── Capo calculation ──────────────────────────────

    def calculate_capo(self, from_key: str, to_key: str) -> Optional[int]:
        """
        Calculate capo position to play in `from_key` shapes while sounding in `to_key`.

        Returns:
            Capo fret (0-12) or None if not possible in standard range
        """
        from_idx = self._note_to_index(from_key.split()[0])
        to_idx = self._note_to_index(to_key.split()[0])
        if from_idx is None or to_idx is None:
            return None
        capo = (to_idx - from_idx) % 12
        return capo if capo <= 7 else None

    # ── Instrument mappings ───────────────────────────

    def get_instrument_mappings(self, instrument: str) -> Dict[str, Any]:
        """
        Get chord voicings for an instrument.
        Returns simplified voicing data — full implementation in chord_mapping.py.

        Args:
            instrument: 'guitar', 'piano', 'ukulele', 'bass', 'mandolin', 'banjo'

        Returns:
            Dict with tunings and basic chord positions
        """
        tunings = STANDARD_TUNINGS.get(instrument, {})
        return {
            'instrument': instrument,
            'tunings': tunings,
            'default_tuning': list(tunings.keys())[0] if tunings else 'standard',
            'string_count': len(list(tunings.values())[0]) if tunings else 0,
        }

    def get_tuning(self, instrument: str, tuning_name: str) -> List[str]:
        """Get string notes for a specific instrument tuning."""
        instrument_tunings = STANDARD_TUNINGS.get(instrument, {})
        return instrument_tunings.get(tuning_name, [])

    # ── Chord quality helpers ─────────────────────────

    def simplify_chord(self, chord: str) -> str:
        """Simplify complex chord to basic form (e.g. Cmaj7 → C, Am7 → Am)."""
        root, quality = self._parse_chord(chord)
        if root is None:
            return chord
        # Keep minor indicator, strip extensions
        if quality.startswith('m') and not quality.startswith('maj'):
            return root + 'm'
        return root

    def get_relative_minor(self, major_key: str) -> str:
        """Get relative minor of a major key (e.g. C major → A minor)."""
        idx = self._note_to_index(major_key)
        if idx is None:
            return major_key
        return NOTES_SHARP[(idx - 3) % 12] + ' minor'

    def get_relative_major(self, minor_key: str) -> str:
        """Get relative major of a minor key (e.g. A minor → C major)."""
        idx = self._note_to_index(minor_key)
        if idx is None:
            return minor_key
        return NOTES_SHARP[(idx + 3) % 12] + ' major'

    def detect_common_progression(self, chords: List[Dict[str, Any]]) -> Optional[str]:
        """Find the most common repeating sequence of 3 or 4 chords."""
        if len(chords) < 4:
            return None
        
        chord_names = [c['chord'] for c in chords]
        # Simplify duplicates: e.g. [C, C, Am, Am, F, F, G, G] -> [C, Am, F, G]
        unique_seq = []
        for c in chord_names:
            if not unique_seq or unique_seq[-1] != c:
                unique_seq.append(c)
                
        if len(unique_seq) < 3:
            return None
            
        patterns = {}
        for length in [4, 3]:
            for i in range(len(unique_seq) - length + 1):
                pattern = tuple(unique_seq[i:i+length])
                # Avoid patterns with internal immediate duplicates
                if len(set(pattern)) == len(pattern):
                    patterns[pattern] = patterns.get(pattern, 0) + 1
                    
        if not patterns:
            return None
            
        # Find the most frequent pattern
        sorted_patterns = sorted(patterns.items(), key=lambda x: (x[1], len(x[0])), reverse=True)
        best_pattern = sorted_patterns[0][0]
        
        # If the pattern is repeated at least twice, return it
        if patterns[best_pattern] >= 2:
            return ' - '.join(best_pattern)
        return None

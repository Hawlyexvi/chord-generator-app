"""
Chord Detection Module
Hybrid approach: ML + rule-based chord detection
"""

import librosa
import numpy as np  # type: ignore[import]
from typing import List, Dict, Any, Optional, Tuple
import logging
from pathlib import Path
import json

logger = logging.getLogger(__name__)

class ChordDetector:
    """Detect chords from audio using hybrid approach"""
    
    def __init__(self, model_path: Optional[str] = None):
        # Chord types and their intervals
        self.chord_types = {
            'maj': [0, 4, 7],
            'min': [0, 3, 7],
            'dim': [0, 3, 6],
            'aug': [0, 4, 8],
            'maj7': [0, 4, 7, 11],
            'min7': [0, 3, 7, 10],
            'dom7': [0, 4, 7, 10],
            'sus4': [0, 5, 7],
            'sus2': [0, 2, 7],
        }
        
        # Note names
        self.note_names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

        self.chord_templates = self._create_chord_templates()
        
        # Load default ML model if not specified
        if not model_path:
            default_path = Path(__file__).parent / 'models' / 'chord_model.json'
            if default_path.exists():
                model_path = str(default_path)

        self.model = self._load_model(model_path) if model_path else None
        
        logger.info("ChordDetector initialized")
    
    def detect_chords(self, audio_input: Any) -> Dict[str, Any]:
        """
        Detect chords from audio file or pre-loaded audio dictionary

        Args:
            audio_input: Path to audio file or dict with 'audio' and 'sample_rate'

        Returns:
            Dictionary with chord detection results
        """
        try:
            # Load audio
            if isinstance(audio_input, dict) and 'audio' in audio_input:
                y = audio_input['audio']
                sr = audio_input.get('sample_rate', 22050)
                duration = audio_input.get('duration', len(y) / sr)
            else:
                y, sr = librosa.load(audio_input, sr=22050)
                duration = len(y) / sr
            
            # Apply Harmonic-Percussive Source Separation (HPSS)
            # y_harmonic: clean string/piano/vocal notes, y_percussive: clean drums/beats
            y_harmonic, y_percussive = librosa.effects.hpss(y)
            
            # Compute chromagram on harmonic component (clean chord pitches without drum noise)
            chroma = librosa.feature.chroma_cqt(y=y_harmonic, sr=sr, hop_length=512)
            
            # Beat tracking on percussive component (chord changes align with percussion strikes/beats)
            tempo, beat_frames = librosa.beat.beat_track(y=y_percussive, sr=sr, hop_length=512)
            
            # Detect chords per beat
            chords = []
            if len(beat_frames) > 1:
                for i in range(len(beat_frames) - 1):
                    start_frame = beat_frames[i]
                    end_frame = beat_frames[i + 1]
                    
                    # Aggregate chroma for beat segment
                    beat_chroma = np.mean(chroma[:, start_frame:end_frame], axis=1)
                    
                    # Detect chord
                    chord = self._detect_single_chord(beat_chroma)
                    
                    # Calculate time
                    time = librosa.frames_to_time(start_frame, sr=sr, hop_length=512)
                    
                    chords.append({
                        'chord': chord,
                        'time': float(time),
                        'duration': float(librosa.frames_to_time(end_frame - start_frame, sr=sr, hop_length=512))
                    })
            
            # Post-process chords (remove duplicates, smooth)
            chords = self._smooth_chords(chords)
            
            if hasattr(tempo, 'item'):
                tempo_val = float(tempo.item())
            elif isinstance(tempo, (list, np.ndarray)) and len(tempo) > 0:
                tempo_val = float(tempo[0])
            else:
                tempo_val = float(tempo)

            return {
                'chords': chords,
                'tempo': tempo_val,
                'duration': duration,
                'total_chords': len(chords)
            }
            
        except Exception as e:
            logger.error(f"Error detecting chords: {e}")
            return {
                'error': str(e),
                'chords': [],
                'tempo': 120,
                'duration': 0
            }
    
    def _detect_single_chord(self, chroma_vector: np.ndarray) -> str:
        """Detect chord from single chroma vector using hybrid approach"""
        # Try ML model if available
        if self.model is not None and self.model_weights is not None:
            try:
                # Standard feedforward layer: logits = dot(chroma, W) + b
                logits = np.dot(chroma_vector, self.model_weights) + self.model_biases
                
                # Softmax with numerical stability
                exp_logits = np.exp(logits - np.max(logits))
                probabilities = exp_logits / np.sum(exp_logits)
                
                best_idx = np.argmax(probabilities)
                confidence = float(probabilities[best_idx])
                
                # Minimum threshold for chord classification (uniform over 108 is ~0.009)
                if confidence > 0.15:
                    return self.model_chord_names[best_idx]
            except Exception as e:
                logger.warning(f"ML model prediction failed: {e}")
        
        # Fallback to rule-based detection
        return self._rule_based_detection(chroma_vector)
    
    def _rule_based_detection(self, chroma_vector: np.ndarray) -> str:
        """Rule-based chord detection using chroma templates"""
        best_match = None
        best_score = -1
        
        for chord_name, template in self.chord_templates.items():
            # Calculate correlation
            score = np.correlate(chroma_vector, template)[0]
            
            if score > best_score:
                best_score = score
                best_match = chord_name
        
        return best_match if best_match else 'C'
    
    def _create_chord_templates(self) -> Dict[str, np.ndarray]:
        """Create chroma templates for all chords"""
        templates = {}
        
        for root in range(12):
            for chord_type, intervals in self.chord_types.items():
                template = np.zeros(12)
                for interval in intervals:
                    pitch_class = (root + interval) % 12
                    template[pitch_class] = 1
                
                chord_name = f"{self.note_names[root]}{self._get_chord_suffix(chord_type)}"
                templates[chord_name] = template
        
        return templates
    
    def _get_chord_suffix(self, chord_type: str) -> str:
        """Get suffix for chord type"""
        suffixes = {
            'maj': '',
            'min': 'm',
            'dim': 'dim',
            'aug': 'aug',
            'maj7': 'maj7',
            'min7': 'm7',
            'dom7': '7',
            'sus4': 'sus4',
            'sus2': 'sus2',
        }
        return suffixes.get(chord_type, '')
    
    def _smooth_chords(self, chords: List[Dict]) -> List[Dict]:
        """Remove duplicate consecutive chords and smooth"""
        if not chords:
            return []
        
        smoothed = []
        last_chord = None
        
        for chord in chords:
            current_chord = chord['chord']
            if last_chord is None or current_chord != last_chord:
                smoothed.append(chord)
                last_chord = current_chord
        
        return smoothed
    
    def _load_model(self, model_path: str):
        """Load ML model for chord detection (NumPy neural classifier)"""
        try:
            with open(model_path, 'r', encoding='utf-8') as f:
                model_data = json.load(f)
            
            # Load weight matrix and bias vector
            self.model_weights = np.array(model_data['weights'])  # shape: (12, 108)
            self.model_biases = np.array(model_data['biases'])    # shape: (108,)
            self.model_chord_names = model_data['chord_names']
            
            logger.info(f"Loaded NumPy ML chord model from {model_path} with {len(self.model_chord_names)} classes.")
            return True
        except Exception as e:
            logger.warning(f"Could not load ML model: {e} — falling back to templates only")
            self.model_weights = None
            self.model_biases = None
            self.model_chord_names = None
            return None
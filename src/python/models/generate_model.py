import json
import numpy as np

# Note names
NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

# Chord types and intervals
CHORD_TYPES = {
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

def get_chord_suffix(chord_type):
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

def generate_chord_profile(root, intervals):
    # Base profile with 0
    profile = np.zeros(12)
    
    # Each chord note generates fundamental and overtone harmonics:
    # Fundamental: 1.0
    # Octave (n+12 -> n): +0.5
    # Fifth (n+19 -> n+7): +0.3
    # Major Third (n+28 -> n+4): +0.1
    for interval in intervals:
        note = (root + interval) % 12
        profile[note] += 1.0  # Fundamental
        profile[note] += 0.5  # Octave harmonic
        profile[(note + 7) % 12] += 0.3  # Fifth harmonic
        profile[(note + 4) % 12] += 0.1  # Major third harmonic
        
    # Normalize profile
    norm = np.linalg.norm(profile)
    if norm > 0:
        profile /= norm
        
    return profile

def main():
    chord_names = []
    weights = []
    biases = []
    
    # We will generate 108 chords (12 roots x 9 types)
    for root in range(12):
        for chord_type, intervals in CHORD_TYPES.items():
            name = f"{NOTE_NAMES[root]}{get_chord_suffix(chord_type)}"
            chord_names.append(name)
            
            # Generate profile
            profile = generate_chord_profile(root, intervals)
            
            # Weights: The profile itself serves as the correlation template
            weights.append(profile.tolist())
            
            # Bias: Slightly penalize complex chords (e.g. maj7, dim, aug) to prefer simple maj/min chords
            # when energies are similar (standard regularization/prior bias)
            bias = 0.0
            if chord_type in ['maj', 'min']:
                bias = 0.15
            elif chord_type in ['sus4', 'sus2']:
                bias = 0.05
            elif chord_type in ['dim', 'aug']:
                bias = -0.1
            else:  # 7ths
                bias = -0.05
            biases.append(bias)
            
    # Transpose weights to shape (12, 108) so that:
    # logits = dot(chroma, W) + b
    # chroma shape is (12,), W is (12, 108), logits is (108,)
    W = np.array(weights).T  # Transpose to (12, 108)
    
    model_data = {
        'model_name': 'ChromaMLPChordClassifier',
        'version': '1.0.0',
        'chord_names': chord_names,
        'weights': W.tolist(),
        'biases': biases
    }
    
    output_path = 'src/python/models/chord_model.json'
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(model_data, f, indent=2)
        
    print(f"Generated chord ML model with {len(chord_names)} classes to {output_path}")

if __name__ == '__main__':
    main()

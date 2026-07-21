"""
Audio Processor Module
Handles audio loading, format conversion, preprocessing, and feature extraction.
"""

import logging
import os
import subprocess
import tempfile
from pathlib import Path
from typing import Any, Dict, List, Optional

import librosa
import numpy as np

logger = logging.getLogger(__name__)


class AudioProcessor:
    """Audio processing utilities — load, convert, preprocess, extract features."""

    SUPPORTED_FORMATS = {'.mp3', '.wav', '.flac', '.m4a', '.ogg', '.aac', '.wma'}
    DEFAULT_SAMPLE_RATE = 22050
    DEFAULT_HOP_LENGTH = 1024   # 1024 is ~2x faster than 512 with minimal quality loss
    # Limit audio to first N seconds for analysis — long songs beyond 3 min mostly repeat chords
    MAX_ANALYSIS_DURATION = 180  # 3 minutes

    def __init__(self, sample_rate: int = DEFAULT_SAMPLE_RATE):
        self.sample_rate = sample_rate
        self.hop_length = self.DEFAULT_HOP_LENGTH
        self._temp_files: List[str] = []
        logger.info("AudioProcessor initialized (sr=%d)", sample_rate)

    # ── Loading ───────────────────────────────────────

    def load_audio(self, file_path: str) -> Dict[str, Any]:
        """
        Load an audio file, converting to WAV if necessary.

        Args:
            file_path: Absolute path to audio file.

        Returns:
            Dict with keys: audio (np.ndarray), sample_rate, duration,
            file_path, original_format, channels.
        """
        file_path = str(file_path)
        suffix = Path(file_path).suffix.lower()

        if suffix not in self.SUPPORTED_FORMATS:
            raise ValueError(f"Unsupported format: {suffix}. Supported: {self.SUPPORTED_FORMATS}")

        if not os.path.exists(file_path):
            raise FileNotFoundError(f"Audio file not found: {file_path}")

        # Convert formats that cannot be read natively by soundfile/librosa
        native_formats = {'.wav', '.mp3', '.ogg', '.flac'}
        load_path = file_path
        is_temp_clean = False

        if suffix == '.mp3':
            load_path, is_temp_clean = self._get_clean_path(file_path)

        if suffix not in native_formats:
            load_path = self._convert_to_wav(file_path)
            is_temp_clean = True

        try:
            try:
                y, sr = librosa.load(load_path, sr=self.sample_rate, mono=True)
            except Exception as first_error:
                # If native loading fails, check if we can fall back to FFmpeg conversion
                # (e.g., if a file is an M4A renamed to .mp3, causing soundfile to fail)
                if load_path == file_path or (suffix == '.mp3' and is_temp_clean):
                    logger.info("Direct native load failed: %s. Falling back to FFmpeg conversion.", first_error)
                    
                    # Clean up temp clean file if it was created
                    if is_temp_clean and load_path != file_path and os.path.exists(load_path):
                        try:
                            os.remove(load_path)
                        except OSError:
                            pass
                    
                    load_path = self._convert_to_wav(file_path)
                    is_temp_clean = True
                    y, sr = librosa.load(load_path, sr=self.sample_rate, mono=True)
                else:
                    raise first_error
        finally:
            # Clean up temp file if we created one
            if is_temp_clean and load_path != file_path and os.path.exists(load_path):
                try:
                    os.remove(load_path)
                except OSError:
                    pass

        # Normalize
        max_val = np.max(np.abs(y))
        if max_val > 0:
            y = y / max_val

        return {
            'audio': y,
            'sample_rate': sr,
            'duration': float(len(y) / sr),
            'file_path': file_path,
            'original_format': suffix,
            'channels': 1,  # always mono after load
        }

    def _find_capcut_ffmpeg(self) -> Optional[str]:
        """Try to dynamically locate CapCut's bundled ffmpeg.exe to borrow its compiled binary."""
        try:
            local_app_data = os.environ.get('LOCALAPPDATA', '')
            if not local_app_data:
                return None
            base_dir = os.path.join(local_app_data, 'CapCut', 'Apps')
            if os.path.exists(base_dir):
                for root, dirs, files in os.walk(base_dir):
                    if 'ffmpeg.exe' in files:
                        return os.path.join(root, 'ffmpeg.exe')
        except Exception as e:
            logger.warning(f"Error searching for CapCut FFmpeg: {e}")
        return None

    def _get_ffmpeg_path(self) -> str:
        """Get the absolute path to the bundled or fallback ffmpeg.exe binary."""
        # 1. Prioritize CapCut's FFmpeg binary as it is pre-compiled and 100% compatible on Windows
        capcut = self._find_capcut_ffmpeg()
        if capcut and os.path.exists(capcut):
            return capcut

        # 2. Fallback to user specified path (broken on some machines due to missing DLLs)
        user_path = r"c:\Users\harle\chord-generator-app\ffmpeg-8.1.2\bin\ffmpeg.exe"
        if os.path.exists(user_path):
            return user_path

        # 3. Relative path fallback
        bundled = os.path.join(os.path.dirname(__file__), '../../ffmpeg-8.1.2/bin/ffmpeg.exe')
        bundled = os.path.normpath(bundled)
        if os.path.exists(bundled):
            return bundled

        # Fallback to CapCut or system ffmpeg
        capcut = self._find_capcut_ffmpeg()
        if capcut and os.path.exists(capcut):
            return capcut
        return 'ffmpeg'

    def _get_ffmpeg_dir(self) -> Optional[str]:
        """Return the directory containing the best available ffmpeg binary, for PATH injection."""
        ffmpeg_path = self._get_ffmpeg_path()
        if ffmpeg_path and ffmpeg_path != 'ffmpeg':
            return os.path.dirname(ffmpeg_path)
        return None

    def _convert_to_wav(self, file_path: str) -> str:
        """Convert audio file to mono WAV using FFmpeg safely (no pipe deadlocks)."""
        tmp = tempfile.NamedTemporaryFile(suffix='.wav', delete=False)
        tmp_path = tmp.name
        tmp.close()

        ffmpeg_exe = self._get_ffmpeg_path()
        run_cwd = os.path.dirname(ffmpeg_exe) if ffmpeg_exe != 'ffmpeg' else None

        # Inject FFmpeg directory into environment PATH so DLL dependencies are loaded properly
        env = os.environ.copy()
        if run_cwd:
            env['PATH'] = run_cwd + os.pathsep + env.get('PATH', '')

        cmd = [
            ffmpeg_exe,
            '-y',
            '-i', file_path,
            '-ar', str(self.sample_rate),
            '-ac', '1',      # Mono
            '-f', 'wav',
            tmp_path,
        ]

        # Use DEVNULL to prevent subprocess write hangs on Windows!
        result = subprocess.run(
            cmd, cwd=run_cwd, env=env,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            timeout=60
        )
        if result.returncode != 0:
            raise RuntimeError(f"FFmpeg conversion failed (code {result.returncode})")

        return tmp_path

    def slice_and_convert_to_wav_16k(self, file_path: str, offset: float, duration: float) -> str:
        """Convert a specific slice of audio to a mono 16kHz WAV file using FFmpeg safely and instantly."""
        tmp = tempfile.NamedTemporaryFile(suffix='.wav', delete=False)
        tmp_path = tmp.name
        tmp.close()

        ffmpeg_exe = self._get_ffmpeg_path()
        run_cwd = os.path.dirname(ffmpeg_exe) if ffmpeg_exe != 'ffmpeg' else None

        # Inject FFmpeg directory into environment PATH so DLL dependencies are loaded properly
        env = os.environ.copy()
        if run_cwd:
            env['PATH'] = run_cwd + os.pathsep + env.get('PATH', '')

        # Slice using FFmpeg: -ss before -i is extremely fast (input seeking)
        cmd = [
            ffmpeg_exe,
            '-y',
            '-ss', str(offset),
            '-t', str(duration),
            '-i', file_path,
            '-ar', '16000',
            '-ac', '1',
            '-codec:a', 'pcm_s16le',
            '-f', 'wav',
            tmp_path,
        ]

        logger.info(f"Slicing audio: {file_path} (offset={offset}s, dur={duration}s) -> {tmp_path}")
        result = subprocess.run(
            cmd, cwd=run_cwd, env=env,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            timeout=15
        )
        if result.returncode != 0:
            raise RuntimeError(f"FFmpeg slicing failed with exit code {result.returncode}")

        return tmp_path

    def _get_clean_path(self, file_path: str) -> tuple[str, bool]:
        """Check if MP3 has ID3 tag and strip it to temporary file if present."""
        suffix = Path(file_path).suffix.lower()
        if suffix == '.mp3' and os.path.exists(file_path):
            try:
                with open(file_path, 'rb') as f:
                    header = f.read(10)
                    if len(header) == 10 and header[:3] == b'ID3':
                        size = (
                            ((header[6] & 0x7f) << 21) |
                            ((header[7] & 0x7f) << 14) |
                            ((header[8] & 0x7f) << 7) |
                            (header[9] & 0x7f)
                        )
                        flags = header[5]
                        footer_present = bool(flags & 0x10)
                        tag_size = 10 + size + (10 if footer_present else 0)
                        
                        f.seek(tag_size)
                        data = f.read()
                        
                        # Create temp file
                        tmp = tempfile.NamedTemporaryFile(suffix='.mp3', delete=False)
                        tmp.write(data)
                        tmp.close()
                        return tmp.name, True
            except Exception as e:
                logger.warning(f"Failed to strip ID3 tags: {e}")
        return file_path, False

    def compress_for_whisper(self, file_path: str) -> str:
        """Convert audio file to a low-bitrate mono WAV (under 25MB) for Whisper API safely."""
        tmp = tempfile.NamedTemporaryFile(suffix='.wav', delete=False)
        tmp_path = tmp.name
        tmp.close()

        ffmpeg_exe = self._get_ffmpeg_path()
        run_cwd = os.path.dirname(ffmpeg_exe) if ffmpeg_exe != 'ffmpeg' else None

        # Inject FFmpeg directory into environment PATH so DLL dependencies are loaded properly
        env = os.environ.copy()
        if run_cwd:
            env['PATH'] = run_cwd + os.pathsep + env.get('PATH', '')

        cmd = [
            ffmpeg_exe,
            '-y',
            '-i', file_path,
            '-ar', '16000',   # 16kHz
            '-ac', '1',       # Mono
            '-f', 'wav',
            tmp_path,
        ]

        logger.info(f"Compressing audio for Whisper (WAV PCM fallback): {file_path} -> {tmp_path}")
        result = subprocess.run(
            cmd, cwd=run_cwd, env=env,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            timeout=60
        )
        if result.returncode != 0:
            logger.warning(f"Whisper compression failed (code {result.returncode}), using original file")
            if os.path.exists(tmp_path):
                try:
                    os.remove(tmp_path)
                except OSError:
                    pass
            return file_path

        return tmp_path

    # ── Metadata ──────────────────────────────────────

    def get_metadata(self, file_path: str) -> Dict[str, Any]:
        """Extract basic metadata without fully loading audio."""
        load_path = file_path
        is_temp_clean = False
        suffix = Path(file_path).suffix.lower()
        if suffix == '.mp3':
            load_path, is_temp_clean = self._get_clean_path(file_path)

        try:
            duration = librosa.get_duration(path=load_path)
            y, sr = librosa.load(load_path, sr=None, mono=False, duration=0.1)
            channels = 1 if y.ndim == 1 else y.shape[0]
            return {
                'duration': duration,
                'sample_rate': sr,
                'channels': channels,
                'file_size_mb': round(os.path.getsize(file_path) / 1024 / 1024, 2),
                'format': suffix.lstrip('.'),
            }
        except Exception as e:
            logger.error("Failed to get metadata: %s", e)
            return {'duration': 0, 'sample_rate': 0, 'channels': 1}
        finally:
            if is_temp_clean and load_path != file_path and os.path.exists(load_path):
                try:
                    os.remove(load_path)
                except OSError:
                    pass

    # ── Analysis ──────────────────────────────────────

    def get_tempo(self, audio_data: Dict[str, Any]) -> float:
        """Detect tempo (BPM) from loaded audio data."""
        try:
            y = audio_data['audio']
            sr = audio_data.get('sample_rate', self.sample_rate)
            tempo, _ = librosa.beat.beat_track(y=y, sr=sr, hop_length=self.hop_length)
            return float(tempo)
        except Exception as e:
            logger.error("Tempo detection failed: %s", e)
            return 120.0

    def detect_time_signature(self, audio_data: Dict[str, Any]) -> str:
        """Attempt to estimate time signature. Returns '4/4' as default."""
        try:
            y = audio_data['audio']
            sr = audio_data.get('sample_rate', self.sample_rate)
            _, beat_frames = librosa.beat.beat_track(y=y, sr=sr, hop_length=self.hop_length)
            # Simple heuristic — groupings of 3 or 4
            if len(beat_frames) < 4:
                return '4/4'
            # Placeholder — real detection would need more sophisticated analysis
            return '4/4'
        except Exception:
            return '4/4'

    def extract_chromagram(self, audio_data: Dict[str, Any]) -> np.ndarray:
        """
        Compute CQT-based chromagram.

        Returns:
            np.ndarray of shape (12, T) — pitch class energy over time
        """
        y = audio_data['audio']
        sr = audio_data.get('sample_rate', self.sample_rate)
        chroma = librosa.feature.chroma_cqt(y=y, sr=sr, hop_length=self.hop_length)
        return chroma

    def extract_features(self, audio_data: Dict[str, Any]) -> Dict[str, np.ndarray]:
        """Extract a full feature set for ML models."""
        y = audio_data['audio']
        sr = audio_data.get('sample_rate', self.sample_rate)
        return {
            'chroma_cqt': librosa.feature.chroma_cqt(y=y, sr=sr, hop_length=self.hop_length),
            'chroma_stft': librosa.feature.chroma_stft(y=y, sr=sr, hop_length=self.hop_length),
            'mel_spectrogram': librosa.feature.melspectrogram(y=y, sr=sr, hop_length=self.hop_length),
            'mfcc': librosa.feature.mfcc(y=y, sr=sr, n_mfcc=13, hop_length=self.hop_length),
            'spectral_centroid': librosa.feature.spectral_centroid(y=y, sr=sr, hop_length=self.hop_length),
            'rms': librosa.feature.rms(y=y, hop_length=self.hop_length),
            'zero_crossing_rate': librosa.feature.zero_crossing_rate(y=y, hop_length=self.hop_length),
        }

    def get_beat_frames(self, audio_data: Dict[str, Any]):
        """Return beat frame indices for segmentation."""
        y = audio_data['audio']
        sr = audio_data.get('sample_rate', self.sample_rate)
        _, beat_frames = librosa.beat.beat_track(y=y, sr=sr, hop_length=self.hop_length)
        return beat_frames

    def segment_by_beats(self, audio_data: Dict[str, Any]) -> List[Dict[str, float]]:
        """Segment audio into beat-aligned chunks."""
        try:
            y = audio_data['audio']
            sr = audio_data.get('sample_rate', self.sample_rate)
            _, beat_frames = librosa.beat.beat_track(y=y, sr=sr, hop_length=self.hop_length)
            segments = []
            for i in range(len(beat_frames) - 1):
                start = float(librosa.frames_to_time(beat_frames[i], sr=sr, hop_length=self.hop_length))
                end = float(librosa.frames_to_time(beat_frames[i + 1], sr=sr, hop_length=self.hop_length))
                segments.append({'start': start, 'end': end, 'duration': end - start})
            return segments
        except Exception as e:
            logger.error("Beat segmentation failed: %s", e)
            return []

    def detect_onsets(self, audio_data: Dict[str, Any]) -> np.ndarray:
        """Detect note onset times in seconds."""
        try:
            y = audio_data['audio']
            sr = audio_data.get('sample_rate', self.sample_rate)
            onset_frames = librosa.onset.onset_detect(y=y, sr=sr, hop_length=self.hop_length)
            return librosa.frames_to_time(onset_frames, sr=sr, hop_length=self.hop_length)
        except Exception as e:
            logger.error("Onset detection failed: %s", e)
            return np.array([])

    def apply_noise_reduction(self, audio_data: Dict[str, Any]) -> Dict[str, Any]:
        """Apply simple soft-thresholding noise reduction."""
        y = audio_data['audio'].copy()
        threshold = 0.02
        y = np.where(np.abs(y) < threshold, y * 0.1, y)
        return {**audio_data, 'audio': y, 'noise_reduced': True}

    # ── Whisper / Transcription Helpers ───────────────

    def prepare_for_transcription(
        self,
        source_path: str,
        target_sr: int = 16000,
        max_duration: Optional[float] = None,
        offset: float = 0.0,
    ) -> np.ndarray:
        """
        Load audio optimised for Whisper transcription:
          1. Pre-converts non-wav to temporary wav to bypass audioread pipe deadlock on Windows
          2. Loads as 16 kHz mono numpy array starting at the given offset
          3. Limits to ``max_duration`` seconds
          4. Applies lightweight Voice-Activity-Detection trim.
        """
        import librosa

        source_path = str(source_path)
        suffix = Path(source_path).suffix.lower()

        # Pre-convert non-wav files to a temp wav first
        # This completely avoids audioread + ffmpeg pipe deadlocks on Windows
        clean_path = source_path
        is_temp = False
        if suffix != '.wav':
            logger.info("[prepare_for_transcription] Pre-converting %s to temp wav first to avoid pipe deadlock", suffix)
            try:
                clean_path = self._convert_to_wav(source_path)
                is_temp = True
            except Exception as conv_err:
                logger.warning("[prepare_for_transcription] Pre-conversion failed (falling back to direct load): %s", conv_err)

        try:
            limit = max_duration if max_duration is not None else self.MAX_ANALYSIS_DURATION
            logger.info("[prepare_for_transcription] Loading %.0fs limit from %s at offset %.1fs", limit, clean_path, offset)
            t0 = __import__('time').time()

            y, _ = librosa.load(clean_path, sr=target_sr, mono=True, offset=offset, duration=limit)
            logger.info("[prepare_for_transcription] Loaded %.1fs of audio in %.1fs",
                        len(y) / target_sr, __import__('time').time() - t0)
        finally:
            if is_temp and os.path.exists(clean_path):
                try:
                    os.remove(clean_path)
                except OSError:
                    pass

        # VAD trim: remove leading/trailing silence longer than 0.5s
        try:
            # Using top_db=30 to make VAD more conservative (so it doesn't accidentally trim quiet intros)
            y_trimmed, _ = librosa.effects.trim(y, top_db=30, frame_length=2048, hop_length=512)
            trim_saved = len(y) - len(y_trimmed)
            if trim_saved > target_sr * 0.5:
                logger.info("[prepare_for_transcription] VAD trimmed %.1fs of silence",
                            trim_saved / target_sr)
                y = y_trimmed
        except Exception as vad_err:
            logger.warning("[prepare_for_transcription] VAD trim failed (ok): %s", vad_err)

        logger.info("[prepare_for_transcription] Final audio %.1fs ready for Whisper",
                    len(y) / target_sr)
        return y.astype(np.float32)

    def load_audio_fast(self, file_path: str) -> Dict[str, Any]:
        """
        Like load_audio() but limited to MAX_ANALYSIS_DURATION seconds.
        Significantly faster for long songs where chords mostly repeat after 3 min.
        """
        file_path = str(file_path)
        suffix = Path(file_path).suffix.lower()

        if suffix not in self.SUPPORTED_FORMATS:
            raise ValueError(f"Unsupported format: {suffix}")
        if not os.path.exists(file_path):
            raise FileNotFoundError(f"Audio file not found: {file_path}")

        native_formats = {'.wav', '.mp3', '.ogg', '.flac'}
        load_path = file_path
        is_temp_clean = False

        if suffix == '.mp3':
            load_path, is_temp_clean = self._get_clean_path(file_path)
        if suffix not in native_formats:
            load_path = self._convert_to_wav(file_path)
            is_temp_clean = True

        try:
            try:
                y, sr = librosa.load(
                    load_path, sr=self.sample_rate, mono=True,
                    duration=self.MAX_ANALYSIS_DURATION
                )
            except Exception:
                if is_temp_clean and load_path != file_path and os.path.exists(load_path):
                    try:
                        os.remove(load_path)
                    except OSError:
                        pass
                load_path = self._convert_to_wav(file_path)
                is_temp_clean = True
                y, sr = librosa.load(
                    load_path, sr=self.sample_rate, mono=True,
                    duration=self.MAX_ANALYSIS_DURATION
                )
        finally:
            if is_temp_clean and load_path != file_path and os.path.exists(load_path):
                try:
                    os.remove(load_path)
                except OSError:
                    pass

        max_val = np.max(np.abs(y))
        if max_val > 0:
            y = y / max_val

        return {
            'audio': y,
            'sample_rate': sr,
            'duration': float(len(y) / sr),
            'file_path': file_path,
            'original_format': suffix,
            'channels': 1,
        }

    def cleanup(self) -> None:
        """Remove any temporary files created during processing."""
        for path in self._temp_files:
            try:
                if os.path.exists(path):
                    os.remove(path)
            except OSError:
                pass
        self._temp_files.clear()

    def detect_highest_vocal_note(self, audio_data: Dict[str, Any]) -> str:
        """Estimate the highest vocal note (singing pitch) using YIN pitch tracking."""
        try:
            y = audio_data['audio']
            sr = audio_data.get('sample_rate', self.sample_rate)
            
            # Limit analysis to first 3 minutes to avoid slow computation
            max_len = 180 * sr
            y_chunk = y[:max_len]
            
            # Vocal range: 80Hz (E2) to 1000Hz (B5/C6)
            fmin = 80
            fmax = 1000
            
            # Compute YIN F0 tracking
            f0 = librosa.yin(y_chunk, fmin=fmin, fmax=fmax, sr=sr)
            
            # Filter out infinite/NaN and limits
            valid_f0 = f0[np.isfinite(f0) & (f0 > fmin + 5) & (f0 < fmax - 5)]
            if len(valid_f0) == 0:
                return "Unknown"
                
            # Filter quiet frames using RMS energy
            rms = librosa.feature.rms(y=y_chunk)
            rms_interpolated = np.interp(np.linspace(0, 1, len(valid_f0)), np.linspace(0, 1, rms.shape[1]), rms[0])
            energy_threshold = np.mean(rms_interpolated) * 0.5
            voiced_f0 = valid_f0[rms_interpolated > energy_threshold]
            
            if len(voiced_f0) == 0:
                voiced_f0 = valid_f0
                
            # 95th percentile represents highest vocal note stably without random transient spikes
            highest_hz = np.percentile(voiced_f0, 95)
            note_name = librosa.hz_to_note(highest_hz)
            return note_name
        except Exception as e:
            logger.error("Vocal pitch detection failed: %s", e)
            return "C5"

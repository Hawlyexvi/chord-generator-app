import os
import sys
import logging
from pathlib import Path
from typing import Tuple, Optional

logger = logging.getLogger(__name__)

# Dynamically resolve FFmpeg binary paths using our AudioProcessor
try:
    sys.path.append(str(Path(__file__).parent.resolve()))
    from audio_processor import AudioProcessor
    ap = AudioProcessor()
    ffmpeg_dir = ap._get_ffmpeg_dir()
    if ffmpeg_dir:
        os.environ['PATH'] = ffmpeg_dir + os.pathsep + os.environ.get('PATH', '')
        logger.info("Injected FFmpeg directory into environment PATH: %s", ffmpeg_dir)
except Exception as e:
    logger.warning("Failed to locate FFmpeg path via AudioProcessor: %s", e)

def separate_audio(
    file_path: str,
    output_dir: str,
    model_name: str = "UVR-MDX-NET-Inst_HQ_3.onnx"
) -> Tuple[str, str]:
    """
    Separates vocal and instrumental tracks using audio-separator with an ONNX model.
    
    Args:
        file_path: Absolute path to the input audio file.
        output_dir: Directory where the separated tracks will be saved.
        model_name: The name of the UVR MDX-Net ONNX model to use.
        
    Returns:
        A tuple of (vocals_path, instruments_path) absolute file paths.
    """
    logger.info("Initializing audio separator for: %s", file_path)
    
    try:
        from audio_separator.separator import Separator
    except ImportError as e:
        logger.error("audio-separator package is not installed: %s", e)
        raise RuntimeError(
            "Gói audio-separator chưa được cài đặt. Hãy chạy: pip install audio-separator[cpu]"
        ) from e

    # Ensure output directory exists
    os.makedirs(output_dir, exist_ok=True)
    
    # Cache models inside the python/models folder
    model_dir = str(Path(__file__).parent / "models")
    os.makedirs(model_dir, exist_ok=True)

    logger.info("Loading model '%s' from directory '%s'", model_name, model_dir)
    t0 = os.times().elapsed
    
    # Initialize separator
    separator = Separator(
        output_dir=output_dir,
        model_file_dir=model_dir,
        output_format="wav",
        log_level=logging.INFO
    )
    
    # Load the model (downloads automatically if not cached)
    separator.load_model(model_name)
    logger.info("Model loaded in %.2fs. Beginning source separation...", os.times().elapsed - t0)
    
    # Separate the audio file
    t1 = os.times().elapsed
    output_files = separator.separate(file_path)
    logger.info("Source separation finished in %.2fs. Output files: %s", os.times().elapsed - t1, output_files)

    # Locate vocals and instruments paths from output files list
    vocals_path = ""
    instruments_path = ""

    for file_name in output_files:
        full_path = os.path.join(output_dir, file_name)
        file_name_lower = file_name.lower()
        
        if "vocals" in file_name_lower or "(vocals)" in file_name_lower:
            vocals_path = full_path
        elif "instruments" in file_name_lower or "instrumental" in file_name_lower or "(instruments)" in file_name_lower:
            instruments_path = full_path

    # Double check if paths were found, else scan directory as fallback
    if not vocals_path or not instruments_path:
        logger.warning("Could not identify stems from returned output_files. Scanning output directory...")
        base_name = os.path.splitext(os.path.basename(file_path))[0]
        for f in os.listdir(output_dir):
            if base_name in f:
                f_path = os.path.join(output_dir, f)
                f_lower = f.lower()
                if "vocals" in f_lower and not vocals_path:
                    vocals_path = f_path
                elif ("instruments" in f_lower or "instrumental" in f_lower) and not instruments_path:
                    instruments_path = f_path

    if not vocals_path or not instruments_path:
        raise RuntimeError("Không thể định vị được đường dẫn tệp giọng hát hoặc nhạc đệm sau khi tách.")

    logger.info("Separation success. Vocals: %s, Instruments: %s", vocals_path, instruments_path)
    return vocals_path, instruments_path

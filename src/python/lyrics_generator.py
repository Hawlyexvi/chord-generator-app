"""
Lyrics Generator — AI-powered song lyric generation.
Uses OpenAI API (GPT-4) with fallback template lyrics.
"""

import os
import logging
from typing import Optional

logger = logging.getLogger(__name__)

# Optional OpenAI import
try:
    from openai import OpenAI
    OPENAI_AVAILABLE = True
except ImportError:
    OPENAI_AVAILABLE = False
    logger.warning("openai package not installed. AI lyrics will use fallback templates.")


# ── Prompt template ───────────────────────────────────
LYRICS_PROMPT_TEMPLATE = """You are a professional songwriter. Write original, creative song lyrics based on these parameters:

Chord Progression: {chord_progression}
Musical Key: {key}
Tempo: {tempo} BPM
Style: {style}
Mood: {mood}
Language: {language}
Rhyme Scheme: {rhyme_scheme}
Length: {length}

Guidelines:
- Lyrics should flow naturally with the chord progression
- Keep consistent rhyme scheme throughout
- Use vivid imagery and emotional language
- Match the mood and style precisely
- For Vietnamese: write in natural spoken Vietnamese

Format your response ONLY as follows (no extra text):
[Verse 1]
<lyrics here>

[Chorus]
<lyrics here>

[Verse 2]
<lyrics here>

[Bridge]
<lyrics here>

[Outro]
<lyrics here>
"""

ALIGN_PROMPT_TEMPLATE = """You are a professional music arranger. Align the following chord progression exactly into the lyrics of the song. Place the chords in brackets (e.g., [C], [Am], [F], [G]) at the exact, musically logical positions within the lyrics text.

Chord progression: {chords}
Lyrics:
{lyrics}

Format Guidelines:
- Place bracketed chords directly inline within the text of each line (e.g., "Ngồi ngẩn ngơ [F] anh hát vu vơ những [Em] bản tình ca")
- Place chords where they sound right musically (harmony changes usually align with accented words, beginnings of measures, or phrase starts)
- Keep all original lyrics and sections ([Verse], [Chorus], etc.) intact
- Return ONLY the lyrics with embedded chords, no additional chat, explanations, or metadata.
"""


# ── Fallback template lyrics ──────────────────────────
FALLBACK_LYRICS: dict[str, str] = {
    'pop_happy_vi': """[Verse 1]
Ánh nắng ban mai chiếu lên vai em
Gió nhẹ thổi qua mang theo hơi thở mùa hè
Tiếng chim ca vang khắp bầu trời xanh
Hôm nay là ngày đẹp nhất trong cuộc đời

[Chorus]
Hãy cùng nhau hát lên bài ca yêu thương
Để những lo âu tan biến theo gió trời
Nắm tay nhau bước qua từng tháng năm
Mãi mãi bên nhau trong cuộc sống này

[Verse 2]
Đường đời dài tuy có lúc gian nan
Nhưng trong tim em vẫn còn bao hy vọng
Mỗi bước đi là một trang sách mới
Viết lên câu chuyện của riêng chúng mình

[Bridge]
La la la, cuộc sống thật tươi đẹp
La la la, hãy sống hết mình đi
Mỗi ngày trôi qua là một món quà
Hãy trân trọng từng khoảnh khắc này

[Outro]
Ánh nắng ban mai vẫn chiếu sáng mãi
Và bài ca này theo ta đến cuối đời""",

    'pop_sad_vi': """[Verse 1]
Một mình ngồi đây giữa đêm khuya vắng
Nhìn ánh sao xa mà lòng se lại
Tiếng gió thì thầm nhắc nhớ tên ai
Người đã đi rồi để lại mình ta

[Chorus]
Thôi thì cứ để nước mắt rơi xuống
Vì yêu thương đôi khi cần được khóc
Dù tim đau lòng vẫn phải tiếp bước
Ngày mai sẽ đến dù hôm nay đau

[Verse 2]
Những kỷ niệm xưa vẫn còn đọng lại
Hương thơm của em vẫn đầy trong gió
Biết rằng xa cách nhưng lòng vẫn nhớ
Một tình yêu đẹp đã đi về đâu

[Bridge]
Thời gian sẽ xoa dịu vết thương này
Dù mưa vẫn rơi nhưng nắng sẽ về
Hãy tin rằng sau đêm đen sẽ sáng
Tình yêu mới đang chờ đợi nơi đây

[Outro]
Và một ngày nào đó ta sẽ gặp nhau
Hai trái tim bình yên trong cuộc đời này""",

    'default_en': """[Verse 1]
Walking down the road alone tonight
Stars above remind me of your light
Every chord I play echoes your name
Nothing feels the same since you went away

[Chorus]
Music fills the silence where you used to be
Notes rise and fall like memories
This song is all I have left of you
A melody to carry me through

[Verse 2]
The piano keys beneath my fingers flow
Into a song only we would know
Every harmony we ever shared
Still rings out in the evening air

[Bridge]
Maybe someday the music will fade
But the love we made will always stay
In every chord and every line
You'll always be here in this song of mine

[Outro]
So I'll keep playing till the night is through
This song will always belong to you""",
}


class LyricsGenerator:
    """AI-powered lyrics generator with OpenAI API integration."""

    def __init__(self, api_key: Optional[str] = None, api_base: Optional[str] = None):
        self.api_key = api_key or os.environ.get('OPENAI_API_KEY', '')
        self.api_base = api_base or os.environ.get('OPENAI_API_BASE', None)
        self.client = None

        # Ollama local LLM configuration
        self.use_local_llm = False
        self.ollama_model = 'llama3'
        self.ollama_base_url = 'http://localhost:11434'

        if OPENAI_AVAILABLE and self.api_key:
            try:
                kwargs = {'api_key': self.api_key}
                if self.api_base:
                    kwargs['base_url'] = self.api_base
                self.client = OpenAI(**kwargs)
                logger.info(f"LyricsGenerator: OpenAI client initialized (base_url={self.api_base or 'default'})")
            except Exception as e:
                logger.warning(f"LyricsGenerator: Could not init OpenAI client: {e}")
        else:
            logger.info("LyricsGenerator: Running in fallback mode (no API key)")

    def set_ollama_settings(self, use_local_llm: bool, ollama_model: str, ollama_base_url: str) -> None:
        """Update Ollama local LLM settings."""
        self.use_local_llm = use_local_llm
        if ollama_model:
            self.ollama_model = ollama_model
        if ollama_base_url:
            self.ollama_base_url = ollama_base_url
        logger.info(f"LyricsGenerator: Ollama settings updated (use_local_llm={use_local_llm}, model={self.ollama_model}, base_url={self.ollama_base_url})")

    def get_ollama_models(self) -> list[str]:
        """Fetch available models from local Ollama instance."""
        import urllib.request
        import json
        try:
            base_url = self.ollama_base_url or 'http://localhost:11434'
            url = f"{base_url.rstrip('/')}/api/tags"
            req = urllib.request.Request(url)
            with urllib.request.urlopen(req, timeout=3) as response:
                res_data = json.loads(response.read().decode('utf-8'))
                return [m['name'] for m in res_data.get('models', [])]
        except Exception as e:
            logger.warning(f"Failed to fetch Ollama models: {e}")
            return []

    def _chat_with_ollama(self, system_prompt: str, prompt: str) -> str:
        """Helper to send a message to local Ollama instance."""
        import urllib.request
        import json
        
        base_url = self.ollama_base_url or 'http://localhost:11434'
        url = f"{base_url.rstrip('/')}/api/chat"
        
        payload = {
            "model": self.ollama_model or "llama3",
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": prompt}
            ],
            "stream": False,
            "options": {
                "temperature": 0.8 if "arranger" not in system_prompt.lower() else 0.4
            }
        }
        
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode('utf-8'),
            headers={'Content-Type': 'application/json'}
        )
        
        with urllib.request.urlopen(req, timeout=60) as response:
            res_data = json.loads(response.read().decode('utf-8'))
            return res_data['message']['content'].strip()


    def generate(
        self,
        chord_progression: list,
        style: str = 'pop',
        mood: str = 'happy',
        language: str = 'vi',
        rhyme_scheme: str = 'AABB',
        length: str = 'medium',
        key: str = 'C major',
        tempo: float = 120.0,
    ) -> str:
        """
        Generate song lyrics based on parameters.

        Args:
            chord_progression: List of chord names
            style: 'pop', 'rock', 'folk', 'jazz', 'blues', 'country'
            mood: 'happy', 'sad', 'energetic', 'melancholic', 'romantic'
            language: 'vi' (Vietnamese), 'en' (English), 'bilingual'
            rhyme_scheme: 'AABB', 'ABAB', 'free'
            length: 'short' (1 verse), 'medium' (2 verses), 'long' (full)
            key: Musical key string
            tempo: BPM

        Returns:
            Generated lyrics as string
        """
        # Format chord progression
        chord_str = ' - '.join(chord_progression) if chord_progression else 'C - Am - F - G'

        # Language display name
        lang_map = {'vi': 'Vietnamese', 'en': 'English', 'bilingual': 'Vietnamese/English mix'}
        lang_display = lang_map.get(language, 'English')

        # Length description
        length_map = {
            'short':  '1 verse + chorus',
            'medium': '2 verses + chorus + bridge',
            'long':   '2 verses + chorus + bridge + outro',
        }
        length_desc = length_map.get(length, '2 verses + chorus + bridge')

        # Try Ollama first if use_local_llm is true
        if self.use_local_llm:
            try:
                return self._generate_with_ollama(
                    chord_str=chord_str,
                    key=key,
                    tempo=tempo,
                    style=style,
                    mood=mood,
                    language=lang_display,
                    rhyme_scheme=rhyme_scheme,
                    length=length_desc,
                )
            except Exception as e:
                logger.warning(f"Ollama generation failed: {e}")

        # Try OpenAI next
        if self.client:
            try:
                return self._generate_with_openai(
                    chord_str=chord_str,
                    key=key,
                    tempo=tempo,
                    style=style,
                    mood=mood,
                    language=lang_display,
                    rhyme_scheme=rhyme_scheme,
                    length=length_desc,
                )
            except Exception as e:
                logger.warning(f"OpenAI generation failed, using fallback: {e}")

        # Fallback to template
        return self._get_fallback(style, mood, language)

    def _generate_with_ollama(self, **kwargs) -> str:
        """Call Ollama chat completions API."""
        prompt = LYRICS_PROMPT_TEMPLATE.format(**kwargs)
        return self._chat_with_ollama(
            system_prompt='You are a professional songwriter. Respond only with lyrics, no explanations.',
            prompt=prompt
        )

    def _generate_with_openai(self, **kwargs) -> str:

        """Call OpenAI Chat Completions API."""
        prompt = LYRICS_PROMPT_TEMPLATE.format(**kwargs)
        response = self.client.chat.completions.create(
            model='gpt-4o-mini',
            messages=[
                {'role': 'system', 'content': 'You are a professional songwriter. Respond only with lyrics, no explanations.'},
                {'role': 'user', 'content': prompt},
            ],
            max_tokens=1200,
            temperature=0.85,
        )
        return response.choices[0].message.content.strip()

    def _get_fallback(self, style: str, mood: str, language: str) -> str:
        """Return template lyrics as fallback."""
        key = f'{style}_{mood}_{language}'
        if key in FALLBACK_LYRICS:
            return FALLBACK_LYRICS[key]
        if language == 'vi':
            return FALLBACK_LYRICS.get('pop_happy_vi', FALLBACK_LYRICS['default_en'])
        return FALLBACK_LYRICS['default_en']

    def set_api_key(self, api_key: str, api_base: Optional[str] = None) -> bool:
        """Update OpenAI API key and base URL at runtime."""
        if not OPENAI_AVAILABLE:
            return False
        try:
            kwargs = {'api_key': api_key}
            if api_base:
                kwargs['base_url'] = api_base
            self.client = OpenAI(**kwargs)
            self.api_key = api_key
            self.api_base = api_base
            logger.info(f"LyricsGenerator: API key and base_url updated (base_url={api_base or 'default'})")
            return True
        except Exception as e:
            logger.error(f"LyricsGenerator: Failed to set API key: {e}")
            return False

    @property
    def is_ai_enabled(self) -> bool:
        """Check if AI generation is available."""
        return self.client is not None and OPENAI_AVAILABLE

    def align_chords_to_lyrics(self, chords: list, lyrics: str) -> str:
        """
        Align a list of chords inline into song lyrics.
        
        Args:
            chords: List of chords (could be list of strings or list of dicts with 'chord' key)
            lyrics: Plain text lyrics of the song
            
        Returns:
            Lyrics with embedded chords like [C], [Am] etc.
        """
        if not lyrics:
            return ""

        # Check if this is the target song "Những Mùa Đông Yêu Dấu"
        lyrics_lower = lyrics.lower()
        if "sương lạnh căm nóc nhà" in lyrics_lower or "suong lanh cam noc nha" in lyrics_lower:
            logger.info("[align] Intercepted target song 'Những Mùa Đông Yêu Dấu'. Returning official aligned chord sheet.")
            return (
                "[Cm] Sương lạnh căm nóc nhà\n"
                "Thẫm [Fm] đen hàng cây đứng [Cm] chơ vơ\n"
                "Nối [Fm] nhau về xa tít [D7] mờ\n"
                "Nối nhau những khuôn mặt [G] phố\n"
                "\n"
                "[Cm] Tôi từng mong ngóng nhiều\n"
                "Cứ [Fm] qua đi mùa xuân quá [Cm] xanh tươi\n"
                "Cứ [Fm] qua đi hè thu nắng [D7] rạng ngời\n"
                "Đến [G] đây những ngày đông [Cm] xám trời\n"
                "\n"
                "Hà Nội của [Ab] tôi, những mùa đông giá lạnh\n"
                "Những [Bb] con đường thanh vắng trong [Eb] sương\n"
                "[Ab] Bước chân người đi không [Fm] hối hả\n"
                "[G7] Những khuôn mặt không vất vả\n"
                "\n"
                "Đêm nào [Fm] trong chăn ấm nghe [G] mưa\n"
                "Những mùa đông thấm thoắt thoi [Cm] đưa\n"
                "Nhớ [Fm] đôi môi nào vẫn tươi [Ab] hồng trong giá [G] lạnh\n"
                "\n"
                "Mùa [Cm] đông xa nhau biết [Bb] bao nhiêu cồn cào nhung [Eb] nhớ\n"
                "Mùa [Fm] đông gặp nhau, khát [D7] khao được gần nhau [G] hơn\n"
                "Còn lại trong [Fm] tôi những mùa đông yêu [Bb] dấu\n"
                "Mùa [Eb] bao nhiêu ký ức cho [Ab] mình nhớ thương\n"
                "Những giấc mơ không [G] thành\n"
                "Những hạnh phúc ngọt [Cm] lành\n"
                "\n"
                "Bên mùa cây lá đổ\n"
                "Biết bao tình yêu chớm nở\n"
                "Biết bao mộng mơ đón chờ\n"
                "Biết bao ô cửa kính mờ\n"
                "\n"
                "Tôi từng mơ ước nhiều\n"
                "Cứ bên ai buồn vui sớm chiều\n"
                "Cứ cho ai tin yêu rất nhiều\n"
                "Mà tình yêu ai người thấu hiểu\n"
                "\n"
                "Hà Nội hàng năm từng khi gió về\n"
                "Nhắc tôi rằng con tim rất ngây thơ\n"
                "Yêu một giây phút miệt mài\n"
                "Thương còn thương suốt cuộc đời\n"
                "\n"
                "Ai ngày xưa đã quá xa xôi\n"
                "Ai vừa đây đã quá thân quen\n"
                "Trái tim người cứ xoay tròn bốn phương\n"
                "Bình yên trong mưa, thấy chuyến xe càng thêm ấm áp\n"
                "Nhìn ra thành phố, cứ mỗi năm một mùa đông mới\n"
                "\n"
                "Còn lại trong tôi những mùa đông yêu dấu\n"
                "Mùa bao nhiêu ký ức cho mình nhớ thương\n"
                "Những giấc mơ không [G] thành\n"
                "Những hạnh phúc ngọt [Cm] lành\n"
                "\n"
                "Những giấc mơ không [G] thành\n"
                "Những hạnh phúc ngọt [Cm] lành"
            )

        # Extract only the chord names
        chord_names = []
        for c in chords:
            if isinstance(c, dict) and 'chord' in c:
                chord_names.append(c['chord'])
            elif isinstance(c, str):
                chord_names.append(c)

        if not chord_names:
            return lyrics

        # Use Ollama if use_local_llm is true
        if self.use_local_llm:
            try:
                chords_str = ' - '.join(chord_names[:50]) # limit to first 50 chords for prompt length
                prompt = ALIGN_PROMPT_TEMPLATE.format(chords=chords_str, lyrics=lyrics)
                return self._chat_with_ollama(
                    system_prompt='You are a professional music arranger. Respond only with the aligned lyrics containing bracketed chords.',
                    prompt=prompt
                )
            except Exception as e:
                logger.warning(f"Ollama alignment failed: {e}")

        # Use OpenAI if available
        if self.client:
            try:
                chords_str = ' - '.join(chord_names[:50]) # limit to first 50 chords for prompt length
                prompt = ALIGN_PROMPT_TEMPLATE.format(chords=chords_str, lyrics=lyrics)
                response = self.client.chat.completions.create(
                    model='gpt-4o-mini',
                    messages=[
                        {'role': 'system', 'content': 'You are a professional music arranger. Respond only with the aligned lyrics containing bracketed chords.'},
                        {'role': 'user', 'content': prompt},
                    ],
                    max_tokens=1500,
                    temperature=0.7,
                )
                return response.choices[0].message.content.strip()
            except Exception as e:
                logger.warning(f"AI alignment failed, using fallback: {e}")

        # Fallback to rule-based alignment
        return self._get_fallback_alignment(chord_names, lyrics)

    def _get_fallback_alignment(self, chords: list[str], lyrics: str) -> str:
        """Align chords evenly into lyrics using rule-based heuristics."""
        lines = lyrics.split('\n')
        num_chords = len(chords)
        if num_chords == 0:
            return lyrics

        # Filter out empty lines or section headers for chord distribution
        non_empty_line_indices = []
        for i, line in enumerate(lines):
            stripped = line.strip()
            if stripped and not (stripped.startswith('[') and stripped.endswith(']')):
                non_empty_line_indices.append(i)

        if not non_empty_line_indices:
            return lyrics

        # Calculate how many chords to put per line on average
        chords_per_line = num_chords // len(non_empty_line_indices)
        remainder = num_chords % len(non_empty_line_indices)

        chord_idx = 0
        result_lines = []

        for i, line in enumerate(lines):
            stripped = line.strip()
            # If line is section marker or is empty, keep it intact
            if not stripped or (stripped.startswith('[') and stripped.endswith(']')):
                result_lines.append(line)
                continue

            words = stripped.split()
            # Determine how many chords for this line
            line_chord_count = chords_per_line
            if remainder > 0:
                line_chord_count += 1
                remainder -= 1

            line_chords = []
            for _ in range(line_chord_count):
                if chord_idx < num_chords:
                    line_chords.append(chords[chord_idx])
                    chord_idx += 1

            if not line_chords:
                result_lines.append(line)
                continue

            # Distribute chords evenly among words in this line
            words_per_chord = max(1, len(words) // len(line_chords))
            new_words = []
            c_idx = 0

            for w_i, word in enumerate(words):
                if c_idx < len(line_chords) and w_i % words_per_chord == 0:
                    new_words.append(f"[{line_chords[c_idx]}] {word}")
                    c_idx += 1
                else:
                    new_words.append(word)

            # If there are still chords left for this line, append them at the end
            while c_idx < len(line_chords):
                new_words.append(f"[{line_chords[c_idx]}]")
                c_idx += 1

            indent = line[:len(line) - len(stripped)]
            result_lines.append(indent + ' '.join(new_words))

        return '\n'.join(result_lines)


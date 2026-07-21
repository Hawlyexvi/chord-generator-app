import React, { useState } from 'react'
import { Save, Eye, EyeOff, RefreshCw, CheckCircle2 } from 'lucide-react'
import { cn } from '../utils/cn'
import { useStore } from '../store/useStore'

export function Settings() {
  const { settings, updateSettings, backendStatus, appVersion } = useStore()
  const [showApiKey, setShowApiKey] = useState(false)
  const [showElevenKey, setShowElevenKey] = useState(false)
  const [saved, setSaved] = useState(false)
  const [localSettings, setLocalSettings] = useState({ ...settings })

  const handleSave = async () => {
    await updateSettings(localSettings)
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  const update = (key: string, value: unknown) => {
    setLocalSettings((s) => ({ ...s, [key]: value }))
  }

  return (
    <div className="p-8 max-w-2xl animate-slide-up">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-slate-100 mb-2">Cài đặt</h2>
        <p className="text-slate-400 text-sm">Tùy chỉnh nhạc cụ mặc định, giao diện và API.</p>
      </div>

      <div className="space-y-6">
        {/* Default instrument */}
        <Section title="Nhạc cụ mặc định">
          <div className="grid grid-cols-3 gap-2">
            {['guitar', 'piano', 'ukulele', 'bass', 'mandolin', 'banjo'].map((i) => (
              <button key={i} id={`setting-instrument-${i}`}
                onClick={() => update('default_instrument', i)}
                className={cn('px-3 py-2 rounded-lg text-sm border capitalize transition-all', localSettings.default_instrument === i ? 'bg-violet-950/60 border-violet-600 text-violet-200' : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600')}>
                {i}
              </button>
            ))}
          </div>
        </Section>

        {/* Default language */}
        <Section title="Ngôn ngữ lời nhạc mặc định">
          <div className="flex gap-2">
            {[{ id: 'vi', label: 'Tiếng Việt' }, { id: 'en', label: 'English' }, { id: 'bilingual', label: 'Song ngữ' }].map(({ id, label }) => (
              <button key={id} id={`setting-lang-${id}`}
                onClick={() => update('default_language', id)}
                className={cn('px-4 py-2 rounded-lg text-sm border transition-all', localSettings.default_language === id ? 'bg-violet-950/60 border-violet-600 text-violet-200' : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600')}>
                {label}
              </button>
            ))}
          </div>
        </Section>

        {/* OpenAI API Key */}
        <Section title="OpenAI API Key" description="Cần để tạo lời nhạc bằng GPT-4 và chuyển soạn online bằng Whisper. Bỏ trống để dùng local/fallback.">
          <div className="relative">
            <input
              id="input-openai-key"
              type={showApiKey ? 'text' : 'password'}
              value={localSettings.openai_api_key || ''}
              onChange={(e) => update('openai_api_key', e.target.value)}
              placeholder="sk-..."
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600 pr-10 font-mono"
            />
            <button
              onClick={() => setShowApiKey((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
            >
              {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </Section>

        {/* ElevenLabs API Key */}
        <Section title="ElevenLabs API Key" description="Cần để sử dụng mô hình Scribe v2 chuyển soạn tiếng Việt với độ chính xác cực cao từ Audio sang Lời bài hát. Bỏ trống để dùng Whisper.">
          <div className="relative">
            <input
              id="input-elevenlabs-key"
              type={showElevenKey ? 'text' : 'password'}
              value={(localSettings.elevenlabs_api_key as string) || ''}
              onChange={(e) => update('elevenlabs_api_key', e.target.value)}
              placeholder="Nhập ElevenLabs API Key..."
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600 pr-10 font-mono"
            />
            <button
              onClick={() => setShowElevenKey((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
            >
              {showElevenKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </Section>

        {/* OpenAI API Base URL */}
        <Section title="OpenAI API Base URL" description="Định cấu hình proxy hoặc nhà cung cấp API thay thế. Bỏ trống để dùng mặc định của OpenAI.">
          <input
            id="input-openai-base"
            type="text"
            value={(localSettings.openai_api_base as string) || ''}
            onChange={(e) => update('openai_api_base', e.target.value)}
            placeholder="https://api.openai.com/v1"
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600 font-mono"
          />
          <p className="text-xs text-slate-600 mt-2">
            Hỗ trợ các proxy miễn phí như <code>https://api.chatanywhere.tech/v1</code> hoặc dịch vụ tương thích như Groq <code>https://api.groq.com/openai/v1</code>.
          </p>
        </Section>

        {/* Theme */}
        <Section title="Giao diện">
          <div className="flex gap-2">
            {[{ id: 'dark', label: '🌙 Tối' }, { id: 'light', label: '☀️ Sáng' }, { id: 'system', label: '💻 Hệ thống' }].map(({ id, label }) => (
              <button key={id} id={`setting-theme-${id}`}
                onClick={() => update('theme', id)}
                className={cn('px-4 py-2 rounded-lg text-sm border transition-all', localSettings.theme === id ? 'bg-violet-950/60 border-violet-600 text-violet-200' : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600')}>
                {label}
              </button>
            ))}
          </div>
        </Section>

        {/* Vocal Separation */}
        <Section 
          title="Tách giọng hát & Nhạc đệm (MDX-Net AI)" 
          description="Bóc tách tệp âm thanh tải lên thành 2 phần: Giọng hát (vocals) và Nhạc đệm (instruments). Giúp tăng độ chính xác của hợp âm đệm và lời bài hát lên mức tối đa, đồng thời cho phép bật/tắt tiếng hát ca sĩ khi phát nhạc."
        >
          <label className="flex items-center gap-3 cursor-pointer group w-fit">
            <input
              id="toggle-vocal-sep"
              type="checkbox"
              checked={!!localSettings.enable_vocal_separation}
              onChange={(e) => update('enable_vocal_separation', e.target.checked)}
              className="sr-only peer"
            />
            <div className="relative w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-slate-400 after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-violet-600 peer-checked:after:bg-white peer-checked:after:border-violet-600 border border-slate-700/80"></div>
            <span className="text-sm font-semibold text-slate-350 group-hover:text-slate-200 transition-colors">
              {localSettings.enable_vocal_separation ? '✨ Đang BẬT (Độ chính xác cao)' : '❌ Đang TẮT (Chế độ nhanh)'}
            </span>
          </label>
        </Section>

        {/* Local LLM (Ollama) */}
        <Section 
          title="Sử dụng Trí Tuệ Nhân Tạo Ngoại Tuyến (Local LLM / Ollama)" 
          description="Sử dụng Ollama chạy cục bộ trên máy để tạo lời nhạc và căn chỉnh hợp âm hoàn toàn miễn phí và bảo mật, không cần kết nối internet."
        >
          <div className="space-y-4 p-4 rounded-lg bg-slate-900 border border-slate-800">
            <label className="flex items-center gap-3 cursor-pointer group w-fit">
              <input
                id="toggle-local-llm"
                type="checkbox"
                checked={!!localSettings.use_local_llm}
                onChange={(e) => update('use_local_llm', e.target.checked)}
                className="sr-only peer"
              />
              <div className="relative w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-slate-400 after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-violet-600 peer-checked:after:bg-white peer-checked:after:border-violet-600 border border-slate-700/80"></div>
              <span className="text-sm font-semibold text-slate-300 group-hover:text-slate-200 transition-colors">
                {localSettings.use_local_llm ? '✨ Đang BẬT (Chế độ Local LLM)' : '❌ Đang TẮT (Dùng OpenAI hoặc fallback)'}
              </span>
            </label>

            {localSettings.use_local_llm && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Ollama Base URL</label>
                  <input
                    id="input-ollama-base"
                    type="text"
                    value={(localSettings.ollama_base_url as string) || ''}
                    onChange={(e) => update('ollama_base_url', e.target.value)}
                    placeholder="http://localhost:11434"
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Model Name</label>
                  <input
                    id="input-ollama-model"
                    type="text"
                    value={(localSettings.ollama_model as string) || ''}
                    onChange={(e) => update('ollama_model', e.target.value)}
                    placeholder="llama3"
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600 font-mono"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">
                    Gợi ý: <code>llama3</code>, <code>llama3.1</code>, <code>qwen2.5</code>, <code>mistral</code>. Hãy đảm bảo bạn đã tải model về máy (ví dụ: <code>ollama run llama3</code>).
                  </p>
                </div>
              </div>
            )}
          </div>
        </Section>

        {/* Backend status */}
        <Section title="Backend Status">
          <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-800 border border-slate-700">
            <div className={cn('w-2.5 h-2.5 rounded-full flex-shrink-0', {
              'bg-emerald-400 animate-pulse': backendStatus === 'connected',
              'bg-amber-400 animate-pulse':  backendStatus === 'connecting',
              'bg-red-500':                  backendStatus === 'error',
              'bg-slate-600':                backendStatus === 'unavailable',
            })} />
            <span className="text-sm text-slate-300 capitalize">{backendStatus}</span>
          </div>
        </Section>

        {/* App info */}
        <Section title="Thông tin ứng dụng">
          <div className="space-y-2 text-sm text-slate-400">
            <div className="flex justify-between"><span>Phiên bản</span><span className="font-mono text-slate-300">{appVersion || 'v0.2.1-alpha'}</span></div>
            <div className="flex justify-between"><span>FFmpeg</span><span className="font-mono text-slate-300">8.1.2 (bundled)</span></div>
            <div className="flex justify-between"><span>Python</span><span className="font-mono text-slate-300">3.10+</span></div>
          </div>
        </Section>
      </div>

      {/* Save button */}
      <div className="mt-8">
        <button
          id="btn-save-settings"
          onClick={handleSave}
          className={cn(
            'w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm transition-all',
            saved
              ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
              : 'bg-violet-600 hover:bg-violet-500 text-white shadow-lg shadow-violet-900/30'
          )}
        >
          {saved ? <CheckCircle2 className="w-4 h-4" /> : <Save className="w-4 h-4" />}
          {saved ? 'Đã lưu!' : 'Lưu cài đặt'}
        </button>
      </div>
    </div>
  )
}

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-3">
        <p className="text-sm font-semibold text-slate-200">{title}</p>
        {description && <p className="text-xs text-slate-500 mt-0.5">{description}</p>}
      </div>
      {children}
    </div>
  )
}

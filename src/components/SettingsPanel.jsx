import React from 'react'
import { X, KeyRound, Monitor, RefreshCw } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'

export default function SettingsPanel({ onClose, screenSources, selectedScreenSource, setSelectedScreenSource, onFetchSources }) {
  const { settings, updateSetting, clearMessages } = useAppStore()

  return (
    <div className="h-full overflow-y-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium text-white/70">Settings</h2>
        <button onClick={onClose}
          className="p-1.5 rounded-lg hover:bg-white/5 text-white/40 hover:text-white/60 transition-all">
          <X size={14} />
        </button>
      </div>

      {/* API Keys */}
      <section className="space-y-3">
        <h3 className="text-[11px] font-medium text-white/40 uppercase tracking-wider flex items-center gap-1.5">
          <KeyRound size={12} /> API Keys
        </h3>
        <div className="space-y-2">
          <div>
            <label className="text-[11px] text-white/40 block mb-1">Gemini API Key <span className="text-accent-rose">*</span></label>
            <input type="password" value={settings.geminiApiKey}
              onChange={(e) => updateSetting('geminiApiKey', e.target.value)}
              placeholder="AIza..."
              className="w-full bg-bg-tertiary/50 text-white/70 text-[12px] rounded-lg px-3 py-2
                         border border-white/5 focus:outline-none focus:border-accent-blue/30
                         placeholder:text-white/15 transition-all font-mono"
            />
            <p className="text-[10px] text-white/20 mt-1">Get from <a className="text-accent-blue/60 hover:text-accent-blue" href="https://aistudio.google.com/apikey" target="_blank">Google AI Studio</a> (free tier)</p>
          </div>
          <div>
            <label className="text-[11px] text-white/40 block mb-1">Nvidia NIM API Key</label>
            <input type="password" value={settings.nvidiaApiKey}
              onChange={(e) => updateSetting('nvidiaApiKey', e.target.value)}
              placeholder="nvapi-..."
              className="w-full bg-bg-tertiary/50 text-white/70 text-[12px] rounded-lg px-3 py-2
                         border border-white/5 focus:outline-none focus:border-accent-blue/30
                         placeholder:text-white/15 transition-all font-mono"
            />
            <p className="text-[10px] text-white/20 mt-1">For sub-agent delegation. Get from <a className="text-accent-blue/60 hover:text-accent-blue" href="https://build.nvidia.com/" target="_blank">build.nvidia.com</a></p>
          </div>
        </div>
      </section>

      {/* Models */}
      <section className="space-y-3">
        <h3 className="text-[11px] font-medium text-white/40 uppercase tracking-wider">AI Models</h3>
        <div className="space-y-2">
          <div>
            <label className="text-[11px] text-white/40 block mb-1">Orchestrator Model</label>
            <input type="text" value={settings.orchestratorModel}
              onChange={(e) => updateSetting('orchestratorModel', e.target.value)}
              className="w-full bg-bg-tertiary/50 text-white/70 text-[12px] rounded-lg px-3 py-2
                         border border-white/5 focus:outline-none focus:border-accent-blue/30 transition-all font-mono"
            />
          </div>
          <div>
            <label className="text-[11px] text-white/40 block mb-1">Sub-Agent Model</label>
            <input type="text" value={settings.subAgentModel}
              onChange={(e) => updateSetting('subAgentModel', e.target.value)}
              className="w-full bg-bg-tertiary/50 text-white/70 text-[12px] rounded-lg px-3 py-2
                         border border-white/5 focus:outline-none focus:border-accent-blue/30 transition-all font-mono"
            />
          </div>
        </div>
      </section>

      {/* Screen Capture */}
      <section className="space-y-3">
        <h3 className="text-[11px] font-medium text-white/40 uppercase tracking-wider flex items-center gap-1.5">
          <Monitor size={12} /> Screen Source
        </h3>
        <div className="flex items-center gap-2">
          <select value={selectedScreenSource || ''}
            onChange={(e) => setSelectedScreenSource(e.target.value)}
            className="flex-1 bg-bg-tertiary/50 text-white/70 text-[12px] rounded-lg px-3 py-2
                       border border-white/5 focus:outline-none focus:border-accent-blue/30 transition-all">
            {screenSources.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
          <button onClick={onFetchSources}
            className="p-2 rounded-lg hover:bg-white/5 text-white/40 hover:text-white/60 transition-all">
            <RefreshCw size={14} />
          </button>
        </div>
        <div>
          <label className="text-[11px] text-white/40 block mb-1">Capture Interval (seconds)</label>
          <input type="number" min={1} max={10} value={settings.captureInterval || 3}
            onChange={(e) => updateSetting('captureInterval', parseInt(e.target.value))}
            className="w-20 bg-bg-tertiary/50 text-white/70 text-[12px] rounded-lg px-3 py-2
                       border border-white/5 focus:outline-none focus:border-accent-blue/30 transition-all"
          />
        </div>
      </section>

      {/* Danger Zone */}
      <section className="space-y-3 pt-4 border-t border-white/5">
        <h3 className="text-[11px] font-medium text-accent-rose/60 uppercase tracking-wider">Danger Zone</h3>
        <button onClick={clearMessages}
          className="text-[11px] text-white/30 hover:text-accent-rose transition-colors">
          Clear all messages
        </button>
      </section>
    </div>
  )
}
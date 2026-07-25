import React from 'react'
import { Mic, MicOff, Loader2, ChevronDown, ChevronUp, X } from 'lucide-react'

export default function Overlay({ mode, isListening, isProcessing, geminiConnected, onToggleListening, onToggleOverlay }) {
  if (mode === 'hidden') return null

  const isCompact = mode === 'compact'

  return (
    <div className={`fixed bottom-6 right-6 z-50 transition-all duration-300 ${
      isCompact ? 'w-auto' : 'w-72'
    }`}>
      <div className={`glass rounded-2xl overflow-hidden ${
        isCompact ? 'p-0' : 'p-3'
      }`}>
        {isCompact ? (
          <button onClick={onToggleListening}
            className={`w-12 h-12 flex items-center justify-center rounded-xl transition-all ${
              isListening
                ? 'bg-accent-rose text-white shadow-lg shadow-accent-rose/40 recording-pulse'
                : 'text-white/60 hover:text-white hover:bg-white/5'
            }`}>
            {isProcessing ? (
              <Loader2 size={18} className="animate-spin" />
            ) : isListening ? (
              <MicOff size={18} />
            ) : (
              <Mic size={18} />
            )}
          </button>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${geminiConnected ? 'bg-accent-green recording-pulse' : 'bg-white/20'}`} />
                <span className="text-xs text-white/60 font-medium">
                  {geminiConnected ? 'Voice Active' : 'Voice Off'}
                </span>
              </div>
              <button onClick={onToggleOverlay} className="text-white/30 hover:text-white/60">
                <X size={12} />
              </button>
            </div>
            <button onClick={onToggleListening}
              className={`w-full py-2.5 rounded-xl text-xs font-medium flex items-center justify-center gap-2 transition-all ${
                isListening
                  ? 'bg-accent-rose text-white recording-pulse'
                  : 'bg-accent-blue/20 text-accent-blue/80 hover:bg-accent-blue/30'
              }`}>
              {isProcessing ? (
                <Loader2 size={14} className="animate-spin" />
              ) : isListening ? (
                <MicOff size={14} />
              ) : (
                <Mic size={14} />
              )}
              {isListening ? 'Stop Listening' : 'Start Listening'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
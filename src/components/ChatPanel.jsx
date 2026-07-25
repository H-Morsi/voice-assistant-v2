import React from 'react'
import { Mic, MicOff, Send, Bot, Loader2, User, Sparkles, X } from 'lucide-react'

export default function ChatPanel({
  messages, currentInput, setCurrentInput, onSubmit,
  isListening, isProcessing, geminiConnected,
  onToggleListening, chatEndRef, activeDelegations,
}) {
  return (
    <div className="flex flex-col h-full bg-bg-secondary/30">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-white/20 text-xs gap-2">
            <Mic size={32} className="text-accent-blue/30" />
            <p>Press mic or hold Space to speak</p>
            <p className="text-[10px]">Messages appear here</p>
          </div>
        )}
        {messages.map((msg) => {
          const isUser = msg.role === 'user'
          const isSystem = msg.role === 'system'
          return (
            <div key={msg.id} className={`flex gap-2 ${isUser ? 'justify-end' : ''}`}>
              {!isUser && !isSystem && (
                <div className="w-6 h-6 rounded-full bg-accent-blue/20 flex items-center justify-center shrink-0 mt-0.5">
                  <Bot size={12} className="text-accent-blue" />
                </div>
              )}
              {isUser && (
                <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center shrink-0 mt-0.5">
                  <User size={12} className="text-white/60" />
                </div>
              )}
              <div className={`max-w-[85%] ${isSystem ? 'w-full' : ''}`}>
                {isSystem ? (
                  <div className="text-[11px] text-white/30 italic px-1">{msg.content}</div>
                ) : (
                  <div className={`rounded-xl px-3 py-2 text-[13px] leading-relaxed ${
                    isUser
                      ? 'bg-accent-blue/20 text-white/80 rounded-tr-sm'
                      : 'bg-bg-tertiary/50 text-white/70 rounded-tl-sm'
                  }`}>
                    {msg.content}
                  </div>
                )}
                {msg.timestamp && (
                  <div className={`text-[9px] text-white/20 mt-0.5 px-1 ${isUser ? 'text-right' : ''}`}>
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                )}
              </div>
            </div>
          )
        })}

        {/* Active delegations */}
        {activeDelegations.map((d) => (
          <div key={d.id} className="flex items-center gap-2 text-[11px] text-accent-cyan/60 bg-accent-cyan/5 rounded-lg px-3 py-2">
            <Loader2 size={10} className="animate-spin" />
            <span>{d.task_type}: {d.task_description}</span>
          </div>
        ))}

        <div ref={chatEndRef} />
      </div>

      {/* Input bar */}
      <div className="p-3 border-t border-white/5">
        <form onSubmit={onSubmit} className="flex items-center gap-2">
          <button type="button" onClick={onToggleListening}
            className={`p-2.5 rounded-xl transition-all ${
              isListening
                ? 'bg-accent-rose text-white shadow-lg shadow-accent-rose/30 recording-pulse'
                : 'bg-bg-tertiary/50 text-white/50 hover:text-white hover:bg-bg-tertiary'
            }`}>
            {isListening ? <MicOff size={16} /> : <Mic size={16} />}
          </button>
          <div className="flex-1 relative">
            <input
              type="text" value={currentInput}
              onChange={(e) => setCurrentInput(e.target.value)}
              placeholder={geminiConnected ? "Type a message (voice active)..." : "Type a message..."}
              className="w-full bg-bg-tertiary/50 text-white/80 text-[13px] rounded-xl px-3 py-2.5 pr-8
                         border border-white/5 focus:outline-none focus:border-accent-blue/30
                         placeholder:text-white/20 transition-all"
              disabled={isProcessing}
            />
            {isProcessing && (
              <Loader2 size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-accent-blue animate-spin" />
            )}
          </div>
          <button type="submit" disabled={!currentInput.trim() || isProcessing}
            className="p-2.5 rounded-xl bg-accent-blue/20 text-accent-blue/60 hover:bg-accent-blue/30 hover:text-accent-blue
                       disabled:opacity-30 disabled:cursor-not-allowed transition-all">
            <Send size={16} />
          </button>
        </form>
      </div>
    </div>
  )
}
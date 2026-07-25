import React from 'react'
import { X, Square, Minus } from 'lucide-react'

export default function TitleBar({ onMinimize, onMaximize, onClose, title }) {
  return (
    <div className="drag-region flex items-center justify-between h-10 px-3 bg-bg-secondary border-b border-white/5 select-none">
      <div className="flex items-center gap-3">
        {/* Traffic light controls */}
        <div className="no-drag flex items-center gap-1.5">
          <button onClick={onClose}
            className="w-3 h-3 rounded-full bg-accent-rose hover:brightness-110 transition-all flex items-center justify-center group">
            <X size={6} className="opacity-0 group-hover:opacity-100 transition-opacity" />
          </button>
          <button onClick={onMinimize}
            className="w-3 h-3 rounded-full bg-accent-amber hover:brightness-110 transition-all flex items-center justify-center group">
            <Minus size={6} className="opacity-0 group-hover:opacity-100 transition-opacity" />
          </button>
          <button onClick={onMaximize}
            className="w-3 h-3 rounded-full bg-accent-green hover:brightness-110 transition-all flex items-center justify-center group">
            <Square size={6} className="opacity-0 group-hover:opacity-100 transition-opacity" />
          </button>
        </div>
      </div>
      <span className="text-[11px] text-white/40 font-medium">{title}</span>
      <div className="w-[72px]" /> {/* Spacer for center alignment */}
    </div>
  )
}
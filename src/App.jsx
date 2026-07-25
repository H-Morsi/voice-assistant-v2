import React, { useEffect, useRef, useState } from 'react'
import { Mic, MicOff, Settings, Monitor, Bot, Sparkles, ChevronDown, ChevronUp, Send, Loader2 } from 'lucide-react'
import { useAppStore } from './store/useAppStore'
import TitleBar from './components/TitleBar'
import ChatPanel from './components/ChatPanel'
import SettingsPanel from './components/SettingsPanel'
import Overlay from './components/Overlay'
import * as Gemini from './services/gemini'
import * as Capture from './services/capture'
import { initializeNvidia } from './services/nvidia'

export default function App() {
  const {
    settings, settingsLoaded, loadSettings,
    showSettings, setShowSettings,
    overlayMode, setOverlayMode,
    showChatPanel, setShowChatPanel,
    isListening, setIsListening,
    isProcessing, setIsProcessing,
    screenCaptureActive, setScreenCaptureActive,
    messages, addMessage,
    currentInput, setCurrentInput,
    activeDelegations,
  } = useAppStore()

  const [geminiConnected, setGeminiConnected] = useState(false)
  const [screenSources, setScreenSources] = useState([])
  const [selectedScreenSource, setSelectedScreenSource] = useState(null)
  const chatEndRef = useRef(null)

  // Load settings on mount
  useEffect(() => {
    loadSettings()
    initializeNvidia()
  }, [loadSettings])

  // Scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Setup Gemini callbacks once
  useEffect(() => {
    Gemini.setCallbacks({
      onAudioResponse: (b64) => Gemini.playAudioBase64(b64),
      onTextResponse: (text) => addMessage({ role: 'assistant', content: text }),
      onTranscription: (text) => addMessage({ role: 'user', content: text }),
      onConnectionChange: (connected) => {
        setGeminiConnected(connected)
        if (!connected) {
          setIsListening(false)
          setScreenCaptureActive(false)
        }
      },
      onError: (err) => console.error('[Gemini]', err),
    })
  }, [addMessage, setIsListening, setScreenCaptureActive])

  // Fetch screen sources
  const fetchScreenSources = async () => {
    if (!window.electronAPI) return
    const sources = await window.electronAPI.getScreenSources()
    setScreenSources(sources)
    if (sources.length > 0 && !selectedScreenSource) {
      setSelectedScreenSource(sources[0].id)
    }
  }

  useEffect(() => { fetchScreenSources() }, [])

  // Toggle listening
  const toggleListening = async () => {
    if (isListening) {
      Gemini.disconnect()
      Capture.stopMicCapture()
      Capture.stopScreenCapture()
      setIsListening(false)
      setScreenCaptureActive(false)
      return
    }

    if (!settings.geminiApiKey) {
      addMessage({ role: 'system', content: '⚠️ Set your Gemini API key in Settings first' })
      setShowSettings(true)
      return
    }

    Gemini.setApiKey(settings.geminiApiKey)
    Gemini.setVoice('Puck')

    setIsProcessing(true)
    const connected = await Gemini.connect()
    setIsProcessing(false)

    if (connected) {
      setIsListening(true)

      // Start mic capture → feed audio to Gemini
      await Capture.startMicCapture((audioB64) => {
        Gemini.sendAudio(audioB64)
      })

      // Start screen capture → feed frames to Gemini
      if (selectedScreenSource) {
        setScreenCaptureActive(true)
        Capture.startScreenCapture((frameB64) => {
          Gemini.sendScreenFrame(frameB64)
        }, (settings.captureInterval || 3) * 1000)
      }

      addMessage({ role: 'system', content: '🎤 Listening... Speak naturally. Gemini can see your screen.' })
    }
  }

  // Handle text input
  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!currentInput.trim()) return

    const text = currentInput.trim()
    setCurrentInput('')
    addMessage({ role: 'user', content: text })

    if (geminiConnected) {
      Gemini.sendText(text)
    } else if (settings.nvidiaApiKey) {
      setIsProcessing(true)
      try {
        addMessage({
          role: 'assistant',
          content: 'Text chat via Nvidia NIM — delegating...',
        })
        // Simple response for now
        setTimeout(() => {
          setIsProcessing(false)
          addMessage({
            role: 'assistant',
            content: 'Nvidia NIM orchestrator full integration coming next. For live voice+screen, use the mic button.',
          })
        }, 500)
      } catch (err) {
        setIsProcessing(false)
        addMessage({ role: 'system', content: `Error: ${err.message}` })
      }
    }
  }

  if (!settingsLoaded) {
    return (
      <div className="h-full flex items-center justify-center bg-bg-primary">
        <Loader2 size={24} className="animate-spin text-accent-blue" />
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col bg-bg-primary">
      <TitleBar
        onMinimize={() => window.electronAPI?.minimize()}
        onMaximize={() => window.electronAPI?.maximize()}
        onClose={() => window.electronAPI?.close()}
        title="Voice Assistant"
      />

      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 bg-bg-secondary/50 border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-[11px] font-mono">
            <span className={`w-1.5 h-1.5 rounded-full ${geminiConnected ? 'bg-accent-green recording-pulse' : 'bg-white/10'}`} />
            <span className={`${geminiConnected ? 'text-accent-green' : 'text-white/40'}`}>
              {geminiConnected ? 'Gemini Live' : 'Disconnected'}
            </span>
            <span className={`w-1.5 h-1.5 rounded-full ${screenCaptureActive ? 'bg-accent-cyan recording-pulse' : 'bg-white/10'}`} />
            <span className={`${screenCaptureActive ? 'text-accent-cyan' : 'text-white/40'}`}>
              {screenCaptureActive ? 'Screen Share' : 'No Screen'}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => setOverlayMode(overlayMode === 'expanded' ? 'compact' : 'expanded')}
            className="no-drag p-1.5 rounded-lg text-white/40 hover:text-white/80 hover:bg-white/5 transition-all">
            {overlayMode === 'expanded' ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
          </button>
          <button onClick={() => setShowChatPanel(!showChatPanel)}
            className={`no-drag p-1.5 rounded-lg transition-all ${showChatPanel ? 'bg-white/5 text-white/60' : 'text-white/30 hover:text-white/60 hover:bg-white/5'}`}>
            <Bot size={14} />
          </button>
          <button onClick={() => setShowSettings(true)}
            className="no-drag p-1.5 rounded-lg hover:bg-white/5 text-white/40 hover:text-white/80 transition-all">
            <Settings size={14} />
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {showChatPanel && (
          <div className="w-[38%] min-w-[320px] max-w-[450px] border-r border-white/5 flex flex-col">
            <ChatPanel
              messages={messages}
              currentInput={currentInput}
              setCurrentInput={setCurrentInput}
              onSubmit={handleSubmit}
              isListening={isListening}
              isProcessing={isProcessing}
              geminiConnected={geminiConnected}
              onToggleListening={toggleListening}
              chatEndRef={chatEndRef}
              activeDelegations={activeDelegations}
            />
          </div>
        )}
        <div className="flex-1 flex flex-col overflow-hidden">
          {showSettings ? (
            <SettingsPanel
              onClose={() => setShowSettings(false)}
              screenSources={screenSources}
              selectedScreenSource={selectedScreenSource}
              setSelectedScreenSource={setSelectedScreenSource}
              onFetchSources={fetchScreenSources}
            />
          ) : (
            <div className="flex-1 flex items-center justify-center p-8">
              <div className="text-center text-white/30 max-w-md">
                <Sparkles size={48} className="mx-auto mb-4 text-accent-blue/50" />
                <h2 className="text-xl font-medium text-white/60 mb-2">Voice Assistant</h2>
                <p className="text-sm text-white/40 mb-6">
                  Click the microphone or hold Space (PTT) to start.
                  The assistant hears your voice and sees your screen.
                </p>
                <div className="flex items-center justify-center gap-4 text-xs text-white/30">
                  <span className="flex items-center gap-1"><Mic size={12} /> Voice</span>
                  <span className="flex items-center gap-1"><Monitor size={12} /> Screen</span>
                  <span className="flex items-center gap-1"><Bot size={12} /> Delegation</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Floating Overlay */}
      <Overlay
        mode={overlayMode}
        isListening={isListening}
        isProcessing={isProcessing}
        geminiConnected={geminiConnected}
        onToggleListening={toggleListening}
        onToggleOverlay={() => setOverlayMode('hidden')}
      />
    </div>
  )
}
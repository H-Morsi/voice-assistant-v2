// Gemini Live API Service — Single WebSocket to Google's Multimodal Live API
// Handles audio+video streaming, voice response, screen frame sending

let ws = null
let isConnected = false
let apiKey = null
let model = 'models/gemini-2.0-flash-live-preview'
let voiceName = 'Puck'

// Callbacks
let onAudioResponse = null
let onTextResponse = null
let onTranscription = null
let onError = null
let onConnectionChange = null

let reconnectAttempts = 0
const MAX_RECONNECT_ATTEMPTS = 3

// Audio playback
let audioContext = null
let audioQueue = []
let isPlaying = false

export function setApiKey(key) { apiKey = key }
export function setModel(m) { model = `models/${m.replace('models/', '')}` }
export function setVoice(name) { voiceName = name }

export function setCallbacks(callbacks) {
  onAudioResponse = callbacks.onAudioResponse || null
  onTextResponse = callbacks.onTextResponse || null
  onTranscription = callbacks.onTranscription || null
  onError = callbacks.onError || null
  onConnectionChange = callbacks.onConnectionChange || null
}

export async function connect() {
  if (!apiKey) throw new Error('Gemini API key not set')
  if (ws && ws.readyState === WebSocket.OPEN) return true

  return new Promise((resolve, reject) => {
    try {
      const url = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContent?key=${apiKey}`
      ws = new WebSocket(url)

      ws.onopen = () => {
        console.log('[Gemini] Connected')
        isConnected = true
        reconnectAttempts = 0
        onConnectionChange?.(true)
        _sendSetup()
        resolve(true)
      }

      ws.onmessage = (event) => _handleMessage(event.data)

      ws.onerror = (err) => {
        console.error('[Gemini] WS error:', err)
        onError?.(err)
      }

      ws.onclose = (event) => {
        console.log('[Gemini] Disconnected:', event.code, event.reason)
        isConnected = false
        onConnectionChange?.(false)
        if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
          reconnectAttempts++
          setTimeout(() => connect(), 2000 * reconnectAttempts)
        }
      }
    } catch (err) { reject(err) }
  })
}

function _sendSetup() {
  if (!ws || ws.readyState !== WebSocket.OPEN) return
  ws.send(JSON.stringify({
    setup: {
      model,
      generation_config: {
        response_modalities: ['AUDIO'],
        speech_config: {
          voice_config: {
            prebuilt_voice_config: { voice_name: voiceName }
          }
        },
        output_audio_transcription: {},
        input_audio_transcription: {},
      },
      system_instruction: {
        parts: [{
          text: `You are a live screen-aware voice assistant on the user's desktop.
You receive audio (what the user says) and periodic screenshots of their screen.
Respond conversationally in voice. If you see something relevant on screen, reference it naturally.
Keep responses concise — 1-3 sentences. Be helpful and friendly.`
        }]
      }
    }
  }))
}

function _handleMessage(data) {
  try {
    const msg = JSON.parse(data)

    if (msg.setupComplete) {
      console.log('[Gemini] Setup complete')
      return
    }

    if (msg.serverContent) {
      const sc = msg.serverContent

      // Audio output from model
      if (sc.modelTurn) {
        for (const part of sc.modelTurn.parts) {
          if (part.inlineData?.data) {
            onAudioResponse?.(part.inlineData.data)
          }
        }
      }

      // What model said (transcription of speech)
      if (sc.outputTranscription?.text) {
        onTextResponse?.(sc.outputTranscription.text)
      }

      // What model heard (user's speech transcribed)
      if (sc.inputTranscription?.text) {
        onTranscription?.(sc.inputTranscription.text, 'user')
      }
    }
  } catch (err) {
    console.error('[Gemini] Parse error:', err)
  }
}

export function sendAudio(audioBase64) {
  if (!ws || ws.readyState !== WebSocket.OPEN) return
  ws.send(JSON.stringify({
    realtimeInput: {
      audio: { data: audioBase64, mimeType: 'audio/pcm;rate=16000' }
    }
  }))
}

export function sendScreenFrame(imageBase64, mimeType = 'image/jpeg') {
  if (!ws || ws.readyState !== WebSocket.OPEN) return
  // Strip data:image/jpeg;base64, prefix if present
  const data = imageBase64.includes('base64,') ? imageBase64.split('base64,')[1] : imageBase64
  ws.send(JSON.stringify({
    realtimeInput: {
      video: { data, mimeType }
    }
  }))
}

export function sendText(text) {
  if (!ws || ws.readyState !== WebSocket.OPEN) return
  ws.send(JSON.stringify({
    realtimeInput: { text }
  }))
}

export function disconnect() {
  if (ws) { ws.close(); ws = null }
  isConnected = false
  audioQueue = []
}

export function getStatus() {
  return { connected: isConnected, wsReady: ws?.readyState }
}

// ====== Audio Playback ======
export function initAudioContext() {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)()
  }
  if (audioContext.state === 'suspended') {
    audioContext.resume()
  }
  return audioContext
}

export async function playAudioBase64(base64) {
  const ctx = initAudioContext()
  try {
    const binary = atob(base64)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)

    const audioBuffer = await ctx.decodeAudioData(bytes.buffer)
    const source = ctx.createBufferSource()
    source.buffer = audioBuffer
    source.connect(ctx.destination)
    source.start(0)
  } catch (err) {
    console.error('[Gemini] Audio playback error:', err)
    // Fallback: Audio element
    const blob = new Blob([Uint8Array.from(atob(base64), c => c.charCodeAt(0))], { type: 'audio/wav' })
    const url = URL.createObjectURL(blob)
    new Audio(url).play()
  }
}
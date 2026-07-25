// Screen + Audio Capture Service
// Uses Electron's desktopCapturer (via IPC) and MediaRecorder for mic

let captureInterval = null
let isCapturing = false
let onFrameCallback = null

export async function startScreenCapture(onFrame, intervalMs = 3000) {
  if (isCapturing) return
  if (!window.electronAPI) {
    console.warn('[Capture] electronAPI not available')
    return
  }
  isCapturing = true
  onFrameCallback = onFrame

  const capture = async () => {
    if (!isCapturing) return
    try {
      const sources = await window.electronAPI.getScreenSources()
      if (sources && sources.length > 0) {
        const frame = await window.electronAPI.captureScreen(sources[0].id)
        if (frame && onFrameCallback) {
          onFrameCallback(frame)
        }
      }
    } catch (err) {
      console.error('[Capture] Error:', err)
    }
  }

  await capture()
  captureInterval = setInterval(capture, intervalMs)
}

export function stopScreenCapture() {
  if (captureInterval) {
    clearInterval(captureInterval)
    captureInterval = null
  }
  isCapturing = false
  onFrameCallback = null
}

export function isScreenCapturing() { return isCapturing }

// ====== Audio Capture (mic) ======
let mediaStream = null
let audioContext = null
let audioProcessor = null

export async function startMicCapture(onAudioChunk) {
  try {
    mediaStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        sampleRate: 16000,
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      }
    })

    audioContext = new AudioContext({ sampleRate: 16000 })
    const source = audioContext.createMediaStreamSource(mediaStream)
    const processor = audioContext.createScriptProcessor(4096, 1, 1)

    processor.onaudioprocess = (event) => {
      const input = event.inputBuffer.getChannelData(0)
      // Convert Float32 to PCM16 base64
      const pcm16 = new Int16Array(input.length)
      for (let i = 0; i < input.length; i++) {
        const s = Math.max(-1, Math.min(1, input[i]))
        pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF
      }
      const bytes = new Uint8Array(pcm16.buffer)
      let binary = ''
      for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i])
      }
      onAudioChunk?.(btoa(binary))
    }

    source.connect(processor)
    processor.connect(audioContext.destination)
    audioProcessor = { source, processor }

    return true
  } catch (err) {
    console.error('[Capture] Mic error:', err)
    return false
  }
}

export function stopMicCapture() {
  if (audioProcessor) {
    audioProcessor.processor.disconnect()
    audioProcessor.source.disconnect()
    audioProcessor = null
  }
  if (audioContext) {
    audioContext.close()
    audioContext = null
  }
  if (mediaStream) {
    mediaStream.getTracks().forEach(t => t.stop())
    mediaStream = null
  }
}

// ====== Audio helpers ======
export function audioBlobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => resolve(reader.result.split(',')[1])
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}

export function base64ToBlob(base64, mimeType = 'audio/wav') {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new Blob([bytes], { type: mimeType })
}
# Voice Assistant v2

Screen-aware voice assistant — sees your screen, hears your voice, delegates complex tasks.

## One-Click Install & Launch

**Windows:** Download `Voice-Assistant.exe` from [Releases](https://github.com/H-Morsi/voice-assistant-v2/releases) → double-click → done.

That single `.exe` handles everything:
- **First run:** Installs Node.js, builds the app, creates shortcuts
- **Subsequent runs:** Launches the app instantly
- Always stays open so you can see what happened

## Features

- **🎤 Voice-First** — Wake word + push-to-talk (Space)
- **👁️ Screen Awareness** — Live screen frames to Gemini via `desktopCapturer`
- **🧠 Gemini Live API** — WebSocket for audio+video → streaming voice response (free tier)
- **🤖 Nvidia NIM Orchestrator** — Sub-agent delegation for complex tasks
- **💬 Chat Panel** — Text fallback with message history
- **🔐 Secure Storage** — API keys encrypted via Electron safeStorage
- **🪟 Glassmorphism UI** — Dark theme, draggable overlay

## API Keys Needed

| Service | Setting | Get It |
|---------|---------|--------|
| Google AI Studio | `GEMINI_API_KEY` | https://aistudio.google.com/apikey |
| Nvidia NIM | `NVIDIA_API_KEY` | https://build.nvidia.com/ |

## Architecture

```
Electron Main Process
  ├── desktopCapturer → screen frames
  ├── safeStorage → encrypted API keys
  └── IPC → preload → renderer

Renderer (React + Vite + Tailwind)
  ├── Gemini Live API (WebSocket) → audio + video → voice
  └── Nvidia NIM (OpenAI SDK) → orchestrator + sub-agents
```

## Build Locally

```bash
git clone https://github.com/H-Morsi/voice-assistant-v2.git
cd voice-assistant-v2
npm install
npm run build
npm run electron:start
```

## License

MIT
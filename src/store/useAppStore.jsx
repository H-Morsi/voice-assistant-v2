import { create } from 'zustand'

const DEFAULT_SETTINGS = {
  geminiApiKey: '',
  nvidiaApiKey: '',
  nvidiaBaseUrl: 'https://integrate.api.nvidia.com/v1',
  orchestratorModel: 'nvidia/nemotron-3-ultra',
  subAgentModel: 'nvidia/nemotron-3-ultra',
  selectedScreenId: null,
  captureInterval: 3,
  wakeWordEnabled: false,
  pushToTalkEnabled: true,
  overlayCompact: false,
}

export const useAppStore = create((set, get) => ({
  // ---- Settings ----
  settings: { ...DEFAULT_SETTINGS },
  settingsLoaded: false,

  loadSettings: async () => {
    if (!window.electronAPI) {
      set({ settings: { ...DEFAULT_SETTINGS }, settingsLoaded: true })
      return
    }
    const stored = await window.electronAPI.getConfig()
    set({
      settings: { ...DEFAULT_SETTINGS, ...stored },
      settingsLoaded: true,
    })
  },

  updateSetting: async (key, value) => {
    const { settings } = get()
    const updated = { ...settings, [key]: value }
    set({ settings: updated })
    if (window.electronAPI) {
      await window.electronAPI.setConfig(key, value)
    }
  },

  // ---- UI State ----
  showSettings: false,
  setShowSettings: (val) => set({ showSettings: val }),

  overlayMode: 'compact', // 'hidden' | 'compact' | 'expanded'
  setOverlayMode: (mode) => set({ overlayMode: mode }),

  showChatPanel: true,
  setShowChatPanel: (val) => set({ showChatPanel: val }),

  // ---- Voice/Screen State ----
  isListening: false,
  setIsListening: (val) => set({ isListening: val }),

  isProcessing: false,
  setIsProcessing: (val) => set({ isProcessing: val }),

  screenCaptureActive: false,
  setScreenCaptureActive: (val) => set({ screenCaptureActive: val }),

  currentInput: '',
  setCurrentInput: (val) => set({ currentInput: val }),

  // ---- Chat Messages ----
  messages: [],
  addMessage: (msg) => set((state) => ({
    messages: [...state.messages, {
      id: Date.now() + Math.random(),
      timestamp: new Date().toISOString(),
      role: msg.role, // 'user' | 'assistant' | 'system'
      content: msg.content,
      ...msg,
    }],
  })),
  clearMessages: () => set({ messages: [] }),

  // ---- Delegation ----
  activeDelegations: [],
  addDelegation: (delegation) => set((state) => ({
    activeDelegations: [...state.activeDelegations, {
      id: Date.now(),
      status: 'running', // 'running' | 'complete' | 'error'
      ...delegation,
    }],
  })),
  updateDelegation: (id, updates) => set((state) => ({
    activeDelegations: state.activeDelegations.map(d =>
      d.id === id ? { ...d, ...updates } : d
    ),
  })),
  removeDelegation: (id) => set((state) => ({
    activeDelegations: state.activeDelegations.filter(d => d.id !== id),
  })),
}))
// Nvidia NIM Service — Orchestrator + Sub-Agent Delegation
import OpenAI from 'openai'

let client = null
let baseUrl = 'https://integrate.api.nvidia.com/v1'
let orchestratorModel = 'nvidia/nemotron-3-ultra'
let subAgentModel = 'nvidia/nemotron-3-ultra'

function getClient(apiKey, customBaseUrl) {
  if (!client || customBaseUrl !== baseUrl) {
    baseUrl = customBaseUrl || baseUrl
    client = new OpenAI({
      apiKey,
      baseURL: baseUrl,
      dangerouslyAllowBrowser: true,
    })
  }
  return client
}

export function resetClient() { client = null }
export function setModels(orchestrator, subAgent) {
  orchestratorModel = orchestrator
  subAgentModel = subAgent
}
export function setBaseUrl(url) {
  baseUrl = url
  client = null
}
export function initializeNvidia() { resetClient() }

const ORCHESTRATOR_TOOLS = [
  {
    type: 'function',
    function: {
      name: 'delegate_to_sub_agent',
      description: 'Delegate a complex sub-task to a specialized sub-agent',
      parameters: {
        type: 'object',
        properties: {
          task_type: { type: 'string', enum: ['research', 'code', 'analysis', 'summarize', 'plan'] },
          task_description: { type: 'string' },
          context: { type: 'string' },
          expected_output: { type: 'string' },
        },
        required: ['task_type', 'task_description', 'context', 'expected_output'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'capture_screen', description: 'Capture the current screen',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'search_web',
      description: 'Search the web for current information',
      parameters: {
        type: 'object',
        properties: { query: { type: 'string' }, num_results: { type: 'number', default: 5 } },
        required: ['query'],
      },
    },
  },
]

function buildOrchestratorPrompt(screenContext = '', conversationHistory = '') {
  return `You are the Orchestrator Agent for a desktop voice assistant.
CURRENT SCREEN CONTEXT: ${screenContext || 'N/A'}
RECENT CONVERSATION: ${conversationHistory || 'N/A'}
Handle simple queries directly. For COMPLEX tasks, delegate to sub-agents.
Keep responses concise (1-3 sentences) for voice output.`
}

export async function chatOrchestrator(apiKey, messages, onStream) {
  const openai = getClient(apiKey)
  const response = await openai.chat.completions.create({
    model: orchestratorModel,
    messages,
    tools: ORCHESTRATOR_TOOLS,
    tool_choice: 'auto',
    stream: true,
    temperature: 0.3,
    max_tokens: 2048,
  })

  let fullContent = ''
  let toolCalls = []

  for await (const chunk of response) {
    const delta = chunk.choices?.[0]?.delta
    if (delta?.content) {
      fullContent += delta.content
      onStream?.(fullContent)
    }
    if (delta?.tool_calls) {
      for (const tc of delta.tool_calls) {
        if (tc.index === toolCalls.length) {
          toolCalls.push({ id: tc.id, name: '', arguments: '' })
        }
        const current = toolCalls[toolCalls.length - 1]
        if (tc.function?.name) current.name = tc.function.name
        if (tc.function?.arguments) current.arguments += tc.function.arguments
      }
    }
  }
  return { content: fullContent, toolCalls }
}

export async function executeSubAgent(apiKey, taskType, taskDescription, context, expectedOutput, onStream) {
  const openai = getClient(apiKey)
  const systemPrompts = {
    research: `Research Sub-Agent. Find accurate info from the web. Output: ${expectedOutput || 'markdown with sources'}`,
    code: `Code Sub-Agent. Write/debug/explain code. Output: ${expectedOutput || 'code with explanation'}`,
    analysis: `Analysis Sub-Agent. Analyze data/logs. Output: ${expectedOutput || 'structured analysis'}`,
    summarize: `Summarization Sub-Agent. Condense content. Output: ${expectedOutput || 'bullet summary'}`,
    plan: `Planning Sub-Agent. Break goals into steps. Output: ${expectedOutput || 'numbered plan'}`,
  }

  const response = await openai.chat.completions.create({
    model: subAgentModel,
    messages: [
      { role: 'system', content: systemPrompts[taskType] || systemPrompts.research },
      { role: 'user', content: `Task: ${taskDescription}\n\nContext: ${context}\n\nOutput: ${expectedOutput}` },
    ],
    stream: true,
    temperature: 0.2,
    max_tokens: 4096,
  })

  let fullContent = ''
  for await (const chunk of response) {
    const text = chunk.choices?.[0]?.delta?.content || ''
    fullContent += text
    onStream?.(fullContent)
  }
  return fullContent
}

export async function chatComplete(apiKey, messages, model = orchestratorModel) {
  const openai = getClient(apiKey)
  const response = await openai.chat.completions.create({
    model, messages, stream: false, temperature: 0.3, max_tokens: 2048,
  })
  return response.choices?.[0]?.message?.content || ''
}
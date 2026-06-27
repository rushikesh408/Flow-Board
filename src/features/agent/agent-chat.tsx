import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { CopilotAgentService } from "@/generated"
import { Loader2, Send } from "lucide-react"

type AgentMessage = {
  id: string
  role: "user" | "agent" | "system"
  text: string
}

type AgentActivity = {
  type?: string
  text?: string
  conversation?: {
    id?: string
  }
}

type ConnectorResult = {
  success?: boolean
  data?: unknown
  error?: unknown
}

const AGENT_API_VERSION = "2022-03-01-preview"
const AGENT_ACCEPT_HEADER = "text/event-stream"
const AGENT_CONTENT_TYPE = "application/json"

function agentErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message
  if (typeof error === "string") return error

  try {
    return JSON.stringify(error)
  } catch {
    return "Unknown error"
  }
}

function connectorData(result: ConnectorResult) {
  if (!result.success) {
    throw new Error(agentErrorMessage(result.error ?? "Connector call failed."))
  }

  return result.data
}

function stringifyConnectorData(data: unknown) {
  if (typeof data === "string") return data
  if (data instanceof ArrayBuffer) return new TextDecoder().decode(data)
  if (data instanceof Uint8Array) return new TextDecoder().decode(data)
  if (data && typeof data === "object") return JSON.stringify(data)
  return ""
}

function parseAgentActivities(rawStream: string) {
  const activities: AgentActivity[] = []

  for (const line of rawStream.split(/\r?\n/)) {
    if (!line.startsWith("data: ")) continue

    const payload = line.slice(6).trim()
    if (!payload || payload === "end") continue

    try {
      activities.push(JSON.parse(payload) as AgentActivity)
    } catch {
      // Some event stream lines are pings or partial data, so keep only valid JSON activities.
    }
  }

  return activities
}

function finalAgentReply(rawStream: string) {
  const activities = parseAgentActivities(rawStream)
  const finalMessage = [...activities].reverse().find((activity) => activity.type === "message" && activity.text)
  const conversationId = [...activities].reverse().find((activity) => activity.conversation?.id)?.conversation?.id

  return {
    conversationId,
    text: finalMessage?.text ?? "",
  }
}

async function startAgentConversation() {
  const result = await CopilotAgentService.StartConversation(
    AGENT_API_VERSION,
    AGENT_ACCEPT_HEADER,
    AGENT_CONTENT_TYPE,
    { emitStartConversationEvent: true },
  ) as ConnectorResult

  const reply = finalAgentReply(stringifyConnectorData(connectorData(result)))

  if (!reply.conversationId) {
    throw new Error("Agent did not return a conversation id.")
  }

  return {
    conversationId: reply.conversationId,
    text: reply.text,
  }
}

async function sendConnectorAgentMessage(conversationId: string, text: string) {
  const result = await CopilotAgentService.SendMessage(
    conversationId,
    AGENT_API_VERSION,
    AGENT_ACCEPT_HEADER,
    AGENT_CONTENT_TYPE,
    {
      activity: {
        type: "message",
        text,
        conversation: {
          id: conversationId,
        },
      },
    },
  ) as ConnectorResult

  return finalAgentReply(stringifyConnectorData(connectorData(result)))
}

export function AgentChat() {
  const [conversationId, setConversationId] = useState("")
  const [messages, setMessages] = useState<AgentMessage[]>([
    { id: "agent-welcome", role: "system", text: "Ask the FlowBoard agent about requests, status, or next steps." },
  ])
  const [input, setInput] = useState("")
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  async function sendMessage() {
    const text = input.trim()
    if (!text) return

    setInput("")
    setError("")
    setIsLoading(true)
    setMessages((current) => [...current, { id: crypto.randomUUID(), role: "user", text }])

    try {
      let nextConversationId = conversationId
      if (!nextConversationId) {
        const started = await startAgentConversation()
        nextConversationId = started.conversationId
        setConversationId(started.conversationId)
        if (started.text) {
          setMessages((current) => [...current, { id: crypto.randomUUID(), role: "agent", text: started.text }])
        }
      }

      const reply = await sendConnectorAgentMessage(nextConversationId, text)
      if (reply.conversationId && reply.conversationId !== nextConversationId) {
        setConversationId(reply.conversationId)
      }
      setMessages((current) => [
        ...current,
        { id: crypto.randomUUID(), role: "agent", text: reply.text || "I received that, but did not get a text reply." },
      ])
    } catch (agentError) {
      const message = agentErrorMessage(agentError)
      setError(message)
      setMessages((current) => [
        ...current,
        { id: crypto.randomUUID(), role: "system", text: `Agent message failed: ${message}` },
      ])
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`max-w-[88%] whitespace-pre-wrap rounded-md border px-3 py-2 text-sm leading-6 ${
              message.role === "user"
                ? "ml-auto border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-950"
                : message.role === "agent"
                  ? "border-slate-200 bg-slate-50 text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                  : "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/70 dark:bg-amber-950/30 dark:text-amber-200"
            }`}
          >
            {message.text}
          </div>
        ))}
        {isLoading && (
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Loader2 className="size-4 animate-spin" />
            Agent is working
          </div>
        )}
        {error ? (
          <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/30 dark:text-amber-100">
            {error}
          </div>
        ) : null}
      </div>

      <div className="border-t border-slate-200 p-3 dark:border-slate-800">
        <div className="flex gap-2">
          <Input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault()
                void sendMessage()
              }
            }}
            placeholder="Ask about requests..."
            disabled={isLoading}
          />
          <Button size="icon" onClick={() => void sendMessage()} disabled={isLoading || !input.trim()} aria-label="Send message">
            {isLoading ? <Loader2 className="animate-spin" /> : <Send />}
          </Button>
        </div>
      </div>
    </div>
  )
}

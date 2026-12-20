import { useRef, useState } from 'react'
import {
  initialMessages,
  initialSuggestions,
  type Account,
  type ChatMessage,
  type Suggestion,
} from '../data/mock'
import { agentRespond } from '../data/agent'
import { SuggestionList } from './SuggestionList'
import { SuggestionDetail } from './SuggestionDetail'
import { ChatPanel } from './ChatPanel'
import { SelectionMenu } from './SelectionMenu'
import { IconBack, IconFile } from './icons'

let msgSeq = 0
const nextId = () => `m-${Date.now()}-${msgSeq++}`
const nowTime = () => new Date().toTimeString().slice(0, 5)

export function Workspace({
  user,
  title,
  subtitle,
  files,
  onBack,
  onLogout,
}: {
  user: Account
  title: string
  subtitle: string
  files: number
  onBack: () => void
  onLogout: () => void
}) {
  const [suggestions, setSuggestions] = useState<Suggestion[]>(initialSuggestions)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages)
  const [quote, setQuote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [convId, setConvId] = useState<string | null>(null)
  const reportRef = useRef<HTMLDivElement>(null)
  const detailRef = useRef<string | null>(null)
  detailRef.current = detailId

  const detail = detailId ? suggestions.find((s) => s.id === detailId) ?? null : null

  const showToast = (t: string) => {
    setToast(t)
    window.setTimeout(() => setToast((cur) => (cur === t ? null : cur)), 2600)
  }

  const handleSend = async (text: string, file?: File) => {
    const quoted = quote
    setMessages((m) => [
      ...m,
      { id: nextId(), role: 'user', text, file: file?.name, quote: quoted ?? undefined, time: nowTime() },
    ])
    setQuote(null)
    setBusy(true)

    let botText = ''
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: quoted ? `引用内容：${quoted}\n\n${text}` : text,
          user_id: `web-${user.username}`,
          conversation_id: convId ?? undefined,
        }),
      })
      const data = await res.json()
      if (!res.ok || data.error) {
        throw new Error(data.detail || data.error || `HTTP ${res.status}`)
      }
      if (data.conversation_id) setConvId(data.conversation_id)
      botText = data.answer || '（智能体没有返回内容）'
    } catch {
      // 离线 / 单文件演示版：退回本地规则回复
      botText = agentRespond(text, file?.name).text
    }

    setMessages((m) => [...m, { id: nextId(), role: 'bot', text: botText, time: nowTime() }])

    const reply = agentRespond(text, file?.name)
    if (reply.update) {
      setSuggestions((prev) => reply.update!(prev))
      if (detailRef.current) setDetailId(null)
      if (reply.toast) showToast(reply.toast)
    }
    setBusy(false)
  }

  return (
    <div className="workspace">
      <header className="ws-top">
        <button className="ws-back" onClick={onBack}>
          <IconBack size={15} /> 返回
        </button>
        <div className="ws-title">
          <h1>{title}</h1>
          <span>{subtitle}</span>
        </div>
        <div className="ws-right">
          <span className="ws-chip">
            <IconFile size={13} /> {files} 份材料
          </span>
          <span className="ws-chip">{suggestions.length} 条建议</span>
          <span className="ws-user">
            <span className="avatar-sm">{user.name.slice(0, 1)}</span>
            {user.name}
          </span>
          <button className="ws-logout" onClick={onLogout}>
            退出
          </button>
        </div>
      </header>

      <div className="ws-body">
        <main className="ws-report" ref={reportRef}>
          {detail ? (
            <SuggestionDetail s={detail} onBack={() => setDetailId(null)} />
          ) : (
            <SuggestionList suggestions={suggestions} onOpen={setDetailId} />
          )}
        </main>

        <aside className="ws-chat">
          <ChatPanel
            messages={messages}
            busy={busy}
            quote={quote}
            onClearQuote={() => setQuote(null)}
            onSend={handleSend}
          />
        </aside>
      </div>

      <SelectionMenu
        containerRef={reportRef}
        onQuote={(t) => {
          setQuote(t)
          showToast('已引用到对话框')
        }}
      />

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}

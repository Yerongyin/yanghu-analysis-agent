import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { ChatMessage } from '../data/mock'
import { IconClip, IconFile, IconSend, IconSpark, IconX } from './icons'
import { Markdown } from './Markdown'

export function ChatPanel({
  messages,
  busy,
  quote,
  onClearQuote,
  onSend,
}: {
  messages: ChatMessage[]
  busy: boolean
  quote: string | null
  onClearQuote: () => void
  onSend: (text: string, file?: File) => void
}) {
  const [input, setInput] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    if (quote) inputRef.current?.focus()
  }, [quote])

  const submit = (e?: FormEvent) => {
    e?.preventDefault()
    const text = input.trim()
    if (!text && !file) return
    onSend(text || (file ? `请分析这份材料：${file.name}` : ''), file ?? undefined)
    setInput('')
    setFile(null)
  }

  return (
    <div className="chat">
      <div className="chat-head">
        <span className="chat-avatar">
          <IconSpark size={14} />
        </span>
        <div className="chat-title">
          <strong>分析助手</strong>
          <span>基于本次报告回答</span>
        </div>
      </div>

      <div className="chat-body" ref={bodyRef}>
        {messages.map((m) => (
          <div className={`msg ${m.role}`} key={m.id}>
            {m.role === 'bot' && (
              <span className="msg-avatar">
                <IconSpark size={12} />
              </span>
            )}
            <div className="msg-bubble">
              {m.quote && (
                <div className="msg-quote">
                  <span>引用</span>
                  <p>{m.quote}</p>
                </div>
              )}
              {m.file && (
                <div className="msg-file">
                  <IconFile size={13} /> {m.file}
                </div>
              )}
              {m.role === 'bot' ? <Markdown text={m.text} /> : <p>{m.text}</p>}
            </div>
          </div>
        ))}
        {busy && (
          <div className="msg bot">
            <span className="msg-avatar">
              <IconSpark size={12} />
            </span>
            <div className="msg-bubble typing">
              <i />
              <i />
              <i />
            </div>
          </div>
        )}
      </div>

      <form className="chat-input" onSubmit={submit}>
        {quote && (
          <div className="quote-chip">
            <span>引用</span>
            <p>{quote}</p>
            <button type="button" onClick={onClearQuote} aria-label="取消引用">
              <IconX size={12} />
            </button>
          </div>
        )}
        {file && (
          <div className="file-chip">
            <IconFile size={13} />
            <span>{file.name}</span>
            <button type="button" onClick={() => setFile(null)} aria-label="移除文件">
              <IconX size={12} />
            </button>
          </div>
        )}

        <div className="chat-row">
          <button type="button" className="attach-btn" onClick={() => fileRef.current?.click()} aria-label="上传文件">
            <IconClip size={18} />
          </button>
          <input
            ref={fileRef}
            type="file"
            hidden
            onChange={(e) => {
              setFile(e.target.files?.[0] ?? null)
              e.target.value = ''
            }}
          />
          <textarea
            ref={inputRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                submit()
              }
            }}
            placeholder="问点什么，或上传补充材料…"
          />
          <button type="submit" className="send-btn" disabled={busy || (!input.trim() && !file)} aria-label="发送">
            <IconSend size={16} />
          </button>
        </div>
      </form>
    </div>
  )
}

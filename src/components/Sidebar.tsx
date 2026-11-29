'use client'

import { useState, useRef, useEffect, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { ArrowLeft, ArrowUp, Atom, Globe, Microphone, Paperclip } from '@phosphor-icons/react'

type Message = { role: string; content: string }

function ChatContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const sessionId = searchParams.get('session') || 'default'

  const [messages, setMessages] = useState<Message[]>([])
  const [inputValue, setInputValue] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [streamingText, setStreamingText] = useState('')
  const [deepThink, setDeepThink] = useState(false)
  const [searchEnabled, setSearchEnabled] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setMessages([])
    setStreamingText('')
  }, [sessionId])

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight
  }, [messages, streamingText])

  const handleSend = async () => {
    if (!inputValue.trim() || isStreaming) return
    const text = inputValue.trim()
    setInputValue('')
    const history = [...messages, { role: 'user', content: text }]
    setMessages(history)
    setIsStreaming(true)
    setStreamingText('')

    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('session') || '' : ''
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ messages: history }),
      })
      if (!res.ok || !res.body) throw new Error('API error ' + res.status)
      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let full = ''
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value, { stream: true })
        for (const line of chunk.split('\n')) {
          if (!line.startsWith('data:')) continue
          const data = line.slice(5).trim()
          if (!data || data === '[DONE]') continue
          try {
            const j = JSON.parse(data)
            if (j.response) { full += j.response; setStreamingText(full) }
          } catch {}
        }
      }
      setMessages([...history, { role: 'assistant', content: full }])
      setStreamingText('')
    } catch (e) {
      setMessages([...history, { role: 'assistant', content: 'Maaf, gagal terhubung ke AI.' }])
    } finally {
      setIsStreaming(false)
    }
  }

  const canSend = inputValue.trim().length > 0 && !isStreaming
  const hasMessages = messages.length > 0 || streamingText.length > 0

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100dvh', background: '#000', color: '#fff' }}>
      <style>{`
        .pg-topbar { display: flex; flex: none; align-items: center; gap: 12px; padding: 14px 16px; background: #000; border-bottom: 1px solid rgba(255,255,255,0.08); }
        .pg-back-btn { display: flex; align-items: center; justify-content: center; width: 40px; height: 40px; border: none; border-radius: 12px; background: transparent; color: #fff; cursor: pointer; }
        .pg-back-btn:hover { background: #1a1a1a; }
        .pg-chat-area { flex: 1; min-height: 0; overflow-y: auto; padding: 24px 20px; display: flex; flex-direction: column; gap: 16px; }
        .pg-bubble-user { align-self: flex-end; background: #1a1a1a; color: #fff; padding: 12px 16px; border-radius: 16px 16px 4px 16px; max-width: 85%; font-size: 14px; line-height: 1.5; }
        .pg-bubble-ai { align-self: flex-start; background: transparent; color: #e5e5e5; padding: 0; max-width: 85%; font-size: 14px; line-height: 1.6; }
        .pg-ai-label { font-size: 12px; font-weight: 700; color: #888; margin-bottom: 4px; }
        .pg-composer { flex: none; padding: 16px 20px; background: #000; border-top: 1px solid rgba(255,255,255,0.08); }
        .pg-input-box { background: #111; border: 1px solid rgba(255,255,255,0.12); border-radius: 16px; padding: 12px; display: flex; flex-direction: column; gap: 8px; }
        .pg-input { width: 100%; background: transparent; border: none; outline: none; color: #fff; font-size: 14px; resize: none; }
        .pg-input::placeholder { color: #555; }
        .pg-composer-row { display: flex; align-items: center; gap: 8px; }
        .pg-pill { display: flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 999px; border: 1px solid rgba(255,255,255,0.15); background: transparent; color: #888; font-size: 12px; cursor: pointer; }
        .pg-pill-active { background: #fff; color: #000; border-color: #fff; }
        .pg-send-btn { margin-left: auto; width: 36px; height: 36px; border-radius: 999px; border: none; display: flex; align-items: center; justify-content: center; cursor: pointer; }
        .pg-send-btn:disabled { background: #222; color: #555; cursor: not-allowed; }
        .pg-send-btn:not(:disabled) { background: #fff; color: #000; }
        .pg-welcome { flex: 1; display: flex; align-items: center; justify-content: center; text-align: center; }
      `}</style>

      <div className="pg-topbar">
        <button className="pg-back-btn" onClick={() => router.push('/')}>
          <ArrowLeft size={24} />
        </button>
        <span style={{ fontSize: 16, fontWeight: 600 }}>Anna Laura AI</span>
      </div>

      <div ref={scrollRef} className="pg-chat-area">
        {!hasMessages ? (
          <div className="pg-welcome">
            <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>Ada yang bisa saya bantu?</h1>
          </div>
        ) : (
          <>
            {messages.map((m, i) => (
              m.role === 'user' ? (
                <div key={i} className="pg-bubble-user">{m.content}</div>
              ) : (
                <div key={i} className="pg-bubble-ai">
                  <div className="pg-ai-label">Anna Laura AI</div>
                  <div>{m.content}</div>
                </div>
              )
            ))}
            {streamingText && (
              <div className="pg-bubble-ai">
                <div className="pg-ai-label">Anna Laura AI</div>
                <div>{streamingText}<span style={{ opacity: 0.5 }}>▍</span></div>
              </div>
            )}
            {isStreaming && !streamingText && (
              <div className="pg-bubble-ai"><div className="pg-ai-label">Anna Laura AI</div><div style={{ color: '#666' }}>Berpikir...</div></div>
            )}
          </>
        )}
      </div>

      <div className="pg-composer">
        <div className="pg-input-box">
          <textarea
            className="pg-input"
            rows={2}
            placeholder="Enter a message"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() } }}
          />
          <div className="pg-composer-row">
            <button className={deepThink ? 'pg-pill pg-pill-active' : 'pg-pill'} onClick={() => setDeepThink(!deepThink)}>
              <Atom size={14} /> DeepThink
            </button>
            <button className={searchEnabled ? 'pg-pill pg-pill-active' : 'pg-pill'} onClick={() => setSearchEnabled(!searchEnabled)}>
              <Globe size={14} /> Search
            </button>
            <div style={{ marginLeft: 'auto', display: 'flex', gap: 4 }}>
              <button className="pg-pill" style={{ padding: 8 }}><Microphone size={16} /></button>
              <button className="pg-pill" style={{ padding: 8 }}><Paperclip size={16} /></button>
              <button className="pg-send-btn" disabled={!canSend} onClick={handleSend}>
                <ArrowUp size={18} weight="bold" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function AIChatPage() {
  return (
    <Suspense fallback={<div style={{ display: 'flex', height: '100dvh', background: '#000', color: '#fff', alignItems: 'center', justifyContent: 'center' }}>Loading...</div>}>
      <ChatContent />
    </Suspense>
  )
}

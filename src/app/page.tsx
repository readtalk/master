'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Sidebar } from '@/components/Sidebar'
import type { Session } from '@/components/Sidebar'
import { DotsThree, Brain, GearSix, ArrowUp, Atom, Globe, Microphone, Paperclip } from '@phosphor-icons/react'

type Message = { role: string; content: string }

export default function Home() {
  const router = useRouter()
  const [sessions, setSessions] = useState<Session[]>([])
  const [activeId, setActiveId] = useState('')
  const [collapsed, setCollapsed] = useState(false)
  const [showDotMenu, setShowDotMenu] = useState(false)

  // === STATE CHAT (dari chat/ai/page.tsx) ===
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
  }, [activeId])

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight
  }, [messages, streamingText])

  const handleNewChat = () => {
    const id = String(Date.now())
    setSessions((s) => [{ id, title: 'Chat baru' }, ...s])
    setActiveId(id)
  }

  const handleSelect = (id: string) => setActiveId(id)

  const handleDelete = (id: string) => {
    setSessions((prev) => prev.filter((x) => x.id !== id))
    if (activeId === id) setActiveId('')
  }

  const handleRename = (id: string, title: string) => {
    setSessions((prev) => prev.map((x) => x.id === id ? { ...x, title } : x))
  }

  const goSettings = () => {
    setShowDotMenu(false)
    router.push('/settings')
  }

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
    <>
      <style>{`
        .pg-shell { display: flex; width: 100%; height: 100dvh; background: #000; color: #fff; overflow: hidden; }
        .pg-main { flex: 1; display: flex; flex-direction: column; min-width: 0; min-height: 0; position: relative; }
        .pg-topbar { display: flex; flex: none; align-items: center; justify-content: space-between; padding: 14px 16px 10px; background: #000; z-index: 10; border-bottom: 1px solid rgba(255,255,255,0.08); }
        .pg-dotthree { display: flex; align-items: center; justify-content: center; width: 44px; height: 44px; border: none; border-radius: 12px; background: transparent; color: #fff; cursor: pointer; }
        .pg-dotthree:hover { background: #1a1a1a; }
        .pg-dot-wrap { position: relative; }
        .pg-dot-menu { position: absolute; right: 0; top: 52px; z-index: 100; min-width: 180px; background: #111; border: 1px solid rgba(255,255,255,0.1); border-radius: 12px; box-shadow: 0 8px 24px rgba(0,0,0,0.5); padding: 6px; display: flex; flex-direction: column; }
        .pg-dot-item { display: flex; align-items: center; gap: 8px; border: none; background: transparent; text-align: left; padding: 10px 12px; border-radius: 8px; cursor: pointer; font-size: 14px; color: #fff; }
        .pg-dot-item:hover { background: #1a1a1a; }
        .pg-dot-mask { position: fixed; inset: 0; z-index: 99; background: transparent; }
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
        .pg-fab { display: none; }
        @media (max-width: 768px) {
          .pg-topbar { padding: 12px 12px 8px; border-bottom: none; }
          .pg-fab {
            display: flex; align-items: center; justify-content: center;
            position: fixed; right: 16px; bottom: 80px; z-index: 55;
            width: 56px; height: 56px; border-radius: 999px; border: none; cursor: pointer; color: #fff;
            background: radial-gradient(circle at 30% 25%, #BFE9FF 0%, #00C6FF 28%, #4248C7 62%, #15166F 100%);
            box-shadow: 0 8px 24px rgba(0,198,255,0.45), inset 0 1px 0 rgba(255,255,255,0.6), inset 0 -6px 12px rgba(21,22,111,0.6);
          }
        }
      `}</style>

      <div className="pg-shell">
        {!collapsed && (
          <Sidebar
            sessions={sessions}
            activeId={activeId}
            onSelect={handleSelect}
            onNewChat={handleNewChat}
            onCollapse={() => setCollapsed(true)}
            onOpenSettings={goSettings}
            onDeleteSession={handleDelete}
            onRenameSession={handleRename}
          />
        )}

        <div className="pg-main">
          <div className="pg-topbar">
            <div style={{ fontSize: 18, fontWeight: 700 }}>READTalk</div>
            <div className="pg-dot-wrap">
              <button className="pg-dotthree" aria-label="More" onClick={() => setShowDotMenu((v) => !v)}>
                <DotsThree size={28} weight="bold" />
              </button>
              {showDotMenu && (
                <>
                  <div className="pg-dot-mask" onClick={() => setShowDotMenu(false)} />
                  <div className="pg-dot-menu">
                    <button className="pg-dot-item" onClick={goSettings}>
                      <GearSix size={18} /> Settings
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {activeId ? (
            <>
              <div className="pg-chat-area" ref={scrollRef}>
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
            </>
          ) : (
            <div className="pg-welcome">
              <div>
                <div style={{ fontSize: 22, fontWeight: 700, marginBottom: 8 }}>Mulai chat baru</div>
                <div style={{ fontSize: 14, color: '#888', maxWidth: 420, lineHeight: 1.6 }}>
                  Pencet tombol + di Sidebar. List-nya muncul di kiri, chat-nya masak di sini.
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  )
}

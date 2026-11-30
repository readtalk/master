'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Sidebar } from '@/components/Sidebar'
import type { Session } from '@/components/Sidebar'
import { DotsThreeVertical, Brain, GearSix, ArrowUp, Atom, Globe, Microphone, Paperclip } from '@phosphor-icons/react'

type Message = { role: string; content: string }

export default function Home() {
  const router = useRouter()
  const [sessions, setSessions] = useState<Session[]>([])
  const [activeId, setActiveId] = useState('')
  const [collapsed, setCollapsed] = useState(false)
  const [showDotMenu, setShowDotMenu] = useState(false)

  const [messages, setMessages] = useState<Message[]>([])
  const [inputValue, setInputValue] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [streamingText, setStreamingText] = useState('')
  const [deepThink, setDeepThink] = useState(false)
  const [searchEnabled, setSearchEnabled] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  // === FORMULA GESER 5% + 35% + 60% ===
  const [leftPercent, setLeftPercent] = useState(35)
  const containerRef = useRef<HTMLDivElement>(null)
  const isDragging = useRef(false)

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!isDragging.current || !containerRef.current) return
      const rect = containerRef.current.getBoundingClientRect()
      let p = ((e.clientX - rect.left) / rect.width) * 100
      // Batas geser: Sidebar gak boleh < 25% dan > 45%
      // Jadi Chat otomatis 70% - 50%
      p = Math.min(Math.max(p, 25), 45)
      setLeftPercent(p)
    }
    const stop = () => { isDragging.current = false }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', stop)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', stop)
    }
  }, [])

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
    // LUAR: bg-ob-base-300 = #F5F5F5, p-2 gap-2 biar ujung gak mentok + 3D
    <div className="flex w-full h-dvh bg-ob-base-300 text-ob-base-300 overflow-hidden p-2 gap-2">

      {/* 1. NAVRAIL 5% - PATEN, GAK IKUT DIGESER - Desktop doang */}
      <div className="hidden md:flex w-[5%] min-w-[64px] max-w-[72px] shrink-0 flex-col bg-ob-base-100 rounded-2xl overflow-hidden items-center py-3 gap-2">
        <div className="size-10 rounded-xl bg-ob-base-300 flex items-center justify-center font-bold text-base">R</div>
        {/* Tambahin icon NavRail loe di sini */}
      </div>

      {/* CONTAINER GESER - Isinya 35% + 60% */}
      <div ref={containerRef} className="flex flex-1 min-w-0 h-full gap-2">

        {/* 2. SIDEBAR 35% - BISA DIGESER 25% - 45% */}
        {!collapsed && (
          <div style={{ width: `${leftPercent}%` }} className="shrink-0 bg-ob-base-100 rounded-2xl overflow-hidden hidden md:block">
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
          </div>
        )}

        {/* GARIS GESER */}
        {!collapsed && (
          <div
            onMouseDown={() => { isDragging.current = true }}
            className="hidden md:block w-[5px] shrink-0 cursor-col-resize bg-ob-base-300 hover:bg-ob-focus active:bg-ob-focus rounded-full"
          />
        )}

        {/* 3. CHAT AREA 60% - NGALAH OTOMATIS */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0 relative bg-ob-base-100 rounded-2xl overflow-hidden">
          {/* Topbar */}
          <div className="flex flex-none items-center justify-between px-4 py-3.5 pb-2.5 bg-ob-base-100 z-10 border-b border-ob-border max-md:px-3 max-md:py-3 max-md:pb-2 max-md:border-b-0">
            <div className="text-lg font-bold">READTalk</div>
            <div className="relative">
              <button className="btn btn-ghost add-size-base square" aria-label="More" onClick={() => setShowDotMenu((v) => !v)}>
                {/* UDAH VERTICAL - titik ke bawah ⋮ bukan ke samping ... */}
                <DotsThreeVertical size={28} weight="bold" />
              </button>
              {showDotMenu && (
                <>
                  <div className="fixed inset-0 z-[99] bg-transparent" onClick={() => setShowDotMenu(false)} />
                  <div className="absolute right-0 top-[52px] z-[100] min-w-[180px] bg-ob-base-100 border border-ob-border rounded-xl shadow-lg p-1.5 flex flex-col">
                    <button className="flex items-center gap-2 text-left px-3 py-2.5 rounded-lg cursor-pointer text-sm text-ob-base-300 hover:bg-ob-base-300" onClick={goSettings}>
                      <GearSix size={18} /> Settings
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {activeId ? (
            <>
              <div className="flex-1 min-h-0 overflow-y-auto px-5 py-6 flex flex-col gap-4" ref={scrollRef}>
                {!hasMessages ? (
                  <div className="flex-1 flex items-center justify-center text-center">
                    <h1 className="text-2xl font-bold m-0">Ada yang bisa saya bantu?</h1>
                  </div>
                ) : (
                  <>
                    {messages.map((m, i) => (
                      m.role === 'user' ? (
                        <div key={i} className="self-end bg-ob-base-300 text-ob-base-300 px-4 py-3 rounded-2xl rounded-br-[4px] max-w-[85%] text-sm leading-[1.5]">{m.content}</div>
                      ) : (
                        <div key={i} className="self-start bg-transparent text-ob-base-300 max-w-[85%] text-sm leading-[1.6]">
                          <div className="text-xs font-bold text-ob-base-100 mb-1">Anna Laura AI</div>
                          <div>{m.content}</div>
                        </div>
                      )
                    ))}
                    {streamingText && (
                      <div className="self-start bg-transparent text-ob-base-300 max-w-[85%] text-sm leading-[1.6]">
                        <div className="text-xs font-bold text-ob-base-100 mb-1">Anna Laura AI</div>
                        <div>{streamingText}<span className="opacity-50">▍</span></div>
                      </div>
                    )}
                    {isStreaming && !streamingText && (
                      <div className="self-start bg-transparent text-ob-base-300 max-w-[85%] text-sm leading-[1.6]"><div className="text-xs font-bold text-ob-base-100 mb-1">Anna Laura AI</div><div className="text-ob-base-100">Berpikir...</div></div>
                    )}
                  </>
                )}
              </div>

              {/* Composer */}
              <div className="flex-none px-5 py-4 bg-ob-base-100 border-t border-ob-border">
                <div className="bg-ob-base-200 border border-ob-border rounded-2xl p-3 flex flex-col gap-2">
                  <textarea
                    className="w-full bg-transparent border-0 outline-none text-ob-base-300 text-sm resize-none placeholder:text-ob-base-100"
                    rows={2}
                    placeholder="Enter a message"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() } }}
                  />
                  <div className="flex items-center gap-2">
                    <button className={deepThink ? 'btn btn-primary add-size-sm' : 'btn btn-secondary add-size-sm'} onClick={() => setDeepThink(!deepThink)}>
                      <Atom size={14} /> DeepThink
                    </button>
                    <button className={searchEnabled ? 'btn btn-primary add-size-sm' : 'btn btn-secondary add-size-sm'} onClick={() => setSearchEnabled(!searchEnabled)}>
                      <Globe size={14} /> Search
                    </button>
                    <div className="ml-auto flex gap-1">
                      <button className="btn btn-ghost add-size-sm square"><Microphone size={16} /></button>
                      <button className="btn btn-ghost add-size-sm square"><Paperclip size={16} /></button>
                      <button className="btn btn-primary add-size-sm square rounded-full disabled:opacity-50 disabled:cursor-not-allowed" disabled={!canSend} onClick={handleSend}>
                        <ArrowUp size={18} weight="bold" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-center">
              <div>
                <div className="text-[22px] font-bold mb-2">Mulai chat baru</div>
                <div className="text-sm text-ob-base-100 max-w-[420px] leading-[1.6]">
                  Pencet tombol + di Sidebar. List-nya muncul di kiri, chat-nya masak di sini.
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* FAB Mobile - brand gradient dipertahanin */}
      <button className="hidden max-md:flex items-center justify-center fixed right-4 bottom-20 z-[55] size-14 rounded-full cursor-pointer text-white bg-[radial-gradient(circle_at_30%_25%,#BFE9FF_0%,#00C6FF_28%,#4248C7_62%,#15166F_100%)] shadow-[0_8px_24px_rgba(0,198,255,0.45)]">
        <Brain size={28} weight="fill" />
      </button>
    </div>
  )
}

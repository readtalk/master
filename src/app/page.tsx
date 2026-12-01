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

  // === FORMULA 60-35 + 5 ===
  // 5% = NavRail / BottomNav (udah di dalem Sidebar, gak usah dibikin lagi)
  // 60% = List Chat, 35% = Chat Area
  // Jadi blok Sidebar = 65%, Chat = 35%
  const [leftPercent, setLeftPercent] = useState(65)
  const containerRef = useRef<HTMLDivElement>(null)
  const dragMode = useRef<'center' | 'right' | null>(null)
  const dragStartX = useRef(0)
  const dragStartLeft = useRef(65)

  const startDrag = (mode: 'center' | 'right') => (e: React.MouseEvent) => {
    dragMode.current = mode
    dragStartX.current = e.clientX
    dragStartLeft.current = leftPercent
  }

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!dragMode.current || !containerRef.current) return
      const rect = containerRef.current.getBoundingClientRect()
      const delta = ((e.clientX - dragStartX.current) / rect.width) * 100
      let p = dragStartLeft.current
      if (dragMode.current === 'center') {
        // Garis tengah: geser kanan = Sidebar membesar
        p = dragStartLeft.current + delta
      } else {
        // Garis kanan: geser kanan = Chat membesar, Sidebar mengecil
        p = dragStartLeft.current - delta
      }
      p = Math.min(Math.max(p, 55), 75)
      setLeftPercent(p)
    }
    const stop = () => { dragMode.current = null }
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
    // TETEP KAYA ASLI LOE: bg-ob-base-100, MENTOK, GAK ADA #F5F5F5, GAK ADA p-2 / rounded
    <div ref={containerRef} className="flex w-full h-dvh bg-ob-base-100 text-ob-base-300 overflow-hidden">

      {/* SIDEBAR - SATU DOANG, GAK DIDUPLIKAT */}
      {/* KUNCI BOTTOMNAV: width cuma berlaku di Desktop (md:w-[...]) */}
      {/* Di HP: w-auto, jadi Sidebar bebas ngatur sendiri jadi BottomNav */}
      {!collapsed && (
        <div
          style={{ '--sidebar-w': `${leftPercent}%` } as React.CSSProperties}
          className="shrink-0 max-md:w-auto md:w-[var(--sidebar-w)] md:overflow-hidden"
        >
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

      {/* BATAS GESER TENGAH - antara Sidebar | Chat */}
      {!collapsed && (
        <div
          onMouseDown={startDrag('center')}
          className="hidden md:block w-[4px] shrink-0 cursor-col-resize bg-ob-border hover:bg-ob-focus active:bg-ob-focus"
        />
      )}

      {/* CHAT AREA - 35% */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 relative">
        {/* Topbar */}
        <div className="flex flex-none items-center justify-between px-4 py-3.5 pb-2.5 bg-ob-base-100 z-10 border-b border-ob-border max-md:px-3 max-md:py-3 max-md:pb-2 max-md:border-b-0">
          <div className="text-lg font-bold">READTalk</div>
          <div className="relative">
            <button className="btn btn-ghost add-size-base square" aria-label="More" onClick={() => setShowDotMenu((v) => !v)}>
              {/* UDAH VERTICAL ⋮ */}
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

      {/* BATAS GESER KANAN - ujung paling kanan */}
      {/* Ini yang tadi kurang. Kecil doang, 4px, tapi bisa digeser */}
      {!collapsed && (
        <div
          onMouseDown={startDrag('right')}
          className="hidden md:block w-[4px] shrink-0 cursor-col-resize bg-ob-border hover:bg-ob-focus active:bg-ob-focus"
        />
      )}

      {/* FAB Mobile - brand gradient dipertahanin */}
      <button className="hidden max-md:flex items-center justify-center fixed right-4 bottom-20 z-[55] size-14 rounded-full cursor-pointer text-white bg-[radial-gradient(circle_at_30%_25%,#BFE9FF_0%,#00C6FF_28%,#4248C7_62%,#15166F_100%)] shadow-[0_8px_24px_rgba(0,198,255,0.45)]">
        <Brain size={28} weight="fill" />
      </button>
    </div>
  )
}

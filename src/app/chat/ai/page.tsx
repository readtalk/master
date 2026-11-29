'use client'

import { Suspense, useEffect, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  ArrowCounterClockwise, ArrowLeft, ArrowUp, Atom, Copy, DotsThree, GearSix, Globe,
  MagnifyingGlass, Microphone, Moon, Paperclip, PlusCircle, ShareNetwork,
  SpeakerHigh, Sun, ThumbsDown, ThumbsUp,
} from '@phosphor-icons/react'
import { Sidebar, MobileSidebar } from '@/components/Sidebar'
import type { Phase } from '@/components/lib/chat-types'
import { Markdown } from '@/components/CodeHighlight'
import '@/app/styles.css'

export default function Page() {
  return (
    <Suspense>
      <Home />
    </Suspense>
  )
}

function Home() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const incomingId = searchParams.get('id')
  const isNew = searchParams.get('new') === '1'

  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  )
  const [siderCollapsed, setSiderCollapsed] = useState(false)
  const [mobileView, setMobileView] = useState<'list' | 'chat'>('list')
  const [showSearch, setShowSearch] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [showDotMenu, setShowDotMenu] = useState(false)
  const [toast, setToast] = useState('')
  const [theme, setTheme] = useState<'light' | 'dark'>('light')
  const [deepThink, setDeepThink] = useState(false)
  const [searchEnabled, setSearchEnabled] = useState(false)
  const [inputValue, setInputValue] = useState('')
  const [sessions, setSessions] = useState<{ id: string; title: string }[]>([])
  const [activeId, setActiveId] = useState('')
  const [hasMessages, setHasMessages] = useState(false)
  const [phase, setPhase] = useState<Phase>('thinking')
  const [messages, setMessages] = useState<{ role: string; content: string }[]>([])
  const [streamingText, setStreamingText] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const update = () => setIsMobile(window.innerWidth < 768)
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])

  useEffect(() => {
    document.body.classList.toggle('dark', theme === 'dark')
    if (theme === 'dark') document.body.setAttribute('data-ds-dark-theme', 'dark')
    else document.body.removeAttribute('data-ds-dark-theme')
  }, [theme])

  const showToastMessage = (m: string) => { setToast(m); window.setTimeout(() => setToast(''), 2200) }

  useEffect(() => {
    if (!incomingId) return
    setActiveId(incomingId)
    setSessions((prev) => prev.some((s) => s.id === incomingId) ? prev : [{ id: incomingId, title: isNew ? 'New chat' : 'New chat' }, ...prev])
    if (isNew) { setHasMessages(false); setMessages([]); setStreamingText('') }
    else setHasMessages(true)
    if (isMobile) setMobileView('chat')
  }, [incomingId, isNew])

  const handleNewChat = () => {
    setSessions([{ id: '1', title: 'New chat' }]); setActiveId('1'); setHasMessages(false); setMessages([]); setStreamingText('')
    if (isMobile) setMobileView('chat')
  }
  const handleSelect = (id: string) => { setActiveId(id); if (isMobile) setMobileView('chat') }

  const handleBack = () => {
    if (isMobile) setMobileView('list')
    else router.push('/')
  }

  const handleSend = async () => {
    if (!inputValue.trim()) return
    const text = inputValue.trim()
    setInputValue('')
    const history = [...messages, { role: 'user', content: text }]
    setMessages(history)
    setHasMessages(true)
    setPhase('thinking')
    setStreamingText('')
    if (sessions.length === 0) { setSessions([{ id: '1', title: text.slice(0, 30) }]); setActiveId('1') }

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
      let buffer = ''
      setPhase('streaming')
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''
        for (const line of lines) {
          if (!line.startsWith('data:')) continue
          const data = line.slice(5).trim()
          if (!data || data === '[DONE]') continue
          try {
            const j = JSON.parse(data)
            if (j.response) { full += j.response; setStreamingText(full) }
            if (j.error) throw new Error(j.error)
          } catch {}
        }
      }
      setMessages([...history, { role: 'assistant', content: full }])
      setStreamingText('')
      setPhase('done')
    } catch (e) {
      setPhase('done')
      setStreamingText('')
      showToastMessage('Failed to connect to AI')
      setMessages([...history, { role: 'assistant', content: 'Sorry, failed to connect to AI. Try again.' }])
    }
  }

  const lastAssistant = [...messages].reverse().find(m => m.role === 'assistant')?.content || streamingText
  const handleCopyCode = async () => {
    try { await navigator.clipboard.writeText(lastAssistant) } catch {}
    setCopied(true); showToastMessage('Code copied'); window.setTimeout(() => setCopied(false), 2000)
  }
  const handleDownloadCode = () => {
    const blob = new Blob([lastAssistant], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'PrimaryButton.tsx'; a.click(); URL.revokeObjectURL(url); showToastMessage('Code downloaded')
  }
  const toggleTheme = () => { setTheme((t) => (t === 'light' ? 'dark' : 'light')); setShowDotMenu(false) }
  const goSettings = () => { setShowDotMenu(false); setShowSettings(true) }

  const phaseLabel = phase === 'thinking' ? 'Thinking...' : phase === 'streaming' ? 'Writing...' : 'Done'
  const canSend = inputValue.trim().length > 0

  if (isMobile && mobileView === 'list') {
    return (
      <>
        <MobileSidebar
          open={true}
          sessions={sessions}
          activeId={activeId}
          onSelect={handleSelect}
          onNewChat={handleNewChat}
          onOpenSettings={() => setShowSettings(true)}
          onCloseMobile={() => setMobileView('chat')}
        />
        {toast && <div className="sk-toast">{toast}</div>}
      </>
    )
  }

  return (
    <>
      <style>{`
        .dot-wrap { position: relative; }
        .dotthree { display: flex; align-items: center; justify-content: center; width: 44px; height: 44px; border: none; border-radius: 12px; background: transparent; color: inherit; cursor: pointer; }
        .dotthree:hover { background: rgba(128,128,128,0.15); }
        .dot-menu { position: absolute; right: 0; top: 52px; z-index: 100; min-width: 200px; background: #111; color: #fff; border: 1px solid rgba(255,255,255,0.1); border-radius: 12px; box-shadow: 0 8px 24px rgba(0,0,0,0.5); padding: 6px; display: flex; flex-direction: column; }
        .dot-item { display: flex; align-items: center; gap: 8px; border: none; background: transparent; text-align: left; padding: 10px 12px; border-radius: 8px; cursor: pointer; font-size: 14px; color: #fff; width: 100%; }
        .dot-item:hover { background: #1a1a1a; }
        .dot-mask { position: fixed; inset: 0; z-index: 99; background: transparent; }
      `}</style>

      <div className={theme === 'dark' ? 'sk-frame sk-dark' : 'sk-frame'}>
        {!isMobile && !siderCollapsed && (
          <Sidebar mobile={false} sessions={sessions} activeId={activeId} onSelect={setActiveId} onCollapse={() => setSiderCollapsed(true)} onNewChat={handleNewChat} onOpenSettings={goSettings} />
        )}
        {!isMobile && siderCollapsed && (
          <Sidebar mobile={false} sessions={sessions} activeId={activeId} onSelect={setActiveId} onExpand={() => setSiderCollapsed(false)} onNewChat={handleNewChat} onOpenSettings={goSettings} />
        )}
        <main className="sk-main">
          <div className="sk-topbar">
            {isMobile ? (
              <button className="sk-icon-btn" onClick={handleBack} aria-label="Back"><ArrowLeft size={22} /></button>
            ) : (
              <button className="sk-icon-btn" onClick={() => setSiderCollapsed(!siderCollapsed)}><ArrowLeft size={22} style={{ transform: siderCollapsed ? 'rotate(180deg)' : 'none' }} /></button>
            )}
            {hasMessages ? <strong style={{ fontSize: 15, fontWeight: 500 }}>New chat</strong> : <strong style={{ fontSize: 18, fontWeight: 

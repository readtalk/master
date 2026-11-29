'use client'

import { Suspense, useEffect, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  ArrowCounterClockwise, ArrowLeft, ArrowUp, Atom, Copy, DotsThree, GearSix, Globe,
  MagnifyingGlass, Microphone, Moon, Paperclip, PlusCircle, ShareNetwork,
  SpeakerHigh, Sun, ThumbsDown, ThumbsUp,
} from '@phosphor-icons/react'
import { Sidebar, MobileSidebar } from '@/components/Sidebar'
import { DUMMY_AI_CODE, DUMMY_AI_INTRO, DUMMY_AI_OUTRO, DUMMY_USER_MESSAGE, type Phase } from '@/components/lib/chat-types'
import { highlightCode } from '@/components/CodeHighlight'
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
  const isFromMuda = searchParams.get('from') === 'muda'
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
  const [streamedIntro, setStreamedIntro] = useState('')
  const [streamedCode, setStreamedCode] = useState('')
  const [streamedOutro, setStreamedOutro] = useState('')
  const [copied, setCopied] = useState(false)
  const timerRef = useRef<number | null>(null)
  const fullAiText = `${DUMMY_AI_INTRO}\n\n${DUMMY_AI_CODE}\n\n${DUMMY_AI_OUTRO}`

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

  useEffect(() => {
    if (!hasMessages) return
    setPhase('thinking'); setStreamedIntro(''); setStreamedCode(''); setStreamedOutro('')
    let index = 0
    const t = window.setTimeout(() => {
      setPhase('streaming')
      timerRef.current = window.setInterval(() => {
        index += 3
        const sliced = fullAiText.slice(0, index)
        const introEnd = DUMMY_AI_INTRO.length
        const codeEnd = introEnd + 2 + DUMMY_AI_CODE.length
        setStreamedIntro(sliced.slice(0, Math.min(introEnd, sliced.length)))
        setStreamedCode(sliced.length > introEnd + 2 ? sliced.slice(introEnd + 2, Math.min(codeEnd, sliced.length)) : '')
        setStreamedOutro(sliced.length > codeEnd + 2 ? sliced.slice(codeEnd + 2) : '')
        if (index >= fullAiText.length) { if (timerRef.current) window.clearInterval(timerRef.current); setPhase('done') }
      }, 18)
    }, 900)
    return () => { window.clearTimeout(t); if (timerRef.current) window.clearInterval(timerRef.current) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasMessages])

  const showToastMessage = (m: string) => { setToast(m); window.setTimeout(() => setToast(''), 2200) }

  useEffect(() => {
    if (!incomingId) return
    setActiveId(incomingId)
    setSessions((prev) => prev.some((s) => s.id === incomingId) ? prev : [{ id: incomingId, title: isNew ? 'Chat baru' : 'New chat' }, ...prev])
    if (isNew) setHasMessages(false)
    else setHasMessages(true)
    if (isMobile) setMobileView('chat')
    if (isFromMuda) showToastMessage('Selamat datang di rumah ratu')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incomingId, isNew, isFromMuda])

  const handleNewChat = () => {
    setSessions([{ id: '1', title: 'New chat' }]); setActiveId('1'); setHasMessages(false)
    if (isMobile) setMobileView('chat')
  }
  const handleSelect = (id: string) => { setActiveId(id); if (isMobile) setMobileView('chat') }

  // TOMBOL KEMBALI SMARTPHONE - balik ke list Sidebar, bukan BottomNav
  const handleBack = () => {
    if (isMobile) setMobileView('list')
    else router.push('/')
  }

  const handleSend = () => {
    if (!inputValue.trim()) return
    if (!hasMessages) {
      if (sessions.length === 0) { setSessions([{ id: '1', title: inputValue.trim().slice(0, 30) }]); setActiveId('1') }
      setHasMessages(true)
    } else showToastMessage('Kerangka saja - pesan tidak dikirim ke API')
    setInputValue('')
  }
  const handleCopyCode = async () => {
    try { await navigator.clipboard.writeText(DUMMY_AI_CODE) } catch {}
    setCopied(true); showToastMessage('Code disalin'); window.setTimeout(() => setCopied(false), 2000)
  }
  const handleDownloadCode = () => {
    const blob = new Blob([DUMMY_AI_CODE], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'PrimaryButton.tsx'; a.click(); URL.revokeObjectURL(url); showToastMessage('Code diunduh')
  }
  const toggleTheme = () => { setTheme((t) => (t === 'light' ? 'dark' : 'light')); setShowDotMenu(false) }
  const goSettings = () => { setShowDotMenu(false); setShowSettings(true) }

  const phaseLabel = phase === 'thinking' ? 'Thinking...' : phase === 'streaming' ? 'Menulis...' : 'Selesai'
  const canSend = inputValue.trim().length > 0

  // LIST = urusan Sidebar, bukan BottomNav. Kalo mobile + list, Sidebar yang tampil.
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
        .ratu-dot-wrap { position: relative; }
        .ratu-dotthree { display: flex; align-items: center; justify-content: center; width: 44px; height: 44px; border: none; border-radius: 12px; background: transparent; color: inherit; cursor: pointer; }
        .ratu-dotthree:hover { background: rgba(128,128,128,0.15); }
        .ratu-dot-menu { position: absolute; right: 0; top: 52px; z-index: 100; min-width: 200px; background: #111; color: #fff; border: 1px solid rgba(255,255,255,0.1); border-radius: 12px; box-shadow: 0 8px 24px rgba(0,0,0,0.5); padding: 6px; display: flex; flex-direction: column; }
        .ratu-dot-item { display: flex; align-items: center; gap: 8px; border: none; background: transparent; text-align: left; padding: 10px 12px; border-radius: 8px; cursor: pointer; font-size: 14px; color: #fff; width: 100%; }
        .ratu-dot-item:hover { background: #1a1a1a; }
        .ratu-dot-mask { position: fixed; inset: 0; z-index: 99; background: transparent; }
      `}</style>

      <div className={theme === 'dark' ? 'sk-frame sk-dark' : 'sk-frame'}>
        {!isMobile && !siderCollapsed && (
          <Sidebar mobile={false} sessions={sessions} activeId={activeId} onSelect={setActiveId} onCollapse={() => setSiderCollapsed(true)} onNewChat={handleNewChat} onOpenSettings={goSettings} />
        )}
        {!isMobile && siderCollapsed && (
          <Sidebar mobile={false} sessions={sessions} activeId={activeId} onSelect={setActiveId} onExpand={() => setSiderCollapsed(false)} onNewChat={handleNewChat} onOpenSettings={goSettings} />
        )}
        <main className="sk-main">
          {/* HEADER RATU - KEMBALI (HP) / COLLAPSE (DESKTOP) + DOTTHREE DARK/LIGHT */}
          <div className="sk-topbar">
            {isMobile ? (
              <button className="sk-icon-btn" onClick={handleBack} aria-label="Kembali"><ArrowLeft size={22} /></button>
            ) : (
              <button className="sk-icon-btn" onClick={() => setSiderCollapsed(!siderCollapsed)}><ArrowLeft size={22} style={{ transform: siderCollapsed ? 'rotate(180deg)' : 'none' }} /></button>
            )}
            {hasMessages ? <strong style={{ fontSize: 15, fontWeight: 500 }}>New chat</strong> : <strong style={{ fontSize: 18, fontWeight: 700 }}>READTalk</strong>}
            <div style={{ marginLeft: 'auto', display: 'flex', gap: 4, alignItems: 'center' }}>
              {hasMessages && (
                <button className="sk-icon-btn" onClick={handleNewChat}><PlusCircle size={26} /></button>
              )}
              {/* DOTTHREE DROPDOWN - DARK/LIGHT + SETTINGS, udah punya duluan */}
              <div className="ratu-dot-wrap">
                <button className="ratu-dotthree" aria-label="More" onClick={() => setShowDotMenu((v) => !v)}>
                  <DotsThree size={28} weight="bold" />
                </button>
                {showDotMenu && (
                  <>
                    <div className="ratu-dot-mask" onClick={() => setShowDotMenu(false)} />
                    <div className="ratu-dot-menu">
                      <button className="ratu-dot-item" onClick={toggleTheme}>{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />} {theme === 'dark' ? 'Light mode' : 'Dark mode'}</button>
                      <button className="ratu-dot-item" onClick={goSettings}><GearSix size={18} /> Settings</button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="sk-content">
            {!hasMessages ? (
              <div className="sk-column sk-wrap sk-wrap-welcome">
                <div className="sk-welcome"><h1 style={{ fontSize: 28, margin: 0, fontWeight: 600 }}>How can I help you?</h1></div>
              </div>
            ) : (
              <div className="sk-column sk-wrap sk-wrap-chat">
                <div className="sk-bubble-user">{DUMMY_USER_MESSAGE}</div>
                <div className="sk-ai">
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}><div className="sk-avatar">A</div></div>
                  <div className="sk-status">{phase !== 'done' && <span className="sk-dot" />}<span>{phaseLabel}</span>{deepThink && <span>• DeepThink on</span>}{searchEnabled && <span>• Search on</span>}</div>
                  {streamedIntro && <p style={{ margin: '0 0 8px' }}>{streamedIntro}</p>}
                  {streamedCode && (
                    <div className="sk-code"><div className="sk-code-head"><span>tsx</span><span style={{ display: 'flex', gap: 8 }}><button className="sk-btn" onClick={handleCopyCode}>{copied ? 'Copied' : 'Copy'}</button><button className="sk-btn" onClick={handleDownloadCode}>Download</button></span></div><pre>{highlightCode(streamedCode)}</pre></div>
                  )}
                  {streamedOutro && <p style={{ margin: '8px 0 0' }}>{streamedOutro}</p>}
                  {phase === 'streaming' && <span className="sk-cursor" />}
                  {phase === 'done' && (
                    <div style={{ display: 'flex', gap: 4, marginTop: 12, color: '#9ca3af' }}>
                      <button className="sk-icon-btn" onClick={handleCopyCode}><Copy size={16} /></button>
                      <button className="sk-icon-btn" onClick={() => showToastMessage('Kerangka saja - retry belum nyambung')}><ArrowCounterClockwise size={16} /></button>
                      <button className="sk-icon-btn" onClick={() => showToastMessage('Kerangka saja - like belum nyambung')}><ThumbsUp size={16} /></button>
                      <button className="sk-icon-btn" onClick={() => showToastMessage('Kerangka saja - dislike belum nyambung')}><ThumbsDown size={16} /></button>
                      <button className="sk-icon-btn" onClick={() => showToastMessage('Kerangka saja - speaker belum nyambung')}><SpeakerHigh size={16} /></button>
                      <button className="sk-icon-btn" onClick={() => showToastMessage('Kerangka saja - share belum nyambung')}><ShareNetwork size={16} /></button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
          <div className="sk-column sk-composer">
            <div className="sk-input-box">
              <textarea className="sk-input" rows={2} placeholder="Enter a message" value={inputValue} onChange={(e) => setInputValue(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() } }} />
              <div className="sk-composer-row">
                <button className={deepThink ? 'sk-pill sk-pill-active' : 'sk-pill'} onClick={() => setDeepThink(!deepThink)}><Atom size={16} /> DeepThink</button>
                <button className={searchEnabled ? 'sk-pill sk-pill-active' : 'sk-pill'} onClick={() => setSearchEnabled(!searchEnabled)}><Globe size={16} /> Search</button>
                <div style={{ marginLeft: 'auto', display: 'flex', gap: 4, alignItems: 'center' }}>
                  <button className="sk-round" onClick={() => showToastMessage('Kerangka saja - voice belum nyambung')}><Microphone size={20} /></button>
                  <button className="sk-round" onClick={() => showToastMessage('Kerangka saja - attach belum nyambung')}><Paperclip size={20} /></button>
                  <button className="sk-send" disabled={!canSend} onClick={handleSend}><ArrowUp size={20} weight="bold" /></button>
                </div>
              </div>
            </div>
            <p style={{ fontSize: 12, color: '#6b7280', textAlign: 'center', margin: '8px 0 0' }}>AI-generated, for reference only</p>
          </div>
        </main>
      </div>
      {showSearch && (<div className="sk-panel" onClick={() => setShowSearch(false)}><div className="sk-dialog" onClick={(e) => e.stopPropagation()}><h3 style={{ margin: '0 0 8px' }}>Search</h3><button className="sk-btn" onClick={() => setShowSearch(false)}>Tutup</button></div></div>)}
      {showSettings && (<div className="sk-panel" onClick={() => setShowSettings(false)}><div className="sk-dialog" onClick={(e) => e.stopPropagation()}><h3 style={{ margin: '0 0 8px' }}>Settings</h3><div style={{ display: 'flex', gap: 8 }}><button className="sk-btn" onClick={() => setTheme('light')}>Light</button><button className="sk-btn" onClick={() => setTheme('dark')}>Dark</button><button className="sk-btn" onClick={() => setShowSettings(false)}>Tutup</button></div></div></div>)}
      {toast && <div className="sk-toast">{toast}</div>}
    </>
  )
}

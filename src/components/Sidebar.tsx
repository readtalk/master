'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import {
  Brain,
  Chats,
  DotsThree,
  GearSix,
  List,
  PencilSimple,
  Trash,
} from '@phosphor-icons/react'

export type Session = { id: string; title: string }
export type SidebarProps = {
  mobile?: boolean
  sessions: Session[]
  activeId: string
  onSelect?: (id: string) => void
  onNewChat?: () => void
  onCollapse?: () => void
  onExpand?: () => void
  onOpenSettings?: () => void
  onCloseMobile?: () => void
  onDeleteSession?: (id: string) => void
  onRenameSession?: (id: string, title: string) => void
}

type AuthTestUser = { id: string; username?: string; yourname?: string; avatar?: string | null; props?: Record<string, any> }
type AuthTestState = {
  loading: boolean
  loggedIn: boolean
  hasSession: boolean
  code: string | null
  user: AuthTestUser | null
  lastChecked: string
  source: string
}

const TOKEN_KEY = 'sidebar_token'
const TOKEN_KEY_2 = 'token'
const COOKIE_KEY = 'readtalk_token'

function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null
  try {
    const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'))
    return m ? decodeURIComponent(m[1]) : null
  } catch { return null }
}
function setCookie(name: string, value: string) {
  if (typeof document === 'undefined') return
  try { document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=2592000; SameSite=Lax` } catch {}
}
function deleteCookie(name: string) {
  if (typeof document === 'undefined') return
  try { document.cookie = `${name}=; path=/; max-age=0` } catch {}
}

function readTokenSync(): { token: string | null; source: string } {
  if (typeof window === 'undefined') return { token: null, source: 'SSR' }
  try {
    const fromUrl = new URLSearchParams(window.location.search).get('token')
    if (fromUrl) return { token: fromUrl, source: 'URL ?token=' }
  } catch {}
  const fromCookie = getCookie(COOKIE_KEY) || getCookie(TOKEN_KEY) || getCookie(TOKEN_KEY_2)
  if (fromCookie) return { token: fromCookie, source: 'COOKIE' }
  try {
    const ls = localStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY_2)
    if (ls) return { token: ls, source: 'LOCALSTORAGE' }
    const ss = sessionStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY_2)
    if (ss) return { token: ss, source: 'SESSIONSTORAGE' }
  } catch {}
  return { token: null, source: 'EMPTY - all locations empty' }
}

function saveTokenEverywhere(token: string) {
  try {
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(TOKEN_KEY_2, token)
    sessionStorage.setItem(TOKEN_KEY, token)
    sessionStorage.setItem(TOKEN_KEY_2, token)
  } catch {}
  setCookie(COOKIE_KEY, token)
  setCookie(TOKEN_KEY, token)
  setCookie(TOKEN_KEY_2, token)
}

function parseUser(token: string | null): AuthTestUser | null {
  if (!token) return null
  try {
    const part = token.split('.')[1]
    if (!part) return null
    const b64 = part.replace(/-/g, '+').replace(/_/g, '/')
    const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4)
    const payload = JSON.parse(atob(padded))
    const p = payload.properties || payload || {}
    const id = p.id || payload.sub || payload.id || ''
    const username = p.username || p.email || ''
    const yourname = p.yourname || p.name || p.email || username || ''
    const avatar = p.avatar || p.avatar_url || null
    if (id || username || Object.keys(p).length > 0) {
      return { id: String(id), username, yourname, avatar, props: p }
    }
  } catch {}
  return null
}

function getInitialAuth(): AuthTestState {
  const { token, source } = readTokenSync()
  if (token && typeof window !== 'undefined') {
    try {
      if (new URLSearchParams(window.location.search).get('token')) {
        saveTokenEverywhere(token)
        window.history.replaceState({}, '', window.location.pathname)
      }
    } catch {}
  }
  const loggedIn = Boolean(token)
  return { loading: false, loggedIn, hasSession: loggedIn, code: token, user: parseUser(token), lastChecked: new Date().toLocaleTimeString(), source }
}

function SidebarStyles() {
  return (
    <style>{`
      .sk-shell { display: flex; height: 100%; background: #000; color: #fff; }
      .sk-rail { display: flex; flex-direction: column; align-items: center; flex-shrink: 0; width: 72px; height: 100%; padding: 12px 0; background: #000; border-right: 1px solid rgba(255,255,255,0.1); }
      .sk-icon-btn { display: flex; align-items: center; justify-content: center; width: 48px; height: 48px; border: none; border-radius: 14px; background: transparent; color: #fff; cursor: pointer; }
      .sk-icon-btn:hover { background: #1a1a1a; }
      .sk-icon-btn-active { background: #1a1a1a; }
      .sk-rail-spacer { flex: 1; }
      .sk-plus-btn { display: flex; align-items: center; justify-content: center; width: 48px; height: 48px; border: none; border-radius: 999px; cursor: pointer; color: #fff; background: radial-gradient(circle at 30% 25%, #BFE9FF 0%, #00C6FF 28%, #4248C7 62%, #15166F 100%); box-shadow: 0 8px 24px rgba(0,198,255,0.45), inset 0 1px 0 rgba(255,255,255,0.6), inset 0 -6px 12px rgba(21,22,111,0.6); }
      .sk-plus-btn:hover { filter: brightness(1.08); }
      .sk-rail-avatar { width: 40px; height: 40px; border-radius: 999px; background: #262626; color: #fff; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 16px; margin-top: 8px; overflow: hidden; flex-shrink: 0; border: none; cursor: pointer; padding: 0; }
      .sk-rail-avatar img { width: 100%; height: 100%; object-fit: cover; }
      .sk-rail-avatar-active { outline: 2px solid #fff; outline-offset: 2px; }
      .sk-panel { width: 260px; height: 100%; background: #000; border-right: 1px solid rgba(255,255,255,0.1); padding: 16px 12px; box-sizing: border-box; overflow-y: auto; }
      .sk-item { position: relative; display: flex; align-items: center; box-sizing: border-box; height: 40px; padding: 6px 6px 6px 10px; border-radius: 12px; font-size: 14px; line-height: 22px; color: #fff; cursor: pointer; }
      .sk-item-active { background-color: #1a1a1a; }
      .sk-item:hover { background-color: #1a1a1a; }
      .sk-item-title { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; line-height: 18px; }
      .sk-item-action { display: none; flex-shrink: 0; margin-left: 4px; }
      .sk-item:hover .sk-item-action, .sk-item-active .sk-item-action { display: flex; }
      .sk-small-btn { display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; border: none; border-radius: 8px; background: transparent; color: #fff; cursor: pointer; }
      .sk-small-btn:hover { background: #262626; }
      .sk-rename-input { box-sizing: border-box; width: 100%; height: 40px; padding: 0 10px; border-radius: 12px; border: 1px solid #fff; background: #1a1a1a; color: #fff; font: inherit; font-size: 14px; outline: none; }
      .sk-modal-mask { position: fixed; inset: 0; background: rgba(0,0,0,0.6); display: flex; align-items: center; justify-content: center; z-index: 900; }
      .sk-modal { background: #111; color: #fff; width: min(420px, 90vw); border-radius: 16px; padding: 18px; }
      .sk-btn { border: 1px solid rgba(255,255,255,0.2); background: #1a1a1a; color: #fff; border-radius: 999px; padding: 7px 12px; font-size: 13px; cursor: pointer; }
      .sk-btn-danger { background: #ec1313; color: #fff; border-color: #ec1313; }
      .sk-menu { position: relative; }
      .sk-menu-pop { position: absolute; right: 0; top: 32px; z-index: 50; min-width: 140px; background: #111; color: #fff; border: 1px solid rgba(255,255,255,0.1); border-radius: 12px; box-shadow: 0 8px 24px rgba(0,0,0,0.5); padding: 6px; display: flex; flex-direction: column; }
      .sk-menu-item { display: flex; align-items: center; gap: 8px; border: none; background: transparent; text-align: left; padding: 8px 10px; border-radius: 8px; cursor: pointer; font-size: 13px; color: #fff; }
      .sk-menu-item:hover { background: #1a1a1a; }
      .sk-menu-item-danger { color: #ff5555; }
      .sk-bottom { display: none; }
      .sk-sheet-mask { display: none; }
      .sk-sheet { display: none; }
      .sk-auth-test { border: 1px solid rgba(255,255,255,0.15); border-radius: 12px; padding: 12px; margin: 0 0 12px; background: #111; }
      .sk-auth-test-title { font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #888; margin-bottom: 10px; }
      .sk-auth-row { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; }
      .sk-auth-avatar { width: 36px; height: 36px; border-radius: 999px; background: #262626; color: #fff; display: flex; align-items: center; justify-content: center; font-weight: 700; overflow: hidden; flex-shrink: 0; }
      .sk-auth-avatar img { width: 100%; height: 100%; object-fit: cover; }
      .sk-auth-name { font-size: 14px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .sk-auth-username { font-size: 12px; color: #888; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .sk-auth-kv { display: flex; justify-content: space-between; gap: 8px; font-size: 12px; padding: 6px 0; border-top: 1px solid rgba(255,255,255,0.08); }
      .sk-auth-kv span:first-child { color: #888; }
      .sk-auth-kv span:last-child { text-align: right; word-break: break-all; }
      .sk-auth-ok { color: #4ade80; font-weight: 700; }
      .sk-auth-fail { color: #ff5555; font-weight: 700; }
      .sk-bottom-avatar { width: 40px; height: 40px; border-radius: 999px; background: #262626; color: #fff; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 14px; overflow: hidden; flex-shrink: 0; border: none; cursor: pointer; padding: 0; }
      .sk-bottom-avatar img { width: 100%; height: 100%; object-fit: cover; }
      .sk-bottom-avatar-active { outline: 2px solid #fff; outline-offset: 2px; }
      @media (max-width: 768px) {
        .sk-shell { display: block; height: auto; }
        .sk-rail { display: none; }
        .sk-panel { display: none; }
        .sk-item { height: 44px; padding: 11px 6px 11px 12px; border-radius: 16px; font-size: 16px; }
        .sk-rename-input { height: 44px; padding: 0 12px; font-size: 16px; }
        .sk-bottom { position: fixed; left: 0; right: 0; bottom: 0; z-index: 50; display: flex; align-items: center; justify-content: space-between; height: 64px; padding: 0 16px calc(env(safe-area-inset-bottom)); background: #000; border-top: 1px solid rgba(255,255,255,0.12); }
        .sk-bottom-btn { border: none; background: transparent; color: #888; display: flex; align-items: center; justify-content: center; width: 56px; height: 56px; border-radius: 14px; cursor: pointer; }
        .sk-bottom-btn-active { color: #fff; background: #1a1a1a; }
        .sk-bottom-plus { width: 52px; height: 52px; border-radius: 999px; color: #fff; display: flex; align-items: center; justify-content: center; border: none; cursor: pointer; background: radial-gradient(circle at 30% 25%, #BFE9FF 0%, #00C6FF 28%, #4248C7 62%, #15166F 100%); box-shadow: 0 8px 24px rgba(0,198,255,0.45), inset 0 1px 0 rgba(255,255,255,0.6), inset 0 -6px 12px rgba(21,22,111,0.6); }
        .sk-sheet-mask { display: block; position: fixed; inset: 0; z-index: 60; background: rgba(0,0,0,0.6); }
        .sk-sheet { display: block; position: fixed; left: 0; right: 0; bottom: 64px; z-index: 61; max-height: 60dvh; overflow-y: auto; background: #111; color: #fff; border-radius: 20px 20px 0 0; padding: 16px 12px calc(16px + env(safe-area-inset-bottom)); }
      }
      @media (hover: none) { .sk-item-action { display: flex; } }
    `}</style>
  )
}

export function SessionItem({ session, active, onSelect, onDelete, onRename }: { session: Session; active: boolean; onSelect?: () => void; onDelete?: () => void; onRename?: (title: string) => void }) {
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState(session.title)
  const [menuOpen, setMenuOpen] = useState(false)
  const displayTitle = title || 'Untitled chat'
  if (editing) {
    return (
      <input
        className="sk-rename-input"
        defaultValue={displayTitle}
        autoFocus
        onFocus={(e) => e.target.select()}
        onBlur={(e) => { const v = e.target.value.trim(); if (v) { setTitle(v); onRename?.(v) } setEditing(false) }}
        onKeyDown={(e) => { if (e.key === 'Enter') { const v = (e.target as HTMLInputElement).value.trim(); if (v) { setTitle(v); onRename?.(v) } setEditing(false) } if (e.key === 'Escape') setEditing(false) }}
      />
    )
  }
  return (
    <div className={active ? 'sk-item sk-item-active' : 'sk-item'} onClick={onSelect}>
      <div className="sk-item-title">{displayTitle}</div>
      <div className="sk-item-action" onClick={(e) => e.stopPropagation()}>
        <div className="sk-menu">
          <button className="sk-small-btn" aria-label="More" onClick={() => setMenuOpen(!menuOpen)}><DotsThree size={20} weight="bold" /></button>
          {menuOpen && (
            <div className="sk-menu-pop">
              <button className="sk-menu-item" onClick={() => { setMenuOpen(false); setEditing(true) }}><PencilSimple size={16} /> Rename</button>
              <button className="sk-menu-item sk-menu-item-danger" onClick={() => { setMenuOpen(false); onDelete?.() }}><Trash size={16} /> Delete</button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export function CollapsedSidebar({ onExpand, onNewChat }: { onExpand?: () => void; onNewChat?: () => void }) {
  return (
    <>
      <SidebarStyles />
      <div style={{ display: 'flex', gap: 8, padding: 12 }}>
        <button className="sk-icon-btn" title="Expand" onClick={onExpand}><List size={22} /></button>
        <button className="sk-plus-btn" title="New chat" onClick={onNewChat}><Brain size={22} weight="fill" /></button>
      </div>
    </>
  )
}

export function Sidebar({ sessions, activeId, onSelect, onNewChat, onOpenSettings, onCloseMobile, onDeleteSession, onRenameSession }: SidebarProps) {
  const router = useRouter()
  const pathname = usePathname()
  // FIX: showList cuma buat mobile sheet. Desktop panel selalu tampil.
  const [showSheet, setShowSheet] = useState(false)
  const [showAuthTest, setShowAuthTest] = useState(false)
  const [auth, setAuth] = useState<AuthTestState>(() => getInitialAuth())

  const refreshAuth = useCallback(() => {
    const { token, source } = readTokenSync()
    if (token && typeof window !== 'undefined') {
      try {
        if (new URLSearchParams(window.location.search).get('token')) {
          saveTokenEverywhere(token)
          window.history.replaceState({}, '', window.location.pathname)
        }
      } catch {}
    }
    const loggedIn = Boolean(token)
    setAuth({ loading: false, loggedIn, hasSession: loggedIn, code: token, user: parseUser(token), lastChecked: new Date().toLocaleTimeString(), source })
  }, [])

  useEffect(() => {
    refreshAuth()
    const onChanged = () => refreshAuth()
    window.addEventListener('session-changed', onChanged)
    window.addEventListener('storage', onChanged)
    return () => { window.removeEventListener('session-changed', onChanged); window.removeEventListener('storage', onChanged) }
  }, [refreshAuth])

  // FIX: Sidebar cuma KURIR token buat Ratu (koki SSE nanti).
  // Token disimpan di window biar Ratu bisa ambil pas mau SSE, tanpa ngatur list.
  useEffect(() => {
    if (typeof window !== 'undefined') {
      ;(window as any).readtalk_auth = { token: auth.code, user: auth.user, loggedIn: auth.loggedIn }
      window.dispatchEvent(new CustomEvent('readtalk-auth-changed', { detail: { token: auth.code, user: auth.user } }))
    }
  }, [auth])

  const handleLogout = () => {
    try { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(TOKEN_KEY_2); sessionStorage.removeItem(TOKEN_KEY); sessionStorage.removeItem(TOKEN_KEY_2) } catch {}
    deleteCookie(COOKIE_KEY); deleteCookie(TOKEN_KEY); deleteCookie(TOKEN_KEY_2)
    refreshAuth()
  }

  const closeSheet = () => { setShowSheet(false); setShowAuthTest(false) }
  const handleGoChat = () => { closeSheet(); router.push('/') }
  const handleOpenSettings = () => { closeSheet(); router.push('/settings') }
  // FIX: Avatar cuma buka Auth Test, gak ngilangin list. List Ratu tetep ada di bawahnya.
  const handleAvatar = () => { setShowAuthTest(true); setShowSheet(true); refreshAuth() }

  const avatarNode = auth.user?.avatar ? (
    <img src={auth.user.avatar} alt={auth.user.yourname || auth.user.username || 'User'} />
  ) : (
    <span>{auth.user?.yourname?.[0]?.toUpperCase() || auth.user?.username?.[0]?.toUpperCase() || '?'}</span>
  )

  const isSettings = pathname === '/settings' || pathname?.startsWith('/settings')
  const isChat = !isSettings

  const authTestContent = (
    <div className="sk-auth-test">
      <div className="sk-auth-test-title">Auth Test — Sidebar</div>
      {auth.loading ? (
        <div style={{ fontSize: 13, color: '#888' }}>Checking session...</div>
      ) : (
        <>
          <div className="sk-auth-row">
            <div className="sk-auth-avatar">{auth.user?.avatar ? <img src={auth.user.avatar} alt="" /> : (auth.user?.yourname?.[0]?.toUpperCase() || auth.user?.username?.[0]?.toUpperCase() || '?')}</div>
            <div style={{ minWidth: 0 }}>
              <div className="sk-auth-name">{auth.user?.yourname || auth.user?.username || (auth.loggedIn ? 'Logged in (token captured)' : 'Not logged in')}</div>
              <div className="sk-auth-username">{auth.user ? (auth.user.username?.includes('@') ? auth.user.username : `@${auth.user.username || '-'}`) : '—'}</div>
            </div>
          </div>
          <div className="sk-auth-kv"><span>Status</span><span className={auth.loggedIn ? 'sk-auth-ok' : 'sk-auth-fail'}>{auth.loggedIn ? 'LOGGED IN' : 'NOT LOGGED IN'}</span></div>
          <div className="sk-auth-kv"><span>Session</span><span className={auth.hasSession ? 'sk-auth-ok' : 'sk-auth-fail'}>{auth.hasSession ? 'ACTIVE' : 'EMPTY'}</span></div>
          <div className="sk-auth-kv"><span>Source</span><span>{auth.source}</span></div>
          <div className="sk-auth-kv"><span>Current URL</span><span style={{ fontSize: 10 }}>{typeof window !== 'undefined' ? window.location.href : '-'}</span></div>
          <div className="sk-auth-kv"><span>Token</span><span>{auth.code ? `${auth.code.slice(0, 8)}...${auth.code.slice(-4)}` : '-'}</span></div>
          <div className="sk-auth-kv"><span>Full Token</span><span style={{ fontSize: 10, wordBreak: 'break-all' }}>{auth.code || '-'}</span></div>
          <div className="sk-auth-kv"><span>ID</span><span>{auth.user?.id || '-'}</span></div>
          {auth.user?.props && Object.entries(auth.user.props).filter(([k]) => k !== 'id').map(([k, v]) => (
            <div key={k} className="sk-auth-kv"><span>{k}</span><span style={{ fontSize: 10, wordBreak: 'break-all' }}>{typeof v === 'object' ? JSON.stringify(v) : String(v ?? '-')}</span></div>
          ))}
          <div className="sk-auth-kv"><span>Last check</span><span>{auth.lastChecked}</span></div>
          <button className="sk-btn" style={{ width: '100%', marginTop: 8 }} onClick={refreshAuth}>Recheck</button>
          {auth.loggedIn && (<button className="sk-btn sk-btn-danger" style={{ width: '100%', marginTop: 8 }} onClick={handleLogout}>Logout / Clear Token</button>)}
        </>
      )}
    </div>
  )

  // FIX UTAMA: Sidebar = PELAYAN. Tampilin list Ratu apa adanya.
  // List gak boleh digate pake loggedIn. Ratu dummy tampil walau belum login.
  // Nanti Ratu dummy -> Ratu SSE, Sidebar gak usah diubah lagi.
  const listContent = (
    <>
      {showAuthTest && authTestContent}
      {sessions.length === 0 ? (
        <div style={{ fontSize: 13, color: '#888', padding: '12px 10px' }}>No chats yet — start a new chat.</div>
      ) : (
        sessions.map((s) => (
          <SessionItem
            key={s.id}
            session={s}
            active={s.id === activeId}
            onSelect={() => { onSelect?.(s.id); closeSheet() }}
            onDelete={() => onDeleteSession?.(s.id)}
            onRename={(title) => onRenameSession?.(s.id, title)}
          />
        ))
      )}
    </>
  )

  return (
    <>
      <SidebarStyles />
      <div className="sk-shell">
        <div className="sk-rail">
          <button className={isChat ? 'sk-icon-btn sk-icon-btn-active' : 'sk-icon-btn'} title="Chat" aria-label="Chat" onClick={handleGoChat}><Chats size={24} /></button>
          <button className="sk-plus-btn" title="New chat" aria-label="New chat" onClick={onNewChat}><Brain size={28} weight="fill" /></button>
          <div className="sk-rail-spacer" />
          <button className={isSettings ? 'sk-icon-btn sk-icon-btn-active' : 'sk-icon-btn'} title="Settings" aria-label="Settings" onClick={handleOpenSettings}><GearSix size={24} /></button>
          <button className={showAuthTest ? 'sk-rail-avatar sk-rail-avatar-active' : 'sk-rail-avatar'} title={auth.user?.yourname || auth.user?.username || 'Profile'} aria-label="Profile" onClick={handleAvatar}>{avatarNode}</button>
        </div>
        {/* FIX: Panel desktop SELALU tampil, bukan nunggu showList */}
        <div className="sk-panel">{listContent}</div>
        <div className="sk-bottom">
          <button className={isChat ? 'sk-bottom-btn sk-bottom-btn-active' : 'sk-bottom-btn'} aria-label="Chat" onClick={handleGoChat}><Chats size={26} /></button>
          <button className="sk-bottom-plus" aria-label="New chat" onClick={() => { onNewChat?.(); closeSheet() }}><Brain size={28} weight="fill" /></button>
          <button className={isSettings ? 'sk-bottom-btn sk-bottom-btn-active' : 'sk-bottom-btn'} aria-label="Settings" onClick={handleOpenSettings}><GearSix size={26} /></button>
          <button className={showAuthTest ? 'sk-bottom-avatar sk-bottom-avatar-active' : 'sk-bottom-avatar'} aria-label="Profile" onClick={handleAvatar}>{avatarNode}</button>
        </div>
        {showSheet && (<><div className="sk-sheet-mask" onClick={closeSheet} /><div className="sk-sheet">{listContent}</div></>)}
      </div>
    </>
  )
}

export function MobileSidebar({ open, sessions, activeId, onSelect, onNewChat, onOpenSettings, onCloseMobile, onDeleteSession, onRenameSession }: { open: boolean; sessions: Session[]; activeId: string; onSelect?: (id: string) => void; onNewChat?: () => void; onOpenSettings?: () => void; onCloseMobile?: () => void; onDeleteSession?: (id: string) => void; onRenameSession?: (id: string, title: string) => void }) {
  if (!open) return null
  return (<Sidebar sessions={sessions} activeId={activeId} onSelect={onSelect} onNewChat={onNewChat} onOpenSettings={onOpenSettings} onCloseMobile={onCloseMobile} onDeleteSession={onDeleteSession} onRenameSession={onRenameSession} />)
}

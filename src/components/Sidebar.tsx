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

// Mapping lama -> baru:
// .sk-shell -> flex h-full bg-ob-base-100 text-ob-base-300
// .sk-rail -> flex flex-col items-center w-[72px] h-full py-3 bg-ob-base-100 border-r border-ob-border
// .sk-panel -> w-[260px] h-full bg-ob-base-100 border-r border-ob-border p-4 overflow-y-auto
// .sk-item -> flex items-center h-10 px-2.5 rounded-xl text-sm text-ob-base-300 hover:bg-ob-base-300
// .sk-item-active -> bg-ob-base-300

export function SessionItem({ session, active, onSelect, onDelete, onRename }: { session: Session; active: boolean; onSelect?: () => void; onDelete?: () => void; onRename?: (title: string) => void }) {
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState(session.title)
  const [menuOpen, setMenuOpen] = useState(false)
  const displayTitle = title || 'Untitled chat'
  if (editing) {
    return (
      <input
        className="w-full h-10 px-2.5 rounded-xl border border-ob-border-active bg-ob-base-200 text-ob-base-300 text-sm outline-none"
        defaultValue={displayTitle}
        autoFocus
        onFocus={(e) => e.target.select()}
        onBlur={(e) => { const v = e.target.value.trim(); if (v) { setTitle(v); onRename?.(v) } setEditing(false) }}
        onKeyDown={(e) => { if (e.key === 'Enter') { const v = (e.target as HTMLInputElement).value.trim(); if (v) { setTitle(v); onRename?.(v) } setEditing(false) } if (e.key === 'Escape') setEditing(false) }}
      />
    )
  }
  return (
    <div className={`group relative flex items-center h-10 px-2.5 rounded-xl text-sm text-ob-base-300 cursor-pointer hover:bg-ob-base-300 ${active ? 'bg-ob-base-300' : ''}`} onClick={onSelect}>
      <div className="flex-1 min-w-0 overflow-hidden whitespace-nowrap text-ellipsis leading-[18px]">{displayTitle}</div>
      <div className="hidden group-hover:flex data-[active=true]:flex shrink-0 ml-1" data-active={active} onClick={(e) => e.stopPropagation()}>
        <div className="relative">
          <button className="btn btn-ghost add-size-sm square" aria-label="More" onClick={() => setMenuOpen(!menuOpen)}><DotsThree size={20} weight="bold" /></button>
          {menuOpen && (
            <div className="absolute right-0 top-8 z-50 min-w-[140px] bg-ob-base-100 text-ob-base-300 border border-ob-border rounded-xl shadow-lg p-1.5 flex flex-col">
              <button className="flex items-center gap-2 text-left px-2.5 py-2 rounded-lg text-[13px] hover:bg-ob-base-300" onClick={() => { setMenuOpen(false); setEditing(true) }}><PencilSimple size={16} /> Rename</button>
              <button className="flex items-center gap-2 text-left px-2.5 py-2 rounded-lg text-[13px] text-ob-destructive hover:bg-ob-base-300" onClick={() => { setMenuOpen(false); onDelete?.() }}><Trash size={16} /> Delete</button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export function CollapsedSidebar({ onExpand, onNewChat }: { onExpand?: () => void; onNewChat?: () => void }) {
  return (
    <div className="flex gap-2 p-3">
      <button className="btn btn-ghost add-size-base square" title="Expand" onClick={onExpand}><List size={22} /></button>
      <button className="flex items-center justify-center size-12 rounded-full cursor-pointer text-white bg-[radial-gradient(circle_at_30%_25%,#BFE9FF_0%,#00C6FF_28%,#4248C7_62%,#15166F_100%)] shadow-[0_8px_24px_rgba(0,198,255,0.45)]" title="New chat" onClick={onNewChat}><Brain size={22} weight="fill" /></button>
    </div>
  )
}

export function Sidebar({ sessions, activeId, onSelect, onNewChat, onOpenSettings, onCloseMobile, onDeleteSession, onRenameSession }: SidebarProps) {
  const router = useRouter()
  const pathname = usePathname()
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
  const handleAvatar = () => { setShowAuthTest(true); setShowSheet(true); refreshAuth() }

  const avatarNode = auth.user?.avatar ? (
    <img src={auth.user.avatar} alt={auth.user.yourname || auth.user.username || 'User'} className="w-full h-full object-cover" />
  ) : (
    <span>{auth.user?.yourname?.[0]?.toUpperCase() || auth.user?.username?.[0]?.toUpperCase() || '?'}</span>
  )

  const isSettings = pathname === '/settings' || pathname?.startsWith('/settings')
  const isChat = !isSettings

  const authTestContent = (
    <div className="border border-ob-border rounded-xl p-3 mb-3 bg-ob-base-200">
      <div className="text-xs tracking-wider uppercase text-ob-base-100 mb-2.5">Auth Test — Sidebar</div>
      {auth.loading ? (
        <div className="text-[13px] text-ob-base-100">Checking session...</div>
      ) : (
        <>
          <div className="flex items-center gap-2.5 mb-2.5">
            <div className="size-9 rounded-full bg-ob-base-400 text-ob-base-300 flex items-center justify-center font-bold overflow-hidden shrink-0">{auth.user?.avatar ? <img src={auth.user.avatar} alt="" className="w-full h-full object-cover" /> : (auth.user?.yourname?.[0]?.toUpperCase() || auth.user?.username?.[0]?.toUpperCase() || '?')}</div>
            <div className="min-w-0">
              <div className="text-sm font-semibold whitespace-nowrap overflow-hidden text-ellipsis text-ob-base-300">{auth.user?.yourname || auth.user?.username || (auth.loggedIn ? 'Logged in (token captured)' : 'Not logged in')}</div>
              <div className="text-xs text-ob-base-100 whitespace-nowrap overflow-hidden text-ellipsis">{auth.user ? (auth.user.username?.includes('@') ? auth.user.username : `@${auth.user.username || '-'}`) : '—'}</div>
            </div>
          </div>
          <div className="flex justify-between gap-2 text-xs py-1.5 border-t border-ob-border"><span className="text-ob-base-100">Status</span><span className={auth.loggedIn ? 'text-green-500 font-bold' : 'text-ob-destructive font-bold'}>{auth.loggedIn ? 'LOGGED IN' : 'NOT LOGGED IN'}</span></div>
          <div className="flex justify-between gap-2 text-xs py-1.5 border-t border-ob-border"><span className="text-ob-base-100">Session</span><span className={auth.hasSession ? 'text-green-500 font-bold' : 'text-ob-destructive font-bold'}>{auth.hasSession ? 'ACTIVE' : 'EMPTY'}</span></div>
          <div className="flex justify-between gap-2 text-xs py-1.5 border-t border-ob-border"><span className="text-ob-base-100">Source</span><span className="text-right break-all">{auth.source}</span></div>
          <div className="flex justify-between gap-2 text-xs py-1.5 border-t border-ob-border"><span className="text-ob-base-100">Token</span><span>{auth.code ? `${auth.code.slice(0, 8)}...${auth.code.slice(-4)}` : '-'}</span></div>
          <div className="flex justify-between gap-2 text-xs py-1.5 border-t border-ob-border"><span className="text-ob-base-100">ID</span><span>{auth.user?.id || '-'}</span></div>
          {auth.user?.props && Object.entries(auth.user.props).filter(([k]) => k !== 'id').map(([k, v]) => (
            <div key={k} className="flex justify-between gap-2 text-xs py-1.5 border-t border-ob-border"><span className="text-ob-base-100">{k}</span><span className="text-[10px] break-all text-right">{typeof v === 'object' ? JSON.stringify(v) : String(v ?? '-')}</span></div>
          ))}
          <div className="flex justify-between gap-2 text-xs py-1.5 border-t border-ob-border"><span className="text-ob-base-100">Last check</span><span>{auth.lastChecked}</span></div>
          <button className="btn btn-secondary add-size-base w-full mt-2" onClick={refreshAuth}>Recheck</button>
          {auth.loggedIn && (<button className="btn btn-destructive add-size-base w-full mt-2" onClick={handleLogout}>Logout / Clear Token</button>)}
        </>
      )}
    </div>
  )

  const listContent = (
    <>
      {showAuthTest && authTestContent}
      {sessions.length === 0 ? (
        <div className="text-[13px] text-ob-base-100 px-2.5 py-3">No chats yet — start a new chat.</div>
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
    <div className="flex h-full bg-ob-base-100 text-ob-base-300 max-md:block max-md:h-auto">
      {/* Rail - Desktop */}
      <div className="flex flex-col items-center shrink-0 w-[72px] h-full py-3 bg-ob-base-100 border-r border-ob-border max-md:hidden">
        <button className={`btn btn-ghost add-size-base square ${isChat ? 'bg-ob-base-300' : ''}`} title="Chat" aria-label="Chat" onClick={handleGoChat}><Chats size={24} /></button>
        <button className="flex items-center justify-center size-12 rounded-full cursor-pointer text-white bg-[radial-gradient(circle_at_30%_25%,#BFE9FF_0%,#00C6FF_28%,#4248C7_62%,#15166F_100%)] shadow-[0_8px_24px_rgba(0,198,255,0.45)]" title="New chat" aria-label="New chat" onClick={onNewChat}><Brain size={28} weight="fill" /></button>
        <div className="flex-1" />
        <button className={`btn btn-ghost add-size-base square ${isSettings ? 'bg-ob-base-300' : ''}`} title="Settings" aria-label="Settings" onClick={handleOpenSettings}><GearSix size={24} /></button>
        <button className={`size-10 rounded-full bg-ob-base-400 text-ob-base-300 flex items-center justify-center font-bold text-base mt-2 overflow-hidden shrink-0 cursor-pointer p-0 ${showAuthTest ? 'outline-2 outline-ob-base-1000 outline-offset-2' : ''}`} title={auth.user?.yourname || auth.user?.username || 'Profile'} aria-label="Profile" onClick={handleAvatar}>{avatarNode}</button>
      </div>

      {/* Panel - Desktop */}
      <div className="w-[260px] h-full bg-ob-base-100 border-r border-ob-border p-4 overflow-y-auto max-md:hidden">{listContent}</div>

      {/* Bottom - Mobile */}
      <div className="hidden max-md:flex fixed left-0 right-0 bottom-0 z-50 items-center justify-between h-16 px-4 pb-[env(safe-area-inset-bottom)] bg-ob-base-100 border-t border-ob-border">
        <button className={`btn btn-ghost add-size-base square ${isChat ? 'bg-ob-base-300' : ''}`} aria-label="Chat" onClick={handleGoChat}><Chats size={26} /></button>
        <button className="flex items-center justify-center size-[52px] rounded-full text-white bg-[radial-gradient(circle_at_30%_25%,#BFE9FF_0%,#00C6FF_28%,#4248C7_62%,#15166F_100%)] shadow-[0_8px_24px_rgba(0,198,255,0.45)]" aria-label="New chat" onClick={() => { onNewChat?.(); closeSheet() }}><Brain size={28} weight="fill" /></button>
        <button className={`btn btn-ghost add-size-base square ${isSettings ? 'bg-ob-base-300' : ''}`} aria-label="Settings" onClick={handleOpenSettings}><GearSix size={26} /></button>
        <button className="size-10 rounded-full bg-ob-base-400 flex items-center justify-center font-bold text-sm overflow-hidden shrink-0 cursor-pointer" aria-label="Profile" onClick={handleAvatar}>{avatarNode}</button>
      </div>

      {showSheet && (<><div className="hidden max-md:block fixed inset-0 z-[60] bg-black/60" onClick={closeSheet} /><div className="hidden max-md:block fixed left-0 right-0 bottom-16 z-[61] max-h-[60dvh] overflow-y-auto bg-ob-base-100 text-ob-base-300 rounded-t-[20px] p-4 pb-[calc(16px+env(safe-area-inset-bottom))]">{listContent}</div></>)}
    </div>
  )
}

export function MobileSidebar({ open, sessions, activeId, onSelect, onNewChat, onOpenSettings, onCloseMobile, onDeleteSession, onRenameSession }: { open: boolean; sessions: Session[]; activeId: string; onSelect?: (id: string) => void; onNewChat?: () => void; onOpenSettings?: () => void; onCloseMobile?: () => void; onDeleteSession?: (id: string) => void; onRenameSession?: (id: string, title: string) => void }) {
  if (!open) return null
  return (<Sidebar sessions={sessions} activeId={activeId} onSelect={onSelect} onNewChat={onNewChat} onOpenSettings={onOpenSettings} onCloseMobile={onCloseMobile} onDeleteSession={onDeleteSession} onRenameSession={onRenameSession} />)
}

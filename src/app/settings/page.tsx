'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Sidebar } from '@/components/Sidebar'
import type { Session } from '@/components/Sidebar'
import {
  ArrowLeft,
  ArrowsClockwise,
  SignOut,
  User,
} from '@phosphor-icons/react'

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

export default function SettingsPage() {
  const router = useRouter()
  const [auth, setAuth] = useState<AuthTestState>(() => getInitialAuth())
  const [sessions, setSessions] = useState<Session[]>([{ id: '1', title: 'New chat' }])
  const [activeId, setActiveId] = useState('1')
  const [collapsed, setCollapsed] = useState(false)

  const handleNewChat = () => {
    const id = String(Date.now())
    setSessions((s) => [{ id, title: 'New chat' }, ...s])
    setActiveId(id)
    router.push('/')
  }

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

  const handleLogout = () => {
    try { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(TOKEN_KEY_2); sessionStorage.removeItem(TOKEN_KEY); sessionStorage.removeItem(TOKEN_KEY_2) } catch {}
    deleteCookie(COOKIE_KEY); deleteCookie(TOKEN_KEY); deleteCookie(TOKEN_KEY_2)
    refreshAuth()
  }

  return (
    <div className="interactive flex w-full h-dvh bg-ob-base-100 text-ob-base-300 overflow-hidden">
      {!collapsed && (
        <Sidebar
          sessions={sessions}
          activeId={activeId}
          onSelect={(id) => { setActiveId(id); router.push('/') }}
          onNewChat={handleNewChat}
          onCollapse={() => setCollapsed(true)}
          onOpenSettings={() => router.push('/settings')}
        />
      )}

      <div className="flex-1 flex flex-col min-w-0 min-h-0 relative bg-ob-base-100 text-ob-base-300">
        <div className="flex flex-none items-center gap-3 px-4 py-3.5 pb-2.5 bg-ob-base-100 border-b border-ob-border z-10 max-md:px-3 max-md:py-3 max-md:pb-2 max-md:border-b-0">
          <button className="btn btn-ghost add-size-base square hidden max-md:flex shrink-0" aria-label="Back" onClick={() => router.back()}>
            <ArrowLeft size={22} weight="bold" />
          </button>
          <div className="flex-1 text-lg font-bold">Settings</div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 pb-5 w-full box-border max-md:pb-20">
          <div className="border border-ob-border rounded-xl p-3 bg-ob-base-200 w-full box-border">
            <div className="text-xs tracking-wider uppercase text-ob-base-100 mb-2.5">Auth Test — Settings Page</div>
            {auth.loading ? (
              <div className="text-[13px] text-ob-base-100">Checking session...</div>
            ) : (
              <>
                <div className="flex items-center gap-2.5 mb-2.5">
                  <div className="size-9 rounded-full bg-ob-base-400 text-ob-base-300 flex items-center justify-center font-bold overflow-hidden shrink-0">
                    {auth.user?.avatar ? <img src={auth.user.avatar} alt="" className="w-full h-full object-cover" /> : (
                      auth.user?.yourname?.[0]?.toUpperCase() || auth.user?.username?.[0]?.toUpperCase() || <User size={20} />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold whitespace-nowrap overflow-hidden text-ellipsis text-ob-base-300">{auth.user?.yourname || auth.user?.username || (auth.loggedIn ? 'Logged in (token captured)' : 'Not logged in')}</div>
                    <div className="text-xs text-ob-base-100 whitespace-nowrap overflow-hidden text-ellipsis">{auth.user ? `@${auth.user.username || '-'}` : '—'}</div>
                  </div>
                </div>
                <div className="flex justify-between gap-2 text-xs py-1.5 border-t border-ob-border"><span className="text-ob-base-100 shrink-0">Status</span><span className={auth.loggedIn ? 'text-green-500 font-bold' : 'text-ob-destructive font-bold'}>{auth.loggedIn ? 'LOGGED IN' : 'NOT LOGGED IN'}</span></div>
                <div className="flex justify-between gap-2 text-xs py-1.5 border-t border-ob-border"><span className="text-ob-base-100 shrink-0">Session</span><span className={auth.hasSession ? 'text-green-500 font-bold' : 'text-ob-destructive font-bold'}>{auth.hasSession ? 'ACTIVE' : 'EMPTY'}</span></div>
                <div className="flex justify-between gap-2 text-xs py-1.5 border-t border-ob-border"><span className="text-ob-base-100 shrink-0">Source</span><span className="text-right break-all">{auth.source}</span></div>
                <div className="flex justify-between gap-2 text-xs py-1.5 border-t border-ob-border"><span className="text-ob-base-100 shrink-0">Current URL</span><span className="text-[10px]">{typeof window !== 'undefined' ? window.location.href : '-'}</span></div>
                <div className="flex justify-between gap-2 text-xs py-1.5 border-t border-ob-border"><span className="text-ob-base-100 shrink-0">Token</span><span>{auth.code ? `${auth.code.slice(0, 8)}...${auth.code.slice(-4)}` : '-'}</span></div>
                <div className="flex justify-between gap-2 text-xs py-1.5 border-t border-ob-border"><span className="text-ob-base-100 shrink-0">Full Token</span><span className="text-[10px] break-all">{auth.code || '-'}</span></div>
                <div className="flex justify-between gap-2 text-xs py-1.5 border-t border-ob-border"><span className="text-ob-base-100 shrink-0">ID</span><span>{auth.user?.id || '-'}</span></div>
                {auth.user?.props && Object.entries(auth.user.props).filter(([k]) => k !== 'id').map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-2 text-xs py-1.5 border-t border-ob-border"><span className="text-ob-base-100 shrink-0">{k}</span><span className="text-[10px] break-all">{typeof v === 'object' ? JSON.stringify(v) : String(v ?? '-')}</span></div>
                ))}
                <div className="flex justify-between gap-2 text-xs py-1.5 border-t border-ob-border"><span className="text-ob-base-100 shrink-0">Last check</span><span>{auth.lastChecked}</span></div>
                <button className="btn btn-secondary add-size-base w-full mt-2" onClick={refreshAuth}><ArrowsClockwise size={16} /> Recheck</button>
                {auth.loggedIn && (<button className="btn btn-destructive add-size-base w-full mt-2" onClick={handleLogout}><SignOut size={16} /> Logout / Clear Token</button>)}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Sidebar, SessionItem } from '@/components/Sidebar'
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
    <>
      <style>{`
        .st-shell { display: flex; width: 100%; height: 100dvh; background: #000; color: #fff; overflow: hidden; }
        .st-page { flex: 1; display: flex; flex-direction: column; min-width: 0; min-height: 0; position: relative; background: #000; color: #fff; }
        .st-header { display: flex; flex: none; align-items: center; gap: 12px; padding: 14px 16px 10px; background: #000; border-bottom: 1px solid rgba(255,255,255,0.08); z-index: 10; }
        .st-back { display: none; width: 44px; height: 44px; border: none; border-radius: 12px; background: transparent; color: #fff; cursor: pointer; align-items: center; justify-content: center; flex-shrink: 0; }
        .st-back:hover { background: #1a1a1a; }
        .st-title { flex: 1; font-size: 18px; font-weight: 700; }
        .st-wrap { flex: 1; min-height: 0; overflow-y: auto; padding: 16px; padding-bottom: 20px; width: 100%; box-sizing: border-box; }
        .st-auth-test { border: 1px solid rgba(255,255,255,0.15); border-radius: 12px; padding: 12px; background: #111; width: 100%; box-sizing: border-box; }
        .st-auth-test-title { font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #888; margin-bottom: 10px; }
        .st-auth-row { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; }
        .st-auth-avatar { width: 36px; height: 36px; border-radius: 999px; background: #262626; color: #fff; display: flex; align-items: center; justify-content: center; font-weight: 700; overflow: hidden; flex-shrink: 0; }
        .st-auth-avatar img { width: 100%; height: 100%; object-fit: cover; }
        .st-auth-name { font-size: 14px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .st-auth-username { font-size: 12px; color: #888; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .st-auth-kv { display: flex; justify-content: space-between; gap: 8px; font-size: 12px; padding: 6px 0; border-top: 1px solid rgba(255,255,255,0.08); }
        .st-auth-kv span:first-child { color: #888; flex-shrink: 0; }
        .st-auth-kv span:last-child { text-align: right; word-break: break-all; }
        .st-auth-ok { color: #4ade80; font-weight: 700; }
        .st-auth-fail { color: #ff5555; font-weight: 700; }
        .st-btn { border: 1px solid rgba(255,255,255,0.2); background: #1a1a1a; color: #fff; border-radius: 999px; padding: 7px 12px; font-size: 13px; cursor: pointer; width: 100%; margin-top: 8px; display: flex; align-items: center; justify-content: center; gap: 8px; }
        .st-btn-danger { background: #ec1313; color: #fff; border-color: #ec1313; }
        @media (max-width: 768px) {
          .st-header { padding: 12px 12px 8px; border-bottom: none; }
          .st-back { display: flex; }
          .st-wrap { padding-bottom: 80px; }
        }
      `}</style>

      <div className="st-shell">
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

        <div className="st-page">
          <div className="st-header">
            <button className="st-back" aria-label="Back" onClick={() => router.back()}>
              <ArrowLeft size={22} weight="bold" />
            </button>
            <div className="st-title">Settings</div>
          </div>

          <div className="st-wrap">
            <div className="st-auth-test">
              <div className="st-auth-test-title">Auth Test — Settings Page</div>
              {auth.loading ? (
                <div style={{ fontSize: 13, color: '#888' }}>Checking session...</div>
              ) : (
                <>
                  <div className="st-auth-row">
                    <div className="st-auth-avatar">
                      {auth.user?.avatar ? <img src={auth.user.avatar} alt="" /> : (
                        auth.user?.yourname?.[0]?.toUpperCase() || auth.user?.username?.[0]?.toUpperCase() || <User size={20} />
                      )}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div className="st-auth-name">{auth.user?.yourname || auth.user?.username || (auth.loggedIn ? 'Logged in (token captured)' : 'Not logged in')}</div>
                      <div className="st-auth-username">{auth.user ? `@${auth.user.username || '-'}` : '—'}</div>
                    </div>
                  </div>
                  <div className="st-auth-kv"><span>Status</span><span className={auth.loggedIn ? 'st-auth-ok' : 'st-auth-fail'}>{auth.loggedIn ? 'LOGGED IN' : 'NOT LOGGED IN'}</span></div>
                  <div className="st-auth-kv"><span>Session</span><span className={auth.hasSession ? 'st-auth-ok' : 'st-auth-fail'}>{auth.hasSession ? 'ACTIVE' : 'EMPTY'}</span></div>
                  <div className="st-auth-kv"><span>Source</span><span>{auth.source}</span></div>
                  <div className="st-auth-kv"><span>Current URL</span><span style={{ fontSize: 10 }}>{typeof window !== 'undefined' ? window.location.href : '-'}</span></div>
                  <div className="st-auth-kv"><span>Token</span><span>{auth.code ? `${auth.code.slice(0, 8)}...${auth.code.slice(-4)}` : '-'}</span></div>
                  <div className="st-auth-kv"><span>Full Token</span><span style={{ fontSize: 10, wordBreak: 'break-all' }}>{auth.code || '-'}</span></div>
                  <div className="st-auth-kv"><span>ID</span><span>{auth.user?.id || '-'}</span></div>
                  {auth.user?.props && Object.entries(auth.user.props).filter(([k]) => k !== 'id').map(([k, v]) => (
                    <div key={k} className="st-auth-kv"><span>{k}</span><span style={{ fontSize: 10, wordBreak: 'break-all' }}>{typeof v === 'object' ? JSON.stringify(v) : String(v ?? '-')}</span></div>
                  ))}
                  <div className="st-auth-kv"><span>Last check</span><span>{auth.lastChecked}</span></div>
                  <button className="st-btn" onClick={refreshAuth}><ArrowsClockwise size={16} /> Recheck</button>
                  {auth.loggedIn && (<button className="st-btn st-btn-danger" onClick={handleLogout}><SignOut size={16} /> Logout / Clear Token</button>)}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

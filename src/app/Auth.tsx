//
'use client'

import { Suspense, useEffect, useState } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import { REGIONS } from '@/context/Regional'

const AUTH_URL = 'https://auth.readtalk.web.id'

export type UserProfile = {
  username: string | null
  yourname: string | null
  date_of_birth: string | null
  avatar: string | null
  header: string | null
  headline: string | null
  about: string | null
  socials: string | null
  location: string | null
}

function AuthInner() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null)
  const [isVisible, setIsVisible] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [isProfileLoading, setIsProfileLoading] = useState(false)
  const [formUsername, setFormUsername] = useState('')
  const [formYourname, setFormYourname] = useState('')
  const [formDob, setFormDob] = useState('')
  const [formLocation, setFormLocation] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [isStandalone, setIsStandalone] = useState<boolean | null>(null)
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null)

  useEffect(() => {
    if (pathname.startsWith('/@') || pathname.startsWith('/u/') || pathname === '/callback') {
      setIsVisible(false)
      return
    }
    const checkStandalone = window.matchMedia('(display-mode: standalone)').matches || (window.navigator as unknown as { standalone?: boolean }).standalone === true
    setIsStandalone(checkStandalone)
    const tokenInUrl = searchParams.get('token')
    if (tokenInUrl) {
      localStorage.setItem('session', tokenInUrl)
      const url = new URL(window.location.href)
      url.searchParams.delete('token')
      window.history.replaceState({}, '', url.toString())
    }
    const session = localStorage.getItem('session')
    if (tokenInUrl || session) {
      setIsLoggedIn(true)
      setIsVisible(true)
      return
    }
    setIsLoggedIn(false)
    setIsVisible(true)
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e)
    }
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
  }, [pathname, searchParams])

  useEffect(() => {
    if (!isLoggedIn) return
    const session = localStorage.getItem('session')
    if (!session) return
    setIsProfileLoading(true)
    fetch(`${AUTH_URL}/settings`, {
      headers: { Authorization: `Bearer ${session}` },
    })
      .then(async (res) => {
        if (res.status === 401) {
          localStorage.removeItem('session')
          setIsLoggedIn(false)
          return null
        }
        return (await res.json()) as { success: boolean; user?: UserProfile }
      })
      .then((data) => {
        if (data?.success && data.user) {
          setProfile(data.user)
          setFormUsername(data.user.username || '')
          setFormYourname(data.user.yourname || '')
          setFormDob(data.user.date_of_birth || '')
          setFormLocation(data.user.location || '')
        }
      })
      .catch(() => {})
      .finally(() => setIsProfileLoading(false))
  }, [isLoggedIn])

  const handleInstallClick = async () => {
    if (!deferredPrompt) return
    deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    if (outcome === 'accepted') {
      setDeferredPrompt(null)
    }
  }

  const handleLoginClick = () => {
    setIsLoading(true)
    setTimeout(() => {
      window.location.href = '/api/auth/login'
    }, 800)
  }

  const handleSaveProfile = async () => {
    if (!formUsername.trim() || !formYourname.trim() || !formDob || !formLocation.trim()) return
    const session = localStorage.getItem('session')
    if (!session) return
    setIsSaving(true)
    try {
      const res = await fetch(`${AUTH_URL}/settings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session}`,
        },
        body: JSON.stringify({
          username: formUsername,
          yourname: formYourname,
          date_of_birth: formDob,
          avatar: profile?.avatar || null,
          header: profile?.header || null,
          headline: profile?.headline || null,
          about: profile?.about || null,
          socials: profile?.socials || null,
          location: formLocation,
        }),
      })
      if (res.ok) window.location.reload()
      else alert('Failed to save profile.')
    } catch (e) {
      console.error(e)
      alert('Error saving profile.')
    } finally {
      setIsSaving(false)
    }
  }

  if (!isVisible || isLoggedIn === null || isStandalone === null) return null

  // Loading state - pake animate-refresh dari global.css
  if (isLoading || (isLoggedIn && isProfileLoading)) {
    return (
      <div className="fixed inset-0 z-[900] flex items-center justify-center bg-ob-base-100 text-ob-base-300">
        <svg className="animate-refresh" width="40" height="40" viewBox="0 0 24 24" fill="none">
          <circle opacity="0.25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path opacity="0.75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
      </div>
    )
  }

  if (isLoggedIn) {
    if (profile && (!profile.username || !profile.yourname || !profile.date_of_birth || !profile.location)) {
      return (
        <div className="fixed inset-0 bg-ob-base-100 flex items-center justify-center z-[900]">
          <div className="bg-ob-base-100 text-ob-base-300 w-full max-w-[400px] p-[18px] box-border">
            <h3 className="m-0 mb-2 text-xl leading-[26px] font-bold text-center">Complete Your Profile</h3>
            <p className="text-xs leading-[18px] text-ob-base-100 m-0 mb-4 text-center">Please fill in your details to continue.</p>

            <div className="mb-3">
              <label className="block text-xs font-medium text-ob-base-100 mb-1">Username</label>
              <input type="text" value={formUsername} onChange={(e) => setFormUsername(e.target.value)} placeholder="e.g. johndoe" className="add-focus add-size-base w-full rounded-xl border border-ob-border bg-ob-base-200 text-ob-base-300 text-base outline-none px-3" />
            </div>
            <div className="mb-3">
              <label className="block text-xs font-medium text-ob-base-100 mb-1">Your Name</label>
              <input type="text" value={formYourname} onChange={(e) => setFormYourname(e.target.value)} placeholder="e.g. John Doe" className="add-focus add-size-base w-full rounded-xl border border-ob-border bg-ob-base-200 text-ob-base-300 text-base outline-none px-3" />
            </div>
            <div className="mb-3">
              <label className="block text-xs font-medium text-ob-base-100 mb-1">Date of Birth</label>
              <input type="date" value={formDob} onChange={(e) => setFormDob(e.target.value)} className="add-focus add-size-base w-full rounded-xl border border-ob-border bg-ob-base-200 text-ob-base-300 text-base outline-none px-3" />
            </div>
            <div className="mb-3">
              <label className="block text-xs font-medium text-ob-base-100 mb-1">Location</label>
              <select value={formLocation} onChange={(e) => setFormLocation(e.target.value)} className="add-focus add-size-base w-full rounded-xl border border-ob-border bg-ob-base-200 text-ob-base-300 text-base outline-none px-3 appearance-none">
                <option value="">Select Location</option>
                {REGIONS.map((r) => (
                  <option key={r.code} value={r.code}>{r.nativeName} - {r.label}</option>
                ))}
              </select>
            </div>
            <button onClick={handleSaveProfile} disabled={isSaving || !formUsername.trim() || !formYourname.trim() || !formDob || !formLocation.trim()} className="btn btn-primary add-size-base w-full mt-1">
              {isSaving ? 'Saving...' : 'Continue'}
            </button>
          </div>
        </div>
      )
    }
    return null
  }

  if (!isStandalone) {
    return (
      <div className="fixed inset-0 bg-ob-base-100 flex items-center justify-center z-[900]">
        <div className="bg-ob-base-100 text-ob-base-300 w-full max-w-[400px] p-[18px] box-border text-center">
          <button onClick={handleInstallClick} disabled={!deferredPrompt} className="btn btn-primary add-size-base w-full">
            INSTALL
          </button>
          <p className="text-xs leading-[18px] text-ob-base-100 m-0 mt-2 text-center">Progressive Web App</p>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-ob-base-100 flex items-center justify-center z-[900]">
      <div className="bg-ob-base-100 text-ob-base-300 w-full max-w-[400px] p-[18px] box-border text-center">
        <h3 className="m-0 mb-2 text-xl leading-[26px] font-bold text-center">Welcome to READTalk</h3>
        <p className="text-xs leading-[18px] text-ob-base-100 m-0 mb-4 text-center">
          By continuing, you agree to our <a href="https://readtalk.web.id/" target="_blank" rel="noopener noreferrer" className="text-ob-base-300 underline">Terms &amp; Conditions</a>
        </p>
        <button onClick={handleLoginClick} disabled={isLoading} className="btn btn-primary add-size-base w-full">
          Agree and continue
        </button>
      </div>
    </div>
  )
}

export default function Auth() {
  return (
    <Suspense fallback={null}>
      <AuthInner />
    </Suspense>
  )
}

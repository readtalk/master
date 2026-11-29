'use client'

import { useState } from 'react'
import { Sidebar, SessionItem } from '@/components/Sidebar'
import type { Session } from '@/components/Sidebar'
import { DotsThree, Brain } from '@phosphor-icons/react'

export default function Home() {
  const [sessions, setSessions] = useState<Session[]>([
    { id: '1', title: 'Chat baru' },
  ])
  const [activeId, setActiveId] = useState('1')
  const [collapsed, setCollapsed] = useState(false)
  const [showSettings, setShowSettings] = useState(false)

  const handleNewChat = () => {
    const id = String(Date.now())
    setSessions((s) => [{ id, title: 'Chat baru' }, ...s])
    setActiveId(id)
  }

  return (
    <>
      <style>{`
        /* TULANG LUAR - JANGAN DIUBAH, INI TULANG SIDEBAR */
        .pg-shell { display: flex; width: 100%; height: 100dvh; background: #000; color: #fff; overflow: hidden; }

        /* TULANG DALAM - MENIRU CONTOH */
        .pg-main { flex: 1; display: flex; flex-direction: column; min-width: 0; min-height: 0; position: relative; }

        /* HEADER - SEKARANG MUNCUL DI SEMUA UKURAN, BUKAN CUMA HP */
        .pg-topbar { display: flex; flex: none; align-items: center; justify-content: space-between; padding: 14px 16px 10px; background: #000; z-index: 10; border-bottom: 1px solid rgba(255,255,255,0.08); }
        .pg-dotthree { display: flex; align-items: center; justify-content: center; width: 44px; height: 44px; border: none; border-radius: 12px; background: transparent; color: #fff; cursor: pointer; }

        /* INI DOANG YANG KE-SCROLL, SAMA KAYAK CONTOH */
        .pg-list { flex: 1; min-height: 0; overflow-y: auto; padding: 16px 12px; padding-bottom: 20px; }
        .pg-section { padding: 2px 10px 8px; font-size: 12px; color: #888; }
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
          /* REM BUAT BOTTOMNAV, SAMA KAYAK pb-20 DI CONTOH */
          .pg-list { padding-bottom: 80px; }
        }
      `}</style>

      <div className="pg-shell">
        {!collapsed && (
          <Sidebar
            sessions={sessions}
            activeId={activeId}
            onSelect={setActiveId}
            onNewChat={handleNewChat}
            onCollapse={() => setCollapsed(true)}
            onOpenSettings={() => setShowSettings(true)}
          />
        )}

        <div className="pg-main">
          <div className="pg-topbar">
            <div style={{ fontSize: 18, fontWeight: 700 }}>READTalk</div>
            <button className="pg-dotthree" aria-label="Settings" onClick={() => setShowSettings(true)}>
              <DotsThree size={28} weight="bold" />
            </button>
          </div>

          <div className="pg-list">
            <div className="pg-section">Today</div>
            {sessions.map((s) => (
              <SessionItem
                key={s.id}
                session={s}
                active={s.id === activeId}
                onSelect={() => setActiveId(s.id)}
                onDelete={() => setSessions((prev) => prev.filter((x) => x.id !== s.id))}
              />
            ))}
          </div>

          <button className="pg-fab" aria-label="Anna Laura AI" onClick={handleNewChat}>
            <Brain size={28} weight="fill" />
          </button>

          {showSettings && (
            <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }} onClick={() => setShowSettings(false)}>
              <div style={{ background: '#111', borderRadius: 16, padding: 18, width: 'min(420px, 90vw)' }} onClick={(e) => e.stopPropagation()}>
                <h3 style={{ margin: '0 0 8px' }}>Settings</h3>
                <p style={{ fontSize: 14, color: '#888', margin: 0 }}>Placeholder - nanti nyambung ke Auth.tsx + Anna Laura AI.</p>
                <button onClick={() => setShowSettings(false)} style={{ marginTop: 16, background: '#1a1a1a', color: '#fff', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 999, padding: '7px 12px', cursor: 'pointer' }}>Tutup</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  )
}

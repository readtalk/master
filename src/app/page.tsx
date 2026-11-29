'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Sidebar } from '@/components/Sidebar'
import type { Session } from '@/components/Sidebar'
import { DotsThree, Brain, GearSix } from '@phosphor-icons/react'

export default function Home() {
  const router = useRouter()
  // RATU: Ini dapurnya Ratu. Sekarang dummy, nanti diganti SSE.
  // Sidebar cuma pelayan, dia cuma nampilin ini, gak nyimpen sendiri.
  const [sessions, setSessions] = useState<Session[]>([])
  const [activeId, setActiveId] = useState('')
  const [collapsed, setCollapsed] = useState(false)
  const [showDotMenu, setShowDotMenu] = useState(false)

  const handleNewChat = () => {
    const id = String(Date.now())
    setSessions((s) => [{ id, title: 'Chat baru' }, ...s])
    setActiveId(id)
    router.push(`/chat/ai?id=${id}&from=muda&new=1`)
  }

  const handleSelect = (id: string) => {
    setActiveId(id)
    router.push(`/chat/ai?id=${id}&from=muda`)
  }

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

  const activeSession = sessions.find((s) => s.id === activeId)

  return (
    <>
      <style>{`
        .pg-shell { display: flex; width: 100%; height: 100dvh; background: #000; color: #fff; overflow: hidden; }
        .pg-main { flex: 1; display: flex; flex-direction: column; min-width: 0; min-height: 0; position: relative; }
        .pg-topbar { display: flex; flex: none; align-items: center; justify-content: space-between; padding: 14px 16px 10px; background: #000; z-index: 10; border-bottom: 1px solid rgba(255,255,255,0.08); }
        .pg-dotthree { display: flex; align-items: center; justify-content: center; width: 44px; height: 44px; border: none; border-radius: 12px; background: transparent; color: #fff; cursor: pointer; }
        .pg-dotthree:hover { background: #1a1a1a; }
        .pg-dot-wrap { position: relative; }
        .pg-dot-menu { position: absolute; right: 0; top: 52px; z-index: 100; min-width: 180px; background: #111; border: 1px solid rgba(255,255,255,0.1); border-radius: 12px; box-shadow: 0 8px 24px rgba(0,0,0,0.5); padding: 6px; display: flex; flex-direction: column; }
        .pg-dot-item { display: flex; align-items: center; gap: 8px; border: none; background: transparent; text-align: left; padding: 10px 12px; border-radius: 8px; cursor: pointer; font-size: 14px; color: #fff; }
        .pg-dot-item:hover { background: #1a1a1a; }
        .pg-dot-mask { position: fixed; inset: 0; z-index: 99; background: transparent; }
        .pg-chat { flex: 1; min-height: 0; overflow-y: auto; padding: 24px 20px; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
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
        }
      `}</style>

      <div className="pg-shell">
        {!collapsed && (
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
        )}

        <div className="pg-main">
          <div className="pg-topbar">
            <div style={{ fontSize: 18, fontWeight: 700 }}>READTalk</div>
            <div className="pg-dot-wrap">
              <button className="pg-dotthree" aria-label="More" onClick={() => setShowDotMenu((v) => !v)}>
                <DotsThree size={28} weight="bold" />
              </button>
              {showDotMenu && (
                <>
                  <div className="pg-dot-mask" onClick={() => setShowDotMenu(false)} />
                  <div className="pg-dot-menu">
                    <button className="pg-dot-item" onClick={goSettings}>
                      <GearSix size={18} /> Settings
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* FIX: pg-main BUKAN list kedua. Ini tempat Ratu masak SSE nanti. */}
          {/* Sekarang placeholder dulu, nanti ganti jadi <ChatroomAI /> SSE */}
          <div className="pg-chat">
            {activeSession ? (
              <>
                <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>{activeSession.title}</div>
                <div style={{ fontSize: 14, color: '#888', maxWidth: 420, lineHeight: 1.6 }}>
                  Chatroom ini siap. Ratu (koki SSE) nanti masak di sini.
                  Sidebar cuma pelayan, dia udah nampilin list di kiri.
                </div>
              </>
            ) : (
              <>
                <div style={{ fontSize: 22, fontWeight: 700, marginBottom: 8 }}>Mulai chat baru</div>
                <div style={{ fontSize: 14, color: '#888', maxWidth: 420, lineHeight: 1.6 }}>
                  Pencet tombol + di Sidebar. List-nya muncul di kiri, chat-nya masak di sini.
                </div>
              </>
            )}
          </div>

          <button className="pg-fab" aria-label="Anna Laura AI" onClick={handleNewChat}>
            <Brain size={28} weight="fill" />
          </button>
        </div>
      </div>
    </>
  )
}

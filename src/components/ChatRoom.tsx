'use client'

import { useState, useRef, useEffect } from 'react'
import {
  ArrowCounterClockwise, ArrowUp, Atom, Copy, Globe, Microphone, Paperclip, ShareNetwork, SpeakerHigh, ThumbsDown, ThumbsUp,
} from '@phosphor-icons/react'
import { Markdown } from '@/components/CodeHighlight'
import type { Phase } from '@/components/lib/chat-types'

type Message = { role: string; content: string }

export default function ChatRoom({ sessionId }: { sessionId: string }) {
  const [messages, setMessages] = useState<Message[]>([])
  const [inputValue, setInputValue] = useState('')
  const [phase, setPhase] = useState<Phase>('thinking')
  const [streamingText, setStreamingText] = useState('')
  const [deepThink, setDeepThink] = useState(false)
  const [searchEnabled, setSearchEnabled] = useState(false)
  const [toast, setToast] = useState('')
  const [copied, setCopied] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  // Reset pas sessionId berubah
  useEffect(() => {
    setMessages([])
    setStreamingText('')
    setPhase('thinking')
  }, [sessionId])

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight
  }, [messages, streamingText])

  const showToastMessage = (m: string) => { setToast(m); window.setTimeout(() => setToast(''), 2200) }

  const handleSend = async () => {
    if (!inputValue.trim()) return
    const text = inputValue.trim()
    setInputValue('')
    const history = [...messages, { role: 'user', content: text }]
    setMessages(history)
    setPhase('thinking')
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
      setPhase('streaming')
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

  const phaseLabel = phase === 'thinking' ? 'Thinking...' : phase === 'streaming' ? 'Writing...' : 'Done'
  const canSend = inputValue.trim().length > 0
  const hasMessages = messages.length > 0 || streamingText.length > 0

  return (
    <>
      <div className="sk-content" ref={scrollRef}>
        {!hasMessages ? (
          <div className="sk-column sk-wrap sk-wrap-welcome">
            <div className="sk-welcome"><h1 style={{ fontSize: 28, margin: 0, fontWeight: 600 }}>How can I help you?</h1></div>
          </div>
        ) : (
          <div className="sk-column sk-wrap sk-wrap-chat">
            {messages.map((m, i) => m.role === 'user' ? (
              <div key={i} className="sk-bubble-user">{m.content}</div>
            ) : (
              <div key={i} className="sk-ai">
                <div style={{ display: 'flex', justifyContent: 'flex-start' }}><div className="sk-avatar">Anna Laura AI</div></div>
                <Markdown text={m.content} />
              </div>
            ))}
            {streamingText && (
              <div className="sk-ai">
                <div style={{ display: 'flex', justifyContent: 'flex-start' }}><div className="sk-avatar">AL</div></div>
                <div className="sk-status">{phase !== 'done' && <span className="sk-dot" />}<span>{phaseLabel}</span>{deepThink && <span>• LauraThink on</span>}{searchEnabled && <span>• Search on</span>}</div>
                <Markdown text={streamingText} />
                {phase === 'streaming' && <span className="sk-cursor" />}
              </div>
            )}
            {phase === 'thinking' && !streamingText && (
              <div className="sk-ai"><div className="sk-status"><span className="sk-dot" /><span>Thinking...</span></div></div>
            )}
            {phase === 'done' && !streamingText && messages.length > 0 && (
              <div style={{ display: 'flex', gap: 4, marginTop: 12, color: '#9ca3af' }}>
                <button className="sk-icon-btn" onClick={handleCopyCode}><Copy size={16} /></button>
                <button className="sk-icon-btn" onClick={() => showToastMessage('Retry not connected yet')}><ArrowCounterClockwise size={16} /></button>
                <button className="sk-icon-btn" onClick={() => showToastMessage('Like not connected yet')}><ThumbsUp size={16} /></button>
                <button className="sk-icon-btn" onClick={() => showToastMessage('Dislike not connected yet')}><ThumbsDown size={16} /></button>
                <button className="sk-icon-btn" onClick={() => showToastMessage('Speaker not connected yet')}><SpeakerHigh size={16} /></button>
                <button className="sk-icon-btn" onClick={() => showToastMessage('Share not connected yet')}><ShareNetwork size={16} /></button>
              </div>
            )}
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
              <button className="sk-round" onClick={() => showToastMessage('Voice not connected yet')}><Microphone size={20} /></button>
              <button className="sk-round" onClick={() => showToastMessage('Attach not connected yet')}><Paperclip size={20} /></button>
              <button className="sk-send" disabled={!canSend} onClick={handleSend}><ArrowUp size={20} weight="bold" /></button>
            </div>
          </div>
        </div>
        <p style={{ fontSize: 12, color: '#6b7280', textAlign: 'center', margin: '8px 0 0' }}>AI-generated, for reference only</p>
      </div>
      {toast && <div className="sk-toast">{toast}</div>}
    </>
  )
}

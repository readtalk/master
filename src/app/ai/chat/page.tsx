'use client'

import { Suspense, useState, useRef, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { ArrowUp, Atom, Globe, Microphone, Paperclip } from '@phosphor-icons/react'

type Message = { role: string; content: string }

function AIChatPageInner() {
  const searchParams = useSearchParams()
  const sessionId = searchParams.get('session') || 'default'
  
  const [messages, setMessages] = useState<Message[]>([])
  const [inputValue, setInputValue] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [streamingText, setStreamingText] = useState('')
  const [deepThink, setDeepThink] = useState(false)
  const [searchEnabled, setSearchEnabled] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setMessages([])
    setStreamingText('')
  }, [sessionId])

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight
  }, [messages, streamingText])

  const handleSend = async () => {
    if (!inputValue.trim() || isStreaming) return
    const text = inputValue.trim()
    setInputValue('')
    const history = [...messages, { role: 'user', content: text }]
    setMessages(history)
    setIsStreaming(true)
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
          } catch {}
        }
      }
      setMessages([...history, { role: 'assistant', content: full }])
      setStreamingText('')
    } catch (e) {
      setMessages([...history, { role: 'assistant', content: 'Maaf, gagal terhubung ke AI.' }])
    } finally {
      setIsStreaming(false)
    }
  }

  const canSend = inputValue.trim().length > 0 && !isStreaming
  const hasMessages = messages.length > 0 || streamingText.length > 0

  return (
    <div className="interactive flex flex-col w-full h-dvh bg-ob-base-100 text-ob-base-300">
      <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto px-5 py-6 flex flex-col gap-4">
        {!hasMessages ? (
          <div className="flex-1 flex items-center justify-center text-center">
            <h1 className="text-2xl font-bold m-0">Ada yang bisa saya bantu?</h1>
          </div>
        ) : (
          <>
            {messages.map((m, i) => (
              m.role === 'user' ? (
                <div key={i} className="self-end bg-ob-base-300 text-ob-base-300 px-4 py-3 rounded-2xl rounded-br-[4px] max-w-[85%] text-sm leading-[1.5]">{m.content}</div>
              ) : (
                <div key={i} className="self-start bg-transparent text-ob-base-300 max-w-[85%] text-sm leading-[1.6]">
                  <div className="text-xs font-bold text-ob-base-100 mb-1">Anna Laura AI</div>
                  <div>{m.content}</div>
                </div>
              )
            ))}
            {streamingText && (
              <div className="self-start bg-transparent text-ob-base-300 max-w-[85%] text-sm leading-[1.6]">
                <div className="text-xs font-bold text-ob-base-100 mb-1">Anna Laura AI</div>
                <div>{streamingText}<span className="opacity-50">▍</span></div>
              </div>
            )}
            {isStreaming && !streamingText && (
              <div className="self-start bg-transparent text-ob-base-300 max-w-[85%] text-sm leading-[1.6]"><div className="text-xs font-bold text-ob-base-100 mb-1">Anna Laura AI</div><div className="text-ob-base-100">Berpikir...</div></div>
            )}
          </>
        )}
      </div>

      <div className="flex-none px-5 py-4 bg-ob-base-100 border-t border-ob-border">
        <div className="bg-ob-base-200 border border-ob-border rounded-2xl p-3 flex flex-col gap-2">
          <textarea
            className="w-full bg-transparent border-0 outline-none text-ob-base-300 text-sm resize-none placeholder:text-ob-base-100"
            rows={2}
            placeholder="Enter a message"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() } }}
          />
          <div className="flex items-center gap-2">
            <button className={deepThink ? 'btn btn-primary add-size-sm' : 'btn btn-secondary add-size-sm'} onClick={() => setDeepThink(!deepThink)}>
              <Atom size={14} /> DeepThink
            </button>
            <button className={searchEnabled ? 'btn btn-primary add-size-sm' : 'btn btn-secondary add-size-sm'} onClick={() => setSearchEnabled(!searchEnabled)}>
              <Globe size={14} /> Search
            </button>
            <div className="ml-auto flex gap-1">
              <button className="btn btn-ghost add-size-sm square"><Microphone size={16} /></button>
              <button className="btn btn-ghost add-size-sm square"><Paperclip size={16} /></button>
              <button className="btn btn-primary add-size-sm square rounded-full disabled:opacity-50 disabled:cursor-not-allowed" disabled={!canSend} onClick={handleSend}>
                <ArrowUp size={18} weight="bold" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function AIChatPage() {
  return (
    <Suspense fallback={<div className="flex w-full h-dvh items-center justify-center bg-ob-base-100 text-ob-base-300 text-sm">Memuat...</div>}>
      <AIChatPageInner />
    </Suspense>
  )
}

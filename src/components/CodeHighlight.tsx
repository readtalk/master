'use client'
import { useState } from 'react'

export function highlightCode(code: string) {
  const parts = code.split(/(\/\/.*|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`|\b(?:const|let|return|if|throw|new|async|await|function|export|default|import|from)\b|\b(?:string|number|boolean|Promise)\b)/g)
  return parts.map((p, i) => {
    if (/^(const|let|return|if|throw|new|async|await|function|export|default|import|from)$/.test(p))
      return <span key={i} style={{ color: '#c678dd' }}>{p}</span>
    if (p.startsWith("'") || p.startsWith('`') || p.startsWith('//'))
      return <span key={i} style={{ color: '#98c379' }}>{p}</span>
    if (/^(string|number|boolean|Promise)$/.test(p))
      return <span key={i} style={{ color: '#61afef' }}>{p}</span>
    if (/^(PrimaryButton|button)$/.test(p))
      return <span key={i} style={{ color: '#e5c07b' }}>{p}</span>
    return <span key={i}>{p}</span>
  })
}

function renderInline(text: string) {
  const chunks = text.split(/(\*\*.*?\*\*|`.*?`)/g)
  return chunks.map((c, i) => {
    if (c.startsWith('**') && c.endsWith('**') && c.length > 4) return <strong key={i}>{c.slice(2, -2)}</strong>
    if (c.startsWith('`') && c.endsWith('`') && c.length > 2) return <code key={i} style={{ background: 'rgba(128,128,128,0.2)', padding: '2px 6px', borderRadius: 4 }}>{c.slice(1, -1)}</code>
    return <span key={i}>{c}</span>
  })
}

function CodeBlock({ lang, code }: { lang: string, code: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText(code) } catch {}
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  return (
    <div className="sk-code">
      <div className="sk-code-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>{lang}</span>
        <button onClick={copy} style={{ border: 'none', background: 'rgba(128,128,128,0.2)', padding: '4px 10px', borderRadius: 6, cursor: 'pointer', fontSize: 12 }}>
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>
      <pre style={{ overflowX: 'auto' }}>{highlightCode(code)}</pre>
    </div>
  )
}

export function Markdown({ text }: { text: string }) {
  const openCount = (text.match(/```/g) || []).length
  const safeText = openCount % 2 === 1 ? text + '\n```' : text
  const parts = safeText.split(/(```[\s\S]*?```)/g)
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith('```')) {
          const match = part.match(/```(\w*)\n([\s\S]*?)```/)
          const lang = match?.[1] || 'code'
          const code = match?.[2] || ''
          return <CodeBlock key={i} lang={lang} code={code} />
        }
        return part.split('\n').map((line, j) => {
          if (line.startsWith('### ')) return <h4 key={j}>{renderInline(line.slice(4))}</h4>
          if (line.startsWith('## ')) return <h3 key={j}>{renderInline(line.slice(3))}</h3>
          if (line.startsWith('# ')) return <h2 key={j}>{renderInline(line.slice(2))}</h2>
          if (line.startsWith('- ') || line.startsWith('* ')) return <li key={j} style={{ marginLeft: 16 }}>{renderInline(line.slice(2))}</li>
          if (!line.trim()) return <br key={j} />
          return <p key={j} style={{ margin: '0 0 8px' }}>{renderInline(line)}</p>
        })
      })}
    </>
  )
}

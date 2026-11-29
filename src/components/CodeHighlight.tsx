'use client'
import { useState } from 'react'
import { Copy, Check } from '@phosphor-icons/react'


export function highlightCode(code: string) {
  const parts = code.split(/(\/\/.*|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`|<![A-Z]+[^>]*>|<\/?[a-zA-Z][^>]*>|\b(?:const|let|var|return|if|else|throw|new|async|await|function|export|default|import|from|for|while)\b|\b(?:string|number|boolean|Promise|true|false|null)\b)/g)
  return parts.map((p, i) => {
    if (!p) return null
    
    if (/^(const|let|var|return|if|else|throw|new|async|await|function|export|default|import|from|for|while)$/.test(p))
      return <span key={i} style={{ color: '#c678dd' }}>{p}</span>
    
    if ((p.startsWith('"') && p.endsWith('"')) || (p.startsWith("'") && p.endsWith("'")) || (p.startsWith('`') && p.endsWith('`')))
      return <span key={i} style={{ color: '#98c379' }}>{p}</span>
    
    if (p.startsWith('//') || p.startsWith('/*') || p.startsWith('<!--'))
      return <span key={i} style={{ color: '#5c6370', fontStyle: 'italic' }}>{p}</span>
    
    if (p.startsWith('<!') || p.startsWith('<'))
      return <span key={i} style={{ color: '#61afef' }}>{p}</span>
    
    if (/^(string|number|boolean|Promise|true|false|null)$/.test(p))
      return <span key={i} style={{ color: '#56b6c2' }}>{p}</span>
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
  
  const displayLang = lang !== 'code' ? lang : code.trim().startsWith('<!DOCTYPE') || code.includes('<html') ? 'html' : code.includes('function') || code.includes('const ') ? 'javascript' : 'code'
  return (
    <div className="sk-code">
      <div className="sk-code-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>{displayLang}</span>
        <button onClick={copy} aria-label="Copy code" style={{ border: 'none', background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', padding: 6, color: 'inherit' }}>
          {copied ? <Check size={16} weight="bold" /> : <Copy size={16} />}
        </button>
      </div>
      <pre style={{ overflowX: 'auto', whiteSpace: 'pre' }}>{highlightCode(code)}</pre>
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

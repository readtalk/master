'use client'

import { useState } from 'react'
import { Copy, Check } from '@phosphor-icons/react'

export function highlightCode(code: string) {
  const parts = code.split(/(\/\/.*|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`|<![A-Z]+[^>]*>|<\/?[a-zA-Z][^>]*>|\b(?:const|let|var|return|if|else|throw|new|async|await|function|export|default|import|from|for|while)\b|\b(?:string|number|boolean|Promise|true|false|null)\b|@[a-zA-Z-]+)/g)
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
    if (p.startsWith('@'))
      return <span key={i} style={{ color: '#e5c07b' }}>{p}</span>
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
  const displayLang = lang !== 'code' ? lang : code.trim().startsWith('<!DOCTYPE') || code.includes('<html') ? 'html' : code.includes('import ') || code.includes('const ') ? 'javascript' : code.includes('@tailwind') ? 'css' : 'code'
  return (
    <div className="sk-code">
      <div className="sk-code-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>{displayLang}</span>
        <button onClick={copy} aria-label="Copy code" style={{ border: 'none', background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', padding: 6, color: 'inherit' }}>
          {copied ? <Check size={16} weight="bold" /> : <Copy size={16} />}
        </button>
      </div>
      <pre style={{ overflowX: 'auto', whiteSpace: 'pre', margin: 0 }}>{highlightCode(code)}</pre>
    </div>
  )
}

export function Markdown({ text }: { text: string }) {
  
  const normalized = text.replace(/``(?!`)/g, '```')
  const lines = normalized.split('\n')
  const out: React.ReactNode[] = []
  let i = 0
  let key = 0
  while (i < lines.length) {
    const line = lines[i]
    const open = line.match(/^\s*```(\w*)\s*(.*)$/)
    if (open) {
      const lang = open[1] || 'code'
      let codeLines: string[] = []
      
      if (open[2]) codeLines.push(open[2])
      i++
      while (i < lines.length && !lines[i].match(/^\s*```/)) {
        codeLines.push(lines[i])
        i++
      }
      
      if (i < lines.length) i++
      out.push(<CodeBlock key={key++} lang={lang} code={codeLines.join('\n')} />)
      continue
    }
    if (line.startsWith('### ')) out.push(<h4 key={key++}>{renderInline(line.slice(4))}</h4>)
    else if (line.startsWith('## ')) out.push(<h3 key={key++}>{renderInline(line.slice(3))}</h3>)
    else if (line.startsWith('# ')) out.push(<h2 key={key++}>{renderInline(line.slice(2))}</h2>)
    else if (line.startsWith('- ') || line.startsWith('* ')) out.push(<li key={key++} style={{ marginLeft: 16 }}>{renderInline(line.slice(2))}</li>)
    else if (!line.trim()) out.push(<br key={key++} />)
    else out.push(<p key={key++} style={{ margin: '0 0 8px' }}>{renderInline(line)}</p>)
    i++
  }
  return <>{out}</>
}

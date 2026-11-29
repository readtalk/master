'use client'

import { useState, useMemo } from 'react'
import { Copy, Check } from '@phosphor-icons/react'

const LANG_ALIASES: Record<string, string> = {
  js: 'javascript', jsx: 'javascript', mjs: 'javascript', cjs: 'javascript',
  ts: 'typescript', tsx: 'typescript',
  py: 'python', python3: 'python',
  rb: 'ruby', rs: 'rust', go: 'go', golang: 'go',
  c: 'c', cpp: 'c++', 'c++': 'c++', csharp: 'c#', 'c#': 'c#', cs: 'c#',
  java: 'java', kt: 'kotlin', kotlin: 'kotlin', swift: 'swift',
  php: 'php', sql: 'sql', mysql: 'sql', postgres: 'sql',
  sh: 'bash', bash: 'bash', shell: 'bash', zsh: 'bash', powershell: 'powershell', ps1: 'powershell',
  html: 'html', htm: 'html', xml: 'xml', css: 'css', scss: 'scss', sass: 'scss', less: 'less',
  json: 'json', yaml: 'yaml', yml: 'yaml', toml: 'toml', md: 'markdown', markdown: 'markdown',
  dart: 'dart', lua: 'lua', r: 'r', perl: 'perl', scala: 'scala', haskell: 'haskell', hs: 'haskell',
  dockerfile: 'dockerfile', docker: 'dockerfile', nginx: 'nginx', vue: 'vue', svelte: 'svelte',
  text: 'text', txt: 'text', plain: 'text', plaintext: 'text',
}

function normalizeLang(raw: string) {
  const l = raw.trim().toLowerCase()
  if (!l) return 'code'
  return LANG_ALIASES[l] || l
}

function detectLang(code: string): string {
  const c = code.trim()
  if (c.startsWith('<!DOCTYPE') || c.startsWith('<html') || c.startsWith('<div') || c.startsWith('<')) return 'html'
  if (c.startsWith('<?php')) return 'php'
  if (/^\s*(SELECT|INSERT|UPDATE|DELETE|CREATE TABLE)\b/i.test(c)) return 'sql'
  if (/^\s*(def |print\(|import numpy|import pandas)/m.test(c)) return 'python'
  if (/^\s*package\s+\w+|^\s*func\s+\w+\(/m.test(c)) return 'go'
  if (/^\s*fn\s+\w+\(|let mut |println!\(/m.test(c)) return 'rust'
  if (/^\s*(public class|public static void main)/m.test(c)) return 'java'
  if (/^\s*#include|^\s*int main/m.test(c)) return 'c'
  if (/^\s*(using System|namespace )/m.test(c)) return 'c#'
  if (/^\s*\$|^\s*echo |^\s*#!/m.test(c)) return 'bash'
  if (/^\s*@tailwind|^\s*[.#][\w-]+\s*\{|^\s*@media/m.test(c)) return 'css'
  if (/^\s*\{/.test(c) && c.includes('"')) return 'json'
  if (/^\s*(func |let |var |import React|export (default )?function|const .* =)/m.test(c)) return 'javascript'
  return 'code'
}

const SPLIT_RE = /(#.*|\/\/.*|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`|<![A-Z]+[^>]*>|<\/?[a-zA-Z][^>]*>|\b(?:const|let|var|function|return|if|else|elif|for|while|do|switch|case|break|continue|new|delete|typeof|instanceof|in|of|try|catch|finally|throw|throws|async|await|export|default|import|from|as|class|extends|implements|interface|enum|type|namespace|public|private|protected|static|final|abstract|virtual|override|void|int|float|double|string|boolean|bool|char|long|short|byte|null|undefined|true|false|this|super|self|nil|None|True|False|lambda|def|pass|global|with|yield|func|package|go|defer|chan|map|struct|fn|mut|impl|trait|pub|mod|use|match|echo|print|println|printf|include|require|end|begin|puts|gets|SELECT|FROM|WHERE|INSERT|UPDATE|DELETE|CREATE|TABLE|JOIN|LEFT|RIGHT|INNER|ON|AND|OR|NOT|NULL|val|fun|guard|protocol|extension)\b|\b\d+(?:\.\d+)?\b|@[a-zA-Z_][\w-]*|\$[a-zA-Z_][\w]*)/g

const KEYWORD_RE = /^(const|let|var|function|return|if|else|elif|for|while|do|switch|case|break|continue|new|delete|typeof|instanceof|in|of|try|catch|finally|throw|throws|async|await|export|default|import|from|as|class|extends|implements|interface|enum|type|namespace|public|private|protected|static|final|abstract|virtual|override|void|int|float|double|string|boolean|bool|char|long|short|byte|null|undefined|true|false|this|super|self|nil|None|True|False|lambda|def|pass|global|with|yield|func|package|go|defer|chan|map|struct|fn|mut|impl|trait|pub|mod|use|match|echo|print|println|printf|include|require|end|begin|puts|gets|SELECT|FROM|WHERE|INSERT|UPDATE|DELETE|CREATE|TABLE|JOIN|LEFT|RIGHT|INNER|ON|AND|OR|NOT|NULL|val|fun|guard|protocol|extension)$/

export function highlightCode(code: string) {
  const parts = code.split(SPLIT_RE)
  return parts.map((p, i) => {
    if (!p) return null
    if (KEYWORD_RE.test(p))
      return <span key={i} style={{ color: '#c678dd' }}>{p}</span>
    if ((p.startsWith('"') && p.endsWith('"')) || (p.startsWith("'") && p.endsWith("'")) || (p.startsWith('`') && p.endsWith('`')))
      return <span key={i} style={{ color: '#98c379' }}>{p}</span>
    if (p.startsWith('//') || p.startsWith('/*') || p.startsWith('<!--') || (p.startsWith('#') && !p.startsWith('#include') && !p.startsWith('#define')))
      return <span key={i} style={{ color: '#5c6370', fontStyle: 'italic' }}>{p}</span>
    if (p.startsWith('<!') || p.startsWith('<'))
      return <span key={i} style={{ color: '#61afef' }}>{p}</span>
    if (p.startsWith('@') || p.startsWith('#include') || p.startsWith('#define') || p.startsWith('$'))
      return <span key={i} style={{ color: '#e5c07b' }}>{p}</span>
    if (/^\d+(\.\d+)?$/.test(p))
      return <span key={i} style={{ color: '#d19a66' }}>{p}</span>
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

function CodeBlock({ lang, code, isStreaming }: { lang: string, code: string, isStreaming?: boolean }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText(code) } catch {}
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  const displayLang = lang !== 'code' ? normalizeLang(lang) : detectLang(code)
  return (
    <div className="sk-code">
      <div className="sk-code-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>{displayLang}</span>
        <button onClick={copy} aria-label="Copy code" style={{ border: 'none', background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', padding: 6, color: 'inherit' }}>
          {copied ? <Check size={16} weight="bold" /> : <Copy size={16} />}
        </button>
      </div>
      <pre style={{ overflowX: 'auto', whiteSpace: 'pre', margin: 0, padding: '12px' }}>{highlightCode(code)}{isStreaming ? <span style={{ color: '#00C6FF' }}>▍</span> : null}</pre>
    </div>
  )
}

export function Markdown({ text, isStreaming = false }: { text: string, isStreaming?: boolean }) {
  const out = useMemo(() => {
    // SSE bisa motong di tengah: ```ko / `kotlin / Hello, World``` - normalisasi di sini
    const normalized = text.replace(/``(?!`)/g, '```')
    const lines = normalized.split('\n')
    const nodes: React.ReactNode[] = []
    let i = 0
    let key = 0

    const isFence = (line: string) => line.match(/^\s*`{1,3}([\w+#-]*)\s*$/)
    const isFenceWithCode = (line: string) => line.match(/^\s*`{1,3}([\w+#-]*)\s+(.+)$/)

    while (i < lines.length) {
      const line = lines[i]
      const open = isFence(line) || isFenceWithCode(line)

      if (open) {
        const lang = open[1] || 'code'
        let codeLines: string[] = []
        if (open[2]) codeLines.push(open[2])
        i++

        
        if (i < lines.length && isFence(lines[i])) {
          const next = lines[i + 1] || ''
          if (next.trim() && !isFence(next)) i++
        }

        let closed = false
        while (i < lines.length) {
          const cur = lines[i]
          if (isFence(cur)) { i++; closed = true; break }
          
          if (cur.match(/`{1,3}\s*$/)) {
            codeLines.push(cur.replace(/`{1,3}\s*$/, ''))
            i++; closed = true; break
          }
          codeLines.push(cur)
          i++
        }

        codeLines = codeLines.filter(l => !isFence(l))
        
        const blockStreaming = isStreaming && !closed && i >= lines.length
        nodes.push(<CodeBlock key={key++} lang={lang} code={codeLines.join('\n')} isStreaming={blockStreaming} />)
        continue
      }

      const cleanLine = line.replace(/`{1,3}\s*$/, '')
      if (cleanLine.startsWith('### ')) nodes.push(<h4 key={key++}>{renderInline(cleanLine.slice(4))}</h4>)
      else if (cleanLine.startsWith('## ')) nodes.push(<h3 key={key++}>{renderInline(cleanLine.slice(3))}</h3>)
      else if (cleanLine.startsWith('# ')) nodes.push(<h2 key={key++}>{renderInline(cleanLine.slice(2))}</h2>)
      else if (cleanLine.match(/^\d+\.\s/)) nodes.push(<p key={key++} style={{ margin: '0 0 8px' }}>{renderInline(cleanLine)}</p>)
      else if (cleanLine.startsWith('- ') || cleanLine.startsWith('* ')) nodes.push(<li key={key++} style={{ marginLeft: 16 }}>{renderInline(cleanLine.slice(2))}</li>)
      else if (!cleanLine.trim()) nodes.push(<br key={key++} />)
      else nodes.push(<p key={key++} style={{ margin: '0 0 8px' }}>{renderInline(cleanLine)}</p>)
      i++
    }
    return nodes
  }, [text, isStreaming])

  return <>{out}{isStreaming && !text.endsWith('```') && !text.includes('```') ? null : null}</>
}

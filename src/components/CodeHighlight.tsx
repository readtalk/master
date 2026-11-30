'use client'

import { useState } from 'react'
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

// Regex literal, bukan new RegExp(`...`), biar backtick gak ngerusak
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
    if (c.startsWith('`') && c.endsWith('`') && c.length > 2) return <code key={i} className="bg-ob-base-400 text-ob-base-300 px-1.5 py-0.5 rounded">{c.slice(1, -1)}</code>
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
  const displayLang = lang !== 'code' ? normalizeLang(lang) : detectLang(code)
  return (
    <div className="interactive bg-ob-base-200 border border-ob-border rounded-xl overflow-hidden my-2 text-ob-base-300">
      <div className="flex justify-between items-center px-3 py-1.5 bg-ob-base-300 border-b border-ob-border">
        <span className="text-xs text-ob-base-100 lowercase">{displayLang}</span>
        <button onClick={copy} aria-label="Copy code" className="btn btn-ghost add-size-sm square">
          {copied ? <Check size={16} weight="bold" /> : <Copy size={16} />}
        </button>
      </div>
      <pre className="overflow-x-auto whitespace-pre m-0 p-3 text-[13px] leading-[1.6]">{highlightCode(code)}</pre>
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
    const open = line.match(/^\s*```([\w+#-]*)\s*(.*)$/)
    if (open) {
      const lang = open[1] || 'code'
      let codeLines: string[] = []
      if (open[2] && !open[2].match(/^```/)) codeLines.push(open[2])
      i++
      if (i < lines.length && lines[i].match(/^\s*```[\w+#-]*\s*$/)) {
        const next = lines[i + 1] || ''
        if (next.trim() && !next.match(/^\s*```/)) i++
      }
      while (i < lines.length && !lines[i].match(/^\s*```/)) {
        codeLines.push(lines[i])
        i++
      }
      if (i < lines.length) i++
      codeLines = codeLines.filter(l => !l.match(/^\s*```[\w+#-]*\s*$/))
      out.push(<CodeBlock key={key++} lang={lang} code={codeLines.join('\n')} />)
      continue
    }
    if (line.startsWith('### ')) out.push(<h4 key={key++} className="text-base font-bold text-ob-base-300 my-2">{renderInline(line.slice(4))}</h4>)
    else if (line.startsWith('## ')) out.push(<h3 key={key++} className="text-lg font-bold text-ob-base-300 my-2">{renderInline(line.slice(3))}</h3>)
    else if (line.startsWith('# ')) out.push(<h2 key={key++} className="text-xl font-bold text-ob-base-300 my-2">{renderInline(line.slice(2))}</h2>)
    else if (line.startsWith('- ') || line.startsWith('* ')) out.push(<li key={key++} className="ml-4 text-ob-base-300 text-sm leading-[1.6]">{renderInline(line.slice(2))}</li>)
    else if (!line.trim()) out.push(<br key={key++} />)
    else out.push(<p key={key++} className="m-0 mb-2 text-ob-base-300 text-sm leading-[1.6]">{renderInline(line)}</p>)
    i++
  }
  return <>{out}</>
}

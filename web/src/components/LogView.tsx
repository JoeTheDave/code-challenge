import { Fragment, memo, useLayoutEffect, useRef, type ReactNode } from 'react'
import type { LogEntry } from '../types'
import { ObjectTree } from './ObjectTree'

const COLORS: Record<number, string> = {
  30: '#666', 31: '#ff6b6b', 32: '#00cc00', 33: '#ffff66', 34: '#6c8dff', 35: '#d070d0', 36: '#2ec4d6', 37: '#cccccc',
  90: '#7a7a99', 91: '#ff8c8c', 92: '#4cdc4c', 93: '#ffff99', 94: '#8fa8ff', 95: '#e090e0', 96: '#66dce8', 97: '#ffffff',
}

/** Minimal ANSI SGR (colors, bold, dim) to React spans. Other escape sequences are dropped. */
function Ansi({ text }: { text: string }) {
  const out: ReactNode[] = []
  let bold = false
  let dim = false
  let color: string | undefined
  let last = 0
  const push = (chunk: string) => {
    if (!chunk) return
    out.push(
      <span key={out.length} style={{ color, fontWeight: bold ? 700 : undefined, opacity: dim ? 0.55 : undefined }}>
        {chunk}
      </span>,
    )
  }
  // eslint-disable-next-line no-control-regex
  const re = /\x1b\[([\d;]*)([A-Za-z])/g
  for (let m = re.exec(text); m; m = re.exec(text)) {
    push(text.slice(last, m.index))
    last = m.index + m[0].length
    if (m[2] !== 'm') continue
    for (const code of (m[1] || '0').split(';').map(Number)) {
      if (code === 0) (bold = false), (dim = false), (color = undefined)
      else if (code === 1) bold = true
      else if (code === 2) dim = true
      else if (code === 22) (bold = false), (dim = false)
      else if (code === 39) color = undefined
      else if (COLORS[code]) color = COLORS[code]
    }
  }
  push(text.slice(last))
  return <>{out}</>
}

const Row = memo(function Row({ entry }: { entry: LogEntry }) {
  const content = entry.items.map((item, i) => (
    <Fragment key={i}>
      {'tree' in item ? (
        <ObjectTree tree={item.tree} />
      ) : (
        <span className="log-text">
          <Ansi text={item.text} />
        </span>
      )}
      {i < entry.items.length - 1 && ' '}
    </Fragment>
  ))
  if (entry.raw) return <span className="log-raw">{content}</span>
  return <div className={`log-row${entry.level === 'error' ? ' log-error' : entry.level === 'warn' ? ' log-warn' : ''}`}>{content}</div>
})

/** Scrolling console: text with ANSI colors, and objects/arrays as collapsible trees. */
export function LogView({ entries }: { entries: LogEntry[] }) {
  const box = useRef<HTMLDivElement>(null)
  const stick = useRef(true)
  useLayoutEffect(() => {
    const el = box.current
    if (el && stick.current) el.scrollTop = el.scrollHeight
  })
  return (
    <div
      className="logview"
      ref={box}
      onScroll={e => {
        const el = e.currentTarget
        stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40
      }}
    >
      {entries.map((entry, i) => (
        <Row key={i} entry={entry} />
      ))}
    </div>
  )
}

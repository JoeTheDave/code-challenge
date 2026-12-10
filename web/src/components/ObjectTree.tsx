import { useState } from 'react'
import type { TreeNode } from '../types'

type Mode = 'default' | 'all' | 'none'

/** Collapsible drill-down view of an object/array returned by a solution. */
export function ObjectTree({ tree }: { tree: TreeNode }) {
  const [mode, setMode] = useState<{ mode: Mode; version: number }>({ mode: 'default', version: 0 })
  const set = (m: Mode) => setMode(s => ({ mode: m, version: s.version + 1 }))
  return (
    <div className="otree">
      <div className="otree-tools">
        <button className="link" onClick={() => set('all')}>expand all</button>
        <button className="link" onClick={() => set('none')}>collapse all</button>
      </div>
      <Node key={mode.version} node={tree} label={null} depth={0} mode={mode.mode} />
    </div>
  )
}

const summary = (n: Extract<TreeNode, { k: 'branch' }>) => {
  const prefix = n.cls ? `${n.cls} ` : ''
  if (n.kind === 'array') return `${prefix}Array(${n.size})`
  if (n.kind === 'map') return `${prefix}Map(${n.size})`
  if (n.kind === 'set') return `${prefix}Set(${n.size})`
  return `${prefix}{${n.size}}`
}

function Node({ node, label, depth, mode }: { node: TreeNode; label: string | null; depth: number; mode: Mode }) {
  const initial = mode === 'all' ? true : mode === 'none' ? false : depth < 1
  const [open, setOpen] = useState(initial)
  const key = label !== null && <span className="otree-key">{label}: </span>

  if (node.k === 'prim') {
    return (
      <div className="otree-row">
        {key}
        <span className={`otree-${node.type}`}>{node.text}</span>
      </div>
    )
  }
  if (node.k === 'circular') {
    return (
      <div className="otree-row">
        {key}
        <span className="muted">[circular]</span>
      </div>
    )
  }
  return (
    <div>
      <div className="otree-row otree-branch" onClick={() => setOpen(o => !o)}>
        <span className="otree-arrow">{open ? '▾' : '▸'}</span>
        {key}
        <span className="otree-summary">{summary(node)}</span>
      </div>
      {open && (
        <div className="otree-children">
          {node.entries.map(([k, child]) => (
            <Node key={k} node={child} label={k} depth={depth + 1} mode={mode} />
          ))}
          {node.deep && <div className="otree-row muted">… too deeply nested to expand ({node.size} entries)</div>}
          {node.truncated && <div className="otree-row muted">… truncated ({node.size} entries total)</div>}
        </div>
      )}
    </div>
  )
}

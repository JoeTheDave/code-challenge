// Runs in a fresh child process for every run: imports the solution, calls each part with the
// selected input, and reports results to the parent over IPC. Console output goes to stdout.
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { formatWithOptions, inspect } from 'node:util'

const [solutionPath, kind, inputPath, enabledParts = '0,1', dataSet = 'input'] = process.argv.slice(2)
const isTest = dataSet !== 'input'

const dim = (s: string) => `\x1b[2m${s}\x1b[0m`
const bold = (s: string) => `\x1b[1;36m${s}\x1b[0m`
const red = (s: string) => `\x1b[31m${s}\x1b[0m`

// No IPC channel when run directly (e.g. under the VS Code debugger): messages are simply dropped.
const send = (msg: object) => new Promise<void>(resolve => (process.send ? process.send(msg, () => resolve()) : resolve()))

/** Error message plus only the stack frames from the user's code. */
function printError(heading: string, e: unknown) {
  console.error(red(heading))
  if (!(e instanceof Error)) return console.error(e)
  // esbuild syntax errors: the message already says where; its stack is all internals.
  if (e.message.startsWith('Transform failed')) return console.error(e.message.replace(/^Transform failed with \d+ errors?:\n/, ''))
  const frames = (e.stack ?? '')
    .split('\n')
    .slice(1)
    .filter(line => !/runner-child\.ts|node:internal|node_modules/.test(line))
  console.error(`${e.name}: ${e.message}`)
  if (frames.length) console.error(dim(frames.join('\n')))
}

const formatValue = (value: unknown) =>
  typeof value === 'string' ? value : inspect(value, { colors: true, depth: 6 })

type Branch = { k: 'branch'; kind: 'array' | 'object' | 'map' | 'set'; cls?: string; size: number; entries: [string, TreeNode][]; truncated?: boolean; deep?: boolean }
type TreeNode = { k: 'prim'; type: string; text: string } | Branch | { k: 'circular' }

// Caps on what one value may expand to. `depth` matters most: a value holding cross-linked objects
// (a graph of nodes, say) has no cycle along any single path, so without it the walk never ends.
const LIMITS = { nodes: 100000, entries: 25000, depth: 8 }

/** A leaf node for anything that isn't a container, or null when `value` has to be expanded. */
function leaf(value: unknown): TreeNode | null {
  const t = typeof value
  if (t === 'function') return { k: 'prim', type: 'function', text: `ƒ ${(value as Function).name || 'anonymous'}()` }
  if (value !== null && t === 'object') return null
  const text = t === 'string' ? JSON.stringify(value) : t === 'bigint' ? `${value}n` : String(value)
  return { k: 'prim', type: value === null ? 'null' : t, text }
}

/** One container's shape plus up to `cap` of its entries, without recursing into them. */
function container(obj: object, cap: number) {
  let kind: Branch['kind'] = 'object'
  let size = 0
  const taken: [string, unknown][] = []
  if (Array.isArray(obj)) {
    kind = 'array'
    size = obj.length
    // Indexed rather than obj.map, which would skip the holes in a sparse array.
    for (let i = 0; i < size && taken.length < cap; i++) taken.push([String(i), obj[i]])
  } else if (obj instanceof Map) {
    kind = 'map'
    size = obj.size
    let i = 0
    for (const [k, v] of obj) {
      if (taken.length >= cap) break
      taken.push(k !== null && typeof k === 'object' ? [`#${i}`, { key: k, value: v }] : [String(k), v])
      i++
    }
  } else if (obj instanceof Set) {
    kind = 'set'
    size = obj.size
    let i = 0
    for (const v of obj) {
      if (taken.length >= cap) break
      taken.push([String(i++), v])
    }
  } else {
    const keys = Object.keys(obj)
    size = keys.length
    for (const key of keys) {
      if (taken.length >= cap) break
      taken.push([key, (obj as Record<string, unknown>)[key]])
    }
  }
  const ctor = obj.constructor?.name
  const cls = ctor && ctor !== 'Object' && ctor !== 'Array' && ctor !== 'Map' && ctor !== 'Set' ? ctor : undefined
  return { kind, cls, size, taken, truncated: taken.length < size }
}

/**
 * JSON-safe description of a value, so the UI can render it as a drill-down tree. Breadth-first:
 * the node budget is spent a level at a time, so a large first element can't starve its siblings.
 */
function toTree(value: unknown, limits: Partial<typeof LIMITS> = {}): TreeNode {
  const { nodes, entries: maxEntries, depth: maxDepth } = { ...LIMITS, ...limits }
  const root = leaf(value)
  if (root) return root

  const summarize = (obj: object): Branch => {
    const { kind, cls, size } = container(obj, 0)
    return { k: 'branch', kind, cls, size, entries: [] }
  }

  type Job = { obj: object; node: Branch; depth: number; path: object[] }
  const tree = summarize(value as object)
  const queue: Job[] = [{ obj: value as object, node: tree, depth: 0, path: [value as object] }]
  let budget = nodes

  for (let at = 0; at < queue.length; at++) {
    const job = queue[at]
    if (budget <= 0) {
      if (job.node.size) job.node.truncated = true
      continue
    }
    const { taken, truncated } = container(job.obj, Math.min(maxEntries, budget))
    if (truncated) job.node.truncated = true
    for (const [key, v] of taken) {
      budget--
      const child = leaf(v)
      if (child) {
        job.node.entries.push([key, child])
        continue
      }
      const obj = v as object
      // Only an ancestor is a true cycle; a sibling's object is just shared, and expands again.
      if (job.path.includes(obj)) {
        job.node.entries.push([key, { k: 'circular' }])
        continue
      }
      const branch = summarize(obj)
      job.node.entries.push([key, branch])
      if (job.depth + 1 >= maxDepth) {
        if (branch.size) branch.deep = true
      } else {
        queue.push({ obj, node: branch, depth: job.depth + 1, path: [...job.path, obj] })
      }
    }
  }
  return tree
}

type LogItem = { text: string } | { tree: TreeNode }

/**
 * Route console output through IPC as structured entries, so objects and arrays that a solution
 * logs reach the UI as drill-down trees instead of flattened text.
 */
const isObjectArg = (a: unknown) => a !== null && typeof a === 'object' && !(a instanceof Error)
const sendLog = (original: (...a: unknown[]) => void, level: string, args: unknown[]) => {
  if (!process.send) return original(...args)
  const items: LogItem[] = []
  if (!args.some(isObjectArg)) {
    items.push({ text: formatWithOptions({ colors: true }, ...args) })
  } else {
    for (const a of args) {
      if (isObjectArg(a)) items.push({ tree: toTree(a) })
      else items.push({ text: typeof a === 'string' ? a : inspect(a, { colors: true }) })
    }
  }
  try {
    process.send({ type: 'log', level, items })
  } catch {
    original(...args)
  }
}
for (const [method, level] of [['log', 'log'], ['info', 'log'], ['debug', 'log'], ['warn', 'warn'], ['error', 'error']] as const) {
  const original = console[method].bind(console) as (...a: unknown[]) => void
  console[method] = (...args: unknown[]) => sendLog(original, level, args)
}

const formatMs = (ms: number) => (ms < 1000 ? `${ms.toFixed(2)} ms` : `${(ms / 1000).toFixed(3)} s`)

async function main() {
  const input = inputPath ? readFileSync(inputPath, 'utf8').replace(/\r?\n$/, '') : ''
  const parts = kind === 'aoc' ? ['partOne', 'partTwo'] : ['solve']

  let mod: Record<string, unknown>
  try {
    mod = await import(pathToFileURL(solutionPath).href)
  } catch (e) {
    printError('Failed to load solution:', e)
    return
  }

  const enabled = enabledParts.split(',').map(Number)
  for (const [index, name] of parts.entries()) {
    if (!enabled.includes(index)) continue
    const fn = mod[name]
    if (typeof fn !== 'function') {
      console.log(dim(`${name} is not exported\n`))
      continue
    }
    console.log(bold(`▶ ${name}`))
    const start = performance.now()
    try {
      const value = await fn(input, isTest)
      const ms = performance.now() - start
      // Objects are explored in the results panel's tree; the log only gets the timing.
      const isObject = value !== null && typeof value === 'object'
      console.log(`${isObject ? '' : `${formatValue(value)}  `}${dim(formatMs(ms))}\n`)
      const text = value === undefined || value === null ? null : typeof value === 'object' ? formatPlain(value) : String(value)
      const tree = value !== null && typeof value === 'object' ? toTree(value) : undefined
      await send({ type: 'result', part: index, value: text, ms, tree })
    } catch (e) {
      const ms = performance.now() - start
      printError(`${name} threw:`, e)
      console.log()
      await send({ type: 'result', part: index, value: null, ms, error: String(e) })
    }
  }
}

const formatPlain = (value: object) => inspect(value, { colors: false, depth: 6, breakLength: Infinity })

// The parent kills us shortly after 'done' in case the solution left timers or handles open.
main().then(() => send({ type: 'done' })).then(() => process.disconnect?.())

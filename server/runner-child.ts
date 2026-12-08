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

type TreeNode =
  | { k: 'prim'; type: string; text: string }
  | { k: 'branch'; kind: 'array' | 'object' | 'map' | 'set'; cls?: string; size: number; entries: [string, TreeNode][]; truncated?: boolean }
  | { k: 'circular' }

/** JSON-safe description of a returned value, so the UI can render it as a drill-down tree. */
function toTree(value: unknown, budget = { n: 200000 }, path: object[] = []): TreeNode {
  const t = typeof value
  if (value === null || (t !== 'object' && t !== 'function')) {
    const text = t === 'string' ? JSON.stringify(value) : t === 'bigint' ? `${value}n` : String(value)
    return { k: 'prim', type: value === null ? 'null' : t, text }
  }
  if (t === 'function') return { k: 'prim', type: 'function', text: `ƒ ${(value as Function).name || 'anonymous'}()` }
  const obj = value as object
  if (path.includes(obj)) return { k: 'circular' }
  path = [...path, obj]
  const ctor = obj.constructor?.name
  const entries: [string, TreeNode][] = []
  let kind: 'array' | 'object' | 'map' | 'set' = 'object'
  let size = 0
  let source: [string, unknown][]
  if (Array.isArray(obj)) {
    kind = 'array'
    size = obj.length
    source = obj.map((v, i) => [String(i), v])
  } else if (obj instanceof Map) {
    kind = 'map'
    size = obj.size
    source = [...obj].map(([k, v], i) =>
      k !== null && typeof k === 'object' ? [`#${i}`, { key: k, value: v }] : [String(k), v],
    )
  } else if (obj instanceof Set) {
    kind = 'set'
    size = obj.size
    source = [...obj].map((v, i) => [String(i), v])
  } else {
    source = Object.entries(obj)
    size = source.length
  }
  let truncated = false
  for (const [key, v] of source) {
    if (budget.n <= 0) {
      truncated = true
      break
    }
    budget.n--
    entries.push([key, toTree(v, budget, path)])
  }
  const cls = ctor && ctor !== 'Object' && ctor !== 'Array' && ctor !== 'Map' && ctor !== 'Set' ? ctor : undefined
  return { k: 'branch', kind, cls, size, entries, truncated: truncated || undefined }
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
      if (isObjectArg(a)) items.push({ tree: toTree(a, { n: 20000 }) })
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

import path from 'node:path'
import { fork, type ChildProcess } from 'node:child_process'
import { existsSync } from 'node:fs'
import { getEntry } from './progress.ts'
import { inputFile, parseId, solutionFile, testFile } from './problems.ts'
import { rootDir } from './paths.ts'

export interface PartResult {
  part: number
  value: string | null
  ms: number
  error?: string
  tree?: unknown
}

export type LogItem = { text: string } | { tree: unknown }
/** One console call (or one raw chunk written straight to stdout/stderr when `raw`). */
export interface LogEntry {
  level?: string
  raw?: boolean
  items: LogItem[]
}

export interface RunState {
  runId: number
  dataSet: string
  status: 'running' | 'done' | 'stopped'
  log: LogEntry[]
  results: PartResult[]
  startedAt: number
  endedAt?: number
}

export type RunEvent =
  | { type: 'run-start'; id: string; run: RunState }
  | { type: 'log'; id: string; runId: number; entry: LogEntry }
  | { type: 'result'; id: string; runId: number; result: PartResult }
  | { type: 'run-end'; id: string; runId: number; status: RunState['status']; endedAt: number }

const childScript = path.join(rootDir, 'server', 'runner-child.ts')
const runs = new Map<string, { state: RunState; child: ChildProcess | null }>()
const listeners = new Set<(e: RunEvent) => void>()
let nextRunId = 1

export const onRunEvent = (fn: (e: RunEvent) => void) => listeners.add(fn)
const emit = (e: RunEvent) => listeners.forEach(fn => fn(e))

export const getRun = (id: string) => runs.get(id)?.state ?? null

/** Path of the file for the problem's selected data set, or '' when it has no input. */
export function dataSetFile(id: string) {
  const entry = getEntry(id)
  const dataSet = entry.dataSet ?? 'input'
  if (dataSet !== 'input' && entry.testSets?.some(t => t.id === dataSet)) return testFile(id, dataSet)
  return existsSync(inputFile(id)) ? inputFile(id) : ''
}

export function stop(id: string) {
  const run = runs.get(id)
  if (run?.child && run.state.status === 'running') {
    run.state.status = 'stopped'
    run.child.kill('SIGKILL')
  }
}

/** Port the debug run waits on; the "Attach to solution" launch config in .vscode connects here. */
export const DEBUG_PORT = 9229

export function run(id: string, options: { debug?: boolean } = {}) {
  const problem = parseId(id)
  if (!problem || !existsSync(solutionFile(id))) return
  stop(id)

  const dataFile = dataSetFile(id)
  const state: RunState = {
    runId: nextRunId++,
    dataSet: getEntry(id).dataSet ?? 'input',
    status: 'running',
    log: [],
    results: [],
    startedAt: Date.now(),
  }
  const parts = getEntry(id).parts ?? [true, true]
  const enabledParts = [0, 1].filter(i => parts[i]).join(',')
  const child = fork(childScript, [solutionFile(id), problem.kind, dataFile, enabledParts, state.dataSet], {
    cwd: path.dirname(solutionFile(id)),
    // --inspect-brk pauses before the first line until a debugger (VS Code) attaches.
    execArgv: [...(options.debug ? [`--inspect-brk=${DEBUG_PORT}`] : []), '--import', 'tsx'],
    stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
    env: { ...process.env, FORCE_COLOR: '1' },
  })
  const record = { state, child: child as ChildProcess | null }
  runs.set(id, record)
  emit({ type: 'run-start', id, run: { ...state } })

  const isCurrent = () => runs.get(id) === record
  const onData = (chunk: Buffer) => {
    // Anything written straight to stdout/stderr (console.* goes over IPC instead).
    const entry: LogEntry = { raw: true, items: [{ text: chunk.toString() }] }
    state.log.push(entry)
    if (isCurrent()) emit({ type: 'log', id, runId: state.runId, entry })
  }
  child.stdout!.on('data', onData)
  child.stderr!.on('data', onData)

  let killTimer: NodeJS.Timeout | undefined
  child.on('message', (msg: { type: string } & PartResult & Partial<LogEntry>) => {
    if (msg.type === 'log') {
      const entry: LogEntry = { level: msg.level, items: msg.items ?? [] }
      state.log.push(entry)
      if (isCurrent()) emit({ type: 'log', id, runId: state.runId, entry })
    } else if (msg.type === 'result') {
      const { part, value, ms, error, tree } = msg
      const result = { part, value, ms, error, tree }
      state.results.push(result)
      if (isCurrent()) emit({ type: 'result', id, runId: state.runId, result })
    } else if (msg.type === 'done') {
      // Give stdout a moment to drain, then make sure nothing the solution left open keeps it alive.
      killTimer = setTimeout(() => child.kill('SIGKILL'), 1000)
    }
  })
  child.on('close', () => {
    clearTimeout(killTimer)
    record.child = null
    if (state.status === 'running') state.status = 'done'
    state.endedAt = Date.now()
    if (isCurrent()) emit({ type: 'run-end', id, runId: state.runId, status: state.status, endedAt: state.endedAt })
  })
}

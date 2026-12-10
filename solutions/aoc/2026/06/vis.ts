// Advent of Code | 2026 | Day 6 | Obscured Airfield
// Opened in its own browser tab via "Launch Visualization". Saving this file reloads the tab.
//
// Draws the connection graph: one small orb per node labelled with its id, and a line along every
// connection. Positions aren't in the input, so they come from a layout that tries to put every
// pair of nodes as far apart on screen as they are in the graph (stress majorization over
// breadth-first distances). Drag to pan, wheel to zoom, double-click to re-fit.
//
// The graph comes from index.ts's own Grid, so any node the solution has given coordinates to is
// drawn in yellow with those coordinates under it. Right now that's the three seeded in buildGrid;
// as part two works out more, they turn yellow here too.
//
// Blue marks every position part two's enumeration returns for the target: the nodes its distances
// can't tell the target apart from. The target itself is one of them, and stays red.

import { buildGrid } from './index'

interface Graph {
  ids: string[]
  edges: [number, number][]
  adj: number[][]
  /** [x, y] for the nodes whose coordinates are known, null for the rest. */
  coords: ([number, number] | null)[]
}

/** The solution's Grid, as a flat graph. Null if it can't build one from this data set. */
const fromSolution = (input: string): Graph | null => {
  let nodes: ReturnType<typeof buildGrid>['nodes']
  try {
    nodes = buildGrid(input).nodes
  } catch {
    return null // e.g. an empty or differently shaped data set; the raw parse still has a go.
  }
  if (!nodes?.length) return null
  const index = new Map<string, number>()
  nodes.forEach((node, i) => index.set(node.id, i))
  const ids = nodes.map(node => node.id)
  const coords = nodes.map(node => (node.x !== null && node.y !== null ? ([node.x, node.y] as [number, number]) : null))
  const adj: number[][] = nodes.map(() => [])
  const edges: [number, number][] = []
  const seen = new Set<string>()
  nodes.forEach((node, a) => {
    for (const connection of node.connections) {
      const b = index.get(connection.id)
      if (b === undefined || b === a) continue
      adj[a].push(b)
      const key = a < b ? `${a}:${b}` : `${b}:${a}`
      if (seen.has(key)) continue
      seen.add(key)
      edges.push([a, b])
    }
  })
  return { ids, edges, adj, coords }
}

/** Fallback for data the solution can't build a grid from: `src-dest1,dest2` per line. */
const parse = (input: string): Graph => {
  const index = new Map<string, number>()
  const ids: string[] = []
  const adj: number[][] = []
  const edges: [number, number][] = []
  const seen = new Set<string>()
  const nodeFor = (id: string) => {
    let i = index.get(id)
    if (i === undefined) {
      i = ids.length
      index.set(id, i)
      ids.push(id)
      adj.push([])
    }
    return i
  }
  for (const line of input.split('\n')) {
    const [src = '', rest = ''] = line.trim().split('-')
    if (!src) continue
    for (const dest of rest.split(',')) {
      if (!dest.trim()) continue
      const a = nodeFor(src.trim())
      const b = nodeFor(dest.trim())
      if (a === b) continue
      const key = a < b ? `${a}:${b}` : `${b}:${a}`
      if (seen.has(key)) continue
      seen.add(key)
      edges.push([a, b])
      adj[a].push(b)
      adj[b].push(a)
    }
  }
  return { ids, edges, adj, coords: ids.map(() => null) }
}

const SPRING = 30 // on-screen length one connection should ideally have, in world units
const STEPS = 100 // layout iterations before it is called settled
const MAX_EXACT = 4000 // the distance matrix is n², so stop building one past this many nodes
const ALWAYS_LABEL_LIMIT = 200 // up to this many coordinates on screen stay legible unzoomed
const HIGHLIGHT_ID = '2026' // drawn red, with its id always labelled, so it's findable at any zoom
const CANDIDATE_CORE = '#4dabf7'
const CANDIDATE_HALO = 'rgba(77, 171, 247, 0.32)'

/** Hop count from one node to every other, -1 where unreachable. */
function distancesFrom(g: Graph, src: number) {
  const dist = new Int32Array(g.ids.length).fill(-1)
  dist[src] = 0
  const queue = [src]
  for (let head = 0; head < queue.length; head++) {
    const v = queue[head]
    for (const w of g.adj[v]) {
      if (dist[w] >= 0) continue
      dist[w] = dist[v] + 1
      queue.push(w)
    }
  }
  return dist
}

/**
 * The positions part two's enumeration returns, located in the graph.
 *
 * Part two fixes the target by its hop count to each node with known coordinates, which in this
 * mesh is the same thing as a Manhattan distance from that node's coordinates. Those distances are
 * satisfied by a whole set of positions rather than one, so the nodes returned here are those whose
 * hop count to every known node matches the target's — the same set the enumeration lands on.
 *
 * Every one of them has the identical distance signature, which is why the solution can't choose
 * between them: the set is identifiable but no single coordinate out of the list belongs to a
 * particular node. Giving buildGrid more nodes with known coordinates is what shrinks it.
 */
function candidateNodes(g: Graph, target: number) {
  const candidates = new Set<number>()
  if (target < 0) return candidates
  const known: number[] = []
  g.coords.forEach((coord, v) => {
    if (coord) known.push(v)
  })
  if (!known.length) return candidates
  const rows = known.map(k => distancesFrom(g, k))
  for (let v = 0; v < g.ids.length; v++) {
    if (rows.every(row => row[v] >= 0 && row[v] === row[target])) candidates.add(v)
  }
  return candidates
}

/**
 * Concentric rings by breadth-first depth. A random start tends to trap a mesh in knots it can
 * never pull apart, whereas rings are already roughly the right shape for a planar graph.
 */
function seedPositions(g: Graph) {
  const n = g.ids.length
  const xs = new Float64Array(n)
  const ys = new Float64Array(n)
  const depth = new Int32Array(n).fill(-1)
  const order: number[] = []
  for (let start = 0; start < n; start++) {
    if (depth[start] >= 0) continue
    depth[start] = 0
    order.push(start)
    for (let i = order.length - 1; i < order.length; i++) {
      const v = order[i]
      for (const m of g.adj[v]) {
        if (depth[m] >= 0) continue
        depth[m] = depth[v] + 1
        order.push(m)
      }
    }
  }
  const rings = new Map<number, number[]>()
  for (const v of order) {
    const ring = rings.get(depth[v])
    if (ring) ring.push(v)
    else rings.set(depth[v], [v])
  }
  for (const [d, members] of rings) {
    const radius = d * SPRING
    members.forEach((v, i) => {
      const angle = (i / members.length) * Math.PI * 2
      xs[v] = radius * Math.cos(angle)
      ys[v] = radius * Math.sin(angle)
    })
  }
  return { xs, ys }
}

/**
 * Hop count between every pair of nodes, by breadth-first search from each one. These are the
 * distances the layout aims to reproduce on screen. Pairs in separate components get a distance
 * past the far end of the graph, so the components drift apart instead of overlapping.
 */
function allPairsDistances(g: Graph) {
  const n = g.ids.length
  const dist = new Uint16Array(n * n)
  const queue = new Int32Array(n)
  let far = 1
  for (let src = 0; src < n; src++) {
    const row = src * n
    dist.fill(0, row, row + n)
    let head = 0
    let tail = 0
    queue[tail++] = src
    while (head < tail) {
      const v = queue[head++]
      const next = dist[row + v] + 1
      for (const w of g.adj[v]) {
        if (w === src || dist[row + w] !== 0) continue
        dist[row + w] = next
        if (next > far) far = next
        queue[tail++] = w
      }
    }
  }
  const unreachable = Math.round(far * 1.5)
  for (let i = 0; i < n; i++) {
    const row = i * n
    for (let j = 0; j < n; j++) if (j !== i && dist[row + j] === 0) dist[row + j] = unreachable
  }
  return dist
}

/**
 * One stress-majorization (SMACOF) pass: move each node to the weighted average of where every
 * other node "wants" it, which is its graph distance away along the current direction. Weighting
 * by 1/d² keeps close pairs accurate without letting distant ones dominate. Unlike a local force
 * layout, every pair has a say, so a planar graph can't settle folded over itself.
 */
function stressStep(n: number, dist: Uint16Array, weightSums: Float64Array, xs: Float64Array, ys: Float64Array) {
  for (let i = 0; i < n; i++) {
    const row = i * n
    let numX = 0
    let numY = 0
    const xi = xs[i]
    const yi = ys[i]
    for (let j = 0; j < n; j++) {
      if (j === i) continue
      const target = dist[row + j] * SPRING
      const weight = 1 / (target * target)
      const ex = xi - xs[j]
      const ey = yi - ys[j]
      const norm = Math.sqrt(ex * ex + ey * ey) || 1e-9
      numX += weight * (xs[j] + (target * ex) / norm)
      numY += weight * (ys[j] + (target * ey) / norm)
    }
    xs[i] = numX / weightSums[i]
    ys[i] = numY / weightSums[i]
  }
}

/**
 * Spin the settled layout so its connections line up with the screen axes rather than sitting at
 * whatever angle the layout happened to land on. Averaging each edge angle times four finds the
 * dominant direction modulo 90°, so the two perpendicular families of a mesh reinforce instead of
 * cancelling. An axis-aligned square also needs a much smaller box than a tilted one.
 */
function alignToAxes(g: Graph, xs: Float64Array, ys: Float64Array) {
  let sumCos = 0
  let sumSin = 0
  for (const [a, b] of g.edges) {
    const angle = Math.atan2(ys[b] - ys[a], xs[b] - xs[a])
    sumCos += Math.cos(4 * angle)
    sumSin += Math.sin(4 * angle)
  }
  if (sumCos === 0 && sumSin === 0) return
  const theta = Math.atan2(sumSin, sumCos) / 4
  const cos = Math.cos(-theta)
  const sin = Math.sin(-theta)
  for (let v = 0; v < xs.length; v++) {
    const x = xs[v]
    const y = ys[v]
    xs[v] = x * cos - y * sin
    ys[v] = x * sin + y * cos
  }
}

export const visualize = (canvas: HTMLCanvasElement, input: string, _isTest: boolean) => {
  const graph = fromSolution(input) ?? parse(input)
  const n = graph.ids.length
  const placed = graph.coords.reduce((count, c) => count + (c ? 1 : 0), 0)
  // The node called out in red, and -1 when this data set has no such node.
  const highlight = graph.ids.indexOf(HIGHLIGHT_ID)
  const candidates = candidateNodes(graph, highlight)

  const dpr = window.devicePixelRatio || 1
  let width = 0
  let height = 0
  const ctx = canvas.getContext('2d')!
  const resize = () => {
    width = Math.max(320, window.innerWidth - 32)
    height = Math.max(320, window.innerHeight - 64)
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
  resize()

  if (n === 0) {
    ctx.fillStyle = '#0f0f23'
    ctx.fillRect(0, 0, width, height)
    ctx.fillStyle = '#888'
    ctx.font = '14px ui-monospace, monospace'
    ctx.fillText('No connections in the selected data set.', 20, 32)
    return
  }

  const { xs, ys } = seedPositions(graph)
  const exact = n <= MAX_EXACT
  const dist = exact ? allPairsDistances(graph) : new Uint16Array(0)
  const weightSums = new Float64Array(n)
  if (exact) {
    for (let i = 0; i < n; i++) {
      const row = i * n
      let sum = 0
      for (let j = 0; j < n; j++) {
        if (j === i) continue
        const target = dist[row + j] * SPRING
        sum += 1 / (target * target)
      }
      weightSums[i] = sum
    }
  }
  let step = exact ? 0 : STEPS

  // View: screen = (world - center) * scale + canvas centre.
  let scale = 1
  let centerX = 0
  let centerY = 0
  const fit = () => {
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    for (let v = 0; v < n; v++) {
      if (xs[v] < minX) minX = xs[v]
      if (xs[v] > maxX) maxX = xs[v]
      if (ys[v] < minY) minY = ys[v]
      if (ys[v] > maxY) maxY = ys[v]
    }
    centerX = (minX + maxX) / 2
    centerY = (minY + maxY) / 2
    const margin = 40
    scale = Math.min((width - margin * 2) / Math.max(1, maxX - minX), (height - margin * 2) / Math.max(1, maxY - minY))
    scale = Math.min(scale, 4)
  }
  fit()

  const toScreenX = (x: number) => (x - centerX) * scale + width / 2
  const toScreenY = (y: number) => (y - centerY) * scale + height / 2

  const LABEL_FONT = '8px ui-monospace, Menlo, monospace'
  // Widest id at the label size: ids are only drawn once nodes are at least this far apart on
  // screen, below which 1681 labels overlap into noise and hide the orbs and lines underneath.
  ctx.font = LABEL_FONT
  let labelWidth = 0
  for (const id of graph.ids) labelWidth = Math.max(labelWidth, ctx.measureText(id).width)

  // How long a connection actually ended up, which is what decides whether labels can be read.
  // The layout settles at its own scale, so this is measured rather than assumed to be SPRING.
  let edgeWorld = SPRING
  const measureEdges = () => {
    if (!graph.edges.length) return
    const lengths = graph.edges.map(([a, b]) => Math.hypot(xs[a] - xs[b], ys[a] - ys[b]))
    lengths.sort((p, q) => p - q)
    edgeWorld = lengths[Math.floor(lengths.length / 2)] || SPRING
  }
  measureEdges()

  let dirty = true
  const draw = () => {
    dirty = false
    ctx.fillStyle = '#0f0f23'
    ctx.fillRect(0, 0, width, height)

    ctx.strokeStyle = 'rgba(100, 140, 220, 0.35)'
    ctx.lineWidth = 1
    ctx.beginPath()
    for (const [a, b] of graph.edges) {
      ctx.moveTo(toScreenX(xs[a]), toScreenY(ys[a]))
      ctx.lineTo(toScreenX(xs[b]), toScreenY(ys[b]))
    }
    ctx.stroke()

    // Small orbs: a soft halo under a bright core. Yellow once the node has coordinates, blue for
    // a position part two can't rule out, red for the highlighted one, all with a wider halo so the
    // few of them stand out at a zoom where an orb is barely over two pixels.
    const radius = 2.5
    const orbs = (match: (v: number) => boolean, core: string, halo: string, haloScale: number) => {
      ctx.fillStyle = halo
      ctx.beginPath()
      for (let v = 0; v < n; v++) {
        if (!match(v)) continue
        const sx = toScreenX(xs[v])
        const sy = toScreenY(ys[v])
        ctx.moveTo(sx + radius * haloScale, sy)
        ctx.arc(sx, sy, radius * haloScale, 0, Math.PI * 2)
      }
      ctx.fill()
      ctx.fillStyle = core
      ctx.beginPath()
      for (let v = 0; v < n; v++) {
        if (!match(v)) continue
        const sx = toScreenX(xs[v])
        const sy = toScreenY(ys[v])
        ctx.moveTo(sx + radius, sy)
        ctx.arc(sx, sy, radius, 0, Math.PI * 2)
      }
      ctx.fill()
    }
    orbs(v => v !== highlight && !graph.coords[v] && !candidates.has(v), '#7dffb0', 'rgba(0, 204, 0, 0.22)', 2.4)
    orbs(v => v !== highlight && !!graph.coords[v], '#ffd43b', 'rgba(255, 212, 59, 0.3)', 4)
    orbs(v => v !== highlight && !graph.coords[v] && candidates.has(v), CANDIDATE_CORE, CANDIDATE_HALO, 4)
    // Drawn last so the highlight sits on top of its neighbours' halos.
    orbs(v => v === highlight, '#ff6b6b', 'rgba(255, 107, 107, 0.4)', 5)

    // Ids, skipped when the orbs are packed too tightly for the text to be readable.
    const showLabels = edgeWorld * scale > labelWidth + 3
    if (showLabels) {
      ctx.font = LABEL_FONT
      ctx.textAlign = 'center'
      ctx.textBaseline = 'bottom'
      ctx.lineWidth = 2.5
      ctx.strokeStyle = 'rgba(15, 15, 35, 0.9)'
      ctx.fillStyle = '#e6e6f0'
      for (let v = 0; v < n; v++) {
        if (v === highlight) continue // labelled below instead, in red and at every zoom
        const sx = toScreenX(xs[v])
        const sy = toScreenY(ys[v]) - radius - 2
        if (sx < -40 || sx > width + 40 || sy < -10 || sy > height + 10) continue
        ctx.strokeText(graph.ids[v], sx, sy)
        ctx.fillText(graph.ids[v], sx, sy)
      }
      ctx.textAlign = 'left'
      ctx.textBaseline = 'alphabetic'
    }

    // The highlighted node keeps its id on screen whatever the zoom, since finding it is the point.
    if (highlight >= 0) {
      ctx.font = LABEL_FONT
      ctx.textAlign = 'center'
      ctx.textBaseline = 'bottom'
      ctx.lineWidth = 2.5
      ctx.strokeStyle = 'rgba(15, 15, 35, 0.9)'
      ctx.fillStyle = '#ff6b6b'
      const sx = toScreenX(xs[highlight])
      const sy = toScreenY(ys[highlight]) - radius - 2
      ctx.strokeText(HIGHLIGHT_ID, sx, sy)
      ctx.fillText(HIGHLIGHT_ID, sx, sy)
      ctx.textAlign = 'left'
      ctx.textBaseline = 'alphabetic'
    }

    // Coordinates under the node that has them. While only a handful do these are always drawn,
    // since they're the point of the view; past that they follow the same zoom rule as the ids.
    if (placed && (placed <= ALWAYS_LABEL_LIMIT || showLabels)) {
      ctx.font = LABEL_FONT
      ctx.textAlign = 'center'
      ctx.textBaseline = 'top'
      ctx.lineWidth = 2.5
      ctx.strokeStyle = 'rgba(15, 15, 35, 0.9)'
      for (let v = 0; v < n; v++) {
        const coord = graph.coords[v]
        if (!coord) continue
        const sx = toScreenX(xs[v])
        const sy = toScreenY(ys[v]) + radius + 3
        if (sx < -40 || sx > width + 40 || sy < -10 || sy > height + 10) continue
        const text = `${coord[0]},${coord[1]}`
        ctx.strokeText(text, sx, sy)
        ctx.fillStyle = '#ffd43b'
        ctx.fillText(text, sx, sy)
      }
      ctx.textAlign = 'left'
      ctx.textBaseline = 'alphabetic'
    }

    ctx.font = '12px ui-monospace, Menlo, monospace'
    ctx.fillStyle = '#8888a0'
    const state = !exact
      ? `too many nodes to lay out (over ${MAX_EXACT})`
      : step < STEPS
        ? `settling ${Math.round((step / STEPS) * 100)}%`
        : 'settled'
    const target = highlight >= 0 ? `node ${HIGHLIGHT_ID} in red` : `no node ${HIGHLIGHT_ID} here`
    const narrowed = candidates.size ? ` · ${candidates.size} candidate${candidates.size === 1 ? '' : 's'} in blue` : ''
    ctx.fillText(
      `${n} nodes · ${graph.edges.length} connections · ${placed} with coordinates · ${target}${narrowed} · ${state}`,
      12,
      20,
    )
    ctx.fillText('drag to pan · wheel to zoom · double-click to fit', 12, 36)
    if (!showLabels && step >= STEPS) ctx.fillText('zoom in for node ids', 12, 52)
  }

  const frame = () => {
    if (step < STEPS) {
      // Two passes per frame: a pass is O(n²), so this trades a little smoothness for settling fast.
      for (let i = 0; i < 2 && step < STEPS; i++, step++) stressStep(n, dist, weightSums, xs, ys)
      if (step >= STEPS) {
        alignToAxes(graph, xs, ys)
        measureEdges()
      }
      fit()
      dirty = true
    }
    if (dirty) draw()
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)

  window.addEventListener('resize', () => {
    resize()
    fit()
    dirty = true
  })

  canvas.addEventListener('wheel', e => {
    e.preventDefault()
    const rect = canvas.getBoundingClientRect()
    const px = e.clientX - rect.left
    const py = e.clientY - rect.top
    // Keep the world point under the cursor pinned while zooming.
    const worldX = (px - width / 2) / scale + centerX
    const worldY = (py - height / 2) / scale + centerY
    scale = Math.min(40, Math.max(0.05, scale * (e.deltaY < 0 ? 1.12 : 1 / 1.12)))
    centerX = worldX - (px - width / 2) / scale
    centerY = worldY - (py - height / 2) / scale
    dirty = true
  })

  let dragging: { x: number; y: number } | null = null
  canvas.addEventListener('mousedown', e => {
    dragging = { x: e.clientX, y: e.clientY }
    canvas.style.cursor = 'grabbing'
  })
  window.addEventListener('mousemove', e => {
    if (!dragging) return
    centerX -= (e.clientX - dragging.x) / scale
    centerY -= (e.clientY - dragging.y) / scale
    dragging = { x: e.clientX, y: e.clientY }
    dirty = true
  })
  window.addEventListener('mouseup', () => {
    dragging = null
    canvas.style.cursor = 'grab'
  })
  canvas.addEventListener('dblclick', () => {
    fit()
    dirty = true
  })
  canvas.style.cursor = 'grab'
}

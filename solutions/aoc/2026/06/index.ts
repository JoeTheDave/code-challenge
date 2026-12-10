// Advent of Code | 2026 | Day 6 | Obscured Airfield
// https://adventofcode.com/2026/day/6

class Node {
  id: string
  connections: Node[]
  searchDistance: number | null
  x: number | null
  y: number | null

  constructor(id: string) {
    this.id = id
    this.connections = []
    this.searchDistance = null
    this.x = null
    this.y = null
  }

  addConnection = (node: Node) => {
    if (!this.connections.some(n => n.id === node.id)) {
      this.connections.push(node)
    }
  }

  setCoordinates = (x: number, y: number) => {
    this.x = x
    this.y = y
  }
}

class Grid {
  nodes: Node[]

  constructor(data: string[]) {
    this.nodes = []
    data.forEach(instruction => {
      const [src, destinations] = instruction.split('-')
      destinations.split(',').forEach(dest => {
        this.makeConnection(src, dest)
      })
    })
  }

  makeConnection = (node1Id: string, node2Id: string) => {
    const node1 = this.findNode(node1Id)
    const node2 = this.findNode(node2Id)
    node1.addConnection(node2)
    node2.addConnection(node1)
  }

  findNode = (nodeId: string) => {
    const existingNode = this.nodes.find(n => n.id === nodeId)
    if (!existingNode) {
      const newNode = new Node(nodeId)
      this.nodes.push(newNode)
      return newNode
    }
    return existingNode
  }

  pathFind = () => {
    let headNodes = this.nodes.filter(n => n.connections.length === 2)
    headNodes.forEach(n => (n.searchDistance = 0))
    let iteration = 0
    do {
      headNodes = this.nodes.filter(
        n => n.searchDistance === null && n.connections.some(c => c.searchDistance !== null),
      )
      iteration++
      headNodes.forEach(n => (n.searchDistance = iteration))
    } while (headNodes.length > 0)
  }

  clearSearch = () => {
    this.nodes.forEach(n => (n.searchDistance = null))
  }
}

export const partOne = (input: string) => {
  const data = input.split('\n')
  const grid = new Grid(data)
  grid.pathFind()
  return grid.nodes.sort((a, b) => (b.searchDistance || 0) - (a.searchDistance || 0))[0].id
}

export const partTwo = (input: string) => {
  const grid = new Grid(input.split('\n'))
  grid.findNode('1').setCoordinates(47, 30)
  grid.findNode('2').setCoordinates(29, 59)
  grid.findNode('3').setCoordinates(56, 35)

  const knownNodes = grid.nodes
    .filter(n => n.x !== null && n.y !== null)
    .sort((a, b) => parseInt(a.id) - parseInt(b.id))

  const distancesFromSource = knownNodes.map(node => {
    grid.clearSearch()
    node.searchDistance = 0
    let edgeNodes: Node[] = []
    let iteration = 0
    do {
      iteration++
      edgeNodes = grid.nodes.filter(
        n => n.searchDistance === null && n.connections.some(c => c.searchDistance !== null),
      )
      edgeNodes.forEach(n => (n.searchDistance = iteration))
    } while (!edgeNodes.some(n => n.id === '2026'))
    return edgeNodes.find(n => n.id === '2026')?.searchDistance as number
  })
  console.log(knownNodes, distancesFromSource)

  // for (let a = 0; a <= distancesFromSource[0]; a++) {
  //   for (let b = 0; b <= distancesFromSource[1]; b++) {
  //     for (let c = 0; c <= distancesFromSource[2]; c++) {
  //       for (let i = 0; i <= parseInt('111111', 2); i++) {
  //         const signs = i.toString(2).padStart(6, '0').split('')
  //         const aX = (knownNodes[0].x as number) + a * (signs[0] === '1' ? 1 : -1)
  //         const aY = (knownNodes[0].y as number) + (distancesFromSource[0] - a) * (signs[1] === '1' ? 1 : -1)
  //         const bX = (knownNodes[1].x as number) + b * (signs[2] === '1' ? 1 : -1)
  //         const bY = (knownNodes[1].y as number) + (distancesFromSource[1] - b) * (signs[3] === '1' ? 1 : -1)
  //         const cX = (knownNodes[2].x as number) + c * (signs[4] === '1' ? 1 : -1)
  //         const cY = (knownNodes[2].y as number) + (distancesFromSource[2] - c) * (signs[5] === '1' ? 1 : -1)
  //         if (aX === bX && aX === cX && aY === bY && aY === cY) {
  //           console.log(`${aX},${aY}`)
  //         }
  //       }
  //     }
  //   }
  // }

  for (let a = 0; a <= distancesFromSource[0]; a++) {
    for (let i = 0; i <= parseInt('11', 2); i++) {
      const [sX, sY] = i
        .toString(2)
        .padStart(2, '0')
        .split('')
        .map(s => (s === '1' ? 1 : -1))
      const x = a * sX
      const y = (distancesFromSource[0] - a) * sY
      const targetX = (knownNodes[0].x as number) + x
      const targetY = (knownNodes[0].y as number) + y

      if (
        Math.abs((knownNodes[1].x as number) - targetX) + Math.abs((knownNodes[1].y as number) - targetY) ===
          distancesFromSource[1] &&
        Math.abs((knownNodes[2].x as number) - targetX) + Math.abs((knownNodes[2].y as number) - targetY) ===
          distancesFromSource[2]
      ) {
        console.log(`${targetX},${targetY}`)
      }
    }
  }
}

export const buildGrid = (input: string) => {
  const grid = new Grid(input.split('\n'))
  grid.findNode('1').setCoordinates(47, 30)
  grid.findNode('2').setCoordinates(29, 59)
  grid.findNode('3').setCoordinates(56, 35)
  return grid
}

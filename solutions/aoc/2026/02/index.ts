// Advent of Code | 2026 | Day 2 | Fulminating Farmland
// https://adventofcode.com/2026/day/2

class ProgramRunner {
  program: string
  path: string
  distance: number
  currentPosition: string

  constructor(program: string) {
    this.program = program
    this.path = 'roygbv'
    this.distance = 0
    this.currentPosition = 'r'
  }

  execute = () => {
    this.program.split('').forEach(step => {
      const positionIdx = this.path.indexOf(this.currentPosition)
      const destinationIdx = this.path.indexOf(step)
      const advance =
        positionIdx < destinationIdx ? destinationIdx - positionIdx : destinationIdx - positionIdx + 6
      this.distance += advance
      this.currentPosition = step
    })
  }

  rearrange = () => {
    const counts: Record<string, number> = { r: 0, o: 0, y: 0, g: 0, b: 0, v: 0 }
    this.program.split('').forEach(step => {
      counts[step] = counts[step] + 1
    })
    this.program = ''
    'rvbgyo'.split('').forEach(key => {
      this.program = this.program + new Array(counts[key]).fill(key).join('')
    })
  }
}

export const partOne = (input: string) => {
  const program = input.split('\n')[0]
  const programRunner = new ProgramRunner(program)
  programRunner.execute()
  return programRunner.distance
}

export const partTwo = (input: string) => {
  const program = input.split('\n')[0]
  const programRunner = new ProgramRunner(program)
  programRunner.rearrange()
  programRunner.execute()
  return programRunner.distance
}

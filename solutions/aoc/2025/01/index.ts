// Advent of Code | 2025 | Day 1 | Secret Entrance
// https://adventofcode.com/2025/day/1

interface DialInstruction {
  direction: string
  magnitude: number
}

class Dial {
  instructions: DialInstruction[]
  dialPosition: number
  zeroCount: number
  zeroPasses: number

  constructor(rawInstructions: string[]) {
    this.instructions = rawInstructions.map(instruction => ({
      direction: instruction.charAt(0),
      magnitude: parseInt(instruction.substring(1, instruction.length)),
    }))
    this.dialPosition = 50
    this.zeroCount = 0
    this.zeroPasses = 0
    this.instructions.forEach(instruction => this.executeInstruction(instruction))
  }

  executeInstruction = (instruction: DialInstruction) => {
    const step = instruction.direction === 'R' ? 1 : -1
    for (let i = 1; i <= instruction.magnitude; i++) {
      this.dialPosition += step
      if (this.dialPosition === -1) {
        this.dialPosition = 99
      }
      if (this.dialPosition === 100) {
        this.dialPosition = 0
      }
      if (this.dialPosition === 0) {
        this.zeroPasses++
      }
    }
    if (this.dialPosition === 0) {
      this.zeroCount++
    }
  }
}

export const partOne = (input: string) => {
  const dial = new Dial(input.split('\n'))
  return dial.zeroCount
}

export const partTwo = (input: string) => {
  const dial = new Dial(input.split('\n'))
  return dial.zeroPasses
}

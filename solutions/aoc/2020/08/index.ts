// Advent of Code | 2020 | Day 8 | Handheld Halting
// https://adventofcode.com/2020/day/8

class ConsoleBootSystem {
  instructions: string[]
  accumulator: number
  cursor: number
  instructionLog: number[]

  constructor(instructions: string[]) {
    this.instructions = instructions
    this.accumulator = 0
    this.cursor = 0
    this.instructionLog = []
  }

  execute = () => {
    do {
      const [command, rawValue] = this.instructions[this.cursor].split(' ')
      const value = parseInt(rawValue)
      console.log(command, value)
      if (command === 'jmp') {
        this.cursor += value
      }
      if (command === 'nop') {
        this.cursor++
      }
      if (command === 'acc') {
        this.accumulator += value
        this.cursor++
      }
    } while (!this.instructionLog.includes(this.cursor))
    console.log('Done')
  }
}

export const partOne = (input: string) => {
  const instructions = input.split('\n')
  const consoleBootSystem = new ConsoleBootSystem(instructions)
  consoleBootSystem.execute()
  console.log(consoleBootSystem)
  return consoleBootSystem.accumulator
}

export const partTwo = (input: string) => {
  const lines = input.split('\n')
  return null
}

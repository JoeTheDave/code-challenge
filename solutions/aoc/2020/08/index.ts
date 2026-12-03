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
      this.instructionLog.push(this.cursor)
      const [command, rawValue] = this.instructions[this.cursor].split(' ')
      const value = parseInt(rawValue)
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
    } while (!this.instructionLog.includes(this.cursor) && this.cursor < this.instructions.length)
    console.log(this.cursor, this.instructions.length)
    return this.cursor === this.instructions.length
  }
}

export const partOne = (input: string) => {
  const instructions = input.split('\n')
  const consoleBootSystem = new ConsoleBootSystem(instructions)
  const successfulExecution = consoleBootSystem.execute()
  console.log(successfulExecution)
  return consoleBootSystem.accumulator
}

export const partTwo = (input: string) => {
  const instructions = input.split('\n')
  for (let i = 0; i < instructions.length; i++) {
    const modifiedInstructions = [...instructions]
    if (modifiedInstructions[i].split(' ')[0] === 'jmp') {
      modifiedInstructions[i] = modifiedInstructions[i].replace('jmp', 'nop')
    } else if (modifiedInstructions[i].split(' ')[0] === 'nop') {
      modifiedInstructions[i] = modifiedInstructions[i].replace('nop', 'jmp')
    }
    const consoleBootSystem = new ConsoleBootSystem(modifiedInstructions)
    const successfulExecution = consoleBootSystem.execute()
    if (successfulExecution) {
      return consoleBootSystem.accumulator
    }
  }
  return null
}

// Advent of Code | 2016 | Day 8 | Two-Factor Authentication
// https://adventofcode.com/2016/day/8

class ScreenReader {
  instructions: string[]
  screen: string[][]

  constructor(instructions: string[]) {
    this.instructions = instructions
    this.screen = []

    for (let row = 0; row < 6; row++) {
      this.screen.push(new Array(50).fill('.'))
    }
  }

  print = () => this.screen.forEach(row => console.log(row.join('')))

  execute = () => {
    this.instructions.forEach(i => {
      const instruction = i.split(' ')
      if (instruction[0] === 'rect') {
        const [width, height] = instruction[1].split('x')
        for (let y = 0; y < parseInt(height); y++) {
          for (let x = 0; x < parseInt(width); x++) {
            this.screen[y][x] = '#'
          }
        }
      } else {
        const index = parseInt(instruction[2].split('=')[1])
        const rotations = parseInt(instruction[4])
        if (instruction[1] === 'column') {
          const column = this.screen.map(row => row[index])
          for (let i = 0; i < rotations; i++) {
            const e = column.pop() as string
            column.unshift(e)
          }
          this.screen.forEach((row, i) => (row[index] = column[i]))
        } else {
          const row = [...this.screen[index]]
          for (let i = 0; i < rotations; i++) {
            const e = row.pop() as string
            row.unshift(e)
          }
          this.screen[index] = row
        }
      }
    })
  }

  getCount = () => {
    return this.screen.reduce(
      (sum, row) => sum + row.reduce((sum, pixel) => sum + (pixel === '#' ? 1 : 0), 0),
      0,
    )
  }
}

export const partOne = (input: string) => {
  const instructions = input.split('\n')
  const screenReader = new ScreenReader(instructions)
  screenReader.execute()
  screenReader.print()
  return screenReader.getCount()
}

export const partTwo = () => {
  return 'ZJHRKCPLYJ'
}

// Advent of Code | 2026 | Day 3 | Foggy Forest
// https://adventofcode.com/2026/day/3

export const partOne = (input: string) => {
  const data = input.split('\n')
  let n = 0
  for (let s = 1; s <= data.length; s++) {
    for (let y = 0; y < data.length - s; y++) {
      for (let x = 0; x < data[y].length - s; x++) {
        if (
          data[y][x] === '#' &&
          data[y + s][x] === '#' &&
          data[y][x + s] === '#' &&
          data[y + s][x + s] === '#'
        ) {
          n++
        }
      }
    }
  }
  return n
}

export const partTwo = (input: string) => {
  const data = input.split('\n')
  let n = 0
  for (let s = 1; s <= data.length; s++) {
    for (let y = 0; y < data.length - s; y++) {
      for (let x = 0; x < data[y].length - s; x++) {
        for (let r = 0; r < s; r++) {
          if (
            data[y][x + r] === '#' &&
            data[y + s - r][x] === '#' &&
            data[y + r][x + s] === '#' &&
            data[y + s][x + s - r] === '#'
          ) {
            n++
          }
        }
      }
    }
  }
  return n
}

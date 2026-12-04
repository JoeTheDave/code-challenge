// Advent of Code | 2026 | Day 1 | Dusty Shed
// https://adventofcode.com/2026/day/1

const getNumberCounts = (numbers: string[]) => {
  return numbers.reduce<Record<string, number>>((counts, number) => {
    counts[number] = (counts[number] ?? 0) + 1
    return counts
  }, {})
}

export const partOne = (input: string) => {
  const numbers = input.split('\n')
  const numberCounts = getNumberCounts(numbers)
  const sortedNumbers = Object.keys(numberCounts)
    .sort((a, b) => numberCounts[b] - numberCounts[a])
    .slice(0, 3)
  return sortedNumbers.reduce((product, number) => product * parseInt(number), 1)
}

export const partTwo = (input: string) => {
  const numbers = input.split('\n')
  const numberCounts = getNumberCounts(numbers)
  const sortedNumbers = Object.keys(numberCounts)
    .sort((a, b) => numberCounts[a] - numberCounts[b])
    .slice(0, 3)
  return sortedNumbers.reduce((product, number) => product * parseInt(number), 1)
}

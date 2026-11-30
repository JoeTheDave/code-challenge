// Advent of Code | 2016 | Day 7 | Internet Protocol Version 7
// https://adventofcode.com/2016/day/7

const deconstructIP = (ip: string) => {
  console.log(ip)
  const hypernetSequences: string[] = []
  do {
    const sequence = ip.slice(ip.indexOf('['), ip.indexOf(']') + 1)
    ip = ip.split(sequence).join('|')
    hypernetSequences.push(sequence)
  } while (ip.indexOf('[') > 0)
  const standardSequences: string[] = ip.split('|')
  console.log(standardSequences, hypernetSequences)
}

export const partOne = (input: string) => {
  const lines = input.split('\n')
  deconstructIP(lines[0])
  return null
}

export const partTwo = (input: string) => {
  const lines = input.split('\n')
  return null
}

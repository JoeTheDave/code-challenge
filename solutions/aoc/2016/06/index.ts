// Advent of Code | 2016 | Day 6 | Signals and Noise
// https://adventofcode.com/2016/day/6

const compileCharacterCounts = (data: string[]) => {
  const charCounts = []
  for (var n = 0; n < data[0].length; n++) {
    const charCount = data
      .map(d => d[n])
      .reduce<Record<string, number>>((sets, char) => {
        sets[char] = (sets[char] || 0) + 1
        return sets
      }, {})
    charCounts.push(charCount)
  }
  return charCounts
}

export const partOne = (input: string) => {
  const data = input.split('\n')
  const characterCounts = compileCharacterCounts(data)
  return characterCounts.map(d => Object.keys(d).sort((a, b) => d[b] - d[a])[0]).join('')
}

export const partTwo = (input: string) => {
  const data = input.split('\n')
  const characterCounts = compileCharacterCounts(data)
  return characterCounts.map(d => Object.keys(d).sort((a, b) => d[a] - d[b])[0]).join('')
}

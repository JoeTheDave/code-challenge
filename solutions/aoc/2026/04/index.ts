// Advent of Code | 2026 | Day 4 | Perilous Pier
// https://adventofcode.com/2026/day/4

import { uniq } from 'lodash-es'

class MetaCode {
  code: string
  specialCharacters: string[]
  instructionSet: string

  constructor(code: string) {
    this.code = code
    this.specialCharacters = code.match(/[^?]/g) ?? []
    this.instructionSet = ''
  }

  setInstructionSet = (instructionSet: string) => {
    this.instructionSet = instructionSet
  }

  testInstructionSet = (instructionSet: string) => {
    for (let i = 0; i < this.code.length; i++) {
      if (this.code[i] !== '?' && this.code[i] !== instructionSet[i % instructionSet.length]) {
        return false
      }
    }
    return true
  }

  hasInstructionSet = () => {
    return this.instructionSet !== ''
  }
}

class CodeManager {
  codes: MetaCode[]
  resolved: string[]
  pending: string[]

  constructor(codes: string[]) {
    this.codes = codes.map(code => new MetaCode(code))
    this.resolved = []
    this.pending = []
  }

  processCodes = () => {
    this.codes.forEach(metaCode => {
      const uniqueCharacters = uniq(metaCode.specialCharacters)
      if (uniqueCharacters.length === 0) {
        metaCode.setInstructionSet('x')
      } else if (uniqueCharacters.length === 1) {
        metaCode.setInstructionSet(metaCode.specialCharacters[0])
      } else {
        for (
          let instructionSetLength = uniqueCharacters.length;
          instructionSetLength <= metaCode.code.length;
          instructionSetLength++
        ) {
          const maxIteration = parseInt(
            new Array(instructionSetLength).fill(`${uniqueCharacters.length - 1}`).join(''),
            uniqueCharacters.length,
          )
          for (let i = 0; i <= maxIteration; i++) {
            const proposedInstructionSet = i
              .toString(uniqueCharacters.length)
              .padStart(instructionSetLength, '0')
              .split('')
              .map(idx => uniqueCharacters[parseInt(idx)])
              .join('')
            if (metaCode.testInstructionSet(proposedInstructionSet)) {
              metaCode.setInstructionSet(proposedInstructionSet)
              break
            }
          }
          if (metaCode.hasInstructionSet()) {
            break
          }
        }
      }
    })
    this.resolved = this.codes
      .filter(metaCode => metaCode.hasInstructionSet())
      .map(metaCode => `${metaCode.code} | ${metaCode.instructionSet}`)
    this.pending = this.codes.filter(metaCode => !metaCode.hasInstructionSet()).map(metaCode => metaCode.code)
  }
}

export const partOne = (input: string) => {
  const codes = input.split('\n')
  const manager = new CodeManager(codes)
  manager.processCodes()
  return manager.codes.reduce((sum, code) => sum + code.instructionSet.length, 0)
}

export const partTwo = (input: string) => {
  const code = input.split('\n').join('')
  const uniqueCharacters = uniq(code.match(/[^?]/g))
  let answer = 0
  for (
    let instructionLength = uniqueCharacters.length;
    instructionLength <= code.length;
    instructionLength++
  ) {
    const instructions = new Array(instructionLength).fill('?')
    for (let i = 0; i < code.length; i++) {
      const instructionIdx = i % instructionLength
      if (code[i] === '?') {
        continue
      } else {
        // code index is a character
        if (instructions[instructionIdx] === '?') {
          instructions[instructionIdx] = code[i]
          continue
        } else {
          // instruction index is a character
          if (instructions[instructionIdx] === code[i]) {
            if (i === code.length - 1) {
              answer = instructionLength
            }
            continue
          } else {
            break
          }
        }
      }
    }
    if (answer) {
      break
    }
  }

  return answer
}

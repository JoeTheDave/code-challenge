// Advent of Code | 2026 | Day 5 | Rhythmic Factory
// https://adventofcode.com/2026/day/5

import { uniq } from 'lodash-es'

const evaluateButtonPress = (button: string, value: number, limited?: boolean) => {
  let val = value
  if (/^\[\d+\]$/.test(button)) {
    val = parseInt(`${value}${button.substring(1, button.length - 1)}`)
  }
  if (/^\[\*\d+\]$/.test(button)) {
    val = value * parseInt(button.substring(2, button.length - 1))
  }
  if (/^\[\/\d+\]$/.test(button)) {
    val = Math.floor(value / parseInt(button.substring(2, button.length - 1)))
  }
  if (/^\[\d+->\d+\]$/.test(button)) {
    const [a, b] = button.substring(1, button.length - 1).split('->')
    val = parseInt(value.toString().replaceAll(a, b))
  }
  if (/^\[oct\]$/.test(button)) {
    val = parseInt(value.toString(8))
  }
  if (/^\[bksp\]$/.test(button)) {
    val = parseInt(value.toString().substring(0, value.toString().length - 1) || '0')
  }
  return limited && val.toString().length > 4 ? value : val
}

export const partOne = (input: string) => {
  const buttons = input.split(' ')
  const buttonPushes = 3
  const maxIteration = parseInt(new Array(buttonPushes).fill(buttons.length - 1).join(''), buttons.length)
  const results: number[] = []
  for (let i = 0; i <= maxIteration; i++) {
    const buttonselection = i
      .toString(buttons.length)
      .padStart(buttonPushes, '0')
      .split('')
      .map(idx => buttons[parseInt(idx)])
    const displayValue = buttonselection.reduce((value, button) => {
      return evaluateButtonPress(button, value)
    }, 0)
    results.push(displayValue)
  }
  return uniq(results).reduce((sum, num) => sum + num, 0)
}

export const partTwo = (input: string) => {
  const buttons = input.split(' ')
  let results: number[] = [0]
  let escape = false
  let iteration = 0
  do {
    const newResults: number[] = []
    results.forEach(value => {
      buttons.forEach(button => {
        const val = evaluateButtonPress(button, value, true)
        if (!results.includes(val) && !newResults.includes(val)) {
          newResults.push(val)
        }
      })
    })
    escape = newResults.length === 0
    results = [...results, ...newResults]
    iteration++
  } while (!escape)

  return results.reduce((sum, num) => sum + num, 0)
}

// Advent of Code | 2026 | Day 5 | Rhythmic Factory
// https://adventofcode.com/2026/day/5

import { uniq } from 'lodash-es'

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
      if (/^\[\d+\]$/.test(button)) {
        value = parseInt(`${value}${button.substring(1, button.length - 1)}`)
      }
      if (/^\[\*\d+\]$/.test(button)) {
        value *= parseInt(button.substring(2, button.length - 1))
      }
      if (/^\[\/\d+\]$/.test(button)) {
        value = Math.floor(value / parseInt(button.substring(2, button.length - 1)))
      }
      if (/^\[\d+->\d+\]$/.test(button)) {
        const [a, b] = button.substring(1, button.length - 1).split('->')
        value = parseInt(value.toString().replaceAll(a, b))
      }
      if (/^\[oct\]$/.test(button)) {
        value = parseInt(value.toString(8))
      }
      if (/^\[bksp\]$/.test(button)) {
        const val = value.toString()
        value = parseInt(val.substring(0, val.length - 1) || '0')
      }
      return value
    }, 0)
    results.push(displayValue)
  }
  return uniq(results).reduce((sum, num) => sum + num, 0)
}

export const partTwo = (input: string) => {
  const lines = input.split('\n')
  return null
}

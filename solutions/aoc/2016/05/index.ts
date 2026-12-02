// Advent of Code | 2016 | Day 5 | How About a Nice Game of Chess?
// https://adventofcode.com/2016/day/5

import { createHash } from 'node:crypto'

export const partOne = (input: string) => {
  const data = input.split('\n')
  const password: string[] = []
  let i = 0
  do {
    const hash = createHash('md5').update(`${data}${i}`).digest('hex')
    if (hash.substring(0, 5) === '00000') {
      password.push(hash[5])
    }
    i++
  } while (password.length < 8)
  return password.join('')
}

export const partTwo = (input: string) => {
  const data = input.split('\n')
  const password: string[] = new Array(8).fill('')
  let i = 0
  do {
    const hash = createHash('md5').update(`${data}${i}`).digest('hex')
    if (hash.substring(0, 5) === '00000') {
      const position = parseInt(hash[5])
      if (position < 8 && password[position] === '') {
        password[position] = hash[6]
        console.log(password)
      }
    }
    i++
  } while (password.join('').length < 8)
  return password.join('')
}

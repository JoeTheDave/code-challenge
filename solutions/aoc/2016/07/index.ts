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
  return { standardSequences, hypernetSequences }
}

const hasAutonomousBridgeBypassAnnotation = (ipFragment: string) => {
  if (ipFragment.length < 4) {
    return false
  }
  for (let i = 0; i <= ipFragment.length - 4; i++) {
    const scan = ipFragment.substring(i, i + 4)
    console.log(scan)

    if (scan[0] === scan[3] && scan[1] === scan[2] && scan[0] !== scan[1]) {
      return true
    }
  }
  return false
}

const ipSupportsTLS = () => {}

export const partOne = (input: string) => {
  const lines = input.split('\n')
  const ipFragments = deconstructIP(lines[0])
  console.log(ipFragments)

  return null
}

export const partTwo = (input: string) => {
  const lines = input.split('\n')
  return null
}

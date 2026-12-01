// Advent of Code | 2016 | Day 7 | Internet Protocol Version 7
// https://adventofcode.com/2016/day/7

const deconstructIP = (ip: string) => {
  const hypernetSequences: string[] = []
  do {
    const sequence = ip.slice(ip.indexOf('['), ip.indexOf(']') + 1)
    ip = ip.split(sequence).join('|')
    hypernetSequences.push(sequence.substring(1, sequence.length - 1))
  } while (ip.indexOf('[') > 0)
  const standardSequences: string[] = ip.split('|')
  return { standardSequences, hypernetSequences }
}

const hasAutonomousBridgeBypassAnnotation = (ipSequence: string) => {
  if (ipSequence.length < 4) {
    return false
  }
  for (let i = 0; i <= ipSequence.length - 4; i++) {
    const scan = ipSequence.substring(i, i + 4)
    if (scan[0] === scan[3] && scan[1] === scan[2] && scan[0] !== scan[1]) {
      return true
    }
  }
  return false
}

const ipSupportsTLS = (ip: string) => {
  const ipSequences = deconstructIP(ip)
  return (
    ipSequences.standardSequences.some(sequence => hasAutonomousBridgeBypassAnnotation(sequence)) &&
    ipSequences.hypernetSequences.every(sequence => !hasAutonomousBridgeBypassAnnotation(sequence))
  )
}

const ipSupportsSSL = (ip: string) => {
  const ipSequences = deconstructIP(ip)
}

export const partOne = (input: string) => {
  const ipList = input.split('\n')
  return ipList.filter(ip => ipSupportsTLS(ip)).length
}

export const partTwo = (input: string) => {
  const ipList = input.split('\n')
  return ipList.filter(ip => ipSupportsSSL(ip)).length
}

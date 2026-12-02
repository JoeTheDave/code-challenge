// Advent of Code | 2016 | Day 9 | Explosives in Cyberspace
// https://adventofcode.com/2016/day/9

class FileDecompressor {
  compressedFile: string
  uncompressed: string

  constructor(compressedFile: string) {
    this.compressedFile = compressedFile
    this.uncompressed = ''
  }

  execute = () => {
    do {
      if (this.compressedFile[0] === '(') {
        const marker = this.compressedFile.substring(
          this.compressedFile.indexOf('('),
          this.compressedFile.indexOf(')') + 1,
        )
        this.compressedFile = this.compressedFile.substring(marker.length)
        const [length, iterations] = marker
          .substring(1, marker.length - 1)
          .split('x')
          .map(n => parseInt(n))
        const sequence = this.compressedFile.substring(0, length)
        for (let i = 0; i < iterations; i++) {
          this.uncompressed += sequence
        }
        this.compressedFile = this.compressedFile.substring(length)
      } else {
        const data = this.compressedFile.substring(0, this.compressedFile.indexOf('('))
        this.uncompressed += data
        this.compressedFile = this.compressedFile.substring(data.length)
      }
    } while (this.compressedFile.indexOf('(') > -1)
  }
}

export const partOne = (input: string) => {
  const compressedFile = input.split('\n')[0]
  const decompressor = new FileDecompressor(compressedFile)
  decompressor.execute()
  return decompressor.uncompressed.length
}

export const partTwo = (input: string) => {
  const lines = input.split('\n')
  return null
}

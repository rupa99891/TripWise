import fs from 'node:fs'
import path from 'node:path'

const map = JSON.parse(fs.readFileSync(path.resolve('backend/src/seed/image-map.json'), 'utf8'))
const file = path.resolve('backend/src/seed/seed-data.ts')
const src = fs.readFileSync(file, 'utf8')
const lines = src.split('\n')

const start = lines.findIndex((l) => /destinationGroups\s*[:=]/.test(l))
if (start < 0) throw new Error('destinationGroups not found')

let type = null
let lastName = null
let replaced = 0
let missing = []

for (let i = start; i < lines.length; i++) {
  const l = lines[i]
  if (/^\s*destination:\s*\{/.test(l)) { type = 'destination'; lastName = null; continue }
  if (/^\s*hotels:\s*\[/.test(l)) { type = 'hotel'; lastName = null; continue }
  if (/^\s*restaurants:\s*\[/.test(l)) { type = 'restaurant'; lastName = null; continue }
  if (/^\s*attractions:\s*\[/.test(l)) { type = 'attraction'; lastName = null; continue }

  const nm = l.match(/^\s*name:\s*'((?:[^'\\]|\\.)*)'/)
  if (nm) { lastName = nm[1].replace(/\\'/g, "'"); continue }

  const im = l.match(/^(\s*image:\s*')((?:[^'\\]|\\.)*)'/)
  if (im && type && lastName) {
    const key = type + ':' + lastName
    const entry = map[key]
    if (entry && entry.url) {
      lines[i] = im[1] + entry.url + "'" + l.slice(im[0].length)
      replaced++
    } else {
      missing.push(key)
    }
    lastName = null
  }
}

if (missing.length) {
  console.log('MISSING', missing.length)
  missing.slice(0, 40).forEach((m) => console.log('  ' + m))
}
fs.writeFileSync(file, lines.join('\n'))
console.log('REPLACED', replaced)

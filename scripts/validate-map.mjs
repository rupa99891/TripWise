import fs from 'node:fs'
import path from 'node:path'

const map = JSON.parse(fs.readFileSync(path.resolve('backend/src/seed/image-map.json'), 'utf8'))
const UA = 'TripWise-detail-image-fix/1.0 (dev@example.org)'

async function verify(u) {
  for (const m of ['HEAD', 'GET']) {
    try { const r = await fetch(u, { method: m, headers: { 'User-Agent': UA } }); if (r.ok) return r.status } catch {}
  }
  return 0
}

const keys = Object.keys(map)
const groups = { destination: [], attraction: [], restaurant: [], hotel: [], other: [] }
for (const k of keys) groups[k.split(':')[0]]?.push(k)

let bad = 0
const results = []
for (const k of keys) {
  const s = await verify(map[k].url)
  if (!s) bad++
  results.push(`${s ? 'OK ' : 'BAD'} ${k}  ->  ${map[k].title}`)
}

for (const g of ['destination', 'attraction', 'restaurant', 'hotel', 'other']) {
  if (!groups[g].length) continue
  console.log(`\n### ${g.toUpperCase()} (${groups[g].length})`)
  for (const k of groups[g]) console.log(`  ${k.padEnd(48)} ${map[k].title}`)
}
const titles = keys.map((k) => map[k].title)
const dupes = [...new Set(titles.filter((t, i) => titles.indexOf(t) !== i))]
console.log(`\nTOTAL=${keys.length} BAD=${bad} DUPLICATES=${JSON.stringify(dupes)}`)
fs.writeFileSync(path.resolve('scripts/_liveness.txt'), results.join('\n'))

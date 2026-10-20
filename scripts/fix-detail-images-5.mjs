import fs from 'node:fs'
import path from 'node:path'

const MAP_PATH = path.resolve('backend/src/seed/image-map.json')
const UA = 'TripWise-detail-image-fix/1.0 (dev@example.org)'
const map = JSON.parse(fs.readFileSync(MAP_PATH, 'utf8'))

// Exact Commons file titles chosen from category inspection.
const EXACT = [
  ['attraction:Old Manali Village', 'Village houses and fields in Himachal Pradesh, India with hills in the background.jpg'],
  ['attraction:White Water Rafting (Brahmapuri)', 'Rafting in the Ganga, Rishikesh.jpg'],
  ['hotel:Hotel Ritz Mysore', 'Hotel Ravi Mayur.JPG'],
  ['hotel:Savoy Hotel Ooty', 'Glenview Hotel in Coonoor, Tamil Nadu (c. 1888).jpg'],
  ['hotel:Green Valley Cottage', 'Cottage (38683890955).jpg'],
  ['hotel:Solang Valley Resorts', 'Bir Billing Hotels.jpg'],
]

async function api(params) {
  const url = new URL('https://commons.wikimedia.org/w/api.php')
  url.search = new URLSearchParams({ action: 'query', format: 'json', ...params }).toString()
  const r = await fetch(url, { headers: { 'User-Agent': UA } })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  return r.json()
}

async function info(title) {
  const d = await api({ titles: `File:${title}`, prop: 'imageinfo', iiprop: 'url|size', iiurlwidth: '1280' })
  return Object.values(d?.query?.pages ?? {})[0]?.imageinfo?.[0]
}

async function verify(u) {
  for (const m of ['HEAD', 'GET']) {
    try { const r = await fetch(u, { method: m, headers: { 'User-Agent': UA } }); if (r.ok) return true } catch {}
  }
  return false
}

const report = []
for (const [key, title] of EXACT) {
  const ii = await info(title)
  if (!ii) { report.push(`MISS  ${key}: no such file "${title}"`); continue }
  const url = ii.thumburl || ii.url
  if (!(await verify(url))) { report.push(`FAIL  ${key}: ${title} not fetchable`); continue }
  map[key] = { url, source: 'commons', title: `File:${title}` }
  report.push(`set   ${key} <- ${title}`)
}

const titles = Object.values(map).map((v) => v.title)
const dupes = [...new Set(titles.filter((t, i) => titles.indexOf(t) !== i))]
fs.writeFileSync(MAP_PATH, JSON.stringify(map, null, 2) + '\n')
console.log(report.join('\n'))
console.log(`\nkeys=${titles.length} duplicates=${JSON.stringify(dupes)}`)

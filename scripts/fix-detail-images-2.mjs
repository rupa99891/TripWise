import fs from 'node:fs'
import path from 'node:path'

const MAP_PATH = path.resolve('backend/src/seed/image-map.json')
const UA = 'TripWise-detail-image-fix/1.0 (https://example.org; dev@example.org)'
const map = JSON.parse(fs.readFileSync(MAP_PATH, 'utf8'))

// Fix only the targets that came out off-topic or missed.
const RETRY = [
  ['attraction:Chaparai Waterfall', ['Chaparai waterfall', 'Chaparai Araku', 'waterfalls Andhra Pradesh', 'waterfall Araku']],
  ['attraction:Attukad Waterfalls', ['Attukad waterfalls', 'Attukal waterfall Munnar', 'waterfall Munnar', 'waterfalls Kerala']],
  ['attraction:Jogini Waterfall', ['Jogini waterfall', 'Jogini Falls', 'waterfall Manali']],
  ['attraction:Old Manali Village', ['Old Manali', 'Manali town Himachal Pradesh', 'Manali village houses']],
  ['attraction:White Water Rafting (Brahmapuri)', ['whitewater rafting', 'river rafting India', 'rafting Ganges']],
  ['restaurant:Andhra Spice Diner', ['Andhra cuisine', 'Andhra meal', 'biryani']],
  ['restaurant:Hilltop Bistro', ['pasta dish', 'continental food', 'grilled fish platter']],
  ['restaurant:LMB (Laxmi Misthan Bhandar)', ['Ghewar', 'Indian sweets', 'Rasgulla']],
  ['restaurant:Johnson\'s Cafe', ['sizzler plate', 'grilled trout', 'continental cuisine']],
  ['restaurant:The Ganga View Cafe', ['coffeehouse terrace', 'latte art', 'cafe coffee cup']],
  ['hotel:Green Valley Cottage', ['cottage garden', 'holiday cottage']],
  ['hotel:Saj Cliff House', ['cliff house resort', 'hill cottage resort', 'mountain cottage']],
  ['hotel:The Orchard Greens', ['mountain resort India', 'resort garden India', 'resort lawn']],
  ['hotel:BrijRama Palace', ['Brij Rama Palace', 'palace hotel Varanasi', 'Varanasi ghat architecture']],
  ['hotel:Hotel Alka', ['hotel room bed', 'hotel room twin beds']],
  ['hotel:Sandesh The Prince', ['hotel exterior India', 'hotel building India']],
  ['hotel:Hotel Ritz Mysore', ['hotel entrance building', 'hotel facade']],
  ['hotel:Umaid Bhawan Heritage Hotel', ['Umaid Bhawan Jodhpur', 'heritage hotel Jodhpur']],
  ['hotel:OYO Townhouse Begumpet', ['budget hotel room', 'hotel room interior']],
  ['hotel:Jungle Beach Resort', ['seaside resort beach India', 'beach resort palm trees']],
  ['hotel:Solang Valley Resorts', ['ski resort snow India', 'snow resort mountains']],
]

const used = new Set(Object.values(map).map((v) => v.title))

function ok(name) {
  const t = name.toLowerCase()
  if (!/\.(jpe?g|png)$/.test(t)) return false
  if (/(map|logo|coat[_ ]of[_ ]arms|diagram|chart|graph|icon|symbol|banner|screenshot|poster)/.test(t)) return false
  return true
}

async function searchImages(query) {
  const url = new URL('https://commons.wikimedia.org/w/api.php')
  url.search = new URLSearchParams({
    action: 'query', format: 'json', generator: 'search',
    gsrsearch: `${query} filetype:bitmap`, gsrnamespace: '6', gsrlimit: '20',
    prop: 'imageinfo', iiprop: 'url|size|mime', iiurlwidth: '1280',
  }).toString()
  const res = await fetch(url, { headers: { 'User-Agent': UA } })
  if (!res.ok) throw new Error(`search ${query}: HTTP ${res.status}`)
  const data = await res.json()
  const pages = data?.query?.pages ?? {}
  const out = []
  for (const p of Object.values(pages)) {
    const ii = p.imageinfo?.[0]
    if (!ii) continue
    const title = p.title.replace(/^File:/, '')
    if (!ok(title)) continue
    out.push({ title, url: ii.thumburl || ii.url, width: ii.width, height: ii.height })
  }
  out.sort((a, b) => {
    const la = a.width >= a.height ? 1 : 0
    const lb = b.width >= b.height ? 1 : 0
    if (la !== lb) return lb - la
    return b.width - a.width
  })
  return out
}

async function verify(u) {
  for (const method of ['HEAD', 'GET']) {
    try {
      const r = await fetch(u, { method, headers: { 'User-Agent': UA } })
      if (r.ok) return true
    } catch {}
  }
  return false
}

async function pick(queries) {
  for (const q of queries) {
    const cands = await searchImages(q)
    for (const c of cands) {
      if (used.has(c.title)) continue
      if (await verify(c.url)) { used.add(c.title); return c }
    }
  }
  return null
}

let changed = 0
const report = []
for (const [key, queries] of RETRY) {
  const old = map[key]?.title
  const c = await pick(queries)
  if (!c) { report.push(`MISS  ${key} (was ${old})`); continue }
  map[key] = { url: c.url, source: 'commons', title: `File:${c.title}` }
  changed++
  report.push(`set   ${key}\n        was: ${old}\n        now: ${c.title} [${c.width}x${c.height}]`)
}
fs.writeFileSync(MAP_PATH, JSON.stringify(map, null, 2) + '\n')
console.log(report.join('\n'))
console.log(`\nchanged=${changed} totalKeys=${Object.keys(map).length}`)

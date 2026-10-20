import fs from 'node:fs'
import path from 'node:path'

const MAP_PATH = path.resolve('backend/src/seed/image-map.json')
const UA = 'TripWise-detail-image-fix/1.0 (https://example.org; dev@example.org)'
const map = JSON.parse(fs.readFileSync(MAP_PATH, 'utf8'))

// Retry list: [key, [searchQueries], fallbackCategory|null]
const RETRY = [
  ['attraction:Old Manali Village', ['Manali Himachal Pradesh houses', 'Manali town street', 'himachal village houses'], null],
  ['attraction:White Water Rafting (Brahmapuri)', ['rafting Ganges Rishikesh India', 'whitewater rafting India'], null],
  ['restaurant:LMB (Laxmi Misthan Bhandar)', ['Ghevar sweet', 'Mawa kachori sweet', 'Indian sweet shop mithai'], 'Category:Ghevar'],
  ['restaurant:The Ganga View Cafe', ['cafe coffee India', 'coffee cup cafe table', 'coffeehouse India'], null],
  ['hotel:Green Valley Cottage', ['cottage house garden India', 'cottage resort India'], null],
  ['hotel:Saj Cliff House', ['mountain cottage India', 'hill cottage resort India'], null],
  ['hotel:OYO Townhouse Begumpet', ['budget hotel India', 'hotel building India small'], null],
  ['hotel:Hotel Ritz Mysore', ['hotel building India', 'hotel exterior India'], null],
  ['hotel:Solang Valley Resorts', ['snow mountains Himachal', 'ski slope snow resort India'], null],
  ['hotel:Hotel Alka', ['hotel room India', 'hotel room bed India'], null],
  ['hotel:Aashraya Inn', ['budget hotel India', 'guest house India'], null],
  ['hotel:Savoy Hotel Ooty', ['colonial hotel India', 'heritage hotel India'], null],
  ['hotel:Hotel Lakeview', ['lake hotel India', 'lake resort India'], null],
  ['hotel:Beach Palms Resort', ['beach resort India', 'beach hotel India'], null],
]

const used = new Set(Object.values(map).map((v) => v.title))

function ok(name) {
  const t = name.toLowerCase()
  if (!/\.(jpe?g|png)$/.test(t)) return false
  if (/(map|logo|coat[_ ]of[_ ]arms|diagram|chart|graph|icon|symbol|banner|screenshot|poster|pagoda|temple)/.test(t)) return false
  return true
}

async function api(params) {
  const url = new URL('https://commons.wikimedia.org/w/api.php')
  url.search = new URLSearchParams({ action: 'query', format: 'json', ...params }).toString()
  const res = await fetch(url, { headers: { 'User-Agent': UA } })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

function rank(items) {
  items.sort((a, b) => {
    const la = a.width >= a.height ? 1 : 0
    const lb = b.width >= b.height ? 1 : 0
    if (la !== lb) return lb - la
    return b.width - a.width
  })
  return items
}

async function searchImages(query) {
  const data = await api({
    generator: 'search', gsrsearch: `${query} filetype:bitmap`, gsrnamespace: '6',
    gsrlimit: '20', prop: 'imageinfo', iiprop: 'url|size|mime', iiurlwidth: '1280',
  })
  const out = []
  for (const p of Object.values(data?.query?.pages ?? {})) {
    const ii = p.imageinfo?.[0]
    if (!ii) continue
    const title = p.title.replace(/^File:/, '')
    if (!ok(title)) continue
    out.push({ title, url: ii.thumburl || ii.url, width: ii.width, height: ii.height })
  }
  return rank(out)
}

async function categoryImages(cat) {
  const data = await api({ list: 'categorymembers', cmtitle: cat, cmtype: 'file', cmlimit: '50' })
  const out = []
  for (const m of data?.query?.categorymembers ?? []) {
    const title = m.title.replace(/^File:/, '')
    if (!ok(title)) continue
    const info = await api({ titles: m.title, prop: 'imageinfo', iiprop: 'url|size', iiurlwidth: '1280' })
    const ii = Object.values(info?.query?.pages ?? {})[0]?.imageinfo?.[0]
    if (!ii) continue
    out.push({ title, url: ii.thumburl || ii.url, width: ii.width, height: ii.height })
  }
  return rank(out)
}

async function verify(u) {
  for (const method of ['HEAD', 'GET']) {
    try { const r = await fetch(u, { method, headers: { 'User-Agent': UA } }); if (r.ok) return true } catch {}
  }
  return false
}

async function pick(queries, category) {
  const lists = []
  for (const q of queries) lists.push(await searchImages(q))
  if (category) lists.push(await categoryImages(category))
  for (const cands of lists) {
    for (const c of cands) {
      if (used.has(c.title)) continue
      if (await verify(c.url)) { used.add(c.title); return c }
    }
  }
  return null
}

let changed = 0
const report = []
for (const [key, queries, cat] of RETRY) {
  const old = map[key]?.title
  const c = await pick(queries, cat)
  if (!c) { report.push(`MISS  ${key} (was ${old})`); continue }
  map[key] = { url: c.url, source: 'commons', title: `File:${c.title}` }
  changed++
  report.push(`set   ${key}\n        was: ${old}\n        now: ${c.title}`)
}

const titles = Object.values(map).map((v) => v.title)
const dupes = titles.filter((t, i) => titles.indexOf(t) !== i)
fs.writeFileSync(MAP_PATH, JSON.stringify(map, null, 2) + '\n')
console.log(report.join('\n'))
console.log(`\nchanged=${changed} keys=${titles.length} duplicates=${JSON.stringify([...new Set(dupes)])}`)

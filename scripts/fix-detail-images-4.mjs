import fs from 'node:fs'
import path from 'node:path'

const MAP_PATH = path.resolve('backend/src/seed/image-map.json')
const UA = 'TripWise-detail-image-fix/1.0 (https://example.org; dev@example.org)'
const map = JSON.parse(fs.readFileSync(MAP_PATH, 'utf8'))

// [key, [searchQueries], [fallbackCategories]]
const RETRY = [
  ['attraction:Old Manali Village', ['Old Manali houses', 'village Himachal houses'], ['Category:Old Manali', 'Category:Villages in Himachal Pradesh']],
  ['attraction:White Water Rafting (Brahmapuri)', ['whitewater rafting Ganges', 'rafting river'], ['Category:Rafting in India', 'Category:Whitewater rafting']],
  ['hotel:Hotel Ritz Mysore', ['hotel Karnataka building', 'hotel Mysore'], ['Category:Hotels in Karnataka', 'Category:Hotels in India']],
  ['hotel:Savoy Hotel Ooty', ['heritage hotel Tamil Nadu', 'colonial hotel building'], ['Category:Hotels in Tamil Nadu', 'Category:Heritage hotels in India']],
  ['hotel:Green Valley Cottage', ['cottage India', 'cottage house'], ['Category:Cottages in India', 'Category:Cottages']],
  ['hotel:Solang Valley Resorts', ['resort Himachal Pradesh', 'hotel Manali'], ['Category:Resorts in Himachal Pradesh', 'Category:Hotels in Himachal Pradesh']],
]

const used = new Set(Object.values(map).map((v) => v.title))

function ok(name) {
  const t = name.toLowerCase()
  if (!/\.(jpe?g|png)$/.test(t)) return false
  if (/(map|logo|coat[_ ]of[_ ]arms|diagram|chart|graph|icon|symbol|banner|screenshot|poster|engraving|painting|drawing|pagoda|bridge|boat|ship)/.test(t)) return false
  return true
}

async function api(params) {
  const url = new URL('https://commons.wikimedia.org/w/api.php')
  url.search = new URLSearchParams({ action: 'query', format: 'json', ...params }).toString()
  const res = await fetch(url, { headers: { 'User-Agent': UA } })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

const rank = (items) => items.sort((a, b) => {
  const la = a.width >= a.height ? 1 : 0, lb = b.width >= b.height ? 1 : 0
  if (la !== lb) return lb - la
  return b.width - a.width
})

async function searchImages(query) {
  const data = await api({ generator: 'search', gsrsearch: `${query} filetype:bitmap`, gsrnamespace: '6', gsrlimit: '20', prop: 'imageinfo', iiprop: 'url|size', iiurlwidth: '1280' })
  const out = []
  for (const p of Object.values(data?.query?.pages ?? {})) {
    const ii = p.imageinfo?.[0]
    if (!ii) continue
    const title = p.title.replace(/^File:/, '')
    if (ok(title)) out.push({ title, url: ii.thumburl || ii.url, width: ii.width, height: ii.height })
  }
  return rank(out)
}

async function categoryImages(cat) {
  const data = await api({ list: 'categorymembers', cmtitle: cat, cmtype: 'file', cmlimit: '50' })
  const members = data?.query?.categorymembers ?? []
  if (!members.length) return []
  const titles = members.map((m) => m.title).filter((t) => ok(t.replace(/^File:/, '')))
  if (!titles.length) return []
  const info = await api({ titles: titles.slice(0, 50).join('|'), prop: 'imageinfo', iiprop: 'url|size', iiurlwidth: '1280' })
  const out = []
  for (const p of Object.values(info?.query?.pages ?? {})) {
    const ii = p.imageinfo?.[0]
    if (!ii) continue
    out.push({ title: p.title.replace(/^File:/, ''), url: ii.thumburl || ii.url, width: ii.width, height: ii.height })
  }
  return rank(out)
}

async function verify(u) {
  for (const method of ['HEAD', 'GET']) {
    try { const r = await fetch(u, { method, headers: { 'User-Agent': UA } }); if (r.ok) return true } catch {}
  }
  return false
}

async function pick(queries, cats) {
  const lists = []
  for (const q of queries) lists.push(await searchImages(q))
  for (const c of cats) lists.push(await categoryImages(c))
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
for (const [key, queries, cats] of RETRY) {
  const old = map[key]?.title
  const c = await pick(queries, cats)
  if (!c) { report.push(`MISS  ${key} (was ${old})`); continue }
  map[key] = { url: c.url, source: 'commons', title: `File:${c.title}` }
  changed++
  report.push(`set   ${key}\n        was: ${old}\n        now: ${c.title}`)
}

const titles = Object.values(map).map((v) => v.title)
const dupes = [...new Set(titles.filter((t, i) => titles.indexOf(t) !== i))]
fs.writeFileSync(MAP_PATH, JSON.stringify(map, null, 2) + '\n')
console.log(report.join('\n'))
console.log(`\nchanged=${changed} keys=${titles.length} duplicates=${JSON.stringify(dupes)}`)

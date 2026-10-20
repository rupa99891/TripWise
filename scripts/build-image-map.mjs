import fs from 'node:fs'
import path from 'node:path'

const UA = { 'User-Agent': 'TripWiseImageFix/1.0 (dev@tripwise.local)' }
const MAP_PATH = path.resolve('backend/src/seed/image-map.json')
const CACHE_PATH = path.resolve('scripts/.imgcache.json')

const existing = JSON.parse(fs.readFileSync(MAP_PATH, 'utf8'))
const allKeys = Object.keys(existing)
const cache = fs.existsSync(CACHE_PATH) ? JSON.parse(fs.readFileSync(CACHE_PATH, 'utf8')) : {}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function getJson(url, tries = 4) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: UA })
      if (r.status === 200) return await r.json()
      if (r.status === 429 || r.status >= 500) { await sleep(700 * (i + 1)); continue }
      return null
    } catch { await sleep(700 * (i + 1)) }
  }
  return null
}

async function alive(url, tries = 4) {
  if (!url) return false
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { method: 'GET', headers: UA })
      if (r.status === 200) return true
      if (r.status === 429 || r.status >= 500) { await sleep(600 * (i + 1)); continue }
      return false
    } catch { await sleep(600 * (i + 1)) }
  }
  return false
}

const STOP = new Set(['the', 'and', 'of', 'in', 'at', 'fort', 'hotel', 'resort', 'resorts', 'lake', 'museum', 'garden', 'gardens', 'temple', 'waterfall', 'waterfalls', 'beach', 'park', 'restaurant', 'cafe', 'palace', 'hill', 'valley', 'island', 'national'])
function tokenMatch(name, title) {
  const toks = (name.toLowerCase().match(/[a-z]{4,}/g) || []).filter((t) => !STOP.has(t))
  if (toks.length === 0) return title.toLowerCase().includes(name.toLowerCase())
  return toks.some((t) => title.toLowerCase().includes(t))
}

async function wikiByTitle(title) {
  const url = 'https://en.wikipedia.org/w/api.php?action=query&prop=pageimages&piprop=thumbnail&pithumbsize=1200&format=json&redirects=1&titles=' + encodeURIComponent(title)
  const j = await getJson(url)
  const p = Object.values(j?.query?.pages || {})[0]
  return p?.thumbnail?.source || null
}

async function wikiBySearch(query, validateName) {
  const url = 'https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=' + encodeURIComponent(query) + '&gsrlimit=5&prop=pageimages&piprop=thumbnail&pithumbsize=1200&format=json&redirects=1'
  const j = await getJson(url)
  for (const p of Object.values(j?.query?.pages || {})) {
    const s = p?.thumbnail?.source
    if (!s) continue
    if (!validateName || tokenMatch(validateName, p.title)) return s
  }
  return null
}

async function commonsThumb(fileTitle) {
  const url = 'https://commons.wikimedia.org/w/api.php?action=query&titles=' + encodeURIComponent('File:' + fileTitle) + '&prop=imageinfo&iiprop=url&iiurlwidth=1200&format=json&redirects=1'
  const j = await getJson(url)
  const p = Object.values(j?.query?.pages || {})[0]
  return p?.imageinfo?.[0]?.thumburl || null
}

const HOTEL_OVERRIDES = {
  'hotel:Rambagh Palace': 'Rambagh Palace',
  'hotel:Taj Falaknuma Palace': 'Falaknuma Palace',
  'hotel:Savoy Hotel Ooty': 'Savoy Hotel, Ooty',
  'hotel:Taj Fort Aguada Resort': 'Fort Aguada',
}

const ATTRACTION_OVERRIDES = {
  'attraction:Borra Caves': 'Borra Caves',
  'attraction:Calangute Beach': 'Calangute',
  'attraction:Fort Aguada': 'Fort Aguada',
  'attraction:Basilica of Bom Jesus': 'Basilica of Bom Jesus',
  'attraction:Dudhsagar Waterfall': 'Dudhsagar Falls',
  'attraction:Eravikulam National Park': 'Eravikulam National Park',
  'attraction:Top Station': 'Top Station',
  'attraction:Mattupetty Dam': 'Mattupetty Dam',
  'attraction:Amber Fort': 'Amber Fort',
  'attraction:Hawa Mahal': 'Hawa Mahal',
  'attraction:City Palace Jaipur': 'City Palace, Jaipur',
  'attraction:Jantar Mantar Jaipur': 'Jantar Mantar, Jaipur',
  'attraction:Solang Valley': 'Solang Valley',
  'attraction:Hidimba Devi Temple': 'Hidimba Devi Temple',
  'attraction:Rohtang Pass': 'Rohtang Pass',
  'attraction:Charminar': 'Charminar',
  'attraction:Golconda Fort': 'Golconda',
  'attraction:Hussain Sagar Lake': 'Hussain Sagar',
  'attraction:Salar Jung Museum': 'Salar Jung Museum',
  'attraction:Ooty Botanical Gardens': 'Government Botanical Garden, Ooty',
  'attraction:Ooty Lake': 'Ooty Lake',
  'attraction:Doddabetta Peak': 'Doddabetta',
  'attraction:Nilgiri Mountain Railway': 'Nilgiri Mountain Railway',
  'attraction:Rose Garden': 'Government Rose Garden, Ooty',
  'attraction:Kashi Vishwanath Temple': 'Kashi Vishwanath Temple',
  'attraction:Dashashwamedh Ghat & Ganga Aarti': 'Dashashwamedh Ghat',
  'attraction:Sarnath': 'Sarnath',
  'attraction:Assi Ghat': 'Assi Ghat',
  'attraction:Banaras Hindu University': 'Banaras Hindu University',
  'attraction:Laxman Jhula': 'Lakshman Jhula',
  'attraction:Triveni Ghat Ganga Aarti': 'Triveni Ghat',
  'attraction:Parmarth Niketan Ashram': 'Parmarth Niketan',
  'attraction:Mysore Palace': 'Mysore Palace',
  'attraction:Chamundi Hill Temple': 'Chamundi Hills',
  'attraction:Brindavan Gardens': 'Brindavan Gardens',
  'attraction:Mysore Zoo': 'Mysore Zoo',
  'attraction:St. Philomena\'s Church': "St. Philomena's Church, Mysore",
  'attraction:Old Manali Village': 'Old Manali',
  'attraction:Hidimba Devi Temple ': 'Hidimba Devi Temple',
}

async function wikiCandidate(name) {
  let s = await wikiByTitle(name)
  if (s && (await alive(s))) return s
  s = await wikiBySearch(name + ' India', name)
  if (s && (await alive(s))) return s
  s = await wikiBySearch(name, name)
  if (s && (await alive(s))) return s
  return null
}

async function categoryPool(cats, want) {
  const pool = []
  for (const c of cats) {
    const url = 'https://commons.wikimedia.org/w/api.php?action=query&generator=categorymembers&gcmtitle=' + encodeURIComponent('Category:' + c) + '&gcmtype=file&gcmlimit=30&prop=imageinfo&iiprop=url&iiurlwidth=1200&format=json&redirects=1'
    const j = await getJson(url)
    for (const p of Object.values(j?.query?.pages || {})) {
      const t = p?.imageinfo?.[0]?.thumburl
      if (t && (await alive(t))) pool.push({ url: t, file: p.title, cat: c })
      if (pool.length >= want) return pool
    }
  }
  return pool
}

async function main() {
  const result = {}
  const destImage = {}
  const ordered = allKeys

  // Pass A: destinations + attractions + overridden hotels via Wikipedia
  for (const k of ordered) {
    const idx = k.indexOf(':')
    const type = k.slice(0, idx)
    const name = k.slice(idx + 1)
    if (cache[k]?.url && (await alive(cache[k].url))) { result[k] = { url: cache[k].url, source: cache[k].source, title: cache[k].title || name }; continue }

    let url = null
    let source = 'wikipedia'
    let title = name
    if (type === 'destination') {
      url = await wikiCandidate(name)
      if (url) destImage[name] = url
    } else if (type === 'attraction') {
      const ov = ATTRACTION_OVERRIDES[k]
      if (ov) {
        const s = await wikiByTitle(ov)
        if (s && (await alive(s))) { url = s; title = ov }
      }
      if (!url) url = await wikiCandidate(name)
    } else if (type === 'hotel' && HOTEL_OVERRIDES[k]) {
      const cand = HOTEL_OVERRIDES[k]
      const s = await wikiByTitle(cand)
      if (s && (await alive(s))) { url = s; title = cand }
    }

    if (url) {
      cache[k] = { url, source, title }
      result[k] = { url, source, title }
      console.log('wiki', k, '->', url.slice(0, 70))
    }
    await sleep(120)
  }

  // Track destination for each entity in order
  const entityDest = {}
  let current = null
  for (const k of ordered) {
    if (k.startsWith('destination:')) current = k.slice('destination:'.length)
    else entityDest[k] = current
  }

  // Build pools for hotels / restaurants
  const hotelPool = await categoryPool(['Resorts in India', 'Hotels in India', 'Hotel rooms'], 40)
  const restPool = await categoryPool(['Dosa', 'Biryani', 'Indian cuisine', 'Indian restaurants', 'Thali'], 40)
  console.log('pools', 'hotel=' + hotelPool.length, 'rest=' + restPool.length)

  let hi = 0
  let ri = 0
  for (const k of ordered) {
    if (result[k]) continue
    const idx = k.indexOf(':')
    const type = k.slice(0, idx)
    const dest = entityDest[k]
    const fallback = destImage[dest]
    if (type === 'hotel') {
      if (hotelPool.length) { const p = hotelPool[hi++ % hotelPool.length]; result[k] = { url: p.url, source: 'commons', title: p.file }; continue }
    } else if (type === 'restaurant') {
      if (restPool.length) { const p = restPool[ri++ % restPool.length]; result[k] = { url: p.url, source: 'commons', title: p.file }; continue }
    }
    if (fallback && (await alive(fallback))) result[k] = { url: fallback, source: 'wikipedia', title: dest }
  }

  // Final verification pass
  let bad = 0
  for (const k of ordered) {
    const u = result[k]?.url
    if (!u || !(await alive(u))) { bad++; console.log('STILL-BAD', k, u) }
  }
  console.log('TOTAL', ordered.length, 'BAD', bad)

  fs.writeFileSync(CACHE_PATH, JSON.stringify(cache, null, 2))
  fs.writeFileSync(MAP_PATH, JSON.stringify(result, null, 2) + '\n')
  console.log('WROTE', MAP_PATH)
}

main()

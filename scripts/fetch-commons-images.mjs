/**
 * Fetches content-correct images for every seeded entity:
 *  - Destinations/attractions: en.wikipedia REST summary lead image (content-guaranteed).
 *  - Hotels: Commons category members (hotels in destination state), hotel-word title filter.
 *  - Restaurants: Commons category members by cuisine, food-word title filter.
 * Writes backend/src/seed/image-map.json + docs/image-attributions.md
 */
import fs from 'node:fs'

const UA = 'TripWiseDemo/1.0 (image curation; local dev)'
const API = 'https://commons.wikimedia.org/w/api.php'
const delay = (ms) => new Promise((r) => setTimeout(r, ms))

function readEntities() {
  const src = fs.readFileSync('backend/src/seed/seed-data.ts', 'utf8')
  const lines = src.replace(/\r\n/g, '\n').split('\n')
  const entities = []
  let section = null
  let destName = null
  let current = null
  for (const line of lines) {
    let m
    if (/^    destination: \{/.test(line)) { section = 'destination'; current = null }
    else if (/^    hotels: \[/.test(line)) { section = 'hotel'; current = null }
    else if (/^    restaurants: \[/.test(line)) { section = 'restaurant'; current = null }
    else if (/^    attractions: \[/.test(line)) { section = 'attraction'; current = null }
    else if (/^  \},?$/.test(line)) { section = null; current = null }
    if (!section) continue
    if ((m = line.match(/^      name: '(.+?)',/))) {
      if (section === 'destination') destName = m[1].replace(/\\'/g, "'")
      current = { type: section, name: m[1].replace(/\\'/g, "'"), destination: destName, category: null, cuisine: null }
      entities.push(current)
    } else if ((m = line.match(/^        name: '(.+?)',/))) {
      current = { type: section, name: m[1].replace(/\\'/g, "'"), destination: destName, category: null, cuisine: null }
      entities.push(current)
    } else if (current && (m = line.match(/^ {8}category: '(.+?)',/))) current.category = m[1]
    else if (current && (m = line.match(/^ {8}cuisine: \[(.+?)\],/))) current.cuisine = m[1].split(',').map((s) => s.trim().replace(/^'|'$/g, ''))
  }
  return entities
}

const WP_TITLES = {
  'destination:Araku Valley': 'Araku Valley', 'destination:Goa': 'Goa', 'destination:Munnar': 'Munnar',
  'destination:Jaipur': 'Jaipur', 'destination:Manali': 'Manali', 'destination:Hyderabad': 'Hyderabad',
  'destination:Ooty': 'Ooty', 'destination:Varanasi': 'Varanasi', 'destination:Rishikesh': 'Rishikesh',
  'destination:Mysore': 'Mysore',
  'attraction:Borra Caves': 'Borra Caves', 'attraction:Chaparai Waterfall': 'Chaparai Waterfall',
  'attraction:Tribal Museum': 'Tribal Museum', 'attraction:Araku Coffee Plantations': 'Araku Valley',
  'attraction:Calangute Beach': 'Calangute', 'attraction:Fort Aguada': 'Fort Aguada',
  'attraction:Basilica of Bom Jesus': 'Basilica of Bom Jesus', 'attraction:Dudhsagar Waterfall': 'Dudhsagar Falls',
  'attraction:Eravikulam National Park': 'Eravikulam National Park', 'attraction:Tea Museum Munnar': 'Tea Museum, Munnar',
  'attraction:Top Station': 'Top Station', 'attraction:Mattupetty Dam': 'Mattupetty Dam',
  'attraction:Attukad Waterfalls': 'Attukad', 'attraction:Amber Fort': 'Amber Fort',
  'attraction:Hawa Mahal': 'Hawa Mahal', 'attraction:City Palace Jaipur': 'City Palace, Jaipur',
  'attraction:Jantar Mantar Jaipur': 'Jantar Mantar, Jaipur', 'attraction:Solang Valley': 'Solang Valley',
  'attraction:Hidimba Devi Temple': 'Hidimba Devi Temple', 'attraction:Rohtang Pass': 'Rohtang Pass',
  'attraction:Jogini Waterfall': 'Jogini Waterfall', 'attraction:Old Manali Village': 'Old Manali',
  'attraction:Charminar': 'Charminar', 'attraction:Golconda Fort': 'Golconda Fort',
  'attraction:Hussain Sagar Lake': 'Hussain Sagar', 'attraction:Salar Jung Museum': 'Salar Jung Museum',
  'attraction:Ooty Botanical Gardens': 'Government Botanical Garden, Ooty', 'attraction:Ooty Lake': 'Ooty lake',
  'attraction:Doddabetta Peak': 'Doddabetta', 'attraction:Nilgiri Mountain Railway': 'Nilgiri Mountain Railway',
  'attraction:Rose Garden': 'Government Rose Garden, Ooty',
  'attraction:Kashi Vishwanath Temple': 'Kashi Vishwanath Temple', 'attraction:Dashashwamedh Ghat & Ganga Aarti': 'Dashashwamedh Ghat',
  'attraction:Sarnath': 'Sarnath', 'attraction:Assi Ghat': 'Assi Ghat',
  'attraction:Banaras Hindu University': 'Banaras Hindu University', 'attraction:Laxman Jhula': 'Laxman Jhula',
  'attraction:Triveni Ghat Ganga Aarti': 'Triveni Ghat', 'attraction:White Water Rafting (Brahmapuri)': 'Ganges',
  'attraction:Neer Garh Waterfall': 'Neer Garh Waterfall', 'attraction:Parmarth Niketan Ashram': 'Parmarth Niketan',
  'attraction:Mysore Palace': 'Mysore Palace', 'attraction:Chamundi Hill Temple': 'Chamundi Hills',
  'attraction:Brindavan Gardens': 'Brindavan Gardens', 'attraction:Mysore Zoo': 'Mysore Zoo',
  "attraction:St. Philomena's Church": "St. Philomena's Church, Mysore",
}

async function wikiSummary(title) {
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`, { headers: { 'User-Agent': UA } })
      if (res.status === 404) return null
      if (res.status === 429 || res.status >= 500) { await delay(1000 * 2 ** attempt); continue }
      if (!res.ok) return null
      const d = await res.json()
      if (d.type === 'disambiguation') return null
      const src = d.thumbnail?.source ?? d.originalimage?.source
      if (!src) return null
      const url = /\/\d+px-/.test(src) ? src.replace(/\/\d+px-/, '/1000px-') : src
      return { url, source: d.content_urls?.desktop?.page ?? `https://en.wikipedia.org/wiki/${title.replace(/ /g, '_')}`, author: 'Wikipedia article lead image (Wikimedia Commons; see source)', license: 'See file page', title }
    } catch {
      await delay(1000 * 2 ** attempt)
    }
  }
  return null
}

const STATE_CATS = {
  Goa: 'Category:Hotels in Goa', Kerala: 'Category:Hotels in Kerala', 'Himachal Pradesh': 'Category:Hotels in Himachal Pradesh',
  Rajasthan: 'Category:Hotels in Rajasthan', Telangana: 'Category:Hotels in Telangana', 'Tamil Nadu': 'Category:Hotels in Tamil Nadu',
  Uttarakhand: 'Category:Hotels in Uttarakhand', Karnataka: 'Category:Hotels in Karnataka', 'Andhra Pradesh': 'Category:Hotels in Andhra Pradesh',
  'Uttar Pradesh': 'Category:Hotels in Uttar Pradesh',
}
const DEST_STATE = {
  'Araku Valley': 'Andhra Pradesh', Goa: 'Goa', Munnar: 'Kerala', Jaipur: 'Rajasthan', Manali: 'Himachal Pradesh',
  Hyderabad: 'Telangana', Ooty: 'Tamil Nadu', Varanasi: 'Uttar Pradesh', Rishikesh: 'Uttarakhand', Mysore: 'Karnataka',
}
const HOTEL_WORD = /(hotel|resort|lodge|guest house|inn\b|retreat|haveli|palace|villa|homestay|residency|motels?)/i
const FOOD_WORD = /(dosa|idli|thali|curry|biryani|puri|naan|roti|chana|paneer|samosa|chaat|fish|rice|noodle|chai|tea|coffee|cafe|restaurant|food|meal|kitchen|bakery|cake|bread|seafood|prawn|kebab|tandoor|paratha|upma|vada|payasam|halwa)/i

function restaurantCats(e) {
  const c = (e.cuisine ?? []).join(' ')
  if (/Andhra|South Indian/.test(c)) return ['Category:Dosa', 'Category:South Indian cuisine', 'Category:Idli', 'Category:Indian cuisine']
  if (/Goan/.test(c)) return ['Category:Goan cuisine', 'Category:Seafood of India', 'Category:Indian cuisine']
  if (/Seafood/.test(c)) return ['Category:Seafood dishes', 'Category:Fish curry', 'Category:Indian cuisine']
  if (/Rajasthani/.test(c)) return ['Category:Rajasthani cuisine', 'Category:Indian bread', 'Category:Indian cuisine']
  if (/Chinese/.test(c)) return ['Category:Chinese cuisine', 'Category:Noodles', 'Category:Indian cuisine']
  if (/Bakery/.test(c)) return ['Category:Bakeries', 'Category:Cakes', 'Category:Indian cuisine']
  if (/Continental|Cafe/.test(c)) return ['Category:Restaurant interiors', 'Category:Coffeehouse interiors', 'Category:Indian cuisine']
  return ['Category:Indian cuisine', 'Category:Thali', 'Category:Curries of India']
}

async function categoryImage(cats, titleFilter) {
  for (const cat of cats) {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const url = `${API}?action=query&generator=categorymembers&gcmtitle=${encodeURIComponent(cat)}&gcmtype=file&gcmlimit=50&prop=imageinfo&iiprop=url&iiurlwidth=1000&format=json&origin=*`
        const res = await fetch(url, { headers: { 'User-Agent': UA } })
        if (res.status === 429 || res.status >= 500) { await delay(1000 * attempt); continue }
        if (!res.ok) break
        const data = await res.json()
        const pages = data?.query?.pages ? Object.values(data.query.pages) : []
        const files = pages
          .map((p) => ({ title: p.title, url: p.imageinfo?.[0]?.thumburl }))
          .filter((f) => f.url && /\.(jpe?g|png)$/i.test(f.title) && !/map|logo|icon|diagram|seal|flag|stamp|chart|poster|sign|meeting|conference|workshop|minister|inauguration/i.test(f.title))
          .filter((f) => !titleFilter || titleFilter.test(f.title))
        if (files.length) {
          const h = [...arguments[2]].reduce((a, ch) => a + ch.charCodeAt(0), 0)
          const pick = files[h % files.length]
          return { url: pick.url, source: `https://commons.wikimedia.org/wiki/${encodeURIComponent(pick.title.replace(/ /g, '_'))}`, author: 'Wikimedia Commons (see file page)', license: 'See file page', title: pick.title }
        }
        break
      } catch {
        await delay(500)
      }
    }
    await delay(150)
  }
  return null
}

// categoryImage with hash seed passed properly
async function catImg(cats, titleFilter, seed) {
  for (const cat of cats) {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const url = `${API}?action=query&generator=categorymembers&gcmtitle=${encodeURIComponent(cat)}&gcmtype=file&gcmlimit=50&prop=imageinfo&iiprop=url&iiurlwidth=1000&format=json&origin=*`
        const res = await fetch(url, { headers: { 'User-Agent': UA } })
        if (res.status === 429 || res.status >= 500) { await delay(1000 * (attempt + 1)); continue }
        if (!res.ok) break
        const data = await res.json()
        const pages = data?.query?.pages ? Object.values(data.query.pages) : []
        const files = pages
          .map((p) => ({ title: p.title, url: p.imageinfo?.[0]?.thumburl }))
          .filter((f) => f.url && /\.(jpe?g|png)$/i.test(f.title) && !/map|logo|icon|diagram|seal|flag|stamp|chart|poster|sign|meeting|conference|workshop|minister|inauguration/i.test(f.title))
          .filter((f) => !titleFilter || titleFilter.test(f.title))
        if (files.length) {
          const h = [...seed].reduce((a, ch) => a + ch.charCodeAt(0), 0)
          const pick = files[h % files.length]
          return { url: pick.url, source: `https://commons.wikimedia.org/wiki/${encodeURIComponent(pick.title.replace(/ /g, '_'))}`, author: 'Wikimedia Commons (see file page)', license: 'See file page', title: pick.title }
        }
        break
      } catch {
        await delay(500)
      }
    }
    await delay(150)
  }
  return null
}

const entities = readEntities()
console.log('entities:', entities.length)
const map = {}
for (const e of entities) {
  const key = `${e.type}:${e.name}`
  let img = null
  if (e.type === 'destination' || e.type === 'attraction') {
    img = await wikiSummary(WP_TITLES[key] ?? e.name)
    await delay(250)
  } else if (e.type === 'hotel') {
    const state = DEST_STATE[e.destination] ?? 'Karnataka'
    img = await catImg([STATE_CATS[state], 'Category:Hotels in India', 'Category:Hotel rooms', 'Category:Resorts in India'], HOTEL_WORD, e.name)
  } else if (e.type === 'restaurant') {
    img = await catImg(restaurantCats(e), FOOD_WORD, e.name)
  }
  console.log((img ? 'OK  ' : 'MISS'), key, img ? '-> ' + img.title : '')
  map[key] = img ?? null
  await delay(200)
}

// Second pass for wiki misses (rate-limit recovery)
for (const e of entities) {
  const key = `${e.type}:${e.name}`
  if (map[key]) continue
  if (e.type === 'destination' || e.type === 'attraction') {
    await delay(1000)
    const img = await wikiSummary(WP_TITLES[key] ?? e.name)
    if (img) { map[key] = img; console.log('RETRY-OK', key, '->', img.title) }
    else console.log('STILL-MISS', key)
  }
}

fs.writeFileSync('backend/src/seed/image-map.json', JSON.stringify(map, null, 2))
const rows = Object.entries(map).filter(([, v]) => v).map(([k, v]) => `| ${k} | [${v.title}](${v.source}) | ${v.author} | ${v.license} |`)
fs.writeFileSync('docs/image-attributions.md',
  `# TripWise — Curated Image Attributions\n\n` +
  `Destinations and attractions use the lead image of their Wikipedia article\n` +
  `(content-guaranteed: depicts the article subject). Hotels use Wikimedia Commons\n` +
  `hotel-category photos (hotel-word filtered); restaurants use cuisine-category\n` +
  `dish photos (food-word filtered). Served from the stable upload.wikimedia.org CDN.\n\n` +
  `| Entity | Image | Author | License |\n| --- | --- | --- | --- |\n` + rows.join('\n') + '\n')
console.log('DONE. misses:', Object.values(map).filter((v) => !v).length)

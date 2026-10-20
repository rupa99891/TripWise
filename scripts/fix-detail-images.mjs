import fs from 'node:fs'
import path from 'node:path'

const MAP_PATH = path.resolve('backend/src/seed/image-map.json')
const UA = 'TripWise-detail-image-fix/1.0 (https://example.org; dev@example.org)'

const map = JSON.parse(fs.readFileSync(MAP_PATH, 'utf8'))

// Keys we intentionally keep as-is (already correct per prior verified pass).
const KEEP = new Set([
  // destinations
  'destination:Araku Valley', 'destination:Goa', 'destination:Munnar', 'destination:Jaipur',
  'destination:Manali', 'destination:Hyderabad', 'destination:Ooty', 'destination:Varanasi',
  'destination:Rishikesh', 'destination:Mysore',
  // attractions already matching their subject
  'attraction:Borra Caves', 'attraction:Calangute Beach', 'attraction:Fort Aguada',
  'attraction:Basilica of Bom Jesus', 'attraction:Dudhsagar Waterfall',
  'attraction:Eravikulam National Park', 'attraction:Mattupetty Dam',
  'attraction:Amber Fort', 'attraction:Hawa Mahal', 'attraction:City Palace Jaipur',
  'attraction:Jantar Mantar Jaipur', 'attraction:Solang Valley', 'attraction:Hidimba Devi Temple',
  'attraction:Rohtang Pass', 'attraction:Charminar', 'attraction:Golconda Fort',
  'attraction:Hussain Sagar Lake', 'attraction:Salar Jung Museum',
  'attraction:Ooty Botanical Gardens', 'attraction:Ooty Lake', 'attraction:Nilgiri Mountain Railway',
  'attraction:Rose Garden', 'attraction:Kashi Vishwanath Temple',
  'attraction:Dashashwamedh Ghat & Ganga Aarti', 'attraction:Sarnath', 'attraction:Assi Ghat',
  'attraction:Banaras Hindu University', 'attraction:Laxman Jhula', 'attraction:Triveni Ghat Ganga Aarti',
  'attraction:Parmarth Niketan Ashram', 'attraction:Mysore Palace', 'attraction:Brindavan Gardens',
  'attraction:Mysore Zoo', 'attraction:St. Philomena\'s Church',
  // hotels already matching their real subject
  'hotel:Rambagh Palace', 'hotel:Taj Falaknuma Palace',
])

// Every entity that needs a corrected image, with a targeted Commons search query.
const TARGETS = [
  // ---- attractions ----
  ['attraction:Chaparai Waterfall', 'Chaparai waterfall Araku'],
  ['attraction:Tribal Museum', 'Araku tribal museum'],
  ['attraction:Araku Coffee Plantations', 'coffee plantation Araku Valley'],
  ['attraction:Tea Museum Munnar', 'Munnar tea museum'],
  ['attraction:Top Station', 'Top Station Munnar viewpoint'],
  ['attraction:Attukad Waterfalls', 'Attukad waterfalls Munnar'],
  ['attraction:Jogini Waterfall', 'Jogini waterfall Manali'],
  ['attraction:Old Manali Village', 'Old Manali village'],
  ['attraction:Doddabetta Peak', 'Doddabetta peak Ooty'],
  ['attraction:White Water Rafting (Brahmapuri)', 'rafting Ganges Rishikesh'],
  ['attraction:Neer Garh Waterfall', 'Neer Garh waterfall Rishikesh'],
  ['attraction:Chamundi Hill Temple', 'Chamundeshwari temple Mysore hill'],
  // ---- restaurants (cuisine-matched, distinct) ----
  ['restaurant:Andhra Spice Diner', 'Andhra meals biryani'],
  ['restaurant:Tribal Roots Cafe', 'South Indian meals banana leaf'],
  ['restaurant:Hilltop Bistro', 'continental food pasta'],
  ['restaurant:Fisherman\'s Wharf', 'Goan fish curry'],
  ['restaurant:Vinayak Family Restaurant', 'Goan cuisine'],
  ['restaurant:Cafe Chora', 'coffee cafe latte pastry'],
  ['restaurant:Saravana Bhavan Veg Restaurant', 'idli vada sambar'],
  ['restaurant:Rapsy Restaurant', 'Kerala parotta'],
  ['restaurant:East End Restaurant', 'South Indian thali meal'],
  ['restaurant:Chokhi Dhani', 'Rajasthani thali dal baati'],
  ['restaurant:LMB (Laxmi Misthan Bhandar)', 'Indian sweets kachori'],
  ['restaurant:Suvarna Mahal', 'Rajasthani royal thali'],
  ['restaurant:Johnson\'s Cafe', 'continental breakfast'],
  ['restaurant:The Lazy Dog Lounge', 'pizza wood fired'],
  ['restaurant:Cafe 1947', 'cafe interior coffee'],
  ['restaurant:Paradise Biryani', 'Hyderabadi biryani'],
  ['restaurant:Chutneys', 'idli chutney'],
  ['restaurant:Bawarchi RTC X Roads', 'chicken biryani'],
  ['restaurant:Earl\'s Secret Tea Room', 'afternoon tea'],
  ['restaurant:Shinkows', 'Hakka noodles chow mein'],
  ['restaurant:Kumar\'s Cafe', 'masala dosa'],
  ['restaurant:Keshari\'s Diner', 'North Indian thali'],
  ['restaurant:Shree Cafe', 'kachori snack'],
  ['restaurant:Baba Thali House', 'vegetarian thali'],
  ['restaurant:Chotiwala Restaurant', 'North Indian vegetarian thali'],
  ['restaurant:The Ganga View Cafe', 'coffeehouse coffee'],
  ['restaurant:Freedom Cafe', 'paratha'],
  ['restaurant:Hotel RRR', 'biryani rice meal'],
  ['restaurant:Vinayaka Mylari', 'dosa'],
  ['restaurant:Gufha Restaurant', 'sizzler'],
  // ---- hotels (accommodation-category matched, distinct) ----
  ['hotel:Mayuri Resorts', 'resort hill India'],
  ['hotel:Araku Valley Retreat', 'resort nature India'],
  ['hotel:Green Valley Cottage', 'holiday cottage'],
  ['hotel:Taj Fort Aguada Resort', 'beach resort Goa'],
  ['hotel:Beach Palms Resort', 'beach resort palm'],
  ['hotel:Jungle Beach Resort', 'seaside resort'],
  ['hotel:Backpackers Heaven Goa', 'hostel dormitory'],
  ['hotel:The Leaf Munnar', 'resort Kerala hills'],
  ['hotel:Saj Cliff House', 'hill resort'],
  ['hotel:Tea Nest Munnar', 'cottage tea estate'],
  ['hotel:Virasat Heritage Hotel', 'heritage haveli hotel'],
  ['hotel:Umaid Bhawan Heritage Hotel', 'heritage haveli Jodhpur'],
  ['hotel:Solang Valley Resorts', 'mountain resort snow'],
  ['hotel:Zostel Manali', 'hostel'],
  ['hotel:The Orchard Greens', 'mountain resort Manali'],
  ['hotel:ITC Kohenur', 'luxury hotel building'],
  ['hotel:OYO Townhouse Begumpet', 'budget hotel building'],
  ['hotel:Savoy Hotel Ooty', 'colonial heritage hotel'],
  ['hotel:Stern\'s Resort Breeks', 'colonial cottage Ooty'],
  ['hotel:Hotel Lakeview', 'lake view hotel'],
  ['hotel:BrijRama Palace', 'palace hotel Varanasi'],
  ['hotel:Hotel Alka', 'hotel room interior'],
  ['hotel:Aashraya Inn', 'budget hotel room'],
  ['hotel:Aloha on the Ganges', 'riverside resort'],
  ['hotel:Toast & Tents', 'glamping tents'],
  ['hotel:Zostel Rishikesh', 'hostel common area'],
  ['hotel:Royal Orchid Metropole', 'heritage hotel building'],
  ['hotel:Sandesh The Prince', 'business hotel building'],
  ['hotel:Hotel Ritz Mysore', 'hotel building facade'],
]

const used = new Set()
for (const [k, v] of Object.entries(map)) if (KEEP.has(k)) used.add(v.title)

function ok(name) {
  const t = name.toLowerCase()
  if (!/\.(jpe?g|png)$/.test(t)) return false
  if (/(map|logo|coat[_ ]of[_ ]arms|diagram|chart|graph|icon|symbol|banner|screenshot)/.test(t)) return false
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
    out.push({ title, url: ii.thumburl || ii.url, full: ii.url, width: ii.width, height: ii.height, mime: ii.mime })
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

async function pick(query) {
  const cands = await searchImages(query)
  for (const c of cands) {
    if (used.has(c.title)) continue
    if (await verify(c.url)) {
      used.add(c.title)
      return c
    }
  }
  return null
}

let changed = 0
const report = []
for (const [key, query] of TARGETS) {
  const c = await pick(query)
  if (!c) { report.push(`MISS  ${key} <- "${query}"`); continue }
  map[key] = { url: c.url, source: 'commons', title: `File:${c.title}` }
  changed++
  report.push(`set   ${key} <- ${c.title} [${c.width}x${c.height}]`)
}

// drop stale keys that no longer exist in the seed
delete map['restaurant:Fishermans Wharf']
delete map['restaurant:Johnsons Cafe']

fs.writeFileSync(MAP_PATH, JSON.stringify(map, null, 2) + '\n')
console.log(report.join('\n'))
console.log(`\nchanged=${changed} kept=${KEEP.size} totalKeys=${Object.keys(map).length}`)

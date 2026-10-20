import fs from 'node:fs'
import { execSync } from 'node:child_process'

const map = JSON.parse(fs.readFileSync('backend/src/seed/image-map.json','utf8'))

// Overrides using wikipedia lead via fetch
const overrides = [
  {key:'destination:Manali', title:'Manali'},
  {key:'hotel:Rambagh Palace', title:'Rambagh Palace, Jaipur'},
  {key:'hotel:Royal Orchid Metropole', title:'Royal Orchid Metropole, Mysore'},
  {key:'hotel:Sandesh The Prince', title:'Sandesh The Prince, Mysore'},
  {key:'attraction:Tea Museum Munnar', title:'Tea Museum, Munnar'},
  {key:'attraction:Top Station', title:'Top Station'},
  {key:'attraction:Attukad Waterfalls', title:'Attukad'},
  {key:'attraction:Chaparai Waterfall', title:'Chaparai Waterfall'},
  {key:'attraction:Jogini Waterfall', title:'Jogini Falls'},
  {key:'attraction:Old Manali Village', title:'Old Manali'},
  {key:'attraction:Ooty Botanical Gardens', title:'Government Botanical Garden, Ooty'},
  {key:'attraction:Neer Garh Waterfall', title:'Neer Garh Waterfall'},
]

async function wiki(title){
  const url=`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g,'_'))}`
  const r=await fetch(url,{headers:{'User-Agent':'TripWiseDemo/1.0'}})
  if(!r.ok)return null
  const d=await r.json()
  if(d.type==='disambiguation')return null
  const src=d.thumbnail?.source??d.originalimage?.source
  if(!src)return null
  const img=src.replace(/\/\d+px-/,'/1000px-')
  return {url:img, source:d.content_urls?.desktop?.page, author:'Wikipedia lead image', license:'See file page', title}
}
for(const o of overrides){ if(!map[o.key]){ const i=await wiki(o.title); if(i) { map[o.key]=i; console.log('FIX',o.key,'->',i.title) } else console.log('NOPE',o.key) }}
fs.writeFileSync('backend/src/seed/image-map.json', JSON.stringify(map,null,2))
console.log('wiki fixes done')

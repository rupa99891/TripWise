import fs from 'node:fs'
const m = JSON.parse(fs.readFileSync('backend/src/seed/image-map.json', 'utf8'))
const rows = Object.entries(m).sort((a, b) => a[0].localeCompare(b[0]))
let out = '# TripWise image attributions\n\n'
out += 'All destination, hotel, restaurant and attraction images are sourced from Wikimedia (Wikipedia / Wikimedia Commons), which are freely licensed. '
out += 'The table lists each seeded entity, its origin and the resolved image URL that is written to the database.\n\n'
out += '| Entity | Source | File / article | Image URL |\n| --- | --- | --- | --- |\n'
for (const [k, v] of rows) {
  const file = String(v.title || '').replace(/\|/g, '/')
  const url = v.url.replace(/\|/g, '%7C')
  out += '| `' + k + '` | ' + v.source + ' | ' + file + ' | ' + url + ' |\n'
}
fs.writeFileSync('docs/image-attributions.md', out)
console.log('wrote docs/image-attributions.md rows=' + rows.length)

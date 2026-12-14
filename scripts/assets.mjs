import { mkdirSync, copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import { feature } from 'topojson-client'
import { geoAzimuthalEqualArea, geoCentroid, geoIdentity, geoMercator, geoPath } from 'd3-geo'
import world from 'world-atlas/countries-50m.json' with { type: 'json' }
import usa from 'us-atlas/states-albers-10m.json' with { type: 'json' }

const out = 'public/generated'
for (const dir of ['src/generated', out + '/flags', out + '/outlines', out + '/licenses']) {
  mkdirSync(dir, { recursive: true })
}
for (const pkg of ['react', 'react-dom', 'lucide-react', 'us-atlas', 'world-atlas', 'flag-icons', '@fontsource-variable/nunito', '@fontsource-variable/baloo-2']) {
  copyFileSync('node_modules/' + pkg + '/LICENSE', out + '/licenses/' + pkg.split('/').pop() + '.txt')
}

const names = new Intl.DisplayNames('de', { type: 'region' })
const aliases = { US: 'USA', GB: 'Vereinigtes Königreich', CD: 'DR Kongo', CG: 'Republik Kongo', CI: 'Elfenbeinküste' }
const countries = []
let region
for (const line of readFileSync('scripts/countries.txt','utf8').split(/\r?\n/)) {
  if (line.startsWith('[')) region = line.slice(1, -1)
  if (!/^[A-Z]/.test(line)) continue
  const [id, number, level, ...city] = line.split(' ')
  copyFileSync('node_modules/flag-icons/flags/4x3/' + id.toLowerCase() + '.svg', out + '/flags/' + id + '.svg')
  countries.push({ id, number, region, level: +level, name: aliases[id] || names.of(id),
    capital: city[0] === '-' ? '' : city.join(' '), outline: false, map: false })
}

const worldFeatures = feature(world, world.objects.countries).features
const states = feature(usa, usa.objects.states).features.filter(f => f.id !== '11')
const easyStates = '02 04 06 08 12 13 15 17 22 26 32 36 41 48 53'.split(' ')
const mediumStates = '01 05 16 18 20 21 23 25 27 28 29 30 34 35 37 39 42 47 49 51 55'.split(' ')
const stateList = states.map(({ id, properties }) => ({
  id, name: properties.name, level: easyStates.includes(id) ? 1 : mediumStates.includes(id) ? 2 : 3,
}))

// Remove distant overseas parts so the principal shape stays large on a phone.
const mainland = {
  FR: ([x,y]) => x > -6 && y > 40, NL: ([x]) => x > 0, NO: ([,y]) => y < 72,
  US: ([x,y]) => x > -130 && x < -65 && y > 24 && y < 50, ES: ([,y]) => y > 35, PT: ([x]) => x > -10,
  NZ: ([x,y]) => x > 160 && y > -48, AU: ([x,y]) => x > 110 && x < 155 && y < -9 && y > -45, GB: ([,y]) => y > 49,
  CL: ([x]) => x > -80, JP: ([,y]) => y > 26,
}
for (const country of countries) {
  const shape = worldFeatures.find(f => f.id === country.number)?.geometry
  if (!shape || 'AD AG BB BH DM FM GD KI KN LC LI MC MH MV NR PW SG SM ST TO TV VA VC SC MT'.split(' ').includes(country.id)) continue
  const geometry = mainland[country.id] && shape.type === 'MultiPolygon'
    ? { ...shape, coordinates: shape.coordinates.filter(p => mainland[country.id](p[0][0])) }
    : shape
  const [lon,lat] = geoCentroid(geometry)
  const projection = (Math.abs(lat) > 50 || country.id === 'CA'
    ? geoAzimuthalEqualArea().rotate([-lon,-lat]) : geoMercator().rotate([-lon,0]))
    .fitExtent([[6,6],[554,394]], geometry)
  const path = geoPath(projection).digits(1)
  if (path.area(geometry) < 2800) continue
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 400"><path fill="#21a478" stroke="#148362" stroke-width="2.5" stroke-linejoin="round" d="' + path(geometry) + '"/></svg>'
  writeFileSync(out + '/outlines/' + country.id + '.svg', svg)
  country.outline = true
}

// Center, scale and clip the view for each region. :target highlights the
// requested country in one shared SVG file per continent, e.g. Europa.svg#AT.
const regions = {
  Europa: [14, 53, 715], Afrika: [18, 2, 405], Asien: [94, 41, 315],
  Nordamerika: [-105, 47, 352], Südamerika: [-61, -20, 430], Ozeanien: [151, -24, 560],
}
function writeRegion(name, features, projection) {
  const path = geoPath(projection).digits(0)
  const paths = []
  for (const f of features) {
    const d = path(f)
    if (!d) continue
    const country = countries.find(c => c.number === f.id && c.region === name)
    const area = path.area(f)
    // The atlas also assigns Australia's code to Ashmore and Cartier Islands.
    // Only the main, visibly large geometry should receive a target ID.
    const selectable = country && area >= 155
    const id = name === 'USA' ? f.id : selectable ? country.id : undefined
    if (selectable) country.map = true
    let ring = ''
    if (id && area < 800) {
      const [x,y] = path.centroid(f).map(Math.round)
      ring = `<circle cx="${x}" cy="${y}" r="22" fill="none" stroke="#d84228" stroke-width="3"/>`
    }
    paths.push(`<g${id ? ' id="' + id + '"' : ''}><path d="${d}"/>${ring}</g>`)
  }
  writeFileSync(out + '/' + name + '.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 560">
    <style>g{fill:#8bb4dc;stroke:white;stroke-width:2;stroke-linejoin:round}g:target{fill:#ff633e;stroke:#dd4824}circle{display:none}g:target circle{display:block}
    @media(prefers-color-scheme:dark){g{fill:#5279a9;stroke:#182f4b}g:target{fill:#ff8054;stroke:#ff9465}circle{stroke:#ff9465}}</style>
    ${paths.join('\n')}</svg>`)
}
for (const [name,[lon,lat,scale]] of Object.entries(regions)) {
  const projection = geoAzimuthalEqualArea().rotate([-lon,-lat]).scale(scale).translate([400,280])
    .clipAngle(105).clipExtent([[0,0],[800,560]])
  writeRegion(name, worldFeatures, projection)
}
const usProjection = geoIdentity().fitExtent([[12,12],[788,548]], {type:'FeatureCollection', features:states})
writeRegion('USA', states, usProjection)
writeFileSync('src/generated/places.json', JSON.stringify({countries,states:stateList}))
console.log(countries.length, 'countries,', countries.filter(c=>c.outline).length, 'outlines,', countries.filter(c=>c.map).length, 'map locations,', states.length, 'US states')

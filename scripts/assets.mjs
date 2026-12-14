import { mkdirSync, copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import { feature, neighbors } from 'topojson-client'
import { geoAzimuthalEqualArea, geoCentroid, geoDistance, geoIdentity, geoMercator, geoPath } from 'd3-geo'
import world from 'world-atlas/countries-50m.json' with { type: 'json' }
import usa from 'us-atlas/states-albers-10m.json' with { type: 'json' }
import stateCapitals from './state-capitals.json' with { type: 'json' }

const out = 'public/generated'
for (const dir of ['src/generated', out + '/flags', out + '/outlines', out + '/licenses', out + '/endless']) {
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
  id, name: properties.name, capital: stateCapitals[properties.name],
  level: easyStates.includes(id) ? 1 : mediumStates.includes(id) ? 2 : 3,
}))

// Derive real land borders from shared atlas arcs. Islands and places with
// fewer than three neighbors get the nearest other places as fallbacks.
const cities = new Map(readFileSync('scripts/cities.txt','utf8').split(/\r?\n/)
  .filter(line => line.includes('|')).map(line => {
    const [code,...names] = line.split('|')
    return [code,names]
  }))
function addAlternatives(places, topology, features, isUS) {
  const adjacent = neighbors(topology.geometries)
  const byCode = new Map(places.map(p => [p.number ?? p.id, p]))
  const distance = isUS ? (a,b) => Math.hypot(a[0]-b[0], a[1]-b[1]) : geoDistance
  const centers = new Map()
  const paths = geoPath()
  for (const [i,f] of features.entries()) {
    const place = byCode.get(f.id)
    if (!place || centers.has(place)) continue
    centers.set(place, isUS ? paths.centroid(f) : geoCentroid(f))
    place.borders = adjacent[i].map(j => byCode.get(features[j].id))
      .filter(p => p && p !== place && !(['FRBR','BRFR','FRSR','SRFR'].includes(place.id+p.id)))
      .map(p => p.id)
  }
  if (!isUS) {
    // Narrow crossings omitted at atlas scale, and Somaliland is a separate
    // polygon in Natural Earth. Include these borders in both directions.
    const byId = new Map(places.map(p => [p.id, p]))
    for (const [a,b] of [['BW','ZM'],['DJ','SO']]) {
      if (!byId.get(a).borders.includes(b)) byId.get(a).borders.push(b)
      if (!byId.get(b).borders.includes(a)) byId.get(b).borders.push(a)
    }
    centers.set(byId.get('TV'),[179.2,-8.5])
  }
  for (const place of places) {
    if (!place.capital) continue
    place.cities = cities.get(place.id) || []
    const center = centers.get(place)
    place.borders ??= []
    const dist = p => distance(center, centers.get(p))
    place.nearby = places.filter(p => p !== place && p.capital && !place.borders.includes(p.id))
      .sort((a,b) => dist(a) - dist(b)).slice(0,5).map(p => p.id)
  }
}
addAlternatives(countries, world.objects.countries, worldFeatures, false)
addAlternatives(stateList, usa.objects.states, feature(usa, usa.objects.states).features, true)

// Remove distant overseas parts so the principal shape stays large on a phone.
const mainland = {
  FR: ([x,y]) => x > -6 && y > 40, NL: ([x]) => x > 0, NO: ([,y]) => y < 72,
  US: ([x,y]) => x > -130 && x < -65 && y > 24 && y < 50, ES: ([,y]) => y > 35, PT: ([x]) => x > -10,
  NZ: ([x,y]) => x > 160 && y > -48, AU: ([x,y]) => x > 110 && x < 155 && y < -9 && y > -45, GB: ([,y]) => y > 49,
  CL: ([x]) => x > -80, JP: ([,y]) => y > 26,
}
function localGeometry(country, filter = mainland[country.id]) {
  const shape = worldFeatures.find(f => f.id === country.number)?.geometry
  return filter && shape?.type === 'MultiPolygon'
    ? { ...shape, coordinates: shape.coordinates.filter(p => filter(p[0][0])) }
    : shape
}
for (const country of countries) {
  const geometry = localGeometry(country)
  if (!geometry || 'AD AG BB BH DM FM GD KI KN LC LI MC MH MV NR PW SG SM ST TO TV VA VC SC MT'.split(' ').includes(country.id)) continue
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
    const shapeId = name === 'USA' ? ` id="state-${id}"` : ''
    paths.push(`<g${id ? ' id="' + id + '"' : ''}><path${shapeId} d="${d}"/>${ring}</g>`)
  }
  writeFileSync(out + '/' + name + '.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 560">
    <style>g{fill:#8bb4dc;stroke:white;stroke-width:2;stroke-linejoin:round}g:target{fill:#ff633e;stroke:#dd4824}circle{display:none}g:target circle{display:block}
    @media(prefers-color-scheme:dark){g{fill:#5279a9;stroke:#182f4b}g:target{fill:#ff8054;stroke:#ff9465}circle{stroke:#ff9465}}</style>
    ${paths.join('\n')}</svg>`)
}
// Fit a separate, unclipped map to all countries in the text game. Small
// islands and microstates need visible dots even at phone resolution.
function writeRecallMap(name, lon, lat) {
  const parts = countries.filter(c => c.region === name).map(c => {
    const geometry = c.id === 'TV' ? { type: 'Point', coordinates: [179.2,-8.5] }
      : localGeometry(c, c.id === 'US' ? ([,y]) => y > 24 : undefined)
    if (!geometry) throw new Error('Missing shape for ' + c.name)
    return { id:c.id, geometry }
  })
  const projection = geoAzimuthalEqualArea().rotate([-lon,-lat]).fitExtent([[20,20],[780,540]], {
    type:'GeometryCollection', geometries: parts.map(p=>p.geometry),
  })
  const path = geoPath(projection).digits(1)
  const dots = []
  const shapes = parts.map(({id,geometry}) => {
    const area = path.area(geometry)
    const d = path(geometry)
    if (!d || d.includes('NaN')) throw new Error('Invalid map path for ' + id)
    if (area < 180) {
      // Separate tightly clustered markers, especially in the Caribbean.
      const [x,y] = path.centroid(geometry)
      let cx = x, cy = y
      for (let i=1; dots.some(p=>Math.hypot(p.cx-cx,p.cy-cy)<17); i++) {
        cx = x + 3*Math.sqrt(i)*Math.cos(i*2.4)
        cy = y + 3*Math.sqrt(i)*Math.sin(i*2.4)
      }
      dots.push({id,cx,cy})
    }
    return `<path id="shape-${id}" d="${d}"/>`
  })
  const markers = dots.map(({id,cx,cy}) => {
    if (!(cx>8 && cy>8 && cx<792 && cy<552)) throw new Error('Invalid marker for ' + id)
    return `<circle id="dot-${id}" cx="${Math.round(cx)}" cy="${Math.round(cy)}" r="8"/>`
  })
  writeFileSync(out + '/endless/' + name + '.svg',
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 560">${[...shapes,...markers].join('\n')}</svg>`)
  return dots.map(dot=>dot.id)
}
const markers = {}
for (const [name,[lon,lat,scale]] of Object.entries(regions)) {
  markers[name] = writeRecallMap(name,lon,lat)
  const projection = geoAzimuthalEqualArea().rotate([-lon,-lat]).scale(scale).translate([400,280])
    .clipAngle(105).clipExtent([[0,0],[800,560]])
  writeRegion(name, worldFeatures, projection)
}
const usProjection = geoIdentity().fitExtent([[12,12],[788,548]], {type:'FeatureCollection', features:states})
writeRegion('USA', states, usProjection)
writeFileSync('src/generated/places.json', JSON.stringify({countries,states:stateList,markers}))
console.log(countries.length, 'countries,', countries.filter(c=>c.outline).length, 'outlines,', countries.filter(c=>c.map).length, 'map locations,', states.length, 'US states')

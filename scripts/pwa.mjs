import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'

const worker = readFileSync('scripts/service-worker.js', 'utf8')
const hash = createHash('sha256').update(worker)
const shell = []
const graphics = {}

// Collect only the deployed app files. Pack the many small quiz SVGs into
// one download, and keep their original URLs for normal gameplay.
const paths = readdirSync('dist', { recursive:true, withFileTypes:true })
  .filter(entry => entry.isFile())
  .map(entry => (entry.parentPath + '/' + entry.name).replaceAll('\\', '/').slice('dist/'.length))
  .sort()

for (const path of paths) {
  if (!/^(index\.html|manifest\.webmanifest|(?:art|icons|assets)\/.*\.(js|css|woff2|webp|png)|generated\/.*\.svg)$/.test(path)) continue
  const bytes = readFileSync('dist/' + path)
  hash.update(path).update(bytes)
  if (path.endsWith('.svg')) graphics[path] = bytes.toString('utf8')
  else shell.push(path)
}

if (!shell.includes('index.html') || !graphics['generated/USA.svg']) throw new Error('Missing GeoQuiz assets')
const packed = JSON.stringify(graphics)
const bundle = 'maps-' + createHash('sha256').update(packed).digest('hex').slice(0,16) + '.json'
writeFileSync('dist/' + bundle, packed)
const version = hash.digest('hex').slice(0,16)
writeFileSync('dist/sw.js', 'const build = ' + JSON.stringify({version, shell, bundle}) + '\n' + worker)
console.log('Offline build:', version, shell.length, 'app files,', Object.keys(graphics).length, 'graphics')

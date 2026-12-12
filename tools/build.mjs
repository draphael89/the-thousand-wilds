import { build } from 'esbuild'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

const out = process.argv[2] || 'dist'
const js = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  write: false,
  format: 'iife',
  target: 'es2022',
  minify: true,
})
const license = readFileSync('src/vendor/PIXELCORE-LICENSE', 'utf8')
const page = readFileSync('index.html', 'utf8').replace(
  /<script type="module".*?<\/script>/,
  () =>
    '<!-- Pixelcore d6ed15e · rng.js and material.js\n' +
    license +
    '-->\n<script>' +
    js.outputFiles[0].text +
    '</script>'
)
mkdirSync(out, { recursive: true })
writeFileSync(join(out, 'The Thousand Wilds.html'), page)

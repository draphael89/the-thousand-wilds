// node tools/songbook.mjs OUTPUT_DIR
// One offline player. Keep both the renderer and its worker in the same
// script so even a file opened from a memory stick has no URLs to resolve.
import { build } from 'esbuild'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join, resolve } from 'node:path'

if (!process.argv[2]) throw Error('Pass a directory for Songs of the Wilds.html')
const out = resolve(process.argv[2])
const folder = fileURLToPath(new URL('./songbook/', import.meta.url))
const read = name => readFileSync(join(folder, name), 'utf8')
const {outputFiles} = await build({
  entryPoints: [join(folder,'main.js')],
  bundle:true, minify:true, write:false, format:'iife', target:'es2022',
})
const license = read('../../src/vendor/PIXELCORE-LICENSE')
const page = read('sleeve.html')
  .replace('/* PAPER */', () => read('sleeve.css'))
  .replace('<!-- PLAYER -->', () => '<!-- Pixelcore d6ed15e · rng.js and material.js\n' + license +
    '-->\n<script>' + outputFiles[0].text.replaceAll('</script', '<\\/script') + '</script>')
mkdirSync(out, {recursive:true})
const filename = join(out,'Songs of the Wilds.html')
writeFileSync(filename,page)
console.log(filename, Math.round(Buffer.byteLength(page)/1024) + ' KiB')

// Publish just the standalone games, with every asset embedded.
import { mkdirSync, renameSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const output='dist/site'
mkdirSync(output,{recursive:true})
for (const [tool,file,route] of [
  ['build','The Thousand Wilds.html','index.html'],
  ['songbook','Songs of the Wilds.html','songs.html']
]) {
  execFileSync(process.execPath,['tools/'+tool+'.mjs',output],{stdio:'inherit'})
  renameSync(output+'/'+file,output+'/'+route)
}
writeFileSync(output+'/.nojekyll','')

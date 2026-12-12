// Birdsong is a musical answer with its own seed. A fight that uses many
// random air strokes must not change which bird inhabits a forest.
import {hashString,makeRng} from '../vendor/rng.js'
const regions={forest:1,river:.81,bower:.98,ridge:.59,salt:.74,dawn:.99}
export function reply(seed,where,song,n,notes){
  const chance=regions[where.region]
  if(!chance||n===0&&!song.reply)return
  const r=makeRng(hashString(seed+'|'+where.site+'|call|'+n))
  if(!r.chance(chance*(notes.length?.48:.78)))return
  const beat=60/song.bpm
  const line=notes.filter(e=>e.line)
  const room=.44/beat
  // Find a short pocket after a phrase, never a competing solo under it.
  let at=-1,root=song.tonic+16
  if(line.length){
    for(let j=line.length-1;j>=0;j--){
      const e=line[j]
      const gap=(line[j+1]?.at??song.beats)-e.at-e.len*.83
      if(gap>=room){
        root=e.midi;at=e.at+e.len*.86+.05/beat
        break
      }
    }
  }else at=song.beats*r.range(.11,.61)
  if(at<0)return
  const family=makeRng(hashString(seed+'|'+where.site+'|bird'))
  const interval=family.pick([2,3,4,5,-3,-4,-5,-7])
  const distance=family.range(.071,.137)
  while(root<86)root+=12
  while(root>94)root-=12
  const reply=[root,root+interval]
  if(r.chance(.48))reply.push(root+interval*.5)
  return {at:at*beat,notes:reply,delay:distance,pan:r.range(.24,.78)*family.pick([1,-1]),gain:r.range(.013,.021)}
}

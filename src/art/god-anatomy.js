// All cuts happen on the simulation clock. A lock, an audible warning and
// a release are different cels, even when a later cycle shortens the wind-up.
import {map} from './ink.js'

export function windup(m){
  if(m.state!=='tell')return 0
  const left=m.move.tell-m.time
  if(left<=3)return 5
  if(left<=9)return 4
  if(left<=m.move.lock)return 3
  return m.time*2>=m.move.tell-m.move.lock?2:1
}

// A held impact and a sagging follow-through are different silhouettes.
// Keep the final seven ticks free for the return to guard in either phase.
export function recovery(m,impact=8,dip=14){
  if(m.state!=='rest')return 0
  if(m.time<4)return 1
  if(m.time<impact)return 2
  if(m.time<dip)return 3
  const end=Math.round(m.move.rest*(m.phase===2?.81:1))
  return m.time>=end-7?5:4
}

// Every phase change starts with an intake of breath. The second
// palette appears on the same opening beat in all three encounters.
export function transformation(m){
  return m.state==='change'?Math.min(7,1+Math.floor(m.time/8)):0
}

// A wrist, wing or horn has its own local outward axis. Anchors stay on
// the joint, including when a hand opens wider or the wing changes angle.
export function joint(k,x,y,d){
  const points=path=>path.map(([u,v])=>[x+u*d,y+v])
  return {
    put:(part,u,v,far=false)=>k.put(part,x+d*u-(d<0?part.width-1:0),y+v,d<0,far),
    dot:(ink,u,v)=>k.dot(ink,x+d*u,y+v),
    stroke:(ink,path,w=1)=>k.stroke(ink,points(path),w),
    limb:(path,widths,light,shade)=>k.limb(points(path),widths,light,shade),
    fill:(ink,path)=>k.fill(ink,points(path)),
    at:(u,v)=>[x+d*u,y+v],
  }
}

// The same white seam opens in each of the stolen hours.
const leak=map(
  '........P........',
  '........X........',
  '........w........',
  '.......XwX.......',
  'PPXXwwwwwwwwwXXPP',
  '.......XwX.......',
  '........w........',
  '........X........',
  '........P........')
export function flare(k,x,y){
  k.put(leak,x-8,y-4)
}

// Mint glass on the body answers an intact plate on the floor. The
// middle of the glint stays open so the rose attack cue is always visible.
export const sealInk={J:0x197887,H:0x7fffdc}
const aligned=map(
 '.....H.',
 '...Hw..',
 '..HwJ..',
 '.HHJ...',
 '.wJ....',
 'HwJ....',
 'HH.....',
 '.HJ....',
 '.HwJ...',
 '..HHJ..',
 '...HH..')
const cracks=map(
 '.........w',
 '........H.',
 '......HH..',
 '...H.H....',
 '...wH.....',
 '..HJ......',
 '.H........',
 'w.........')
export function sealBeat(m){
  const a=m.move
  if(!a?.mark)return 0
  if(a.broken&&m.state==='rest'&&m.time<6)return m.time<3?3:4
  if(a.mark.spent||m.state!=='tell'&&m.state!=='rush')return 0
  return m.state==='rush'||m.time>=a.tell-a.lock?2:1
}
export function seal(k,[x,y],beat){
  if(!beat)return
  for(const d of [-1,1]){
    const q=joint(k,x,y,d)
    if(beat===1){
      q.stroke('J',[[5,-4],[7,-2],[7,2],[5,4]],2)
      q.stroke('H',[[5,-4],[7,-2],[7,2],[5,4]])
    }else if(beat===2)q.put(aligned,-11,-5)
    else{
      const n=beat===3?2:7
      q.put(cracks,n,-6-n)
      q.stroke('H',[[n,3],[n+3,5],[n+6,5],[n+6,8]])
    }
  }
}

// The largest cel has a much greater cost than a folded one. Limit each
// book by actual storage, including the normal/emission surface.
export function cels(cap=4*1024*1024){
  const pages=new Map()
  let bytes=0
  return (key,paint)=>{
    const id=key.join(':')
    if(pages.has(id))return pages.get(id)
    const {p,focus,left,right,feet,source=focus}=paint()
    const frame=p.cropped()
    if(focus)frame.sockets={focus,left,right,source}
    if(feet)frame.feet=feet
    const size=frame.color.byteLength+frame.form.byteLength
    bytes+=size
    while(bytes>cap&&pages.size){
      const [old,oldFrame]=pages.entries().next().value
      pages.delete(old)
      bytes-=oldFrame.color.byteLength+oldFrame.form.byteLength
    }
    pages.set(id,frame)
    return frame
  }
}

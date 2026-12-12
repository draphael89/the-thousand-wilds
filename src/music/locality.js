// A song belongs to the place itself. A listener may enter from any
// direction. Changes of distance, time and danger affect the arrangement,
// never the seed or the shape of the song.
import {distance} from '../play/space.js'

const regions={
  forest:'forest',gate:'forest',grove:'forest',village:'forest',orchard:'bower',
  ford:'river',shrine:'river',aqueduct:'river',spillway:'river',spring:'river',
  pass:'ridge',ridge:'ridge',entrance:'grotto',grotto:'grotto',breach:'basalt',citadel:'citadel'
}
const cell=208
export function musicSite(world,s,previous=null){
  const c=s.hunt,f=s.ford
  if(c.phase==='dying'||c.phase==='down')return {region:'rest',site:'fall',hard:true}
  if(c.court){
    const a=c.court
    if(c.phase==='ending'||c.phase==='released'||c.phase==='choice'){
      const final=a.key==='citadel'
      const recovery=c.phase==='choice'?({grove:'bower',ridge:'ridge',grotto:'grotto'}[a.key]||'rest'):'rest'
      return {region:final?'dawn':recovery,site:'freed:'+a.key,hard:true}
    }
    return {region:a.species,site:'trial:'+a.key,hard:true}
  }
  if(f.ledge)return {region:'sky',site:f.friend?'aerie':'ledge',hard:true}
  if(f.crossing)return {region:'rest',site:'steps',hard:true}
  const land=world.sample(s.x,s.y)
  const nearRiver=Math.abs(land.river)<(previous?.region==='river'?43:27)
  const dusk=c.run.victories.includes('citadel')
  // Keep hold of a landmark over a slightly wider distance than the
  // one used to enter. A chord should not flicker at the waterline.
  let name=null,ratio=1
  for(const [key,p] of Object.entries(world.places)){
    if(!regions[key])continue
    const r=key==='citadel'?127:key==='grotto'?128:key==='forest'?53:79
    const q=distance(p,s)/(r+(previous?.site===key?28:0))
    if(q<ratio){name=key;ratio=q}
  }
  if((!name||distance(s,world.places[name])>36)&&land.district&&land.influence>(previous?.region===land.district?.26:.44)){
    const id=world.expeditions.find(e=>e.kind===land.district)?.id||land.district
    return {region:land.district,site:id}
  }
  if(name){
    if(dusk&&name==='citadel')return {region:'dawn',site:'freed:citadel'}
    const region=dusk&&['forest','grove'].includes(name)?'dawn':regions[name]
    return {region,site:name}
  }
  // Unnamed country: a spatial phrase sits across several screens. A
  // settle time in the conductor keeps fast travel from restarting a tune.
  const x=Math.floor((s.x+cell/2)/cell),y=Math.floor((s.y+cell/2)/cell)
  const region=land.grotto>.53?'grotto':nearRiver?'river':land.ridge>.55?'ridge':'forest'
  return {region,site:'wild:'+x+':'+y}
}

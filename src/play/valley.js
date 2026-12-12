import { makeRng, hashString } from '../vendor/rng.js'
import { PITCH, TAU, distance, offset, direction, visible, clamp } from './space.js'

export const shrines = [
  { key:'grove', species:'hart', name:'The Briar Hart', place:'Mother Tree', color:'#acdf98', token:'Root', sign:'A crown of branches stirs beneath the elder.' },
  { key:'ridge', species:'saint', name:'The Brass Saint', place:'Copperpine Rise', color:'#ffc275', token:'Flame', sign:'Dust lifts from the hands of an old god.' },
  { key:'grotto', species:'silk', name:'Mother of Moths', place:'The Undersky', color:'#80e5ff', token:'Tide', sign:'There is a heartbeat under the glass.' },
  { key:'citadel', species:'vesper', name:'Vesper, Eater of Hours', place:'Vesper Crown', color:'#ffadac', token:'Sun', sign:'The shadow has come home.' }
]
export const actors = {
  fox: { name:'Masked prowler', hp:7, size:10, stride:1.28, break:4, ink:0x744686 },
  moth:{ name:'Lantern moth', hp:5, size:10, stride:1.04, break:3, ink:0xb865ad },
  cairn:{ name:'Cairn sentinel', hp:14, size:14, stride:.78, break:8, ink:0x6ccab0 },
  hart:{ hp:140, size:21, stride:1.15, break:17, ink:0x48baa3 },
  saint:{ hp:156, size:23, stride:.83, break:21, ink:0xee945a },
  silk:{ hp:136, size:19, stride:1.33, break:15, ink:0xab93ed },
  vesper:{ hp:219, size:27, stride:1.21, break:22, ink:0xd65082 }
}
for(const {species,name} of shrines)actors[species].name=name

// The carved rim and the reach of the floor share one equation. A shallow
// perspective on the far edge leaves room for the landscape above the fight.
export function courtFor(world, key) {
  const shrine=shrines.find(v=>v.key===key)
  if(!shrine)return null
  const seed=hashString(world.seed+'/court/'+key)
  const rng=makeRng(seed)
  const x=240,y=key==='citadel'?179:169
  const rx=key==='grove'?203:208, ry=key==='citadel'?93:99
  const wave=rng()*TAU
  const power=key==='grove'?2.5:key==='ridge'?3.36:key==='grotto'?2.8:3.2
  // This is a shape test, independent of camera and sprite dimensions.
  const edge=(a,b)=>{
    const v=(b-y)/ry,u=(a-x)/(rx*(key==='ridge'||key==='citadel'?1+v*.164:1))
    const folds=key==='grotto'||key==='grove'?
      .026*Math.sin(wave+u*8+v*3)+.012*Math.sin(u*14-v*9):0
    return (Math.abs(u)**power+Math.abs(v)**power)**(1/power)+folds
  }
  const posts=[]
  if(key==='grove'){
    for(const a of [.5,.09,-.23,-.73,.94]){
      const theta=a*Math.PI+(a===.5?0:rng.range(-.13,.13))
      let reach=110
      while(edge(x+reach*Math.cos(theta),y+reach*Math.sin(theta)*PITCH)<1.01)reach++
      const p=offset({x,y},theta,reach)
      posts.push({x:Math.round(p.x),y:Math.round(p.y),cracked:false,born:-500})
    }
  }
  return {...shrine,seed,x,y,rx,ry,edge,posts,notch:world.era.breakAngle,cause:world.era.cause,canWalk:(u,v)=>edge(u,v)<=.962}
}
export function gateAt(world,s){
  if(s.ford.ledge||s.ford.crossing||s.tour||s.ford.guide)return
  return shrines.find(g=>distance(s,world.places[g.key])<=46)
}

// Road encounters live on dry, connected parts of the paths. Do not
// hard-code individual scenarios or consume the geography random stream.
export function roadPacks(world) {
  const packs=[],seed=world.seed
  const at=(key,point,kinds,priority=false)=>{
    if(!point||!world.canWalk(point.x,point.y))return
    if(!priority&&(distance(world.spawn,point)<134||packs.some(c=>distance(c,point)<142)))return
    if(shrines.some(g=>distance(world.places[g.key],point)<66))return
    const rng=makeRng(hashString(seed+'/pack/'+key))
    const spots=[]
    for(let i=0;i<kinds.length;i++){
      let best=point,score=-Infinity
      for(let j=0;j<22;j++){
        const q=offset(point,rng()*TAU, i===0? 0 :rng.range(17,48))
        q.x=Math.round(q.x);q.y=Math.round(q.y)
        if(!world.canWalk(q.x,q.y)||!visible(point,q,world.canWalk))continue
        const t=world.sample(q.x,q.y)
        const rank=Math.min(32,...spots.map(s=>distance(s,q))) - Math.max(0,t.path)*.5
        if(rank>score){score=rank;best=q}
        if(!i)break
      }
      if(!i||score>=10)spots.push({...best,kind:kinds[i],seed:rng.int(1,0x7fffffff)})
    }
    const land=world.sample(point.x,point.y)
    const region=land.grotto>.43?'grotto':land.ridge>.42?'ridge':'grove'
    packs.push({id:key,first:priority,x:point.x,y:point.y,spots,region})
  }
  for(let n=0;n<world.trails.length;n++){
    if(world.trails[n].hidden)continue
    const {points}=world.trails[n]
    const rng=makeRng(hashString(seed+'/ambush/'+n))
    let travel=0, next=n===0?75:n===1?103:rng.int(95,165)
    for(let i=1;i<points.length;i++){
      const a=points[i-1], b=points[i],len=distance(a,b)
      if(travel+len>=next){
        const p=offset(a,direction(a,b),clamp(next-travel,0,len))
        const t=world.sample(p.x,p.y)
        const opening=n===0&&packs.length===0
        // On longer crossings keep the first fight on the approach, leaving
        // the centerline free to reveal the steps.
        const nearCenter=world.bridges.some(q=>Math.abs(q.x-p.x)<19&&Math.abs(q.y-p.y)<22)
        if(!nearCenter||opening){
          const set=opening?['fox']:n===1&&next<160?['moth']:
            t.grotto>.4?rng.pick([['moth','fox','moth'],['cairn','moth']]):
            t.ridge>.35?rng.pick([['cairn','fox'],['cairn','moth'],['fox','moth','fox']]):
            rng.pick([['fox','moth'],['fox','fox'],['cairn'],['moth','moth']])
          const count=packs.length
          at('trail-'+n+'-'+i,p,set,opening)
          if(packs.length>count)next+=rng.int(203,281)
        }
        if(travel+len>=next)next=travel+len+27
      }
      travel+=len
    }
  }
  for(const site of world.relics.filter(s=>s.forecourt)){
    const forecourt={x:site.x,y:site.y+35}
    const flanks=[-1,1].flatMap(d=>[41,54,72].map(u=>({x:site.x+d*u,y:site.y+55})))
      .filter(p=>world.canWalk(p.x,p.y)&&visible(forecourt,p,world.canWalk))
    if(flanks.length){
      const gate=flanks[0],other=flanks.find(q=>distance(gate,q)>68)
      const count=packs.length
      at(site.id,gate,other?['cairn','moth']:['cairn'])
      if(other&&packs.length>count&&packs.at(-1).spots[1])Object.assign(packs.at(-1).spots[1],other)
    }
  }
  return packs
}

export function beastAt(spec,home,number,scale=1) {
  const kind=spec.kind, recipe=actors[kind]
  const boss=!!home.boss
  const max=Math.ceil(recipe.hp*scale)
  const facing=spec.seed&1?1:-1
  return {id:home.id+':'+number,kind,boss,home,seed:spec.seed,x:spec.x,y:spec.y,
    originX:spec.x,originY:spec.y,dx:0,dy:PITCH,r:recipe.size,stride:0,walk:false,
    hp:max,max,poise:recipe.break,stagger:0,hurt:0,dead:0,alert:boss,back:false,
    turn:facing,plan:0,state:boss?'ready':'sleep',time:0,wait:boss?42:15+number*26,
    vx:0,vy:0,phase:1,exposed:0}
}

export function population(world,run){
  const packs=roadPacks(world).filter(p=>!run.returned?.includes(p.region))
  return packs.flatMap(p=>p.spots.map((s,i)=>beastAt(s,p,i,run.level)).filter(m=>!run.cleared.has(m.id)))
}

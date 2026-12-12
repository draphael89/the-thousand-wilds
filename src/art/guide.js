// The little sunbird follows the last keeper's roads. It flies along the
// ground route and waits outside a guardian's ring while you explore.
import {guidePath,routePoint,lookAhead,guidance,visibleRoads} from '../play/path.js'
import {canWake} from '../play/combat.js'
import {shrines} from '../play/valley.js'
import {distance,TAU} from '../play/space.js'
import {halo} from './battle.js'
import {map} from './ink.js'

const {sin,cos,ceil,floor,round,abs,max,min,PI}=Math
const gold=0xffb633,hot=0xf97920,flare=0xffef71,white=0xffffce,umber=0x612039,deep=0x29182c
const inks={d:deep,k:umber,a:hot,g:gold,y:flare,w:white,r:0xc2233c}
const body=map(
 '........kkk..',
 '.......kgwak.',
 '....kkkywdggk',
 '..kagyywwygak',
 'kkagwywwgak..',
 'karggygakk...',
 'karkkkk......',
 'kk...........'
)
const wings=[
 map('.k........','kak.....k.','kggk...kgk','kgyykakagk','.kgywwygk.','.kagwwyk..','..kagyyk..','...kkkak..'),
 map('kk........','kagkk..kk.','.kgyykkgk.','..kgywyk..','...kggwk..','....kkk...'),
 map('...........','...........','kkakk......','.kgwyykk...','..kagwywkk.','...kkagggk.','.....kkkk..'),
 map('....kkk.','...kywwk','..kgygak','..kgayk.','.kgyak..','.kgak...','kgak....','kkk.....')
]
const pen=(p,c)=>p.ink(c,'magic',0,-.5,1,.8)
function cross(p,x,y,size){
  pen(p,hot).line(x,y-1-size,x,y+size+1)
  pen(p,flare).line(x-size,y,x+size,y)
  pen(p,white).line(x,y-size,x,y+size)
}
function bird(p,x,y,d,tick){
  const phase=[0,1,2,3,3,2,1,0][Math.floor(tick/4)%8]
  function paint(cel,sx,sy){
    for(const [u,v,w,g] of cel.runs)pen(p,inks[g]).rect(x+d*(sx+u)-(d<0?w-1:0),y+sy+v,w,1)
  }
  for(let i=0;i<2;i++){
    let a=x-4*d,b=y+1
    for(let j=1;j<10;j++){
      const u=x-d*(j+4),v=y+2+round(sin(tick*.12+j*.55+i)*1.6+j*.4*i)
      pen(p,j>6?hot:i?gold:umber).line(a,b,u,v)
      a=u;b=v
    }
  }
  paint(body,-6,-4)
  paint(wings[phase],-7,[-7,-5,-4,-1][phase])
}
export function firebird(p,s,world,X,Y,lamp){
  const c=s.hunt
  if(c.silent||c.freeze||c.phase!=='road')return
  const line=guidePath(world,s)
  if(!line||line.size<50)return
  const t=Math.floor(s.tick/3)*3
  const bound=lookAhead(world,s,line,52+4*sin(.026*t))
  const dest=routePoint(line.points,bound),back=routePoint(line.points,max(0,bound-21))
  if(!dest||!back)return
  const lift=bound<28?2:10
  const x=round(dest.x+sin(t*.033)*2)-X,y=round(dest.y-lift+2*cos(t*.09))-Y
  if(bound<28)cross(p,round(dest.x)-X,round(dest.y)-Y+3,2)
  const dir=dest.x>=back.x?1:-1
  // Don't conceal a masked face when the road gets crowded. Keep one
  // glint further up the path so the fork is legible during a pursuit.
  const crowded=c.foes.some(m=>m.hp&&distance(m,dest)<29)
  if(crowded||c.action){
    const next=routePoint(line.points,bound+32)
    if(next&&!c.foes.some(m=>m.hp&&distance(m,next)<23))cross(p,next.x-X,next.y-Y-7,2)
    return
  }
  const span=min(line.size-9,bound+39)
  for(let j=0;j<(c.combat?3:9);j++){
    const reach=18+((t*.41+13*j)%max(1,span-17))
    if(abs(reach-bound)<9)continue
    const q=routePoint(line.points,reach),u=round(q.x-X+sin(j*2.2+t*.08)*3),v=round(q.y-Y-3+cos(j*2+t*.07)*2)
    if((t+j*4)%47<6)cross(p,u,v,1)
    else {
      pen(p,umber).rect(u-1,v,3,2)
      pen(p,j%2?gold:flare).rect(u,v-1,2,2)
      pen(p,white).dot(u,v-1)
    }
  }
  lamp(dest.x,dest.y-7,24,.76)
  bird(p,x,y,dir,t)
}

// A quieter instance of each guardian's silhouette. Even with the text
// hidden there is a place to approach, lit by the same four colors.
export function thresholds(p,s,world,X,Y,lamp){
  const c=s.hunt,t=Math.floor(s.tick/4)*4
  for(const g of shrines){
    const pos=world.places[g.key],x=pos.x-X,y=pos.y-Y
    if(x< -49||x>529||y< -30||y>365)continue
    const done=c.run.victories.includes(g.key)
    const near=distance(pos,s)<=46
    const open=canWake(c,g)
    const color=done?0xffed77:open?parseInt(g.color.slice(1),16):0x90889e
    if(g.key!=='citadel'||!s.ford.friend){
      for(let i=0;i<3;i++){
        const a=.17+i*TAU/3+t*.003
        halo(p,x,y,28,deep,a,1.83,2,.48)
        halo(p,x,y,28,open?gold:color,a,1.83,1,.48)
        halo(p,x,y,24,color,a+.25,1.19,1,.48)
        cross(p,x+28*cos(a),y+13.5*sin(a),near?2:1)
      }
    }
    if(!open)continue
    const h=y-33+round(sin(t*.041)*2)
    lamp(pos.x,pos.y-21,48,.69+.1*sin(t*.07))
    const a=t*.021
    for(let i=0;i<6;i++){
      const arc=a+i*PI/3
      const u=x+round(cos(arc)*16),v=h+round(9*sin(arc))
      if(i%3)pen(p,color).rect(u,v,2,1)
      else cross(p,u,v,1)
    }
    halo(p,x,h,10,deep,.6,5.25,3,1)
    halo(p,x,h,10,gold,.6,5.25,1,1)
    if(g.key==='grove'){
      // Bloom on the outward ends so the far view reads as antlers.
      for(const d of [-1,1]){
        for(const [u,v,x2,y2] of [[2,-1,11,-8],[11,-8,18,-8],[8,-5,9,-12],[13,-8,17,-13],[18,-8,23,-10]]){
          pen(p,umber).line(x+d*u,h+v,x+d*x2,h+y2,3)
          pen(p,gold).line(x+d*u,h+v,x+d*x2,h+y2)
        }
        for(const [u,v] of [[9,-12],[17,-13],[23,-10],[14,-7]]){
          pen(p,0xa71f4c).oval(x+d*u,h+v,2,2)
          pen(p,0xff73a2).rect(x+d*u-1,h+v-2,3,3)
          pen(p,white).rect(x+d*u,h+v-2,2,1)
        }
      }
    }
    for(const [r,b] of [[6,deep],[5,hot],[4,flare],[2,white]]){
      pen(p,b).poly([[x,h-r*1.6],[x+r,h],[x,h+r*1.6],[x-r,h]])
    }
    if(near)cross(p,x,h,2)
  }
}

// Unlike the golden bird these travellers serve a specific inscription.
// They bank through the nearest dry crossing before fanning out at a watch.
export function mothTrail(world,s){
  if(!s.beacon||s.hunt.court||s.ford.ledge||s.ford.crossing)return
  const key=s.beacon.id.replace(':','')
  if(!world.places[key])return
  const roads=visibleRoads(world,s.hunt.run.revealed)
  const line=s.mothLine=guidance(roads,s,key,s.mothLine)
  const length=lookAhead(roads,s,line,46)
  const target=routePoint(line.points,length)
  if(!length||!target)return
  return {target,length,line}
}

export function blueFlight(p,s,world,X,Y,lamp){
  const path=mothTrail(world,s)
  if(!path)return
  const {line,length}=path
  const t=floor(s.tick/3)/20
  const near=length<25
  for(let j=0;j<6;j++){
    const u=(j/6+t*.29)%1
    const k=near?.67+sin(3*t+j)*.27:.39+u*.87
    const loc=routePoint(line.points,min(line.size,length*k))
    const x=round(loc.x-X+sin(3*t+j*2.1)*4)
    const y=round(loc.y-Y-(near?3:9)+cos(4*t+j*2.2)*4)
    const w=j%2?3:2
    const b=round(w*sin(12*t+j))
    for(const d of [-1,1]){
      pen(p,0x143b62).line(x,y,x+w*d,y+b,3)
      pen(p,0x00c5ff).line(x,y,x+w*d,y+b,2)
      pen(p,0xa6f7ff).dot(x+w*d,y+b)
    }
    pen(p,white).rect(x,y-1,1,3)
    if(!(j%2))lamp(loc.x,loc.y,21,-.61)
  }
}

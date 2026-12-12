// Three dates of the same calendar. Quarried slate, glass under water,
// and fired purple clay use the same ground construction. The thickness,
// erosion, bed joints and heraldry change with the hands that built it.
import {Brush} from '../brush.js'
import {makeRng,valueNoise as noise} from '../vendor/rng.js'
import {TAU} from '../play/space.js'

const {abs,cos,sin,round,floor,min,max,PI}=Math
export const stoneColors={
  ridge:[0x242039,0x392d4a,0x554464,0x73546b,0x9c7377,0xb28d82,0xc6a182,0xf5ce9c,0xffecbf],
  grotto:[0x090d26,0x1a1b3d,0x212648,0x2b3559,0x39496e,0x4e5c86,0x7487b3,0x97b4cd,0xa3e2ec],
  citadel:[0x23152e,0x391c42,0x502541,0x784159,0x904e61,0xb36b76,0xd68a77,0xe9ad84,0xfbe3ac],
}
const bronze={
  ridge:[0x493137,0x7c4831,0x9e6636,0xce9045,0xeebc62,0xffdb93],
  grotto:[0x1d1540,0x31285d,0x4b528f,0x5e82ac,0x80bad1,0xe9dbb0],
  citadel:[0x3a1c40,0x633040,0xaf563e,0xd87a37,0xe5a24b,0xfad984]
}
function line(p,points){
  for(let j=1;j<points.length;j++)p.line(...points[j-1],...points[j])
}
const index=n=>max(0,min(8,round(n)))
const wall=(p,c,k=0)=>p.ink(c,'stone',k*.33,-.74+.05*k)
const brass=(p,c,tone=0)=>p.ink(c,'gold',tone*.32,-.65,1,tone<0?.14:0)
const tile=(p,ring,light,dark,lip)=>{
  wall(p,dark,1).poly(ring)
  const top=ring.map(([x,y])=>[x,y-1])
  wall(p,light).poly(top)
  wall(p,lip,-1)
  line(p,top.slice(0,round(top.length/2)))
}
function block(p,r,row,x,y,w,h,k,d,mat){
  const grade=mat==='grotto'?-.22:0
  const a=x-1,b=y,c=w+1
  const color=row[index(k+grade)]
  const chip=r.int(1,4)
  const verts=[[a+chip,b],[a+c-3,b],[a+c,b+2],[a+c+d,b+h-2],[a+c+d-1,b+h],[a+d+2,b+h],[a+d,b+h-3],[a,b+1]]
  wall(p,row[index(k-2)],.82).poly(verts.map(([x,y])=>[x,y+1]))
  wall(p,color).poly(verts)
  wall(p,row[index(k+.69)],-.4).line(a+chip,b,a+c-r.int(1,8),b)
  wall(p,row[index(k-1.84)],.47).line(a+c-1,b+2,a+c+d-2,b+h-2)
  if(r.chance(.24))wall(p,row[index(k+1.55)],-.78).rect(a+chip+1,b+1,r.int(2,7),1)
  for(let j=0;j<6;j++){
    const u=r.int(2,c-5),v=r.int(1,h-2)
    wall(p,row[index(k+r.signed()*.95)]).rect(a+u+d*v/h,b+v,r.int(1,4),1)
  }
  if(r.chance(.16)){
    const t=r.int(4,w-4)
    let u=x+t
    for(let i=0;i<3;i++){
      const nx=u+r.int(-4,4),v=y+i*h/3
      wall(p,row[index(k-1.7)],.5).line(u,v,nx,v+h/3)
      if(!i)wall(p,row[index(k+1.3)]).line(u-1,v,nx-1,v+h/3)
      u=nx
    }
  }
}
function paving(p,r,a){
  const row=stoneColors[a.key]
  const dark=a.key==='citadel',cave=a.key==='grotto'
  p.ink(row[1],'stone').rect(0,0,p.w,p.h)
  for(let y=42;y<296;){
    const h=r.int(8,10)+floor((y-66)*.029)
    for(let x=-35;x<480;){
      const w=r.int(10,21)+floor(y*.021)
      const angle=round((x-240)*.018)
      const fields=noise(x/47,y/26,a.seed)
      const e=a.edge(x+w*.5,y+h*.5)
      const v=(dark?4.82:cave?4.16:4.85)+1.1*(fields-.45)+r.signed()*.52-max(0,e-.59)*1.57
      block(p,r,row,x,y+r.int(0,1),w,h,v,angle,a.key);x+=w
    }
    y+=h+1
  }
}

function dial(p,r,a) {
  const cue=a.key
  const row=stoneColors[cue],metal=bronze[cue]
  const top=cue==='grotto',great=cue==='citadel'
  const x=a.x,y=a.y-(great?11:6),f=great?.473:top?.505:.492
  const point=(t,d)=>[x+cos(t)*d,y+sin(t)*f*d]
  function hoop(d,start,end,num,width=1){
    const l=max(3,round(d*(end-start)*.34))
    const path=Array.from({length:l+1},(_,i)=>point(start+(end-start)*i/l,d))
    if(num>=4){
      wall(p,metal[1]).line(...path[0],...path[0])
      line(p,path.map(([x,y])=>[x+1,y+1]))
    }
    brass(p,metal[num],num>3?-.38:0)
    for(let i=1;i<=l;i++)p.line(...path[i-1],...path[i],width)
  }
  function ring(inside,outer,count,wear,offset=0) {
    for(let i=0;i<count;i++){
      const t=TAU*(i+offset)/count
      if(r.chance(wear))continue
      const d=TAU/count-.4/outer
      const start=r.chance(wear*3)?r.range(.1,.22):0
      const arc=Array.from({length:5},(_,j)=>t+d*(start+(1-start)*j/4))
      const k=r.pick([3,4,4,4,5])
      const polygon=[...arc.map(u=>point(u,inside)),...arc.reverse().map(u=>point(u,outer))]
      tile(p,polygon,row[k],row[k-2],row[k+1])
      if(r.chance(.31))brass(p,metal[r.int(2,3)]).line(...point(t,inside),...point(t,outer))
    }
  }
  ring(94,112,36,top?.14:.06,.5)
  ring(67,91,24,top?.09:.04)
  ring(22,64,12,.035)
  for(const [i,width] of [[112,1],[95,1],[89,2],[72,1],[64,1],[26,1]]){
    hoop(i,0,TAU,great?4:3,width)
  }
  const missing=round(12*(a.notch/TAU))%12
  for(let i=0;i<48;i++){
    const t=TAU*i/48
    if(r.chance(.051))continue
    if(i%4===0){
      const u=i/4
      if((u+12)%12===(missing+12)%12&&!great)continue
      const wing=(d,w)=>[point(t-w,d),point(t,d+9),point(t+w,d),point(t,d-9)]
      wall(p,metal[1],.3).poly(wing(103,.047))
      brass(p,metal[4],-.45).line(...point(t-.037,102),...point(t,109))
      brass(p,metal[3]).poly([point(t-.03,102),point(t,108),point(t+.02,102),point(t,96)])
      // Different acts of worship. Steps for the Saint, lenses for the
      // astronomers, and the first day's long rays for the rulers above.
      if(!top&&!great){
        for(let v=0;v<=u%3;v++){
          const k=t+.039*(v-u%3*.5)
          brass(p,metal[1]).line(...point(k,75),...point(k,86),3)
          brass(p,metal[4]).line(...point(k,75),...point(k,86))
        }
      }else if(great){
        const q=point(t,81)
        brass(p,metal[1],.21).oval(...q,7,4)
        brass(p,metal[3],-.36).oval(...q,6,3)
        wall(p,row[3]).oval(q[0]-cos(t)*2,q[1]-sin(t)*2,5,2)
        if(i%8===0)brass(p,metal[5],-.32).dot(q[0]+cos(t)*3,q[1]+sin(t)*2)
      }
      if(!top){
        const d=i%8===0?63:42
        wall(p,metal[1]).poly([point(t-.133,25),point(t,d),point(t+.133,25),point(t,16)])
        brass(p,metal[4],-.35).line(...point(t-.116,25),...point(t,d-3))
        brass(p,metal[3]).line(...point(t+.09,25),...point(t,d-3))
      }
    }else{
      const d=i%2?5:8
      brass(p,metal[i%2?2:3]).line(...point(t,100),...point(t,100+d))
    }
  }
  if(top) {
    // An inlaid moon seen through overlapping, veined wings.
    for(let i=0;i<6;i++){
      const t=i*PI/3+PI/6
      const left=[],right=[]
      for(let j=0;j<=28;j++){
        const z=j/28,d=12+z*(i%2?75:65)
        left.push(point(t-sin(z*PI)*.33,d))
        right.push(point(t+sin(z*PI)*.33,d))
      }
      wall(p,row[3]).poly([...left,...right.slice().reverse()])
      brass(p,metal[3]);line(p,left);line(p,right)
      brass(p,metal[4]).line(...point(t,11),...point(t,70))
      for(let j=0;j<4;j++){
        const at=point(t,16+j*11)
        wall(p,metal[3]).line(...at,...left[6+j*6])
        wall(p,metal[3]).line(...at,...right[6+j*6])
      }
    }
  }
  for(let d=0;d<2;d++){
    const start=a.notch+.23+d*PI
    hoop(20+d*3,start,start+PI*1.76,4)
  }
  wall(p,row[2]).oval(x,y,17,9)
  wall(p,row[4]).oval(x,y,15,7)
  if(top){
    p.ink(0x99d6e3,'glow',0,-.61,1,.37).oval(x,y,9,5)
    p.ink(0x233462,'stone').oval(x+4,y-2,8,5)
  }else{
    for(let j=0;j<8;j++){
      const t=j*PI/4
      brass(p,metal[4]).poly([point(t-.44,5),point(t,18),point(t+.44,5)])
    }
    brass(p,metal[5]).oval(x,y,5,2)
  }
}

// Mask the entire painting once. The same outline stops walking feet
// and fast spells. Even the edge chips are in the apron beyond collision.
export function platform(p,r,a){
  const base=new Brush(480,288),row=stoneColors[a.key]
  paving(base,r.fork(65),a)
  dial(base,r.fork(11),a)
  const dust=r.fork(93)
  for(let i=0;i<1800;i++){
    const x=r.int(14,464),y=r.int(64,285)
    if(a.edge(x,y)<.73&&r.chance(.97))continue
    const n=dust.int(1,5)
    wall(base,row[n]).rect(x,y,r.int(2,6),r.int(1,2))
    if(i%4===0)wall(base,row[n+2],-.6).rect(x-1,y-1,3,1)
  }
  // Dark lower courses hang out in space beyond the near parapet.
  for(let x=0;x<480;x++){
    const k=x%13===0?0:noise(x/14,1,a.seed)>.45?2:1
    let lip=-1
    for(let y=53;y<288;y++){
      const d=a.edge(x,y)
      if(d>1.063)continue
      const reach=1.026+.045*(noise(x/13,y/7,a.seed+2)-.5)
      if(d>reach)continue
      const i=y*480+x
      p.color[i]=base.color[i];p.form[i]=base.form[i]
      if(d>reach-.019){
        wall(p,row[y<a.y?6:3],-.13).dot(x,y)
      }
      lip=y
    }
    if(lip>=0&&a.key!=='grotto'){
      const h=34+round(noise(x/14,0,a.seed)*35)
      p.ink(row[k],'stone',.21,.41,.79).rect(x,lip+1,1,h)
      p.ink(row[k+1],'stone',.17,.22,.84).rect(x,lip+2,1,6)
      p.ink(row[k+3],'stone',-.23,-.78).dot(x,lip+1)
      if(x%13===1)wall(p,row[3]).rect(x,lip+3,1,19)
    }
  }
}

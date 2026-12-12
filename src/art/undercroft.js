// The floor of the buried sky is a lens. The pearl-coloured shelf beneath
// the shallows is the same dial that caught the sun in the high country.
import {MAT} from '../brush.js'
import {flora,crown,grotto} from '../flora.js'
import {makeRng,hash2,valueNoise as noise} from '../vendor/rng.js'
import {platform} from './platform.js'
import {TAU,clamp} from '../play/space.js'

const {PI,sin,cos,floor,round,min,max,abs}=Math
const shale=[0x080d24,0x111837,0x191f49,0x272958,0x3c3867,0x5a5b92,0x6782ab]
const indigo=[0x121126,0x171631,0x232455,0x2b3564,0x415488,0x5376a9,0x77aace,0xb6d8ee]
const jade=[0x0a1529,0x0c254a,0x123d69,0x1862a0,0x2381be,0x2db9e5,0x76e6fe,0xbeffff]
const glass=[0x120f2c,0x211a57,0x392a85,0x5941ad,0x725fcf,0x9291fb,0xbbc1ff,0xeae2ff]
const pen=(p,c)=>p.ink(c,'distance')
const shine=(p,c,l)=>p.ink(c,'glow',-.1,-.5,1,l)
function tower(p,r,x,y,w,h,d=1,far=false){
  const pal=far?indigo:shale
  for(let j=0;j<h;j++){
    const t=j/h, v=y+j*d
    const a=round(w*(1.1-.68*t-.37*t**3))
    const k=x+sin(v/21)*1.23
    const edge=noise(x/15,v/9,45977)*.67
    pen(p,pal[0]).rect(k-a,v,2*a+1,1)
    pen(p,pal[1]).rect(k-a*.64,v,a*1.33,1)
    pen(p,pal[2]).rect(k-a*.5,v,a*.72,1)
    pen(p,pal[3]).rect(k-a*.36,v,1+a*edge*.35,1)
    if(t>.42)pen(p,pal[4]).rect(k+.54*a,v,1,1)
    if(t>.72&&j%3===0)pen(p,pal[5]).rect(k-.27*a,v,2,1)
  }
  if(!far&&h>17&&r.chance(.34))shine(p,0x88eaff,.33).dot(x+1,y+d*(h+3))
}
function shard(p,r,x,y,scale,pal){
  const w=max(2,round(scale*4.6)),h=max(4,round(scale*17))
  const d=r.signed()*scale*8
  const a=[x+d,y-h],b=[x+d+w,y-.69*h],c=[x+w-1,y],l=[x-w,y],u=[x+d-w,y-.78*h]
  const center=[x+d-1,y-.64*h]
  p.ink(pal[3],'crystal',.63,-.35).poly([a,b,c,l,u])
  p.ink(pal[4],'crystal',-.46,-.52).poly([u,center,[x,y-1],l])
  p.ink(pal[5],'crystal',-.48,-.72).poly([u,a,center])
  shine(p,pal[6],.35).poly([a,center,b])
  shine(p,pal[7],.52).line(...u,...a)
  shine(p,pal[6],.45).line(...center,x,y-h*.14)
  p.ink(pal[2],'stone',0,.3).line(x-w-1,y,x+w+1,y,2)
}
function outcrop(p,r,x,y,w,h){
  for(let j=0;j<18;j++){
    const u=x+r.signed()*w,v=y+r.signed()*h
    const a=r.int(3,13),k=r.int(2,7)
    const f=r.int(0,2)
    p.ink(shale[0],'stone',0,.2).rect(u-a,v-k,a*2,h+k)
    p.ink(shale[1+f],'stone',.38,-.1).poly([[u-a,v-k],[u-2,v-k-1],[u+a,v],[u+a-2,v+4],[u-a,v+4]])
    p.ink(shale[3+f],'stone',-.45,-.61).poly([[u-a,v-k],[u-4,v-k-3],[u+a-2,v-k-2],[u+a,v],[u-a+3,v-1]])
    p.ink(grotto[5],'stone',-.15,-.53).line(u-a,v-k,u,v-k-2)
  }
}
function fungus(p,r,x,y,size){
  p.ax=round(x);p.ay=round(y)
  flora(p,{type:'tree',size,biome:'grotto',species:'fungus',seed:r.int(0,0xfffffff),age:.8,wet:1})
  p.ax=p.ay=0
}
function vista(p,r,a){
  const seed=a.seed
  const sky=[0x050924,0x0d1434,0x121c42,0x192653,0x273666,0x334479,0x51699c]
  for(let y=0;y<124;y++)for(let x=0;x<480;x++){
    const v=y/38+noise(x/41,y/27,seed)*1.85+noise(x/9,y/6,seed+77)*.55
    pen(p,sky[clamp(floor(v),0,6)]).dot(x,y)
  }
  for(let i=0;i<76;i++){
    const x=r.int(0,470)
    if(abs(x-240)<62&&r.chance(.9))continue
    tower(p,r,x,100,r.int(5,19),r.int(5,101),-1,true)
  }
  for(let j=0;j<22;j++){
    const y=r.int(24,87),x=r.int(121,359)
    const w=r.int(10,41)
    pen(p,sky[r.int(2,4)]).oval(x,y,w,r.range(.01,1.7))
  }
  // An impossible vault of stars within the cavern. The same fracture
  // appears in the double arc that appears above the missing hour.
  const base=round(24+13*sin(a.notch))
  for(let i=0;i<144;i++) {
    const u=r.int(79,401),v=round(base+13*sin(u*.022)+r.signed()*31)
    pen(p,r.pick([0x5258ac,0x9587dc,0xb3baef,0x97e7ff])).dot(u,v)
    if(i%13===0){
      pen(p,0x756bc9).rect(u-1,v,3,1);p.rect(u,v-2,1,5)
      pen(p,0xbbf5ff).dot(u,v)
    }
  }
  for(let i=0;i<33;i++){
    const x=r.int(42,450)
    if(abs(x-240)<81)continue
    tower(p,r,x,0,r.int(9,29),r.int(18,90))
  }
  // Framed hanging gardens above the deep water.
  for(let i=0;i<43;i++){
    const x=r.int(-8,489),h=r.int(14,62)*(abs(x-240)<94?.32:.94)
    tower(p,r,x,-5,r.int(2,8),h)
  }
  for(let j=0;j<44;j++){
    const x=r.int(-3,482),y=r.int(71,91)
    outcrop(p,r,x,y,12,3)
    if(abs(x-240)>115&&r.chance(.4))fungus(p,r,x,y,.23+r()*.29)
  }
}
function pool(p,r){
  p.ink(0x161636,'water',-.1,-.7).rect(0,83,480,219)
  for(let j=0;j<1000;j++){
    const x=r.int(0,480),v=r.int(84,288)
    const k=noise(x/42,v/19,1354)
    p.ink(jade[clamp(round(k*4),1,4)],'water',0,-.69).rect(x,v,r.int(4,17),r.int(1,2))
  }
}
function cloud(p,r,x,y,w){
  for(let i=0;i<48;i++){
    const u=x+r.signed()*w,b=y+r.signed()*6*(1-abs(u-x)/w)
    pen(p,jade[r.int(1,5)]).oval(u,b,r.int(2,7),r.int(1,3))
    shine(p,jade[r.int(5,7)],.41).rect(u-1,b-1,3,1)
  }
}
export function deepVault(p,a,r,fall){
  p.cataracts=[];p.crystals=[]
  vista(p,r.fork(605),a)
  pool(p,r.fork(459))
  for(const d of [-1,1]){
    const ledge=d===1?370:112
    const Y=r.int(18,36)
    outcrop(p,r,ledge,Y+2,28,5)
    for(let j=0;j<5;j++){
      const x=ledge+d*r.int(27,71),y=Y+r.int(3,40)
      outcrop(p,r,x,y,17,8)
      fungus(p,r,x,y,.24+r()*.43)
    }
    for(let j=0;j<3;j++){
      const x=ledge+r.int(-13,13),y=Y-7+r.int(-2,2),w=j===0?14:r.int(3,8)
      fall(p,r,x,y,w,91-y,true)
      p.cataracts.push({x,y,w,h:90-y})
    }
    cloud(p,r,ledge,91,26)
    const cap=r.fork(34)
    for(let i=0;i<12;i++){
      const X=ledge+cap.signed()*26
      const v=Y-11+sin(i*1.7)*3
      crown(p,cap,X,v,cap.range(4,11),4,grotto,.22)
      if(i%3===0)shine(p,0xadfddd,.47).rect(X,v+1,1,cap.int(3,8))
    }
    outcrop(p,r,240+d*187,104,33,13)
    const n=240+d*211
    fungus(p,r,n,137,d===1?1.68:1.77)
    for(let i=0;i<10;i++){
      const q=240+d*r.int(154,238),y=r.int(73,148)
      outcrop(p,r,q,y,11,8)
      if(i%3===0)fungus(p,r,q,y,.28+r()*.47)
      else shard(p,r,q,y-i,1.18*r()+.34,i%2?glass:jade)
    }
    for(let i=0;i<5;i++)tower(p,r,240+d*r.int(147,228),-2,r.range(3,8),r.int(13,49))
  }
  platform(p,r.fork(72),a)
  for(let y=62;y<288;y++)for(let x=0;x<480;x++){
    const at=a.edge(x,y)
    if(at>.987&&at<1.026){
      const k=noise(x/17,y/13,a.seed)
      p.ink(jade[k>.61?5:2],'water',0,-.74).dot(x,y)
    }
  }
  for(const d of [-1,1]){
    for(let j=0;j<13;j++){
      const v=round(j*12.5)+126
      let u=240+d*239
      while(a.edge(u,v)>1.074&&abs(u-240)>120)u-=d
      const x=u+5*d
      outcrop(p,r,x,v,14,6)
      if(j%3===0)fungus(p,r,x+13*d,v,.41+r()*.58)
      if(j===6||j===11)fungus(p,r,x+30*d,v,.86+r()*.32)
      for(let i=0;i<6;i++){
        const X=x+r.signed()*12,Y=v-4+r.signed()*3
        shard(p,r,X,Y,.32+r()*.62,r.chance(.31)?jade:glass)
      }
      if(j%2===0)p.crystals.push({x,y:v})
      for(let i=0;i<5;i++){
        const X=x+r.signed()*9,Y=v-r.range(8,19)
        shine(p,r.chance(.4)?0xd6e7ff:0x9b8bff,.55).oval(X,Y,2,1)
      }
    }
    for(let i=0;i<13;i++){
      const x=240+d*r.int(154,244),y=r.int(275,298)
      outcrop(p,r,x,y,14,7)
      if(i===3||i===8)fungus(p,r,240+d*211,y,.91+r()*.37)
      shard(p,r,x,y-4,.56+r()*1.51,i%2?glass:jade)
    }
    for(let j=0;j<6;j++){
      const u=240+d*r.int(81,172),v=r.int(281,294)
      outcrop(p,r,u,v,11,4)
      shard(p,r,u,v,.5+r()*.98,j%2?glass:jade)
    }
  }
}
export function deepAir(p,src,c,lamp,s){
  const a=c.court,t=floor(c.clock/4)
  const crystal=0xa4fbfd
  for(const {x,y} of src.crystals)lamp(x,y-13,42,-.57+.105*sin(t*.1+x))
  for(const {x,y,w,h} of src.cataracts){
    lamp(x,y+h-4,51,-.77)
    for(let j=0;j<10;j++){
      const v=y+h-5+4*sin(t*.117+j)
      const u=x+cos(t*.43+j*4.5)*w*1.49
      shine(p,crystal,.62).rect(u,v,3,1)
      pen(p,j%2?jade[4]:jade[6]).rect(u+2,v+5,6,1)
    }
    for(let k=0;k<15;k++){
      const phase=t*.24+k
      const u=x+sin(phase)*w*.75,v=y+h+8+5*k
      shine(p,jade[4],.22).rect(u,v,k%5+2,1)
    }
  }
  for(let j=0;j<48;j++){
    const x=round(hash2(j,9,a.seed)*480+9*sin(t*.052+j*3))
    const y=round(hash2(j,7,a.seed)*278+4*cos(t*.098+j*7))
    if(sin(t*.19+j)>0.13)shine(p,j%2?0x9eafff:0x92fcff,.64).dot(x,y)
  }
  // Currents move against the moon as the keeper runs through the lens.
  if(s.moving||c.action?.kind==='dash'){
    for(let i=0;i<9;i++){
      const dx=hash2(i,t,19)-.5
      const u=s.x-s.dx*7+dx*22,v=s.y+sin(i)*3
      const h=hash2(t,3*i,88)*7
      shine(p,jade[6],.3).line(u,v,u+dx*4,v-h*.56)
      shine(p,crystal,.45).dot(u+dx*6,v-h)
    }
  }
  lamp(240,164,122,-.27)
  return {gate:{x:259,y:109},grotto:{x:221,y:141},court:3}
}

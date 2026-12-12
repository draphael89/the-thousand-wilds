// The same far city that was visible from the nest. Between the upper
// wells lie the broken aqueduct and the brass keepers of its floodgates.
import {skyPainters} from '../skyline.js'
import {makeRng,valueNoise as noise,hash2} from '../vendor/rng.js'
import {crown,larch} from '../flora.js'
import {stoneColors,platform} from './platform.js'
import {TAU} from '../play/space.js'
const {max,min,cos,sin,abs,sqrt,floor,round,PI}=Math
const far=(p,c)=>p.ink(c,'distance')
const copper=[0x361929,0x6e2c32,0x9f4230,0xd35d28,0xfa921e,0xffc850,0xffec95]
const blood=[0x23162d,0x3e132c,0x6c1536,0x93193e,0xc52a40,0xe84e4a,0xf7895b,0xffb479,0xffd48d]
const silk=[0x1d1029,0x4d1531,0x711733,0xb0243d,0xd54237,0xf26939,0xff9854,0xffc16e]
const sun=[0x9f512c,0xd29141,0xf4ba57,0xffe091,0xffffce]

function tapestry(p,r,sky,maxHeight,x0,seed){
  for(let y=0;y<maxHeight;y++)for(let x=0;x<480;x++){
    const taper=1-Math.min(1,abs(x-x0)/367)
    const level=y/maxHeight*(sky.length-1)+taper*1.6+noise(x/77,y/18,seed)*1.46
    far(p,sky[min(sky.length-1,floor(level))]).dot(x,y)
  }
  for(let j=0;j<110;j++){
    const u=r.int(-9,480),y=r.int(0,maxHeight-1)
    const level=min(sky.length-1,round(y/maxHeight*(sky.length-1))+2)
    far(p,sky[level]).rect(u,y,r.int(3,27),r.chance(.78)?1:2)
  }
}
// The road hugs the cliff in successive orders of arches. A few spans
// fell after the landslide, complete with the gallery that rested on them.
function arcade(p,r,x,y,span,count,rise,pal,gone=-1){
  const w=round(span*.38),ink=pal[0]
  for(let i=0;i<count;i++){
    const u=x+i*span,v=y-i*rise
    if(i===gone)continue
    for(let j=-round(span*.5);j<=round(span*.5);j++){
      const f=abs(j)/w,dist=w*(1-sqrt(max(0,1-f*f)))
      const h=f>=1?117:5+round(dist*1.19)
      const X=u+j
      far(p,j>=0?pal[0]:pal[1]).rect(X,v,1,h)
      if(h<100){
        far(p,pal[2]).rect(X,v+h-3,1,2)
        if(j%4===1)far(p,pal[3]).dot(X,v+h-3)
        far(p,ink).rect(X,v+h-1,1,2)
      }else{
        const lit=j>0
        far(p,lit?pal[3]:pal[1]).rect(X,v+10,1,h-13)
        if(abs(j)>span*.48)far(p,pal[0]).rect(X,v+7,1,84)
        if(abs(j)===w)far(p,pal[2]).rect(X,v+7,1,36)
      }
    }
    const l=u-round(span*.5)
    far(p,ink).rect(l,v-3,span+2,5)
    far(p,pal[3]).rect(l,v-3,span+1,1)
    far(p,pal[2]).rect(l,v-1,span+1,1)
    for(let j=0;j<4;j++)far(p,pal[1]).rect(l+round(span*j/4),v-5,1,4)
    far(p,pal[1]).rect(l-3,v+8,8,4)
    far(p,pal[3]).rect(l-3,v+8,8,1)
    if(r.chance(.24)){
      far(p,ink).rect(l-2,v-11,5,10)
      far(p,pal[3]).line(l+2,v-9,l,v-16)
      far(p,ink).line(l-2,v-9,l,v-16,2)
    }
  }
}

function mountain(p,r,a) {
  const sunX=120+(a.cause==='exodus'?226:r.int(-47,48))
  const {bank,peak,island}=skyPainters(p,{seed:a.seed,r:r.fork(1229),sunX,material:'distance'})
  tapestry(p,r,[0x505183,0x7372a3,0x9692b6,0xc6a6b6,0xe6b2af,0xffc69e,0xffe9b6],125,sunX,a.seed)
  bank(42,31,[0xffebc9,0xe8bcb5,0xbb96a6],.89)
  const farPeak=[0x68608a,0x877899,0xb08caa,0xdbbfcb,0xf7c9b5,0xfff3cb]
  for(let x=-16;x<518;x+=r.int(32,55))peak(x,r.int(0,29),r.int(37,67),r.int(76,108),farPeak)
  arcade(p,r,-12,44,14,38,0,[0x796385,0x947fa9,0xb28e97,0xe8b6a0],-1)
  bank(75,19,[0xffd6c2,0xceabc1,0x9888ad],.88)
  const bluff=[0x382f59,0x55446e,0x776487,0xa196bb,0xcf8679,0xffdbb8]
  const ice=[0x443457,0x624869,0x87668a,0xb5aed2,0xe6a285,0xffedd1]
  for(const x of [7,109,352,457]){
    const u=x+r.int(-10,10)
    peak(u,r.int(-19,18),r.int(55,81),108,ice,.37)
  }
  // An older, darker massif silhouettes the gilt wings.
  peak(229+r.int(-32,32),-24,121,121,bluff,.26)
  peak(263+r.int(-28,48),r.int(4,17),89,117,bluff,.22)
  bank(82,31,[0xffdbba,0xd5adba,0x947799],.78)
  for(const side of [-1,1]){
    const x=side<0?-7:339
    const pm=[0x4e3e65,0x665370,0xa98489,0xf5ca9e]
    arcade(p,r,x,side<0?32:39,19,9,side<0?-1:1,pm,
      a.cause==='landslide'?r.int(1,5):-1)
  }
  if(a.cause!=='landslide'){
    const x=a.cause==='flood'?360:103
    island(x,46,21,43,8,[0x422c55,0x6c476b,0x8f5d79,0xce9472,0xfad48c])
  }
  // Mist wells up through the piers. Near ridges shed their snow at
  // different heights, so older arches can be seen through the breaks.
  bank(93,28,[0xffdfbb,0xe9b8bc,0xa889b3],1.27)
  bank(128,29,[0xe7a9a8,0xc287a0,0x755583],1.52)
  const walls=[0x161634,0x292041,0x49345d,0x4e3d6a,0x876390,0xbd8a9d]
  for(const side of [-1,1]){
    const u=side===-1?9:467
    for(let j=0;j<6;j++){
      const x=u-side*r.int(-20,38),y=r.int(75,132)
      peak(x,y,r.int(21,54),194,walls,.12)
    }
  }
  bank(210,45,[0xf6b49f,0x8d607f,0x50385f],1.95)
}

function pine(p,r,x,y,h,pal) {
  const sway=r.range(-5,5)
  const trunk=pal[0]
  p.ink(trunk,'bark',0,-.26).line(x,y,x+sway,y-h,3)
  p.ink(0xb8743f,'bark',-.4,-.43).line(x-1,y,x+sway-1,y-h*.65)
  const levels=max(5,round(h/8))
  for(let i=levels;i>0;i--){
    const w=(.02+.23*i/levels)*h
    const Y=y-h+i*h/levels*.84
    const X=x+sway*(1-i/levels)
    for(let d of [-1,1]){
      const u=X+d*w*(.66+r()*.57),v=Y+h*.09*r.range(.6,1.4)
      p.ink(trunk,'bark',0,.37).line(X,Y,u,v,2)
      for(let j=0;j<6;j++){
        const t=(j+r())/6
        const a=round(X+t*(u-X)),b=round(Y+t*(v-Y)+3*sin(t*PI))
        const edge=d<0?1:0
        const tone=r.int(1,4)+edge
        for(let k=0;k<4;k++){
          const length=r.int(2,6)
          p.ink(pal[clamp(tone-2+k,0,6)],'leaf',d*.48,.3-.29*k).line(a,b-k,a+d*length,b-k+(k===3?-1:1),2)
        }
      }
    }
  }
  p.ink(pal[5],'leaf',-.28,-.44).line(x+sway,y-h+4,x+sway,y-h-2)
}
const clamp=(n,l,h)=>max(l,min(h,n))

function course(p,r,x,y,w,h,pal,k){
  const dx=floor(w*.28),v=y-h
  const pts=[[x,v],[x+w-dx,v-1],[x+w,v+2],[x+w-dx,v+4],[x-dx,v+4],[x-dx-1,v+2]]
  p.ink(pal[k-2],'stone',.42,.22,.89).poly([pts[3],pts[2],[x+w,y+1],[x+w-dx,y+4]])
  p.ink(pal[k-1],'stone',.06,-.28).rect(x-dx,v+3,w,h+1)
  p.ink(pal[k+1],'stone',-.27,-.78).poly(pts)
  p.ink(pal[k],'stone',-.28,-.59).line(...pts[4],...pts[3])
  const e=x+w-dx
  p.ink(pal[k-2],'stone',.13,.04).line(e,v+4,e,y+4)
  for(let j=0;j<4;j++){
    const u=r.int(x-dx+1,x+w-dx-1),Y=r.int(round(v+3),round(y+3))
    p.ink(pal[r.int(k-2,k)],'stone',-.36,-.26).rect(u,Y,r.int(1,3),1)
  }
}

export function pillar(p,r,x,y,wide,tall,pal){
  const start=round(x-wide*.25)
  course(p,r,start-2,y,wide+6,6,pal,4)
  let v=round(y-7)
  while(v>y-tall){
    const h=r.int(5,9)
    course(p,r,start,v,wide,h,pal,r.int(3,5))
    v-=h
  }
  for(const u of [start-1,start+wide-6]){
    p.ink(pal[2],'stone',0,-.31,.8).rect(u,v+4,2,y-v-11)
    p.ink(pal[6],'stone',-.31,-.49).rect(u,v+4,1,y-v-12)
  }
  course(p,r,start-2,v,wide+5,4,pal,4)
  course(p,r,start-4,v-5,wide+10,4,pal,5)
}

function rail(p,r,a) {
  const roof=a.key==='citadel'
  const pal=stoneColors[a.key]
  const skyPal=roof?blood:copper
  const x=a.x, y=a.y
  const torches=[]
  for(let d of [-1,1]){
    for(let j=0;j<7;j++){
      const u=x+d*(j*26+23)
      let v=64
      while(v<180&&a.edge(u,v)>.992)v++
      if(v>=180)continue
      if(j<5&&r.chance(.38))continue
      const height=roof?r.int(13,26):r.int(7,20)
      const width=r.int(7,14)
      pillar(p,r,u,v+5,width,height,pal)
      for(let k=0;k<8;k++){
        const b=u+d*r.int(-12,17)
        course(p,r,b,v+r.int(4,8),r.int(3,10),r.int(2,4),pal,r.int(3,5))
      }
      if(j===5)torches.push([u,v+3])
    }
    const u=x+d*214
    for(let j=2;j>=0;j--){
      const X=u+(j-1)*d*11,h=r.int(38,82)
      if(roof) {
        pillar(p,r,X,156+j*38,r.int(12,19),r.int(17,65),pal)
        crown(p,r,X,145+j*38,16,9,blood,.86)
      }else pine(p,r,X,137+18*j,h,skyPal)
    }
    for(let k=0;k<7;k++){
      const X=x+d*r.int(200,226),Y=r.int(155,244)
      if(a.edge(X,Y)<.972)continue
      course(p,r,X,Y,r.int(8,17),r.int(4,9),pal,r.int(3,4))
    }
    const near=x+202*d
    pillar(p,r,near,191,12,23,pal)
    if(!roof){
      for(let j=0;j<11;j++){
        const u=x+d*(184+j*3),v=225+round(sin(j*.27)*20)
        crown(p,r,u,v,9,5,r.chance(.41)?larch:copper,.28)
      }
    }
    const z=x+231*d
    pillar(p,r,z,249,21,roof?96:59,pal)
    for(let j=0;j<6;j++){
      const u=x+d*r.int(157,229),v=r.int(263,288)
      pillar(p,r,u,v+1,r.int(8,18),r.int(5,19),pal)
      if(!roof&&j%2===1)pine(p,r,x+d*r.int(213,249),v+11,r.int(37,109),skyPal)
      if(roof)crown(p,r,u,v-14,15,10,blood,r.range(.32,1.23))
    }
    for(let j=0;j<10;j++){
      const u=x+d*(225-j*9)
      let v=287
      while(v>182&&a.edge(u,v)>1.005)v--
      if(j<4&&roof||j>4)course(p,r,u,v+10,r.int(8,15),r.int(4,10),pal,4)
    }
    // Alpine grass and autumn heads occupy the joins nearest the parapet.
    for(let j=0;j<1900;j++){
      const X=x+d*r.int(0,235),Y=r.int(72,280)
      const e=a.edge(X,Y)
      if(e<.85||e>1.02)continue
      const rank=noise(X/21,Y/13,a.seed)
      if(rank<.54)continue
      p.ink(r.pick([pal[2],pal[3],skyPal[2]]),'leaf',-.34,-.42).rect(X,Y,r.int(2,5),1)
      p.ink(skyPal[r.int(3,6)],'leaf',-.27,-.69).line(X+1,Y,X+r.int(-2,4),Y-r.int(1,5))
    }
  }
  return torches
}
function flag(p,x,y,d,k,n,shade){
  const h=round(k*60),w=round(k*47),top=round(y-h)
  const pole=(x,y,v,c)=>p.ink(c,'gold',-.46,-.6).rect(x,y,1,v)
  pole(x-d,top,h,0x301934);pole(x,top,h,0xefa042);pole(x+d,top,h,0x653033)
  p.ink(0x441a34,'stone').oval(x,top-4,4*k,5*k)
  p.ink(0xffbe53,'gold').oval(x,top-4,3*k,4*k)
  p.ink(0xffda69,'gold',-.39,-.67).line(x,top-4,x,top-12*k)
  for(let j=1;j<=w;j++){
    const t=j/w
    const depth=sin(t*9.6-n*.113+x)
    const a=2+round(k*(8*t+sin(t*7-n*.13)*t*6+sin(t*8)*2))
    const lip=round((14-4*t+sin(t*10)*2)*k)
    const r=t>.75&&sin(j*4)>0.34?2:0
    const b=round(1.4+1.37*depth)
    const u=x+j*d
    p.ink(shade[b+1],'silk',.45*depth,.15).rect(u,top+a,1,lip-r)
    if(t>.55)p.ink(shade[b+3],'silk',.33*depth,-.29).rect(u,top+a+lip+2,1,round(3*k))
    p.ink(shade[b+2],'silk',.37*depth,-.23).rect(u,top+a+1,1,lip*.56)
    p.ink(shade[b+4],'silk',-.51,-.53).dot(u,top+a)
    if(t<.66)p.ink(sun[1],'gold').dot(u,top+a+lip-1)
    if(t>.1&&t<.36){
      const offset=round((1-t*5.1)*5)
      p.ink(sun[3],'gold').rect(u,top+a+round(6*k)+offset,1,2)
      p.ink(sun[2],'gold').rect(u,top+a+round(6*k)-offset,1,2)
    }
  }
}
function flags(p,a,t) {
  const n=floor(t/4)
  for(const d of [-1,1]){
    const u=240+d*200
    flag(p,u,149,-d,1.04,n,silk)
    flag(p,240+d*153,98,-d,.63,n+25,silk)
    flag(p,240+d*227,220,-d,.68,n+15,silk)
  }
}
export function heights(p,a,r){
  mountain(p,r.fork(1),a)
  platform(p,r.fork(2),a)
  p.sconces=rail(p,r.fork(3),a)
}
export function highAir(p,src,c,lamp){
  const a=c.court,t=c.clock,n=floor(t/3)
  flags(p,a,t)
  const keeper=c.foes[0],locked=keeper.state==='tell'
  // Hour marks pick up the motion of the two palms. A small scattering
  // of ash carries the same wind as the long gallery flags.
  for(let j=0;j<12;j++){
    const q=j*PI/6
    const d=abs(j-3)
    const u=a.x+cos(q)*103,v=a.y-6+sin(q)*50
    const on=locked&&(keeper.move.id==='tremor'||keeper.move.id==='crushLine'||
      (keeper.plan%2?cos(q)<-.43:cos(q)>.43))
    if(on||!keeper.hp){
      const hit=keeper.hp&&keeper.time>=keeper.move.tell-9
      p.ink(hit?0xfff6b8:0xe5b36a,'glow',0,-.54,1,.57).line(u-cos(q)*5,v-sin(q)*2,u+cos(q)*4,v+sin(q)*2,2)
      lamp(u,v,32,hit?.57:.22)
    }
  }
  for(const [u,v] of src.sconces){
    lamp(u,v-19,38,.36)
  }
  for(let i=0;i<6;i++){
    const u=(round(n*.88)+41*i+7*sin(i*3.2))%570-35
    const v=26+sin(i*5+n*.063)*7+i*4
    const flap=round(2*sin(n*.43+i*1.3))
    far(p,0x362446).line(u-3,v-flap,u,v)
    p.line(u,v,u+3,v-flap)
  }
  for(let j=0;j<34;j++){
    const s=hash2(j,9,a.seed)
    const u=(hash2(j,3,a.seed)*530+n*(2+2.75*s)+7*sin(n*.34+j))%530
    const v=(s*332+n*.68+sin(n*.22+j)*7)%320-15
    if(sin(n*.31+j)>-.68)p.ink(s>.66?0xfdd580:0xde6c2a,'leaf',-.37,-.69).line(u,v,u+2,v+1)
  }
  return {gate:{x:203,y:183},grotto:{x:212,y:137},court:2}
}
// The last balcony. From below the sun was a gap in a small disc.
// From here you can see the masonry that went into making the gap.
function orrery(p,r,a,x,y,outer){
  const seed=a.seed^23785
  const colors=[0x341932,0x54203b,0x962c41,0xd94638,0xf37436,0xf5aa4c,0xffda71,0xfff3be,0xffffe5]
  // A field of receding cloud lit by the corona.
  for(let v=0;v<154;v++)for(let u=0;u<480;u++){
    const dx=u-x,dy=v-y,d=Math.hypot(dx,dy)
    const t=Math.atan2(dy,dx)
    const f=sin(t*4+2.6)
    const texture=noise(u/46,v/16,seed)+.6*noise(u/11,v/6,seed+1)
    const sky=[0x241632,0x3d2040,0x662d54,0x8d3855,0xba4c5b,0xe57162,0xfa986c,0xffbb74,0xffde9c]
    let k=1.2+v*.047+texture*1.42+3*(1-clamp((d-39)/134,0,1))
    k+=.37*f+.66*sin(t*18.4+.14*texture)
    far(p,sky[clamp(floor(k),0,8)]).dot(u,v)
  }
  for(let j=0;j<117;j++){
    const t=j/117*TAU
    const d=outer*r.range(1.14,1.52)+(j%7?17:r.int(14,59))
    const pos=(u,h)=>[x+cos(u)*h,y+sin(u)*h]
    const root=pos(t,outer*.62),tip=pos(t,d)
    const bright=j%7===0
    const width=bright?.016:.007
    far(p,colors[bright?6:4]).poly([root,pos(t+width,d*.73),tip,pos(t-width,d*.73)])
    if(j%3===0)far(p,colors[5]).rect(...pos(t+.024,d+r.int(4,21)),2,1)
  }
  for(let v=0;v<min(153,round(y+outer+8));v++){
    for(let u=round(x-outer-5);u<round(x+outer+5);u++){
      const dx=u-x,dy=v-y
      const reach=Math.hypot(dx,dy)/outer,t=Math.atan2(dy,dx)
      const grain=noise(u/6,v/5,seed+45)
      const gap=cos(t-a.notch)>.982
      const s=(t+2*PI)*12/PI
      const joints=abs(s-round(s))
      if(reach>1.045)continue
      let k
      if(reach>1)k=reach>1.019?6:8
      else if(reach>.79){
        if(gap||joints<.028)continue
        k=reach>.981?5:reach<.806?7:joints<.057?5:reach>.9?2:3
        if(k<4&&joints>.298&&abs(reach-.88)<.016)k=6
        if(k<4&&grain<.36)k--
      }else if(reach>.69){
        k=grain>.61?7:6
      }else if(reach>.43){
        if(joints<.046||gap)k=7
        else k=reach>.637?4:1+round(grain*2.2)
      }else {
        const lip=abs(reach-.38)
        if(lip<.029)k=8
        else if(reach>.38)k=6
        else{
          const distance=Math.hypot(dx,dy*.93)
          k=distance<outer*.334?0:2
          if(abs(dy+5)<4*grain+1)k=1
        }
      }
      far(p,colors[k]).dot(u,v)
    }
  }
  // The missing hours have turned into fragments of glowing porcelain.
  for(let i=0;i<60;i++){
    const theta=r()*PI
    const d=r.range(71,101)
    const u=x+d*cos(theta),v=y+d*sin(theta)
    const a=round(r.range(1,6)),b=r.int(1,5)
    far(p,r.pick([0xa33646,0xe5573f,0xffd484])).poly([[u,v],[u+a,v+b],[u+a*1.5,v+b-3],[u+2,v-1]])
    far(p,0xffdf86).line(u+1,v,u+a,v+b-2)
  }
  // The sky on the other side has different stars.
  for(let i=0;i<113;i++){
    const t=r()*PI,reach=r.range(4,outer*.32)
    const u=x+cos(t)*reach,v=y+sin(t)*reach
    if(r.chance(.18))far(p,r.pick([0xffbc75,0xf09d7c,0xfaffdf])).dot(u,v)
  }
}
function empire(p,r,a){
  const x=240+r.int(-15,15),y=-7
  const {bank,island}=skyPainters(p,{seed:a.seed,r:r.fork(104),sunX:x,material:'distance'})
  orrery(p,r.fork(12),a,x,y,64)
  const farCity=[0x82425b,0x984c65,0xcd6a6a,0xef9c70,0xffcf82]
  const pal=[0x3f2445,0x5d3055,0x894052,0xd58060,0xffbc6c]
  for(let j=0;j<12;j++){
    const u=r.int(-12,478)
    if(abs(x-u)<96)continue
    island(u,r.int(47,80),r.int(11,24),r.int(11,40),8,farCity)
  }
  bank(84,17,[0xffddb1,0xfba17e,0xb84f62],.86)
  for(const d of [-1,1]){
    const reach=r.int(139,174),u=x+d*reach
    arcade(p,r,d===-1?-14:324,69,17,11,d,pal,a.cause==='exodus'?3:8)
    island(u,r.int(50,69),r.int(26,40),r.int(34,61),r.int(6,13),pal,a.cause==='flood')
    if(d===1)island(472,42,21,46,7,pal)
    else island(19,38,28,49,6,pal)
  }
  bank(86,21,[0xffd691,0xde8369,0xb65862],.69)
  bank(118,38,[0xffc483,0xd1636c,0x8f3d67],1.46)
  bank(148,51,[0xeb895e,0x9e3e5d,0x612646],1.28)
  for(const d of [-1,1]){
    const u=d===-1?-19:472
    arcade(p,r,u,123,31,4,d*5,[0x311b42,0x482442,0xa85b5c,0xf6a572],-1)
  }
  bank(243,41,[0xd15455,0x933652,0x452045],2.12)
  p.sun=[x,y]
}
function vine(p,r,x,y,d,len){
  let u=x,v=y
  for(let i=0;i<len;i++){
    const a=i*.3,dx=d*2,dy=sin(a)*2.7
    p.ink(0x28152f,'bark').line(u,v+1,u+dx,v+1+dy,2)
    p.ink(0x823044,'bark').line(u,v,u+dx,v+dy)
    if(i%3===0){
      const y0=v+r.range(-4,4)
      const tone=blood[r.int(2,5)]
      p.ink(tone,'leaf',-.31,-.48).poly([[u,y0],[u+3*d,y0-6],[u+6*d,y0-8],[u+4*d,y0-2]])
      p.ink(blood[r.int(4,6)],'petal',-.11,-.37).line(u,y0,u+4*d,y0-6)
    }
    u+=dx;v+=dy
  }
}
function orchard(p,r,a){
  const pal=stoneColors.citadel
  for(const d of [-1,1]){
    const h=d>0?104:79
    const u=240+d*222
    pillar(p,r,u,201,18,h,pal)
    vine(p,r,u,148,d*-1,12)
    for(let j=0;j<18;j++){
      const v=r.int(81,247)
      const X=240+r.range(210,249)*d
      const Y=v+r.signed()*16
      crown(p,r,X,Y,r.range(7,18),r.range(4,11),blood,r.range(.2,1.1))
      if(j%4===0)vine(p,r,X,Y,-d,r.int(4,17))
    }
    for(let j=0;j<21;j++){
      const X=240+d*r.range(120,252)
      const Y=273+(221-abs(X-240))*.18+r.signed()*12
      crown(p,r,X,Y,r.range(9,20),r.range(7,15),blood,r.range(.18,1.33))
      if(j%3===1)vine(p,r,X,Y,-d,r.int(8,18))
    }
  }
}
export function palace(p,a,r){
  empire(p,r.fork(731),a)
  platform(p,r.fork(316),a)
  p.sconces=rail(p,r.fork(421),a)
  orchard(p,r.fork(389),a)
}
export function highNoon(p,src,c,lamp){
  const t=c.clock,a=c.court,stage=c.foes[0].phase
  const release=c.phase==='ending'?1:c.phase==='released'?min(1,c.phaseAge/82):0
  const n=floor(t/3),[x,y]=src.sun
  const shadow=stage===2&&release<.09
  const r=makeRng(a.seed+3925)
  if(shadow){
    const blink=(n+109)%76
    const aspect=blink<7?abs(blink-3)*.33:.94
    const dx=round(sin(t*.039)*2)
    const colour=0xff9e47
    far(p,0x1d112b).oval(x,y+11,19,15)
    far(p,colour).oval(x,y+12,17,9*aspect)
    far(p,0x942441).oval(x+dx,y+12,10,9*aspect)
    far(p,0x0d0d20).oval(x+dx,y+12,4,9*aspect)
    if(aspect>.3)far(p,0xffdfb2).rect(x-3+dx,y+7,2,2)
  }
  if(release>.04) {
    const w=round(94*release)
    for(let j=0;j<w+1;j++){
      const k=sin(t*.052+j*.24)*2
      const u=x+k+round(sqrt(w*w-j*j))
      far(p,j<w*.47?0xfffac8:0xffdb86).rect(2*x-u,y+j,(u-x)*2,1)
    }
  }
  for(let i=0;i<53;i++){
    const u=(r()*512+n*(1.5+r())+sin(n*.12+i)*17)%512-12
    const v=(r()*360-n*(.4+r()*.65)+3600)%360-36
    const tone=shadow?0xff465f:i%3?0xe82e47:0xffb141
    if(i%4===2)p.ink(0xffd780,'glow',0,0,1,.74).dot(u,v-1)
    p.ink(tone,'petal',-.26,-.56).line(u,v,u+2,v+1,2)
  }
  for(const [u,v] of src.sconces)lamp(u,v-21,56,.53+sin(t*.13)*.17)
  return {gate:{x:267,y:179},grotto:{x:240,y:168},court:4,release:shadow?-1:release}
}

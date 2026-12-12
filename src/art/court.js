import {deepVault,deepAir} from './undercroft.js'
import {heights,highAir,palace,highNoon} from './heights.js'
import { Brush, MAT } from '../brush.js'
import {makeRng, hash2, valueNoise as noise} from '../vendor/rng.js'
import {limb,crown,drapeMoss,leaf,jade,ginkgo,sea,flora} from '../flora.js'
import {geology,masonry} from '../masonry.js'
import {TAU, distance,segmentDistance} from '../play/space.js'

const {floor,round,max,min,sin,cos,abs,PI}=Math
const backed=new WeakMap()
const cherry=[0x321637,0x592149,0x9e275b,0xc64065,0xe76679,0xfa8992,0xffc49f,0xffeabb,0xfff8ce]
const ivy=[0x0c2530,0x143e3e,0x235d46,0x578142,0x8ea935,0xc7d949,0xf2dc54,0xffefa0,0xfff8d0]
const earth=[0x2c4240,0x445c46,0x597445,0x6d883f,0x869847,0x9ea94c,0xb6bb5a,0xd2c670,0xded587]
const bark=[0x161b28,0x2e2834,0x513733,0x75503b,0x9a6745,0xd38d52]
const blueBark=[0x132239,0x253142,0x354653,0x44605b,0x65906c,0x9fbd87]
const stone=[0x25313c,0x374243,0x575e52,0x88886e,0xaaa67c,0xd8c893]
function place(p,x,y,fn,object){
  p.ax=round(x);p.ay=round(y)
  fn(p,object)
  p.ax=p.ay=0
}
function flower(p,r,x,y,h,colors){
  const d=r.pick([-1,1])
  p.ink(0x1e453c,'grass',.12,-.09).line(x,y,x+d,y-h)
  p.ink(0x8fbd48,'leaf',.14,-.52).line(x,y-1,x-d*2,y-3)
  const u=x+d,b=y-h
  p.ink(colors[2],'petal',0,.47,.81).oval(u,b,2.1,2)
  p.ink(colors[5],'petal',.06,-.27).rect(u-1,b-2,3,3)
  p.ink(colors[6],'petal',-.36,-.73).rect(u-2,b-1,2,1)
  p.ink(colors[7],'petal',-.33,-.67).dot(u,b-2)
}
function flowerbed(p,r,x,y,w,h,colors=cherry) {
  for(let j=0;j<w*2;j++){
    const a=r()*TAU,d=r()**.52
    const u=x+w*cos(a)*d,v=y+h*sin(a)*d
    p.ink(r.pick([0x317244,0x73923a,0x9eae42]),'leaf',r.signed()*.6,-.65)
    leaf(p,u,v,r.signed()*6,-r.range(2,7),r.range(.8,1.8))
    if(j%2===0)flower(p,r,u,v,r.range(3,9),colors)
  }
}
function curtain(p,r,x,y,w,h,blue=false){
  const colors=blue?[0x0d2358,0x123879,0x1b5ca8,0x328bd4,0x53cff1,0xbcfffe]:[0x123654,0x1f5771,0x317e96,0x63b4c1,0xb1ece4,0xf9ffff]
  for(let i=-w;i<=w;i++){
    const u=x+i,a=r.int(0,2)+floor(1+sin(i*.43))
    const f=round(y+sin(i*.42)*2+abs(i)*.15)
    const b=y+h+round(Math.abs(i)*.21)-f
    p.ink(colors[a],'foam',i/w*.42,.16).rect(u,f,1,b)
    p.ink(colors[a+1],'foam',.03,-.19).rect(u,f,1,round(b*r.range(.23,1)))
    p.ink(colors[r.int(4,5)],'foam',0,-.73).rect(u,f,1,r.int(1,5))
    if(i%2===0){
      p.ink(colors[3],'water',0,-.74).oval(u,f+b,r.int(3,7),r.int(2,5))
      p.ink(colors[4],'foam',0,-.33).oval(u,f+b-1,4,2)
      p.ink(colors[5],'foam',0,-.67).rect(u,f+b-2,3,1)
    }
  }
}
function terrace(p,r,x,y,scale,biome='forest'){
  place(p,x,y,geology,{type:'rock',size:scale,wet:1,seed:r.int(1,2**31),biome})
}
function ruin(p,r,x,y,h,biome='forest'){
  place(p,x,y,masonry,{type:'pillar',seed:r.int(1,1e8),biome,size:h,age:.91})
}
function creek(p,r,x,y,rx,ry,blue=false){
  const ramp=blue?[0x111b40,0x1e3472,0x175486,0x227dab,0x40c0cf]:[0x173b50,0x10586a,0x0d7382,0x1b9894,0x6bc7a5]
  p.ink(ramp[0],'water').oval(x,y,rx,ry)
  for(let j=4;j>=0;j--)p.ink(ramp[4-j],'water',0,-.75).oval(x,y,rx*(.45+j*.12),ry*(.41+j*.13))
  for(let i=0;i<rx*3;i++){
    const a=r()*TAU,d=r()**.64
    p.ink(r.pick(ramp),'water',0,-.75).rect(x+rx*cos(a)*d,y+ry*sin(a)*d,r.int(2,11),r.int(1,2))
  }
}

function rootscape(p,r,x,y,d,scale){
  const deep=[0x172231,0x27363a,0x3e5142,0x617646,0x9ca849,0xcfd469]
  for(let i=0;i<8;i++){
    const dx=d*r.int(-66,77)*scale
    const height=r.int(30,78)*scale
    const spine=[x-r.int(-7,7),y-height,x+dx*.22,y-18,x+dx*.45,y-11,x+dx,y+r.range(-3,12)]
    limb(p,r,spine,r.range(10,20)*scale,r.range(1.5,4)*scale,.6,i%2?bark:blueBark)
    if(i%2===0){
      const path=spine.map((v,i)=>i%2?v-6*scale:v+2)
      limb(p,r,path,6*scale,1*scale,0,deep)
      crown(p,r,x+dx*.72,y-6,11*scale,4*scale,ivy,.38)
    }
  }
}
// A deep break behind the left fork. Branches in the last band dissolve
// into the humid blue before the near root takes the full key.
function mistGrove(p,r,a){
  const shades=[0xffefae,0xece29b,0xbbe2ae,0x99dfc7,0x6dc8c2,0x569cb5,0x4386a4]
  const H=115
  const x0=180+r.int(-16,17)
  for(let j=0;j<H;j++)for(let x=0;x<480;x++){
    const h=abs(x-x0+j*.48)*.029+j*.025+noise(x/23,j/9,a.seed)*1.73
    p.ink(shades[clampIndex(floor(h),shades)],'distance').dot(x,j)
  }
  // Three strata of willow and alder. The tops fork once, while their
  // thin searches for light fork again at half the scale. The last stand
  // casts its blue reflection into the dark of the tree well.
  const layers=[
    [0x63afa9,0x85c1ad,0xa1d4b6,0xc4e9c6,0xe8efb1,0xedf6b3],
    [0x35768d,0x408d9c,0x58a9a4,0x79c4ab,0x92d1aa,0xb6da9e],
    [0x173858,0x1b475e,0x285769,0x386c77,0x519289,0x679889]
  ]
  for(const [k,pal] of layers.entries()){
    const wood=(x,y,d,h,w)=>{
      const a=r.signed()*13,x1=round(x+d*.23+a),x2=round(x+d*.67+a),b=y-h
      limb(p,r,[x,y,x1,y-h*.37,x2,y-h*.69,x+d,b],w,max(.9,w*.54),.15,pal)
      const n=round((x1+x2)*.5),m=y-round(h*.5)
      for(const dir of [-1,1]){
        const u=n+dir*r.int(6,19),v=m-r.int(7,26)
        limb(p,r,[n,m,n+dir*3,v+4,u,v+11,u+dir*7,v-12],w*.69,.5,0,pal)
        if(k!==2||r.chance(.46)){
          const x=u+dir*6,y=v-9
          for(let i=0;i<8;i++){
            const a=x+r.signed()*11,b=y+r.signed()*5
            p.ink(pal[r.int(1,4)],'leaf').oval(a,b,r.int(3,7),r.int(1,4))
          }
        }else{
          p.ink(pal[1],'leaf').line(u,v,u+dir*2,v+r.int(8,18))
        }
      }
    }
    for(let u=60;u<380;u+=r.int(10,19)+k*11){
      if(k===2&&abs(u-x0)<24)continue
      wood(u,r.int(74,92),r.int(-18,24),110,r.int(1,3)+k*2)
      for(let j=0;j<10;j++){
        const x=u+r.signed()*26,y=51+k*5+sin(u*.094)*8+r.signed()*9
        p.ink(r.pick(pal),'leaf').oval(x,y,r.int(4,12),r.int(3,6))
      }
    }
  }
  // The vertical planes receive aerial perspective in the lighting pass.
  for(let i=0;i<480*H;i++)p.color[i]=(p.color[i]&0xffffff)|(MAT.distance<<24)
  p.ink(0x213f40,'moss').rect(0,81,480,207)
  for(let x=0;x<490;x+=r.int(9,18))crown(p,r,x,72+r.int(-7,15),14,r.int(7,14),r.pick([jade,ivy]),r.range(-.9,.8))
}

function boughs(p,r){
  // Ragged edges on the near trees. Look across the valley between them.
  for(const [x,d,y] of [[101,1,8],[274,-1,-6],[307,1,19],[382,-1,3]]){
    const t=x+53*d
    limb(p,r,[x-32*d,y-28,x+18*d,y-21,t-11*d,y+12,t+23*d,y],8,1,.6,bark)
    for(let i=0;i<23;i++){
      const u=x+r.range(-21,68)*d
      const v=y+r.signed()*11-abs(t-u)*.17
      const h=r.int(3,9)
      if(i%4===0)drapeMoss(p,r,u,v,r.int(10,27),i%3?jade:ivy)
      crown(p,r,u,v,h*1.5,h,r.chance(.3)?ivy:jade,r.range(-.26,.89))
    }
  }
  // The roof of the spillway belongs to an intact stand in all seasons.
  for(let j=0;j<13;j++){
    const x=400+8*j
    crown(p,r,x,-6+r.signed()*5,23,14,jade,r.range(-.28,.85))
    if(j%2)crown(p,r,x+4,6+r.signed()*6,10,7,r.chance(.4)?cherry:ginkgo,r.range(.05,1.1))
  }
  // Blossom sprays and old gold strands catch the light on the trunk.
  for(const [x,y,n] of [[125,11,7],[312,60,4],[88,69,6],[266,11,6],[356,33,6]]){
    for(let i=0;i<n;i++){
      const u=x+r.signed()*16,v=y+r.signed()*6
      crown(p,r,u,v,7,4,r.chance(.43)?cherry:sea,r.range(.03,1.1))
      for(let j=0;j<9;j++){
        const a=u+r.signed()*8,b=v+r.signed()*4
        p.ink(cherry[r.int(3,6)],'petal',-.12,-.42).oval(a,b,r.int(1,2),1)
        p.ink(cherry[7],'petal',-.4,-.65).dot(a-1,b-1)
      }
    }
  }
}
function fallingWater(p,r,x,y,w,h,cave=false){
  const cols=cave?[0x0c1b3a,0x142856,0x11407e,0x1869b6,0x419cdf,0x73d0ff,0xbeffff]:
    [0x162e47,0x164763,0x15607f,0x267fa1,0x53afca,0x94dfeb,0xe4fcff]
  const width=round(w*.6)
  p.ink(cols[0],'stone').poly([[x-w-6,y+h],[x-width-5,y-2],[x+width+5,y-4],[x+w+4,y+h]])
  for(let i=-width+1;i<=width;){
    const band=r.int(2,6),swirl=r.range(-1,1)
    const tone=r.int(1,4)
    for(let j=0;j<h;j++){
      const v=j/h
      const u=x+round(i*(1+.37*v**3)+swirl*sin(v*5))
      p.ink(cols[tone],'foam',-.24,.14).rect(u,y+j,band+1,1)
      if(tone>2&&j%13<10)p.ink(cols[5],'foam',-.31,-.25).rect(u,y+j,1,1)
      if(j<4)p.ink(cols[6],'foam',0,-.55).rect(u,y+j,band,1)
    }
    for(let j=1;j<4;j++){
      const h1=r.int(4,h*.3)
      p.ink(cols[tone+1],'foam',-.25,.11).rect(x+i+1,y+r.int(2,h-h1),1,h1)
    }
    i+=band
  }
  for(let j=0;j<29;j++){
    const u=x+r.signed()*w,b=y+h+r.signed()*3-4*abs(u-x)/w
    p.ink(cols[4],'foam',0,-.55).oval(u,b,r.int(2,6),r.int(1,4))
    p.ink(cols[r.int(5,6)],'foam',0,-.79).oval(u,b-1,r.int(1,4),1)
  }
}
function channel(p,r,d){
  const left=d<0
  const x=left?55:405, y=left?22:36
  const w=left?19:22,h=left?46:39
  const b=y+h
  for(let j=0;j<8;j++)terrace(p,r,x+r.signed()*24,y+r.signed()*6,.84)
  for(const dir of [-1,1]){
    const u=x+dir*(w+5)
    for(let j=0;j<3;j++)ruin(p,r,u+dir*j*13,b-3*j,r.range(.93,1.4))
    for(let k=0;k<8;k++){
      const height=r.int(0,h+4)
      terrace(p,r,u+dir*r.int(4,18),y+height,r.range(.45,1.1))
    }
    ivySlope(p,r,u-7,y+2,18)
  }
  creek(p,r,x,b+8,41,12)
  fallingWater(p,r,x,y,w,h)
  ivySlope(p,r,x-w,y-2,w*2)
  for(let i=0;i<6;i++){
    const u=x+r.signed()*26
    terrace(p,r,u,b+13,r.range(.56,1.13))
  }
  fallingWater(p,r,x+d*4,b+6,15,left?31:23)
  const f=r.fork(42)
  for(const dir of [-1,1]){
    for(let j=0;j<4;j++){
      const u=x+d*6+dir*(14+f.int(1,8))
      terrace(p,f,u,b+12+j*7,f.range(.49,1.1))
      crown(p,f,u,b+7+j*7,7,4,f.pick([jade,ivy]),.48)
    }
    drapeMoss(p,f,x+d*6+dir*13,b+3,16,ivy)
  }
  for(let j=0;j<12;j++){
    const u=x+r.signed()*12, v=b+30+r.signed()*4
    p.ink(0x83ebf2,'foam',0,-.47).rect(u,v,r.int(3,7),1)
  }
  for(let i=0;i<6;i++)flowerbed(p,r,x+r.pick([-1,1])*(w+r.int(8,20)),y+r.int(0,h+3),9,4,r.chance(.46)?cherry:ivy)
}
function groveBackdrop(p,r,a){
  mistGrove(p,r.fork(91),a)
  for(const d of [-1,1]){
    const x=d<0?95:301
    const dx=d<0?-22:28
    // The bend carries the load uphill. Long flutes turn round the back
    // and divide into buttresses toward the lit face of the trunk.
    const turns=[x,85,x-28*d,57,x+dx,-16,x+dx-9,-81]
    limb(p,r,turns,d<0?25:49,16,.39,bark)
    limb(p,r,[x,78,x+29*d,50,x+4*d,28,x+51*d,-14],22,10,.49,blueBark)
    limb(p,r,[x,68,x-34*d,23,x-26*d,19,x-89*d,-20],21,6,.07,bark)
    rootscape(p,r,x,79,d,d<0?.73:1.23)
    if(d>0){
      for(let v=0;v<4;v++){
        const y=70+v*4
        const X=x+r.int(-27,7)
        const root=[X,1+r.int(0,26),X-r.int(17,36),75,X-r.int(44,94),38,X-r.int(96,156),y+r.range(-4,10)]
        limb(p,r,root,19,2,.32,bark)
        for(let j=0;j<3;j++){
          const u=r.range(.06,.97)
          const z=root[6]+(X-root[6])*u
          crown(p,r,z,65-u*5+v*4,r.int(5,12),5,r.pick([ivy,sea]),.18)
        }
      }
    }
    for(let j=0;j<16;j++){
      const u=x+r.signed()*47
      drapeMoss(p,r,u,-4,r.int(8,52),r.chance(.6)?ivy:sea)
    }
    crown(p,r,x-7*d,-6,d<0?38:52,21,jade,.44)
    crown(p,r,x+61*d,3,51,21,ginkgo,.3)
    for(let i=0;i<7;i++)crown(p,r,x+58*d+r.signed()*30,r.int(3,21),r.int(4,12),6,cherry,.86)
    creek(p,r,d>0?449:28,149,65,79)
    channel(p,r,d)
    const fg=240+238*d
    limb(p,r,[fg,150,fg+7*d,66,fg+24*d,64,fg-13*d,-18],25,19,.5,bark)
    for(let i=0;i<4;i++){
      const b=109+i*23
      limb(p,r,[fg,b-41,fg-21*d,b-3,fg+d*9,b-6,fg-d*34,b+2],17,5,1,bark)
      ivySlope(p,r,fg-16,b-13,26)
    }
    crown(p,r,fg,18,33,27,ginkgo,.53)
    for(let i=0;i<6;i++)flowerbed(p,r,fg+r.signed()*17,r.int(13,85),11,7,r.chance(.33)?ivy:cherry)
  }
}
function ivySlope(p,r,x,y,w){
  for(let j=0;j<w;j+=r.int(3,8)){
    if(r.chance(.55))drapeMoss(p,r,x+j,y,r.int(5,23),ivy)
    crown(p,r,x+j,y-4,7,4,r.pick([ivy,ivy,ivy,jade]),r.range(0,1))
  }
}
function stoneRing(p,a,r,x,y,width,radius,ramp,wear,squash=.56){
  const n=round(radius*.32)
  const pt=(theta,h)=>[x+(radius+h)*cos(theta),y+(radius+h)*sin(theta)*squash]
  for(let i=0;i<n;i++){
    const q=TAU/n,u=i*q,v=(i+1)*q-.014
    if(r.chance(wear))continue
    const k=r.int(3,4)
    const lip=r.int(-1,1)
    const arc=Array.from({length:8},(_,j)=>u+(v-u)*j/7)
    const line=[...arc.map(t=>pt(t,lip+width)),...arc.slice().reverse().map(t=>pt(t,lip))]
    p.ink(ramp[2],'stone',0,-.23,.84).poly(line.map(([x,y])=>[x,y+1]))
    p.ink(ramp[k],'stone',r.signed()*.15,-.78).poly(line)
    p.ink(ramp[k+1],'stone',-.21,-.82)
    for(let j=1;j<arc.length;j++)p.line(...pt(arc[j-1],width+lip),...pt(arc[j],width+lip))
  }
}
function groveFloor(p,r,a){
  const seed=a.seed
  const {x:X,y:Y}=a
  for(let y=45;y<288;y++)for(let x=0;x<480;x++){
    const grain=noise(x/6,y/3,seed),patch=noise(x/27,y/18,seed+1)
    const edge=a.edge(x,y),lip=1.065+.077*(patch-.5)+.049*(grain-.5)
    if(edge>lip)continue
    let level=2.96+(patch-.5)*2.0+(grain-.5)*1.05+(noise(x/75,y/58,seed+2)-.5)*3.1
    const ao=min(1,1.45-edge*.6)
    if(edge>lip-.033)level-=2
    p.ink(earth[max(0,min(8,round(level)))],'grass',0,-.73,ao).dot(x,y)
  }
  stoneRing(p,a,r,X,Y,7,91,stone,.18)
  stoneRing(p,a,r,X,Y,5,104,stone,.36)
  stoneRing(p,a,r,X,Y,3,31,stone,.22)
  for(let i=0;i<12;i++){
    const t=i*PI/6
    const pt=(t,u)=>[X+cos(t)*u,Y+sin(t)*u*.56]
    if(i===10||r.chance(.3))continue
    p.ink(0x756947,'road',0,-.73,.8).poly([pt(t-.065,46),pt(t,39),pt(t+.067,46),pt(t,i%3?57:80)])
    p.ink(0xbba75f,'gold',-.38,-.67).line(...pt(t,41),...pt(t-.055,46))
    p.ink(0x978b4c,'gold',0,-.72).line(...pt(t-.055,46),...pt(t,i%3?57:79))
  }
  for(let j=0;j<4300;j++){
    const x=r.int(0,479),y=r.int(57,288),e=a.edge(x,y)
    if(e>1.035||r()>.21+e*.68)continue
    const tone=clampIndex(floor(noise(x/32,y/23,seed)*2.7+r()*2.2+1.3),earth)
    p.ink(earth[tone],'grass',r.signed()*.4,-.72).rect(x,y,r.int(2,6),1)
    if(e>.64||r.chance(.35)){
      for(let i=0;i<3;i++){
        p.ink(earth[clampIndex(tone+i-1,earth)],'grass',-.32+i*.3,-.6)
        p.line(x+i,y,x+2*i-1,y-r.int(1,3))
      }
    }
  }
  for(let i=0;i<20;i++){
    const theta=TAU*i/20
    if(i%3===0)continue
    const px=(arc,radius)=>[X+cos(arc)*radius,Y+.56*sin(arc)*radius]
    p.ink(0x91864d,'gold',.18,-.57,.92).line(...px(theta-.108,101),...px(theta+.104,101))
    if(i%2){
      p.ink(0x635439,'stone',.03,-.45,.89).poly([px(theta-.03,101),px(theta,94),px(theta+.03,101),px(theta,108)])
      p.ink(0xc5ad5e,'gold',-.33,-.72).line(...px(theta-.02,101),...px(theta,96))
    }
  }
  for(let i=0;i<49;i++){
    const x=r.int(65,418),y=r.int(77,256)
    if(a.edge(x,y)<.48||a.edge(x,y)>.98)continue
    const color=r.pick([cherry,ivy,ivy])
    for(let j=0;j<r.int(5,14);j++){
      const u=round(x+r.signed()*18),v=round(y+r.signed()*7)
      p.ink(color[r.int(3,6)],'petal',.05,-.67).rect(u,v,2,1)
      p.ink(color[r.int(6,7)],'petal',-.2,-.73).dot(u,v-1)
    }
  }
  for(let i=0;i<112;i++){
    const v=TAU*i/112,d=1+(r()-.45)*.13
    const x=round(X+a.rx*cos(v)*d),y=round(Y+a.ry*sin(v)*d)
    if(a.edge(x,y)<.87||y>278&&r.chance(.45))continue
    if(r.chance(.51))flowerbed(p,r,x,y,r.range(5,15),r.range(4,9),r.chance(.5)?cherry:ivy)
  }
  for(const d of [-1,1]){
    const x=X+d*211
    for(let j=0;j<6;j++)terrace(p,r,x+r.int(-13,18),r.int(140,235),r.range(.67,1.67))
    rootscape(p,r,x+d*15,269,d,1.07)
    for(let j=0;j<7;j++){
      const u=r.int(115,220)
      const y=283-(u-115)*.21
      crown(p,r,X+u*d,y,22,12,r.chance(.36)?ivy:jade,r.range(.12,1.28))
      flowerbed(p,r,X+d*u,y-9,16,9,r.chance(.53)?cherry:ivy)
    }
    for(let j=0;j<7;j++){
      const x=X+d*(r.int(141,220)), y=r.int(257,283)
      crown(p,r,x,y,r.int(7,19),r.int(4,13),r.chance(.69)?cherry:sea,r.range(-.25,1.35))
    }
    crown(p,r,X+235*d,208,29,17,sea,.3)
    flowerbed(p,r,X+229*d,197,14,10)
  }
}
const clampIndex=(i,pal)=>max(0,min(pal.length-1,i))
function bake(a){
  const p=new Brush(480,288)
  p.eco=new Uint32Array(p.w*p.h)
  const r=makeRng(a.seed)
  if(a.key==='citadel')palace(p,a,r)
  else if(a.key==='grotto')deepVault(p,a,r,fallingWater)
  else if(a.key==='ridge')heights(p,a,r)
  else{
    groveBackdrop(p,r.fork(31),a)
    boughs(p,r.fork(73))
    groveFloor(p,r.fork(3),a)
  }
  for(let y=0;y<p.h;y++)for(let x=0;x<p.w;x++){
    const edge=min(1,a.edge(x,y))
    const cover=round(29+151*edge*edge)
    p.eco[y*p.w+x]=cover|0x95700000|(a.key==='grotto'?0xff00:0)
  }
  return p
}
// Folded saplings on the rim hold the same gold as the antlers. Their
// branches close round the pear-shaped heart, opening toward an aimed lane.
export function knot(p,post,t,resonant){
  const {x,y,cracked}=post
  const flare=cracked&&t-post.born<46
  const wood=cracked?[0x12253a,0x253839,0x426149,0x548a53,0x86d85c]:
    [0x211a32,0x543139,0x794235,0xba612d,0xf39a37]
  const r=makeRng((x*97)^(y*17))
  const glow=resonant||flare
  p.ink(0x253936,'moss',0,.4,.63).oval(x,y+2,18,4)
  for(const d of [-1,1]){
    const stem=(u,v)=>[x+u*d,y+v]
    for(let i=0;i<4;i++){
      const n=r.int(7,20), h=r.int(4,8)
      const points=[[3,-6],[n*.48,1-h],[n-3,0],[n+5,i-1]].map(([u,v])=>stem(u,v))
      for(let j=1;j<points.length;j++){
        const [a,b]=points[j-1],[c,e]=points[j]
        p.ink(wood[0],'bark',.1,.27,.67).line(a,b+1,c,e+1,6-j)
        p.ink(wood[2],'bark',-.1,-.33).line(a,b,c,e,5-j)
        p.ink(j===1?wood[4]:wood[3],'bark',-.31,-.77).line(a,b-1,c,e-1)
      }
    }
    for(let i=0;i<2;i++){
      const drift=glow?-4:0
      const tip=cracked?stem(16+3*i,-5-6*i):stem((glow?17:7)+7*i,-24+6*i)
      const path=[stem(2,0),stem(9+4*i,-5),stem(10+5*i,-13+3*i),tip]
      for(let j=1;j<path.length;j++){
        const [a,b]=path[j-1],[c,e]=path[j]
        p.ink(wood[0],'bark',.43,.04).line(a,b,c,e,7-j)
        p.ink(wood[2+i],'bark',-.23,-.32).line(a,b,c,e,5-j)
        p.ink(glow?0xffda41:wood[4],'bark',-.44,-.81).line(a-d,b,c-d,e)
      }
      for(let k=0;k<3;k++){
        const u=tip[0]+r.signed()*3, v=tip[1]+r.signed()*3
        p.ink(0x215643,'leaf',.2,-.32).oval(u,v,4,2)
        p.ink(0x72ab38,'leaf',-.1,-.72).line(u-2,v,u+2,v-2,2)
        if(i===0)flower(p,r,u,v,3,cherry)
      }
    }
  }
  if(cracked){
    for(let i=0;i<4;i++)flower(p,r,x+r.signed()*5,y+r.signed()*3,r.int(5,11),ivy)
    p.ink(0x7cf3cd,'glow',0,0,1,.5).oval(x,y-3,3,1)
    return
  }
  for(let i=0;i<3;i++){
    const w=(glow?7:5)-i*1.5,h=glow?15-i*3:7-i*2
    p.ink([0x31152a,glow?0xec9126:0xb96522,glow?0xfffcd1:0xefa33b][i],i===2?'glow':'gold',-.1,-.67,1,i===2?.49:0)
    p.poly([[x,y-11-h],[x+w,y-9],[x+w-2,y-5],[x,y-2+i],[x-w+2,y-5],[x-w,y-9]])
  }
  p.ink(glow?0xffffff:0xffe477,'glow',0,0,1,.57).line(x-2,y-12,x-1,y-(glow?16:14),glow?2:1)
  p.ink(0x75412d,'bark',0,-.44).line(x-6,y-3,x+5,y+1,3)
  if(resonant){
    for(let j=0;j<3;j++){
      const f=((t*2+j*13)%41)/41
      const u=x+sin(t*.11+j*2.3)*8,v=y-f*26-19
      p.ink(0xffef7e,'glow',0,0,1,.91).rect(u,v,1,4)
    }
    p.ink(0xffffac,'glow',0,0,1,.95).line(x-14,y-16,x+14,y-16)
  }
}
// A pollen pulse races away from the place the mask broke. It leaves
// flowers behind instead of another empty patch of floor after a fight.
function returnSpring(p,c,lamp) {
  const source=c.foes[0], t=c.phaseAge
  const a=c.court, reach=5.7*(c.phase==='choice'?108:t)
  const r=makeRng(a.seed^56843)
  for(let j=0;j<235;j++){
    const x=r.int(48,442),y=r.int(76,258)
    const d=distance({x,y},source)
    if(a.edge(x,y)>.97||d>reach)continue
    const grow=min(1,(reach-d)/55)
    const k=hash2(j,x,a.seed)
    const f=makeRng(a.seed+j)
    for(let i=1;i<=3;i++){
      const u=x+f.range(-6,6),v=y+f.range(-3,3)
      const h=(3+k*5)*grow
      p.ink(0x488140,'leaf',-.15,-.62).line(u,v,u-1,v-h)
      p.ink(0x8acb48,'leaf',-.33,-.76).line(u+1,v-1,u+2,v-3)
      p.ink(k>.45?0xf48cab:0xffdd78,'petal',0,-.42).rect(u-2,v-h-2,3,2)
      p.ink(0xffeec4,'glow',-.31,-.66,1,.52).rect(u-2,v-h-3,2,1)
    }
  }
  for(let i=0;i<7;i++){
    const t=i*TAU/7
    lamp(source.x+cos(t)*reach,source.y+sin(t)*reach*.78,83,.66)
  }
}
function sprays(p,c){
  const t=floor(c.clock/4)
  const r=makeRng(c.court.seed^12122)
  for(const [u,v,d,w] of [[55,68,-1,18],[405,75,1,21],[51,105,-1,10],[409,102,1,11]]){
    for(let i=0;i<18;i++){
      const n=(i*7+t)%15
      const x=u+r.signed()*w+sin(t*.36+i)*.8
      const y=v-11*sin(n*.205)*r.range(.24,.88)
      p.ink(i%3?0xc6fafa:0x63d3ed,'foam',-.24,-.55).rect(x+d*n*.51,y,1+(i%2),1)
    }
  }
}

export function courtGround(frame,eco,sim,lamp){
  const c=sim.hunt,a=c.court,t=c.clock
  if(!backed.has(a))backed.set(a,bake(a))
  const src=backed.get(a)
  frame.color.set(src.color);frame.form.set(src.form);eco.set(src.eco)
  if(a.key==='citadel')return highNoon(frame,src,c,lamp)
  if(a.key==='grotto')return deepAir(frame,src,c,lamp,sim)
  if(a.key==='ridge')return highAir(frame,src,c,lamp)
  sprays(frame,c)
  if(['released','choice'].includes(c.phase))returnSpring(frame,c,lamp)
  const m=c.foes[0]
  const line=m.move?.id==='charge'?m.move.zones[0]:null
  for(const post of a.posts){
    const align=!post.cracked&&line&&distance(post,line.end)<29
    knot(frame,m.hp<=0?{...post,cracked:true}:post,t,align)
    lamp(post.x,post.y-10,align?58:25,post.cracked?-.5:align?1.67:.43)
  }
  // Petals descend in patches along the same wind. Positions are held
  // for five ticks and are never accumulated from the camera.
  const n=floor(t/5)
  const light=floor(t/4)
  for(let j=0;j<17;j++){
    const v=(hash2(j,75,a.seed)*121+t*.14)%121
    const u=round(187+hash2(j,95,a.seed)*56-v*.51+sin(j*4+light*.11)*6)
    const blink=sin(light*.09+j)>.55
    if(blink)frame.ink(0xffeba2,'glow',0,-.6,1,.85).rect(u,v,1,2)
  }
  for(let i=0;i<42;i++){
    const u=hash2(i,0,a.seed)
    const x=round((u*540+n*(.42+u*.48)+sin(n*.061+i)*17)%540)-17
    const y=round((hash2(i,1,a.seed)*318+n*(.32+.26*u)+sin(n*.09+u*TAU)*5)%318)-16
    const side=cos(i+n*.4)>0?-1:1
    frame.ink(i%4===0?0xffdd97:0xf79ab7,'petal',-.4,-.5).line(x,y,x+side*2,y+1)
  }
  return {gate:{x:222,y:148},grotto:{x:240,y:146},court:1,release:m.hp===0?c.phase==='choice'?1:min(1,c.phaseAge/70):0}
}

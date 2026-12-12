// The keeper. The cowl, tunic and clasp hold still long enough to read.
// Hands lead the stroke, feet plant across it, and the embroidered hem
// arrives after the turn. Angles on the floor use the walk projection.
import {painter,map} from './art/ink.js'

const {round,sin,cos,abs,PI,floor,min,max}=Math
const palette={
  p:0x402336,k:0x120f24,n:0x26152b,r:0x48132d,v:0x761433,R:0xb11b36,P:0xe62a28,
  X:0xff5030,H:0xff7841,
  o:0xb56534,g:0xffae38,y:0xffdc67,c:0xffeaac,w:0xffffed,
  a:0x39233a,s:0x61323a,b:0x934e36,z:0xc27b4b,
  j:0x191b39,d:0x2a3050,l:0x465374,f:0x657597
}
const hood=[
  map(
   '......nnn......',
   '.....nRPPv.....',
   '....nRXXPPv....',
   '...nRPXPgPRr...',
   '...vXXPgyoPRn..',
   '..vXPPgknkoRrn.',
   '..RPPgkkknkorn.',
   '.vPPgknnkknkor.',
   '.vPgnkykkkyknr.',
   'nRorkkwkkkwknrk',
   'nrRvnkkkkkknvrk',
   '.knRRvnnknvrnk.',
   '...nnvvrvrnk...'),
  map(
   '.nnnnnn........',
   'kvrRRPPvn......',
   '.nRPPXXPPvn....',
   '..nrRPXRgPRr...',
   '...rRPXPPggPn..',
   '..nRPPPXgkngRn.',
   '..rPXPPgknkngr.',
   '.nRPPPgkknknkk.',
   '.vPPRgkkyknkyk.',
   '.rPRonkkwkknwk.',
   'nrvRrnknknnnk..',
   '.knvRrnkkknk...',
   '...nnrrrvnk....'),
  map(
   '.....nnnn......',
   '.nnnrRRPPvn....',
   'nrRRPPXPPPXn...',
   '..nrPPXgPPPRr..',
   '...nvRPPPgPRPr.',
   '....rRRPPXggyPr',
   '...rRRvvPPggnoR',
   '...rRvRPRognkkk',
   '..nrvRPXognkyk.',
   '..nrRRRvrnkkwk.',
   '..nrvRRRrnknk..',
   '...knrrvRrnk...',
   '.....knrrrn....'),
  map(
   '..nnnnnn.......',
   '.nrrRvRPPvn....',
   'rRRRPPXPPPPv...',
   '..nvRPPgPXPPv..',
   '...rRRPPXPPPRn.',
   '..nrvRPXPPPRgR.',
   '..rRPXXPRRvvRvk',
   '.nvRPPPvvRPRvrk',
   '.rPPPRvRPPvvnkk',
   '..vrRRPPRvvnnk.',
   '...nvRRvvrrnk..',
   '....knnrvvn....',
   '......nrrk.....'),
  map(
   '.....nn........',
   '....nRPvn......',
   '....rRPPPrn....',
   '...vRXPXXPPv...',
   '...vPXPPPRPRv..',
   '..vXPPPRRPPPRn.',
   '..vPPRRPPXPRvn.',
   '.nRPPPXPPPRRrn.',
   '.rPPPPPRvvRPvn.',
   '.rPRRvvRRPvvvn.',
   '..rrvRRvvrRRr..',
   '..nrvrrnrrvrk..',
   '....nnrrrnk....')
]
const feather=map(
  '..........g...',
  '.....g...gy...',
  '.....yg..yw..g',
  '.....ywg.wc.gc',
  '.....cwwcwcyw.',
  '....gywwgwwwc.',
  '...gwywgywcc..',
  '..ywwgwwcg.gyc',
  '.gcwggcg.ywwc.',
  'ogoyggyywwc...',
  'gkgygcoo......',
  '.ogo..........')
const plume=map(
  '...g...........',
  '....cyyyg......',
  '....gywwwc.....',
  'gg....gcwwc....',
  '.yycccyyywwc...',
  '..cwwwccoywwc..',
  '...gcywwwgcwc..',
  '...ggggycccgog.',
  '.gywwwwwyogoko.',
  '...gcyyo..ogog.',
  '...........go..')
const ribbon=map(
  '..gg................',
  '...cyccg............',
  '....cywwwyg.........',
  'gg....cwwwccc.......',
  '.cccccyccywwcc......',
  '...cwwwwccygcccg....',
  '.....cyyocwcggoco...',
  '...ggyyyyyccggggg...',
  '.gywwwwcccgooygkog..',
  '...gcyyoo....ogog...',
  '..............go....')
const front=map(
  '...rRPPPvRn..',
  '..rXPgoRgPRn.',
  '.nPPyrkokRPvn',
  '.rRgrdgyglvPk',
  'rPgvkdogkjron',
  'vornkljgdknrk',
  'rjkdlfkgldknk',
  'nkjsaoggoaskk',
  '.kdldnyosldk.',
  '.klddkogkdlk.',
  'kjlfkngokddlk',
  'kdldko..gkldk',
  'kgkg.....gkgk',
  '.nk.......kn.')
const profile=map(
  '...rRRPPn..',
  '..rXPPgPvn.',
  '.vXPgyoRrn.',
  'nRPgoRvgjk.',
  'rRgvrrllgk.',
  'vornkdldgk.',
  'rrjddfldok.',
  '.knasboggk.',
  '.kldddnokk.',
  'kjllddnok..',
  'kdldddkgdk.',
  'klfddko.gk.',
  'kgddog...o.',
  '.kggk......')
const mantle=map(
 '....vrRRRrv....',
 '..rRXPPXPPRrn..',
 '.nPPPRRPPXXPvn.',
 'nRPXPPPPRPPPPRn',
 'vRPPRRPPPRRPRvk',
 'rPPRvRPPRvRRPvk',
 'rRPRvRPPRvPRRrn',
 '.vRPPPRRRRPRvr.',
 '.rPRPPRRvRPRvn.',
 '.nrPPRRrvRPRvn.',
 '.nRPRRRrvRRPvn.',
 'nvPPRRrvvRRRnv.',
 'nRPPRvvrvRRPvrn',
 'nRPRvvn.nvRPRrn',
 'rPPRgn...ngrRPk',
 'vRgn.......ngo.',
 '.n............k')
const sun=map('..g..','.gwg.','oykyg','.oyo.','..o..')
const palm=map('..y..','gywy.','ywwyg','.gyg.','..o..')
const fist=map('.so.','bzgb','nzbk','.sk.')
const boot=map('.bbk..','kszk..','kbbk..','kszbk.','knnnnk')
const shoe=map('.bn..','kbsk.','kzbk.','kkszk','knnnk')
const hem=map('.rRRrrr..','rRPPXRrn.','rRPPRRrvn','nvRPPPRrn','.rvvRRrkk','..nrvnk..')
// Hip displacement, rise, head, hand reach and height, stance width,
// leading knee lift, extra cloth length and angle of the mantle.
const stance={
  ready:[0,0,0,3,8,3,0,0,0],
  wind:[-1,5,0,-7,12,8,0,8,-6],
  turn:[-1,2,-1,-9,-1,7,1,10,1],
  coil:[-2,5,-1,-4,12,9,0,7,-9],
  cast:[1,-2,0,8,-6,5,2,5,6],
  cut:[4,2,1,14,0,11,0,11,-3],
  high:[3,0,1,13,-5,9,2,9,-1],
  sweep:[4,4,2,13,3,12,0,13,-8],
  reach:[4,2,1,11,5,9,0,10,-4],
  cross:[2,3,0,4,7,8,0,9,0],
  set:[1,1,0,3,8,5,0,4,3],
  step:[6,2,3,6,6,12,4,14,-6],
  fly:[8,0,4,10,6,14,6,17,-4],
  land:[5,7,3,11,9,12,0,13,-11],
  mirror:[-1,2,-1,12,-1,8,0,6,0],
  catch:[1,1,0,14,-6,11,0,12,-6],
  mend:[0,-1,0,6,2,5,0,0,4],
  recoil:[-3,1,-3,1,5,7,4,3,-3],
  kneel:[-1,8,1,5,7,7,0,-1,0],
  fallen:[-2,13,-2,7,5,8,1,3,1]
}
export function poseOf(h){
  if(!h)return 'ready'
  if(h.phase==='down'||h.phase==='dying')return h.phaseAge<9&&h.phase==='dying'?'recoil':h.phaseAge<24&&h.phase==='dying'?'kneel':'fallen'
  if(h.flinch)return h.flinch>5?'recoil':'land'
  const a=h.action
  if(!a)return 'ready'
  const t=a.t
  if(a.kind==='cut'){
    const age=t-[2,3,5][a.index]
    if(age<=0)return a.slide?'step':a.index===0?'wind':a.index===1?'turn':age<=-2?'cast':'coil'
    if(age<=3)return ['cut','high','sweep'][a.index]
    if(age<=6)return a.index===1?'cut':'reach'
    if(age<=9)return 'cross'
    if(age<=12)return 'set'
  }
  if(a.kind==='dash')return t<2?'coil':t<5?'step':t<10?'fly':t<13?'land':'set'
  if(a.kind==='flare')return t<=5?'cast':t<10?'high':t<=14?'reach':'set'
  if(a.kind==='mirror')return t<=12?'mirror':'set'
  if(a.kind==='answer')return t<=6?'catch':'high'
  if(a.kind==='mend')return 'mend'
  return 'ready'
}

// Two separate embroidered tails. Curves are swept with a narrow far fold,
// a heavier ridge and a broken sun stitch carried right around the point.
function train(k,x,y,dx,dy,flutter,wave,rear,far){
  const {stroke,dot}=k
  const len=Math.hypot(dx,dy)
  const nx=-dy/len,ny=dx/len
  const count=round(len*1.25)+9
  // Face the lit edge upward, including when the cloth hangs nearly straight.
  const crease=dx>0?-1:1
  const shades=far?['k','n','r','v','R','o','g']:['k','r','v','R','P','g','y']
  const sections=[]
  for(let i=0;i<=count;i++){
    const t=i/count
    const flare=sin(PI*t)
    const billow=flutter*(sin(t*PI*2.2+wave)*(.24+.44*t)+sin(t*PI*.91)*.68)
    const u=x+dx*t+nx*billow+(rear?0:sin(t*PI)*-2)
    const v=y+dy*t+ny*billow
    const w=(far?2.9:3.9)*(1+.34*flare)*(1-t**4.2)+.29
    const at=f=>[round(u+nx*f*w*crease),round(v+ny*f*w*crease)]
    sections.push({at,t,w})
  }
  const pass=(a,b,col)=>{
    let prev
    const width=typeof a==='function'?a:()=>a
    for(const v of sections){
      const left=v.at(width(v.t)),right=v.at(b)
      const pts=prev?[prev[0],left,right,prev[1]]:[left,right]
      if(prev)k.fill(shades[col],pts)
      stroke(shades[col],pts)
      prev=[left,right]
    }
  }
  pass(-1,1,0)
  pass(-.83,.85,1)
  pass(-.5,.73,2)
  pass(t=>-.24+sin(PI*t*2+wave)*.31,.61,3)
  pass(t=>.12+sin(PI*t*1.86+wave)*.23,.43,4)
  {
    for(let i=2;i<count-1;i++){
      const a=sections[i-1],b=sections[i]
      const gilt=far?5:i%11===3?6:5
      if((!far||b.t>.52)&&(b.t>.48||i%7!==0))stroke(shades[gilt],[a.at(.73),b.at(.73)])
      if(b.t>.49&&b.t<.9){
        const sign=sin(17*PI*b.t)
        dot(far?'o':i%7===0?'y':'g',...b.at(.21+sign*.23))
      }
      if(!far&&b.t>.52&&b.t<.83&&i%8<5)dot('v',...b.at(-.16))
      if(!far&&b.t<.71&&i%11<3)dot('X',...b.at(.14))
    }
  }
}
const gait=[
  [6,0,-4,0],[4,0,-3,-1],[1,0,-1,-2],[-2,0,1,-1],
  [-6,0,4,0],[-4,3,3,-1],[-1,5,1,-2],[3,3,-2,-1]
]
const cache=new Map()
export function traveller(s,breakAngle=-.8){
  const dir=round(Math.atan2(s.dx,s.dy/.78)*4/PI)
  const facing=dir===-4?4:dir
  const view=abs(facing),sign=facing<0?-1:1
  const profileView=view===2,straight=view===0||view===4
  const rear=view>2
  const pose=poseOf(s.hunt)
  const walk=s.moving&&pose==='ready'
  const step=walk?floor(s.stride/2.92)%8:0
  const blink=!walk&&pose==='ready'&&s.tick%239>231
  const loop=walk?step:floor(s.tick/(pose==='ready'?9:5))%8
  const breath=pose==='ready'&&!walk&&loop>4?1:0
  const id=[pose,facing,walk?step:8,+blink,loop,view===4?round(breakAngle*4/PI):0].join('/')
  if(cache.has(id))return cache.get(id)
  const k=painter(99,60,sign,palette,50,'coat')
  const {p,put,dot,limb,rect,stroke}=k
  const [lean,sink,lag,reach,height,spread,lift,cloth,flutter]=stance[pose]
  const side=[0,.76,1,.76,0][view]
  const depth=(2-view)*.5
  const flying=pose==='fly'||pose==='step'
  const bow=pose==='land'||pose==='coil'||pose==='wind'||pose==='fallen'
  const stand=pose==='ready'
  const phase=loop*PI/4
  const gaitFrame=gait[step]
  const x=round(side*(lean+(walk?2:0)))
  const y=-22+sink+breath+round(depth*lean*.52)+(walk?gaitFrame[3]:0)
  const hip=round(x*.36)
  const Y=y+8
  // Shoulder scarf and mantle change direction a beat behind the figure.
  const split=straight&&!flying
  for(const far of [true,false]){
    const d=far?1:-1
    const offset=sin(phase+(far?1.2:0))
    const tug=walk?8:cloth
    const spread=split?(stand&&!walk?7:10)+tug*.51+(far?1:-1)*offset*1.5:14+tug+(far?4:0)+offset*2.5
    const fall=stand?walk?13:18:14-min(10,cloth*.66)
    const dy=flying?(far?-6:5):fall+flutter+offset*1.6+(far?(split?-2:walk?-9:-7):1)-max(0,sink-3)*.74
    const dx=split?spread*d:straight?d*(spread*.62):-(spread+(far?0:1))
    train(k,x+(split?d*3:far?0:-3),y+(far?1:3),dx,dy,(stand&&!walk?2.3:4.1)*(far?.76:1),phase+1.6*d,rear,far)
  }
  function leg(near){
    const d=near?1:-1
    const stride=walk?gait[(step+(near?0:4))%8][0]:stand?d*2:spread*d
    const rise=walk?gait[(step+(near?0:4))%8][1]:flying?(near?lift:2):near?lift:0
    const u=round(side*stride+(straight?3:profileView?0:2)*(view===3?-d:d))
    const v=round(min(1,stride*depth*(walk?.36:stand?.1:.22)+(near?0:-1))-rise)
    const kneeX=round((u+hip)*.5+(near?(flying?6:2):0)*side)
    const kneeY=min(v-4,round((Y+v)*.5)-(near&&rise?2:0))
    limb([[hip+d,Y-1],[kneeX,kneeY],[u-1,v-2]],[6,5,4],near?'l':'d','k')
    limb([[kneeX,kneeY],[u-1,v-3]],[5,4],near?'b':'s','n')
    rect(near?'z':'b',kneeX-2,kneeY+1,3,1)
    put(profileView?boot:shoe,u-2,v-4,false,!near)
  }
  leg(false);leg(true)
  function arm(near){
    const d=near?1:-1
    const swing=walk?gaitFrame[2]*d:0
    const stretch=near?reach:stand?1:-6
    const u=round(x+side*(stretch+swing)+(straight?d*7:d*2))
    const v=y+round((near?height:7)+depth*(stand?swing:stretch)*.47+(near?0:-1))
    const elbow=[round((u+x)*.5+side*(near?0:-3)+d*2),round((v+y)*.5+1)]
    limb([[x+d*3,y+2],elbow,[u,v]],[5,4,3],near?'l':'d','j')
    stroke(near?'g':'o',[[elbow[0]-1,elbow[1]+1],[elbow[0]+1,elbow[1]]])
    put(fist,u-2,v-1,false,!near)
    if(near&&!stand&&reach>5&&!flying&&!bow){
      put(palm,u-2,v-2)
      dot('w',u+2,v-2);dot('g',u-1,v-4)
      if(pose==='catch'||pose==='mirror')rect('w',u+1,v-3,1,6)
    }
  }
  arm(false)
  put(view===0?front:profile,x-(view===0?6:5),y)
  if(!rear)arm(true)
  if(rear){
    put(mantle,x-7,y)
    const center=x+(view===4?0:-2)
    for(let i=0;i<24;i++){
      const a=i*PI/12
      const broken=cos(a-breakAngle)>.86
      if(broken)continue
      const r=i%3===0?5:3
      stroke(i%3===0?'y':'g',[[center+3*cos(a),y+7+3*sin(a)],[center+r*cos(a),y+7+r*sin(a)]])
    }
    dot('y',center,y+7)
    if(!stand&&reach>=6)arm(true)
  }else{
    put(hem,x-6,y-1)
    put(sun,x+(view===0?-2:1),y+1)
  }
  const ox=x+round(side*lag)
  const oy=y-11+(bow?2:flying?1:0)
  put(hood[view],ox-7,oy)
  if(blink&&view<3){
    const a=[[-2,3],[1,5],[5]][view]
    for(const dx of a)rect('k',ox+dx,oy+8,1,2)
  }
  // A curl of the hood stays visible under the three feathers.
  if(!straight){
    stroke('n',[[ox-2,oy+1],[ox-5,oy],[ox-10,oy-1],[ox-14,oy+1]],3)
    stroke('R',[[ox-2,oy+2],[ox-8,oy],[ox-13,oy+1]],2)
    stroke('X',[[ox,oy+1],[ox-7,oy]])
  }
  if((flying||walk||bow||pose==='sweep')&&!straight){
    put(ribbon,ox-14,oy-6+(step%2))
  }else if(straight)put(feather,ox+2,oy-7+round(sin(phase)))
  else put(plume,ox-10,oy-7+round(sin(phase)))
  const buf=p.cropped()
  if(cache.size>=288)cache.delete(cache.keys().next().value)
  cache.set(id,buf)
  return buf
}

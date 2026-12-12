import {PITCH,TAU,offset,angleOf,distance} from '../play/space.js'
import {cuts} from '../play/combat.js'
import {maxHealth,capacity,mirrorTime,stepTime} from '../play/gifts.js'
import {beast} from './beasts.js'
import {traveller} from '../traveller.js'
import {MAT,colorWord} from '../brush.js'
const {min,max,abs,sin,cos,round,floor,ceil,PI}=Math
const navy=0x25162e,crimson=0x93143e,rose=0xff3668,pink=0xff96a0,ivory=0xfffbd9
const amber=0xffb32f,fire=0xf46126,cold=0x5ceaff,mint=0xbcffe6
const point=(x,y,a,r,dy=0)=>[x+cos(a)*r,y+sin(a)*r*PITCH+dy]
const pen=(p,c)=>p.ink(c,'magic',0,-.4,1,.85)
export function halo(p,x,y,r,col,start=0,angle=TAU,width=1,squash=PITCH){
  const n=Math.max(3,Math.ceil(abs(r*angle)*.45))
  let u=x+r*cos(start),v=y+squash*r*sin(start)
  pen(p,col)
  for(let i=1;i<=n;i++){
    const a=start+angle*i/n,l=x+r*cos(a),k=y+squash*r*sin(a)
    p.line(u,v,l,k,width)
    u=l;v=k
  }
}
function spark(p,x,y,v,c=ivory){
  const r=Math.max(1,round(v))
  pen(p,c).line(x-r,y,x+r,y);p.line(x,y-r-1,x,y+r+1)
  if(r>2)p.oval(x,y,1,1)
}
function diamond(p,x,y,r,c){
  pen(p,c).poly([[x-r,y],[x,y-r-1],[x+r,y],[x,y+r+1]])
}
function arrow(p,x,y,a,size,c){
  pen(p,c).line(...point(x,y,a-2.45,size),x,y,2)
  p.line(x,y,...point(x,y,a+2.45,size),2)
}
function warning(p,z,progress,X,Y,t){
  const x=z.x-X,y=z.y-Y,w=progress>.84?ivory:progress>.60?pink:rose
  if(z.type==='lane'||z.type==='bolt'){
    const end=z.end,a=z.angle,len=distance(z,end)
    const ax=end.x-X,ay=end.y-Y
    if(z.type==='bolt'){
      for(let j=17;j<len;j+=6){
        const u=j+(t%6)
        pen(p,crimson).rect(...point(x,y,a,u),3,2)
        pen(p,w).dot(...point(x,y,a,u))
      }
      if(len>16)arrow(p,ax,ay,a,4,w)
      return
    }
    for(const d of [-1,1]){
      const side=a+d*PI/2
      const start=point(x,y,side,z.r),stop=point(ax,ay,side,z.r)
      pen(p,navy).line(...start,...stop,3)
      pen(p,rose).line(...start,...stop)
      pen(p,w).line(...start,...point(...start,a,len*progress),progress>.8?2:1)
    }
    halo(p,ax,ay,z.r,crimson,a-PI/2,PI,3)
    halo(p,ax,ay,z.r,w,a-PI/2,PI)
    for(let i=10;i<len;i+=18){
      const q=point(x,y,a,i+t%8)
      arrow(p,...q,a,4,i<len*progress?w:crimson)
    }
  }else{
    const range=z.span??TAU, start=z.type==='arc'?z.angle-z.span*.5:-PI*.5
    halo(p,x,y,z.r,navy,start,range,3)
    halo(p,x,y,z.r,rose,start,range)
    halo(p,x,y,z.r-2,w,start,range*progress,2)
    if(z.type==='arc'){
      for(const a of [start,start+range])pen(p,rose).line(x,y,...point(x,y,a,z.r),2)
    } else {
      for(let i=0;i<4;i++){
        const a=i*PI/2
        pen(p,w).line(...point(x,y,a,z.r-4),...point(x,y,a,z.r+3))
      }
      if(progress>.65)diamond(p,x,y,3,w)
    }
  }
}

// The lane grows out of the Hart's antlers as two running vines. Their
// tips meet at the forecast impact. Only the last beat opens the flowers.
function briarLane(p,m,X,Y,time,posts){
  const a=m.move,z=a.zones[0],x=z.x-X,y=z.y-Y
  const d=distance(z,z.end),remaining=a.tell-m.time
  const grow=min(1,(m.time+4)/(a.tell-a.lock))
  const end=m.state==='rush'?d:d*grow
  const start=m.state==='rush'?min(d,distance(z,m)):0
  const ready=remaining<=9||m.state==='rush',locked=remaining<=a.lock||ready
  const tx=cos(a.angle),ty=sin(a.angle)
  const pos=(i,lateral)=>[round(x+tx*i-ty*lateral),round(y+(ty*i+tx*lateral)*PITCH)]
  const bud=posts.find(post=>!post.cracked&&distance(post,z.end)<29)
  if(bud){
    // The root under strain grows *back* towards the animal before the
    // lane reaches it. Follow the gold pollen to see which root is live.
    const goal=pos(d,0),x0=bud.x-X,y0=bud.y-Y-9
    const vx=goal[0]-x0,vy=goal[1]-y0
    for(const dir of [-1,1]){
      let u=x0,v=y0
      for(let j=0;j<20;j++){
        const q=j/19
        const left=dir*(z.r+6+4*sin(q*PI*3))*min(1,q*4)
        const back=31*q
        const i=x0+vx*q-tx*back-ty*left
        const y=y0+vy*q+(-ty*back+tx*left)*PITCH
        pen(p,0x71381f).line(u,v,i,y,3)
        pen(p,locked?0xffed7b:0xfab33b).line(u,v,i,y)
        if(j===round((time*.39)%20))spark(p,i,y,1.5)
        u=i;v=y
      }
    }
  }
  const red=ready?0xff244d:0xa31c43,petal=ready?ivory:locked?0xff577b:0xf0969d
  for(const dir of [-1,1]){
    const side=dir*z.r
    let previous=pos(start,side)
    for(let i=start+3;i<=end;i+=3){
      const q=pos(i,side+dir*2*sin(i*.22+dir))
      pen(p,0x6c193e).line(...previous,...q,locked?3:2)
      pen(p,red).line(...previous,...q,2)
      pen(p,petal).line(...previous,...q)
      if((floor(i/3)+dir)%5===0){
        const v=pos(i+4,side+dir*6)
        pen(p,red).line(...q,...v,3)
        pen(p,petal).line(...q,...v)
        if(locked){
          pen(p,crimson).oval(...q,3,2)
          pen(p,petal).oval(...q,2,1)
          pen(p,ivory).rect(q[0]+1,q[1]-1,1,2)
        }
      }
      previous=q
    }
    for(let j=0;j<8;j++){
      const dist=start+((time*3+j*19)%max(1,(end-start)))
      const u=pos(dist,dir*(4+5*sin(j*7.4+time*.12)))
      if(locked)pen(p,j%2?petal:rose).line(...u,...pos(dist-3,dir*(4+5*sin(j*7.4+time*.12))),2)
    }
  }
  if(locked&&m.state==='tell'){
    const u=pos(end,0)
    halo(p,...u,z.r-1,crimson,a.angle-PI/2,PI,3)
    halo(p,...u,z.r-1,petal,a.angle-PI/2,PI,1)
  }
}
function thorns(p,z,t,X,Y){
  const x=z.x-X,y=z.y-Y
  const r=z.r
  const f=min(1,t*1.4)
  for(let i=0;i<10;i++){
    const a=i*TAU/10
    const q=point(x,y,a,r),side=point(x,y,a+.15,r*f*.81),side2=point(x,y,a-.15,r*f*.81)
    pen(p,0x711b39).poly([q,side,point(x,y,a,r*.37),side2])
    pen(p,t>.8?ivory:rose).line(...q,...side)
    pen(p,t>.8?pink:crimson).line(...side,...point(x,y,a,r*.42))
  }
  halo(p,x,y,r,navy,0,TAU,3)
  halo(p,x,y,r,rose)
  halo(p,x,y,max(2,r*(1-t)),t>.8?ivory:pink,0,TAU)
  if(t>.36)diamond(p,x,y,3,t>.8?ivory:crimson)
}

// A pale thread joins the two halves of a working trap. Armed ground has
// a dark core and violet teeth. It keeps burning after the first strike;
// only its outline contracts during the wind-up.
const grape=0x4c194f,dusk=0x231630,thorn=0xcc578e,orchid=0xfb9fce
function seals(p,c,X,Y){
  const t=c.clock,m=c.foes[0],a=m.move
  if(!m.hp)return
  for(const mark of c.court.marks||[]){
    const hit=a?.mark===mark&&(m.state==='tell'||m.state==='rush')
    const x=round(mark.x-X),y=round(mark.y-Y)
    const ink=mark.kind==='pearl'?0x6599c9:mark.kind==='shadow'?0xbb5372:0xd08e46
    const gold=mark.kind==='pearl'?0x99d2fb:mark.kind==='shadow'?0xe9978c:0xfddb79
    const live=hit?mint:gold
    const k=hit?1+sin(t*.31)*.13:1
    if(mark.spent){
      halo(p,x,y,10,0x3a2636,0,TAU,2,.48)
      for(let j=0;j<5;j++){
        const q=j*TAU/5+x
        const u=point(x,y,q,3),v=point(x,y,q+.16,13)
        pen(p,0x372237).line(...u,...v,2)
        pen(p,ink).dot(...v)
      }
      continue
    }
    pen(p,dusk).oval(x,y,13,7)
    halo(p,x,y,12,ink,0,TAU,2,.51)
    halo(p,x,y,11,live,.05,PI*.97,1,.51)
    if(hit){
      halo(p,x,y,16*k,0x32bbab,t*.096,PI*1.78,2,.51)
      halo(p,x,y,16*k,mint,t*.096,PI*1.78,1,.51)
      for(let j=0;j<5;j++){
        const n=(t+j*17)%30
        const u=x+sin(t*.08+j)*10
        pen(p,mint).line(u,y-6-n,u,y-10-n)
      }
    }
    if(mark.kind==='brass'){
      // A slot in the clock takes a fall from a matching fist.
      const b=y-4
      for(const d of [-1,1]){
        pen(p,hit?0x4ae1c3:ink).line(x,b-4,x+7*d,b+2,3)
        pen(p,live).line(x,b-6,x+7*d,b,1)
      }
      diamond(p,x,b+2,4,ink);diamond(p,x,b+2,2,live)
      if(hit)spark(p,x,y-10,3)
    }else if(mark.kind==='pearl'){
      const v=y-4+round(1.4*sin(t*.051+x))
      pen(p,0x251840).oval(x,v,7,7)
      pen(p,0x536fbd).oval(x,v,6,6)
      pen(p,live).oval(x-1,v-1,5,5)
      pen(p,ivory).oval(x-3,v-3,2,2)
      for(const d of [-1,1]){
        pen(p,ink).line(x+d*3,y,x+d*9,y-6,2)
        pen(p,live).line(x+d*9,y-7,x+d*10,y-12)
      }
    }else{
      const v=y-3
      pen(p,live).oval(x,v,9,5)
      pen(p,dusk).oval(x,v,6,5)
      pen(p,live).rect(x-1,v-3,2,6)
      if(hit)spark(p,x,v,3)
      for(let j=-1;j<=1;j++)pen(p,ink).line(x+j*4,v-5,x+j*6,v-9+abs(j)*2)
    }
  }
}
function embers(p,z,x,y,t){
  const fire=t>=z.arm,age=t-z.born
  const remaining=z.until-t
  const ignite=fire?1:(t-z.born)/(z.arm-z.born)
  const unit=fire?min(1,remaining*.11):.32+.39*ignite
  const teeth=z.kind==='briar'?0xff84af:z.kind==='brass'?0xffb58a:z.kind==='pearl'?0xe190fa:0xfd7cac
  const color=fire?teeth:ignite>.7?orchid:0x9c6088
  const blink=fire&&age%15<3
  function edge(d,v,w,dir,lean){
    const len=round((w+sin(t*.24+d*.3)*2)*unit)
    pen(p,dusk).line(d,v,d+dir*3,v-len,3)
    pen(p,fire?0xab286c:grape).line(d,v,d+dir*3,v-len,2)
    pen(p,color).line(d-lean,v-1,d+dir*3,v-len)
    if(fire||ignite>.61)pen(p,blink?ivory:color).rect(d+dir*3-1,v-len-1,2,1)
  }
  if(z.type==='lane'){
    const a=z.angle,len=distance(z,z.end)
    const pos=(j,d)=>point(...point(x,y,a,j),a+PI/2,d)
    for(let j=0;j<len;j+=5){
      const wave=sin(t*.15+j*.3)
      const l=3*wave
      const b=pos(j,l)
      const h=pos(j+4,l)
      pen(p,grape).line(...b,...h,fire?7:3)
      pen(p,fire?thorn:dusk).line(...b,...h)
      if(j%15===0)edge(...b,10,cos(j),1)
      for(let side of [-1,1]){
        const q=pos(j,side*z.r)
        pen(p,dusk).line(...q,...pos(min(len,j+5),side*z.r),2)
        pen(p,color).line(...q,...pos(min(len,j+3),side*z.r))
        if(j%15===5)edge(...q,8,side,.5)
      }
    }
  }else{
    halo(p,x,y,z.r,navy,0,TAU,3)
    halo(p,x,y,z.r,color,0,TAU)
    if(!fire)halo(p,x,y,max(1,z.r*(1-ignite)),color)
    else {
      pen(p,grape).oval(x,y,z.r*.59,z.r*.43)
      halo(p,x,y,z.r*.64,thorn,age*.17,PI*1.44,2)
    }
    const n=fire?11:8
    for(let j=0;j<n;j++){
      const a=j*TAU/n
      const u=point(x,y,a,z.r*(j%2?.83:.48))
      if(fire||j%2===1)edge(...u,5+5*abs(cos(j*2+age*.17)),cos(a),1)
    }
    if(fire)diamond(p,x,y-3,4,blink?ivory:teeth)
  }
}
function flareLane(p,x,y,z,k){
  // A hot spine inside two serrated edges. Leave strips of exposed
  // floor between them to preserve the keeper and target circles.
  const l=distance(z,z.end)
  const a=z.angle,r=z.r*(1-k),n=max(2,ceil(l/6))
  const pos=(u,d)=>point(...point(x,y,a,u),a+PI/2,d)
  for(let j=0;j<n;j++){
    const d=j*l/n,e=(j+1)*l/n
    const curve=min(1,min(1+j,n-j)/4)
    const f=r*curve
    const c=sin(j*2.4+3*k)*f*.33
    const v=pos(d,c),u=pos(e,0)
    pen(p,0x861953).line(...v,...u,max(1,round(1.2*f)))
    pen(p,k<.16?0xffc092:0xec4475).line(...v,...u,max(1,round(.76*f)))
    pen(p,k<.51?ivory:pink).line(...v,...u,max(1,round(.38*f)))
    for(let g of [-1,1]){
      if(k>.56&&j%2===0)continue
      const q=pos(d,f*g)
      pen(p,g>0?rose:amber).line(...q,...pos(e+3,f*g+c),2)
      if(j%6===0)spark(p,...q,1.85)
    }
  }
}

// All geometry uses the same projected offsets as the live hit tests.
// A short streak of light runs from the offending palm or pearl to its
// echo in the floor. The warrior can read this with all gauges hidden.
export function affinity(p,objects,c,X,Y,lamp){
  if(!c.court)return
  const actor=objects.find(o=>o.foe?.boss)
  if(!actor)return
  const m=actor.foe,a=m.move,mark=a?.mark
  if(m.state!=='tell'||!mark||mark.spent||!actor.p.sockets)return
  const [u,v]=actor.p.sockets.source||actor.p.sockets.focus
  const x=m.x-X+u,y=m.y-Y+v-(m.lift||0)
  const dx=mark.x-X-x,dy=mark.y-Y-y-6
  const curve=t=>[x+t*dx+sin(PI*t)*8,y+t*dy-sin(PI*t)*12]
  for(let i=0;i<21;i++){
    const z=(i/21+c.clock*.026)%1
    const q=curve(z)
    if(i%7===0)spark(p,...q,1.6,ivory)
    else {
      pen(p,0x204253).line(...q,...curve(z+.013),2)
      pen(p,i%2?mint:0x56d6cb).line(...q,...curve(z+.013))
    }
  }
  lamp(mark.x,mark.y-9,37,-.83)
}

export function groundSignals(p,c,X,Y){
  if(c.court){
    seals(p,c,X,Y)
    for(const z of c.hazards)if(!z.hit)embers(p,z,z.x-X,z.y-Y,c.clock)
  }
  for(const m of c.foes){
    if(m.kind==='hart'&&m.move?.id==='charge'&&(m.state==='tell'||m.state==='rush')){
      briarLane(p,m,X,Y,c.clock,c.court.posts)
      continue
    }
    if(m.state!=='tell'||!m.move)continue
    if(m.move.id==='briars'){
      for(const z of m.move.zones)thorns(p,z,m.time/m.move.tell,X,Y)
      continue
    }
    for(const z of m.move.zones)warning(p,z,m.time/m.move.tell,X,Y,c.clock)
  }
  for(const w of c.waves){
    halo(p,w.x-X,w.y-Y,w.r,navy,0,TAU,5)
    halo(p,w.x-X,w.y-Y,w.r,rose,0,TAU,3)
    halo(p,w.x-X,w.y-Y,w.r+1,ivory)
    for(let j=0;j<12;j++)halo(p,w.x-X,w.y-Y,w.r-6,pink,j*PI/6+w.age*.013,.22)
  }
  for(const f of c.effects){
    if(f.kind!=='blast')continue
    const t=(c.clock-f.born)/f.duration,z=f.zone
    const x=f.x-X,y=f.y-Y
    if(z.type==='lane'){
      flareLane(p,x,y,z,t)
    }else{
      const start=z.type==='arc'?z.angle-z.span*.5:0,span=z.span||TAU
      halo(p,x,y,z.r*(.7+.33*t),t<.23?ivory:rose,start,span,Math.max(1,round(6*(1-t))))
      for(let i=0;i<13;i++){
        const a=start+span*i/13
        const u=point(x,y,a,z.r*(.55+.45*t))
        const v=point(x,y,a,z.r*(.7+.3*t),-(1-t)*(i%3?7:16))
        pen(p,crimson).line(...u,...v,3)
        pen(p,i%3?pink:ivory).line(...u,...v,1)
      }
    }
  }
}
export function actorsOnRoad(objects,sim,X,Y,lamp){
  const c=sim.hunt
  for(const m of c.foes){
    if(m.dead>(m.boss?77:21)||m.x-X< -130||m.x-X>610||m.y-Y< -70||m.y-Y>420)continue
    const freed=m.boss&&m.dead>12
    const actor=freed?{...m,phase:1,redeemed:true,release:m.dead-12,state:'sleep',dx:.79,dy:.56,hurt:0,dead:0}:m
    const sprite=beast(actor,c.clock)
    const p=m.lift?{...sprite,ay:sprite.ay+m.lift}:sprite
    const hit=m.hurt>=4&&m.hp>0
    objects.push({id:'foe:'+m.id,type:'foe',x:m.x,y:m.y,p,foe:m,flash:hit,release:freed?m.dead-12:0,
      lift:m.lift,shadowSize:m.kind==='moth'?7:m.r})
    if(sprite.sockets&&m.boss&&m.state==='tell'){
      const [u,v]=sprite.sockets.focus
      const late=m.time>=m.move.tell-9
      lamp(m.x+u,m.y+v-(m.lift||0),late?53:27,late?.76:.36)
    }
    if(m.state==='tell'&&m.time>m.move.tell-11)lamp(m.x,m.y-14,33,.7)
    if(hit)lamp(m.x,m.y-14,36,.72)
  }
  for(const f of c.effects){
    if(f.kind!=='echo')continue
    const actor={tick:f.born,moving:false,dx:cos(f.angle)*(f.withdraw?-1:1),dy:sin(f.angle)*PITCH*(f.withdraw?-1:1),hunt:{action:{kind:'dash',t:5}}}
    objects.push({id:'ghost:'+f.sequence,type:'ghost',x:f.x,y:f.y,p:traveller(actor),faint:c.clock-f.born})
  }
  if(c.action?.kind==='mirror')lamp(sim.x,sim.y-12,45,-1.15)
  if(c.action?.kind==='cut'&&c.action.t<10){
    const at=offset(sim,c.action.angle,21)
    lamp(at.x,at.y-17,43,.68)
  }
}

// The palm writes one stroke through the air. A heavy cut rises from one
// ankle to the opposite shoulder. Sparks detach along the tangent. Angle and
// reach come straight from the hit record, including left-facing counters.
function slash(p,x,y,a) {
  const cfg=cuts[a.index]
  const age=a.t-cfg.at-1,sign=a.index===1?-1:1
  const heavy=a.index===2,half=cfg.sweep*PI/360
  const angle=a.angle,root=angle-sign*half
  const reach=cfg.reach
  const warm=a.boosted?0x177da9:0xe85527,edge=a.boosted?cold:amber
  const arcing=sign*(heavy?-8:6)
  const shoulder=y-(heavy?14:19)
  const hand=point(x,shoulder,angle,17)
  if(age<0){
    // Coiled light under the far hand, just before the stroke.
    const lead=point(x,shoulder,root,12,-age)
    for(let j=0;j<3;j++){
      const q=point(...lead,j*2.1+age*.33,4-age*2)
      pen(p,edge).line(...q,...point(...q,j*2.1+age*.33,2))
    }
    spark(p,...lead,1.6,ivory);return
  }
  const length=heavy?13:10
  if(age>=length)return
  const end=[.53,.78,.94,1][min(age,3)]
  const start=max(.002,min(.95,(age-1)/(length-2)))
  const pulse=max(0,1-age/(length*.73))
  const arch=(u)=>root+u*sign*half*2
  const plane=(u,d=0)=>{
    const a=arch(u)
    const r=reach*(.76+.24*sin(min(1,u)*PI)**.74)+d+min(age,5)*.67
    return point(x,shoulder,a,r,arcing*sin(u*PI)+(heavy?.5-u:u-.5)*8)
  }
  const n=ceil(24+reach*end*1.6)
  // Let the line thin to a hair before the flecks break away.
  let prevOuter,prevInner
  for(let j=0;j<=n;j++){
    const f=j/n
    const u=start+(end-start)*f
    const width=(heavy?9.4:6.3)*sin(PI*f)**.62*pulse*(.44+.75*f)
    const outer=plane(u,1),inner=plane(u,1-width)
    if(j&&age<length*.64){
      pen(p,f<.28||age>5?warm:edge).poly([prevInner,inner,outer,prevOuter])
      p.line(...prevOuter,...outer)
      if(width>1.1){
        const d=width*.38
        pen(p,f<.27?edge:ivory).line(...plane(u-(end-start)/n,1-d),...plane(u,1-d),max(1,round(width*.52)))
      }
    }
    prevInner=inner;prevOuter=outer
  }
  for(let j=0;j<(heavy?28:18);j++){
    const v=(j*.38197+.076)%1
    const u=v+age*.029
    if(u>end+.04||u<start*.81||j%3===1&&age>=6)continue
    const t=(j%2?1:-1)*(2+j%4+age*.47)
    const sz=(1-age/length)*.04*(1+j%3)
    const head=plane(u,t)
    pen(p,j%4?edge:ivory).line(...head,...plane(u+sz*.37,t+1))
    if(j%6===0&&age<6)spark(p,...head,1.5,ivory)
  }
  if(age<4){
    spark(p,...plane(end-.015),heavy?3:2)
    spark(p,...hand,age===0?3:2,ivory)
    if(age<2)pen(p,edge).line(...hand,...point(x,shoulder,angle,22))
  }
}
function ward(p,x,y,angle,age,catching) {
  // A thin lens turns with the hand. Only the outside rim and the
  // advancing reflection are solid. The enemy is visible through both.
  const f=catching?min(1,age/7):min(1,age/4)
  const d=(catching?15+f*9:13+f*6)
  const cx=x+cos(angle)*d,cy=y-17+sin(angle)*d*PITCH
  const tx=-sin(angle),ty=cos(angle)*PITCH
  const h=catching?22+f*9:9+7*f,w=h*.9
  const z=cos(angle)>.1?-1:1
  const rim=(a,r=1)=>{
    const along=cos(a)*w*r,up=sin(a)*h*r
    return [cx+tx*along+cos(angle)*up*.26,cy+ty*along*.64-up*(.57+.43*abs(cos(angle)))]
  }
  const color=catching?ivory:mint
  const count=62
  for(let j=0;j<count;j++){
    if(catching&&j%6<f*5)continue
    const a=j*TAU/count,u=rim(a),v=rim((j+1)*TAU/count)
    pen(p,0x144665).line(...u,...v,3)
    pen(p,j%17<8?color:cold).line(...u,...v,j%9<5?2:1)
    if((age+j)%13<6)pen(p,0x7efbff).line(...rim(a,.78),...rim((j+1)*TAU/count,.78))
    if(j%16===0)spark(p,...u,1+(j%3===0?1:0))
  }
  for(let j=0;j<4;j++){
    const a=j*PI/2+z*age*.14
    pen(p,cold).line(...rim(a,1.11),...rim(a,1.31))
    if(catching)spark(p,...rim(a,1.31),2)
  }
  if(!catching)halo(p,x,y-3,14,cold,age*.18,4.8,1,.4)
  spark(p,cx,cy,catching?4:2,ivory)
}
function missile(p,b,X,Y,t){
  const x=b.x-X,y=b.y-Y-10
  const ally=b.friend,r=b.r
  if(b.kind==='bird'||b.kind==='feather'){
    const a=b.angle
    const flap=[-3,2,6,3,-2,-5][floor(t/3)%6]
    const pt=(f,s)=>[x+cos(a)*f-sin(a)*s,y+(sin(a)*f+cos(a)*s)*PITCH]
    for(const d of [-1,1]){
      for(let i=0;i<5;i++){
        const start=pt(4-i,d*.4*i),end=pt(-r*.7+flap-i*2,d*(r+8-i*2))
        pen(p,i%2?amber:fire).line(...start,...end,4)
        pen(p,ivory).line(...start,...end,2)
      }
    }
    pen(p,amber).line(...pt(-r*2,0),...pt(r,0),5)
    pen(p,ivory).line(...pt(-r,0),...pt(r,0),3)
    spark(p,x,y,6)
  }else {
    const behind=point(x,y,b.angle,-11)
    pen(p,navy).line(...behind,x,y,6)
    pen(p,ally?cold:rose).line(...behind,x,y,3)
    diamond(p,x,y,r+3,navy)
    diamond(p,x,y,r+2,ally?cold:rose)
    diamond(p,x,y,r,ivory)
    diamond(p,x,y,2,ally?amber:crimson)
  }
}
function bits(p,f,time,X,Y) {
  const t=(time-f.born)/f.duration
  const x=f.x-X,y=f.y-Y-10
  const count=f.big?29:f.strong?11:7
  const foe=f.kind==='wound'||f.kind==='shards'
  const r=f.big?58:f.strong?31:20
  for(let i=0;i<count;i++){
    const a=(f.angle||0)+i*2.39996+f.sequence*.85
    const power=r*(.44+.56*abs(sin(35*i+1)))
    const ahead=power*(1-(1-t)**3)+5
    const back=ahead-(1-t)*power*.34
    const dy=(f.kind==='shards'?26:5)*t*t
    if(t>.57&&i%3===1)continue
    const end=point(x,y,a,ahead,dy)
    const start=point(x,y,a,back,dy)
    pen(p,foe?crimson:fire).line(...start,...end,t>.45?1:2)
    pen(p,i%3===0||t<.26?ivory:foe?pink:amber).line(...start,...end,t>.6?1:2)
    if(i%5===0&&t<.48)spark(p,...end,2)
  }
}
function freed(p,s,X,Y,lamp){
  const c=s.hunt
  if(!c.court||c.phase!=='released')return
  const t=c.phaseAge,m=c.foes[0]
  const x=m.x-X,y=m.y-Y
  const q=min(1,max(0,(t-16)/73))
  const dx=s.x-X-x,dy=s.y-Y-y
  const u=x+dx*q,v=y-48+(dy+29)*q-sin(PI*q)*42
  const col=m.kind==='silk'?cold:amber
  for(let i=0;i<33;i++){
    const a=i*2.397+t*.065
    const progress=(t-i*.54)/68
    if(progress<=0||progress>1)continue
    const range=(1-progress)*(24+i%7*6)
    const w=x+dx*progress+cos(a)*range
    const b=y+dy*progress+sin(a)*range*.57-29-sin(PI*progress)*55
    pen(p,i%2?col:ivory).line(w,b,w+3*sin(a),b-2)
    if(i%5===1)spark(p,w,b,1.5)
  }
  if(t>=12){
    const k=t<=88?1:(103-t)/15
    const r=11*k
    halo(p,u,v,r,fire,t*.12,5.6,3,1)
    halo(p,u,v,r,col,t*.12,5.6,2,1)
    for(let i=0;i<8;i++){
      const a=i*TAU/8+t*.063
      pen(p,i%2?ivory:col).line(...point(u,v,a,r+3),...point(u,v,a,r+7))
    }
    spark(p,u,v,5,ivory);lamp(u+X,v+Y,53,1.33)
    if(t>84)halo(p,u,v+12,32*(1-k),ivory,0,TAU,2,.4)
  }
}

export function foreground(p,s,X,Y,lamp){
  const c=s.hunt,t=c.clock,a=c.action
  const x=round(s.x)-X,y=round(s.y)-Y
  if(c.court&&c.phase==='duel'){
    const col=c.empowered?mint:c.immune&&c.clock-c.lastHurt<47?pink:0xffd987
    for(let i=0;i<2;i++)halo(p,x,y+1,9,col,.12+i*PI,1.57,1,.33)
  }
  freed(p,s,X,Y,lamp)
  for(const m of c.foes){
    const u=round(m.x)-X,v=round(m.y)-Y
    if(u<-100||v<-40||u>p.w+100||v>p.h+110||m.dead)continue
    const top=v-(m.boss?m.r*2.7:m.kind==='moth'?46:m.kind==='cairn'?39:28)
    if(m.stagger>0){
      for(let i=0;i<3;i++)spark(p,u+cos(i*2.1+t*.14)*8,top-2+sin(i*2.1+t*.14)*2,1,amber)
    }else if(m.state==='tell'&&!m.boss){
      const on=m.time>=m.move.tell-10
      const phase=m.time/m.move.tell
      const z=top-3-(on?3:0)
      const sz=3+round(phase*2)
      diamond(p,u,z,sz+2,navy)
      diamond(p,u,z,sz,on?ivory:rose)
      if(on){
        spark(p,u,z,4)
        pen(p,pink).line(u-15,z,u-8,z)
        p.line(u+8,z,u+15,z)
      }else diamond(p,u,z,2,crimson)
    }
    if(!m.boss&&m.hp<m.max&&m.alert){
      const w=m.kind==='cairn'?23:17
      pen(p,navy).rect(u-(w>>1)-1,v+4,w+2,4)
      pen(p,rose).rect(u-(w>>1),v+5,Math.ceil(m.hp*w/m.max),2)
    }
  }
  for(const d of c.drops){
    const u=round(d.x)-X,v=round(d.y)-Y-5-abs(sin(d.t*.17))*6
    diamond(p,u,v,4,fire);diamond(p,u,v,2,ivory)
    lamp(d.x,d.y-5,22,.88)
  }
  if(a?.kind==='cut')slash(p,x,y,a)
  if((a?.kind==='mirror'&&a.t<=mirrorTime(c.run))||a?.kind==='answer')ward(p,x,y,a.angle,a.t,a.kind==='answer')
  if(a?.kind==='mend'||a?.kind==='flare'){
    const cast=a.kind==='flare'
    if(!cast||a.t<8){
      for(let i=0;i<7;i++){
        const v=i*TAU/7+a.t*.17,r=max(4,24*(1-a.t/a.length))
        diamond(p,x+cos(v)*r,y-14+sin(v)*r,2,cast?ivory:mint)
      }
      lamp(s.x,s.y-13,56,cast?1.08:-.97)
    }
  }
  for(const b of c.bolts){
    missile(p,b,X,Y,t)
    lamp(b.x,b.y-7,b.friend?44:18,b.friend?1.32:.61)
  }
  for(const f of c.effects){
    const dt=t-f.born, k=dt/f.duration
    const u=f.x-X,v=f.y-Y
    if(f.kind==='echo'){
      // The warm seam of the mantle trails the step. Keep the heels clear.
      const end=point(u,v-14,f.angle,9)
      for(const d of [-1,1]){
        const root=point(...end,f.angle+PI/2,6*d,-1)
        const tip=point(...root,f.angle,-15*(1-k),-2*d)
        if(k<.62)pen(p,k<.3?ivory:d>0?amber:0xff8961).line(...tip,...root)
        else pen(p,d<0?0xff9988:amber).dot(...tip)
      }
    }else if(f.kind==='flower'){
      for(let i=0;i<45;i++){
        const a=i*2.4,delta=(1-(1-k)**2)*(23+i%8*6)
        const x=u+cos(a)*delta,y=v-4-(sin(a)+1)*delta+38*k*k
        if(k>.7&&i%2)continue
        const shape=i%3
        pen(p,shape?0xff5695:amber).oval(x,y,2,1)
        pen(p,i%2?ivory:0xffdbd4).line(x-1,y-1,x+1,y)
      }
      lamp(f.x,f.y-18,58,1.1*(1-k))
    }else if(f.kind==='glance'){
      const end=point(u,v-21,f.angle+PI,16)
      spark(p,...end,4*(1-k),amber)
      for(let j=0;j<4;j++){
        const q=point(...end,f.angle+PI+(j-1.5)*.55,5+k*14)
        pen(p,ivory).line(...q,...point(...q,f.angle,4))
      }
    }else if(f.kind==='contact'||f.kind==='shards'||f.kind==='wound'||f.kind==='fall'||f.kind==='break'){
      bits(p,f,t,X,Y)
      if(k<.23)spark(p,u,v-13,5,f.kind==='wound'?rose:ivory)
    }else if(['mirror','burst','surge','evade'].includes(f.kind)){
      const radius=(f.r||30)*(1-(1-k)**2)
      for(let i=0;i<6;i++){
        const a=TAU*i/6+k*.3
        halo(p,u,v-3,radius,i%2?ivory:f.kind==='evade'||f.kind==='mirror'?cold:amber,a,(1-k)*.9,round(3-2*k))
      }
    }else if(f.kind==='boon'||f.kind==='gain'){
      for(let i=0;i<8;i++){
        const a=i*2.4+k*2
        spark(p,u+cos(a)*(12+4*k),v-27*k+sin(a)*8,1,f.kind==='boon'?mint:ivory)
      }
    }else if(f.kind==='dust'||f.kind==='wind'||f.kind==='spark'){
      for(let i=0;i<5;i++){
        const a=i*2.4
        const head=point(u,v,a,9*k,-7*k)
        pen(p,i%2?0xceb376:0xeaddab).rect(...head,4-3*k,2-k)
      }
    }
  }
}

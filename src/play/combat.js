import {initHazards,plantHazards,stepHazards} from './hazards.js'
import { distance, angleOf, direction, face, offset, turn, visible, segmentDistance, clamp, PITCH, go, slide, TAU } from './space.js'
import { has, maxHealth, capacity, mendCost, mendTime, stepTime, mirrorTime, offerings, reserve, gifts } from './gifts.js'
import { actors, beastAt, courtFor, gateAt, population, shrines } from './valley.js'
import { nextMove, startTell, aimTell } from './patterns.js'

export const cuts=[
  {at:2,active:5,release:12,length:17,damage:2,reach:36,sweep:128,drive:10},
  {at:3,active:5,release:13,length:18,damage:3,reach:39,sweep:148,drive:10},
  {at:5,active:7,release:21,length:26,damage:5,reach:48,sweep:225,drive:13}
]
const PI=Math.PI
const spot = p=>({x:p.x,y:p.y})
const alive = m=>m.hp>0
const tone = (c,kind,where,info={})=>{
  c.events.push({kind,...spot(where),...info})
}
function fx(c,kind,where,duration,info={}){
  const effect={kind,...spot(where),born:c.clock,duration,sequence:c.sequence++,...info}
  c.effects.push(effect)
  if(c.effects.length>110)c.effects.shift()
  return effect
}
function impact(c,pause,shake){
  c.freeze=Math.max(pause,c.freeze)
  c.shake=Math.max(c.shake,shake)
}
function flash(c,text,duration=120){
  c.alert=text;c.alertUntil=c.clock+duration
}
function motion(kind,length,angle,other={}){
  return {kind,t:0,length,angle,...other}
}
function restore(c,n){
  c.hp=Math.min(maxHealth(c.run),c.hp+n)
}
function shine(c,n){
  c.light=Math.min(capacity(c.run),c.light+n)
}

export function newHunt(world, mode='wild', cycle=0){
  const run={
    seed:world.seed,mode,cycle,level:(mode==='story'?.74:1)*(1+Math.min(.78,.13*cycle)),
    returned:[],revealed:new Set(Object.keys(world.places).filter(k=>!k.startsWith('watch'))),
    roots:0,mends:0,cleared:new Set(),victories:[],gifts:[],found:new Set(),attuned:new Set(),packs:0,
    kills:0,hits:0,parries:0,evades:0,casts:0,damage:0,falls:0,chains:0,ticks:0,
  }
  const h={
    run,clock:0,phase:'road',phaseAge:0,latched:{},events:[],effects:[],bolts:[],waves:[],drops:[],hazards:[],
    foes:population(world,run),court:null,stash:null,mode,
    hp:maxHealth(run),light:2,dew:true,action:null, combo:0, comboEnd:0,
    mirror:0,dash:0,immune:0,flinch:0,empowered:0,freeze:0,shake:0,
    lastHurt:-300,slow:0,sequence:1,threat:0,combat:false,
    quiet:false,entered:false,gifts:[],checkpoint:'forest',target:'grove',unlock:null,
    alert:'',alertUntil:0,firstMove:false,tip:'',fresh:0,
  }
  return h
}
export const inBattle=c=>c.phase==='duel'||c.phase==='road'
export const held=c=>c.phase==='choice'||c.phase==='down'||c.phase==='ending'
export function resetMotion(c){
  c.action=null;c.combo=0;c.comboEnd=0
  c.latched={};c.flinch=0;c.freeze=0;c.shake=0;c.immune=0;c.slow=0
  c.empowered=0;c.dash=0;c.mirror=0;c.threat=0;c.combat=false
  c.hazards=[];c.bolts=[];c.waves=[];c.effects=[];c.events=[];c.drops=[]
  c.alert='';c.alertUntil=0;c.tip=''
}
function shift(c,phase){
  c.phase=phase;c.phaseAge=0
}
function returnRoad(c,s) {
  if(c.stash){
    Object.assign(s,{...c.stash.position,moving:false,dx:0,dy:1})
    c.foes=c.stash.foes
    c.stash=null
  }
  c.court=null;c.dew=true
  shift(c,'road')
  resetMotion(c)
}
function quietFoes(c) {
  for(const m of c.foes){
    if(!alive(m))continue
    if(m.boss)continue
    Object.assign(m,{x:m.originX,y:m.originY,hp:m.max,poise:actors[m.kind].break,
      alert:false,back:false,state:'sleep',time:0,wait:16,stagger:0,hurt:0,walk:false,vx:0,vy:0,move:null})
  }
}
export function onRelocate(s){
  const c=s.hunt
  if(!c)return
  if(c.stash)returnRoad(c,s)
  shift(c,'road');resetMotion(c)
  quietFoes(c)
  c.entered=false;c.line=null
  c.immune=42
}
export function setQuiet(s,on) {
  const c=s.hunt
  if(c.court||held(c))return false
  c.quiet=!!on
  onRelocate(s)
  return true
}
export function destination(c){
  return shrines.find(k=>!c.run.victories.includes(k.key))?.key||''
}
export function canWake(c,g){
  return g && !c.run.victories.includes(g.key)&&
    (g.key!=='citadel'||c.run.victories.length>=3||c.rehearsal===g.key)
}
export function awaken(world,s,key){
  const c=s.hunt
  if(s.ford.ledge||s.ford.crossing||c.phase!=='road'||c.quiet)return false
  const shrine=gateAt(world,s)
  if(!shrine|| (key&&key!==shrine.key)|| !canWake(c,shrine))return false
  const court=courtFor(world,shrine.key)
  quietFoes(c)
  c.stash={foes:c.foes,position:spot(s)}
  c.court=court
  c.checkpoint=court.key
  c.run.found.add(court.key)
  startDuel(s)
  return true
}
function startDuel(s) {
  const c=s.hunt, floor=c.court
  resetMotion(c)
  Object.assign(s,{x:floor.x,y:floor.y+65,dx:0,dy:-1,moving:false,stride:0,beacon:null})
  const home={id:floor.key,x:floor.x,y:floor.y-33,boss:true}
  const scale=c.run.level*(floor.key==='citadel'?1:1+c.run.victories.length*.13)
  c.foes=[beastAt({...home,kind:floor.species,seed:floor.seed},home,0,scale)]
  for(const bud of floor.posts){bud.cracked=false;bud.born=-500}
  const m=c.foes[0]
  m.cause=floor.cause;m.notch=floor.notch
  if(m.kind==='hart'){
    face(m,Math.PI*.31)
    m.wait=29
  }
  m.opened=false
  c.hp=maxHealth(c.run)
  c.dew=true
  c.light=Math.max(reserve(c.run),c.light)
  shift(c,'awaken')
  initHazards(c)
  tone(c,'wake',s,{name:floor.species})
}
export function retreat(s){
  const c=s.hunt
  if(!c.court||c.phase==='choice'||c.phase==='released'||c.phase==='ending')return false
  c.hp=Math.max(c.hp,2);c.entered=false
  returnRoad(c,s)
  return true
}
export function revive(world,s){
  const c=s.hunt
  if(c.phase!=='down'||c.mode==='eclipse')return false
  c.hp=maxHealth(c.run);c.light=2
  if(c.court)startDuel(s)
  else {
    s.jump(c.checkpoint)
    c.immune=90
    tone(c,'recover',s)
  }
  return true
}
function grant(c,key){
  const region=gifts[key].return
  if(region){
    c.run.returned.push(region)
    const home=c.stash||c
    home.foes=home.foes.filter(m=>m.home.region!==region)
  }else if(!has(c.run,key))c.run.gifts.push(key)
  restore(c,2)
  if(key==='bark')restore(c,10)
  shine(c,1)
}
function offer(c,reason){
  c.gifts=offerings(c.run,reason)
  c.unlock=reason
  shift(c,'choice')
}
export function choose(s,key) {
  const c=s.hunt
  if(c.phase!=='choice'||!c.gifts.includes(key))return false
  grant(c,key); c.gifts=[]
  if(c.court)returnRoad(c,s)
  else shift(c,'road')
  if(!c.target||c.target.startsWith('watch')||c.run.victories.includes(c.target)||c.run.found.has(c.target))c.target=destination(c)
  c.line=null
  c.immune=92
  c.entered=false
  fx(c,'boon',s,60)
  tone(c,'gift',s,{gift:key})
  return true
}
export function continueAfterWin(s){
  if(s.hunt.phase!=='ending')return
  returnRoad(s.hunt,s)
  s.hunt.target=''
  restore(s.hunt,10)
  s.hunt.entered=false
}
export function readWatch(s,id){
  const c=s.hunt
  if(c.phase!=='road'||c.run.attuned.has(id)||!id.startsWith('watch:')||c.quiet)return
  c.run.attuned.add(id)
  c.checkpoint=id.replace(':','')
  c.run.found.add(c.checkpoint)
  c.run.revealed.add(c.checkpoint)
  offer(c,id)
}
export function bossOf(c){return c.court?c.foes[0]:null}

// No implicit pointer direction for keyboard players. A direction steers
// a cut toward a reachable threat. Explicit aim always wins.
function aim(world,s,input,dx,dy){
  if(Number.isFinite(input.aim))return input.aim
  const h=s.hunt
  const walking=!!(dx||dy)
  const facing=walking?Math.atan2(dy,dx):angleOf(s)
  const within=input.flare?234:96
  let best=null,score=Infinity
  for(const m of h.foes){
    if(!alive(m))continue
    const d=distance(s,m)-m.r
    if(d>within)continue
    const a=direction(s,m),arc=Math.abs(turn(facing,a))
    if(walking&&arc>1.91&&d>24)continue
    const priority=d+arc*(walking?19:7)
    if(priority<score&&visible(s,m,world,m.r*.3)) {score=priority;best=a}
  }
  return best??facing
}
function fall(c,s){
  shift(c,'dying');c.action=null;c.run.falls++
  c.hazards=[];c.bolts=[];c.waves=[]
  c.immune=130;s.moving=false
  tone(c,'fall',s);fx(c,'fall',s,64);impact(c,6,6)
}
function hurtFoe(c,m,amount,ang,force,source) {
  if(!alive(m)||m.state==='change'||(m.lift>9&&source==='cut'))return false
  const exposed=m.stagger>0
  const warded=m.boss&&!exposed&&(m.state==='rush'||m.state==='tell'||m.state==='bound')
  if(warded&&m.move?.id==='charge'&&source==='cut'){
    // The mask sheds a single dull spark per cut. Its hard surface
    // holds no light. A mirror or a collision opens a real target.
    fx(c,'glance',m,14,{angle:ang})
    tone(c,'deflect',m);return 'glance'
  }
  const damage=warded&&source==='cut'?1:warded&&source==='flare'?Math.ceil(amount*.34):amount+(exposed?m.boss?2:1:0)
  m.hp=Math.max(0,m.hp-damage)
  m.hurt=5
  m.alert=true
  if(!exposed&&!warded)m.poise-=m.boss&&source==='flare'?Math.min(5,force):force
  const knock=m.boss?0.16:m.kind==='cairn'?.45:1
  const v=(source==='flare'?3.1:force>4?3.6:1.72)*knock
  if(m.state!=='rush'&&!m.boss){m.vx=Math.cos(ang)*v;m.vy=Math.sin(ang)*v*PITCH}
  c.run.hits++
  fx(c,'contact',m,15,{angle:ang,strong:force>=4})
  tone(c,'impact',m,{heavy:force>=4})
  if(m.hp===0){
    m.dead=1;m.state='fall';m.time=0;m.walk=false;m.move=null
    c.run.kills++
    tone(c,'shatter',m,{boss:m.boss})
    fx(c,'shards',m,36,{big:m.boss,angle:ang})
    if(m.boss){
      c.run.victories.push(c.court.key)
      c.hazards=[];c.bolts=[];c.waves=[]
      c.action=null;c.immune=200;c.combat=false;c.threat=0
      shift(c,'released')
      impact(c,8,5)
    }else{
      c.run.cleared.add(m.id)
      c.drops.push({...spot(m),t:0,seed:m.seed})
      if(!c.foes.some(q=>q.home===m.home&&alive(q)))c.run.packs++
      impact(c,4,2)
    }
    return true
  }
  if(m.boss&&m.phase===1&&m.hp<=m.max*.51){
    m.lift=0;m.phase=2;m.state='change';m.time=0;m.move=null;m.plan=0;m.stagger=0
    m.poise=actors[m.kind].break
    c.hazards=[];c.bolts=[];c.waves=[]
    tone(c,'shift',m)
    fx(c,'surge',m,50,{r:90});impact(c,4,2)
    return true
  }
  if(m.poise<=0 && !exposed) {
    m.lift=0;m.stagger=m.boss?43:m.kind==='cairn'?36:25
    m.poise=actors[m.kind].break
    m.state='stunned';m.time=0;m.move=null
    fx(c,'break',m,30);tone(c,'break',m)
  }else if(!exposed&&m.state==='sleep'){
    m.state='ready';m.time=0;m.wait=11
  }
  return true
}

function launch(c,from,ang,speed,spec){
  c.bolts.push({...spot(from),angle:ang,speed,prev:spot(from),age:0,id:c.sequence++,...spec})
}
function riposte(c,s,from,bolt) {
  const stake=c.action?.stake||0
  c.run.parries++;c.dew=true
  c.immune=27;c.mirror=9;c.empowered=66
  c.action=motion('answer',10,direction(s,from))
  shine(c,2+stake)
  if(has(c.run,'dew'))restore(c,1)
  const skill=has(c.run,'veil')
  fx(c,'mirror',s,22,{r:41,angle:direction(s,from)})
  tone(c,'parry',s)
  if(bolt){
    bolt.friend=true
    bolt.speed=4.6
    bolt.angle=direction(bolt,from)
    bolt.harm=skill?9:6
    bolt.age=0
    bolt.owner=null
    bolt.kind='reflection'
    bolt.life=72
  }else if(alive(from)){
    const clash=from.move?.id==='charge'
    hurtFoe(c,from,(skill?6:4)+(clash?6:0),direction(s,from),from.boss?8:12,'mirror')
    if(alive(from)&&from.state!=='change'){
      const opening=clash?78:from.boss?44:35
      from.move=null;from.time=0;from.stagger=Math.max(opening,from.stagger);from.state='stunned'
      fx(c,'break',from,33,{big:clash})
      from.poise=actors[from.kind].break
    }
  }
  if(has(c.run,'thorn')){
    for(let i=0;i<12;i++)launch(c,s,i*TAU/12,3.35,{life:25,friend:true,kind:'thorn',harm:3,r:4})
  }
  impact(c,5,3)
}
function hitHero(c,s,from,amount,ang,bolt=null,ground=false){
  if(!alive(s.hunt)||c.phase==='released')return false
  const act=c.action
  if(act?.kind==='dash'&&act.t<(act.withdraw?7:11)){
    if(!act.perfect){
      act.perfect=true
      c.run.evades++;c.dew=true
      shine(c,1);c.dash=Math.min(c.dash,19)
      fx(c,'evade',s,20);tone(c,'evade',s)
      if(has(c.run,'echo')){c.slow=38;c.empowered=95}
    }
    return false
  }
  if(c.immune>0)return false
  if(!ground&&act?.kind==='mirror'&&act.t<mirrorTime(c.run)){
    riposte(c,s,from,bolt)
    return true
  }
  c.hp=Math.max(0,c.hp-amount)
  c.run.damage+=amount
  c.combo=0;c.action=null
  c.lastHurt=c.clock
  c.immune=64;c.flinch=11
  c.vx=Math.cos(ang)*3.8;c.vy=Math.sin(ang)*PITCH*3.8
  fx(c,'wound',s,25,{angle:ang})
  tone(c,'wound',s)
  impact(c,4,4)
  if(c.hp===0)fall(c,s)
  return false
}

function initiate(c,s,walk,dx,dy,input){
  // Preserve short taps through a contact pause or the tail of the last action.
  const q=c.latched,a=c.action
  const swinging=a?.kind==='cut', ready=!a||a.t>=a.length
  // A strike commits only its damage frame. Defensive taps always take
  // priority over holding a chain. Attack into a step early for a sliding
  // follow-up or let it finish to keep the full evasion window.
  const answer=a?.kind==='answer'
  const stepping=a?.kind==='dash'
  const guarding=a?.kind==='mirror'
  const recover=ready||swinging||answer&&a.t>=2||a?.kind==='mend'||a?.kind==='flare'&&a.t>=7
  const canCast=ready||swinging&&a.t>=cuts[a.index].at+1||answer&&a.t>=3||stepping&&a.t>=8
  const moving=dx||dy
  const vector=()=>q.dash.vector??(moving?Math.atan2(dy,dx):angleOf(s)+PI)
  const take=key=>{const token=q[key];delete q[key];return token}
  const aimed=key=>aim(walk,s,{aim:q[key]?.aim??input.aim,flare:key==='flare'},dx,dy)
  if(q.mend&&(!c.dew||c.hp===maxHealth(c.run))){
    if(!c.dew)flash(c,'Mirror or dodge through a hit to refill the drop.',135)
    else flash(c,'Your hearts are full.',57)
    take('mend')
  }
  if(q.dash&&c.dash===0&&(recover||guarding&&a.t>=8)){
    const dir=vector(),withdraw=q.dash.vector==null&&!moving
    take('dash');take('mirror')
    c.action=motion('dash',14,dir,{withdraw,touched:new Set()})
    c.dash=stepTime(c.run)
    tone(c,'dash',s)
    fx(c,'wind',s,12,{angle:dir})
  }else if(q.mirror&&!c.mirror&&(recover||stepping&&a.t>=7)){
    // A lens in a court borrows one light until the catch. An empty
    // hand can still mirror, so failing early never removes a defense.
    const stake=Number(!!c.court&&c.mode!=='story'&&c.light>0)
    c.light-=stake
    c.action=motion('mirror',mirrorTime(c.run)+12,aimed('mirror'),{stake})
    take('mirror');take('dash')
    c.mirror=40
    tone(c,'guard',s)
  }else if(q.flare&&canCast&&c.light>=4){
    c.action=motion('flare',18,aimed('flare'));take('flare')
    tone(c,'kindle',s)
  }else if(q.mend&&canCast&&c.dew&&c.light>=mendCost(c.run)&&c.hp<maxHealth(c.run)){
    c.action=motion('mend',mendTime(c.run)+8,angleOf(s));take('mend')
    tone(c,'mend',s)
  }else if((q.strike||input.held)&&(ready||swinging&&a.t>=cuts[a.index].release||
    stepping&&a.t>=(q.strike?6:10)||answer&&a.t>=3||guarding&&a.t>=mirrorTime(c.run)+4)){
    const index=c.clock<=c.comboEnd?c.combo:0
    const angle=aimed('strike')
    take('strike')
    c.combo=(index+1)%3;c.comboEnd=c.clock+38
    const boosted=c.empowered>0
    c.empowered=0
    const slide=stepping&&a.t<11
    c.action=motion('cut',cuts[index].length,angle,{index,touched:new Set(),boosted,slide})
    if(slide)fx(c,'wind',s,12,{angle})
    tone(c,'strike',s,{index,boosted})
  }else if((q.flare&&c.light<4||q.mend&&c.light<mendCost(c.run))&&ready){
    flash(c,'Build light with strikes and mirrors.',65)
    delete q.flare;delete q.mend
  }
}
function fire(c,s,angle,small=false){
  const launchBird=(t,power,r)=>launch(c,offset(s,t,6),t,small?4.1:5.8,{
    friend:true,life:small?32:48,kind:small?'feather':'bird',harm:power,r,
    pierced:new Set()
  })
  if(small)launchBird(angle,3,6)
  else {
    c.light-=4;c.run.casts++
    launchBird(angle,13,13)
    if(has(c.run,'twin'))for(const d of [-1,1])launchBird(angle+d*.25,6,7)
    tone(c,'flare',s)
    fx(c,'mirror',s,14,{r:24,angle})
    impact(c,2,2)
  }
}
function cut(c,s,a,walk){
  const v=cuts[a.index]
  const t=a.t-v.at
  if(t<0||t>=v.active)return
  if(t===0){
    if(a.index===2&&has(c.run,'flame'))fire(c,s,a.angle,true)
    fx(c,'slice',s,10,{index:a.index,angle:a.angle,r:v.reach})
  }
  for(const e of c.foes){
    if(!alive(e)||a.touched.has(e.id))continue
    const range=distance(s,e)
    if(range>e.r+v.reach||range>e.r+6&&Math.abs(turn(a.angle,direction(s,e)))>v.sweep*PI/360+Math.asin(e.r/range))continue
    if(!visible(s,e,walk,e.r*.25))continue
    const harm=(v.damage+(has(c.run,'fang')&&c.light>=3?1:0))*(a.boosted?2:1)
    const result=hurtFoe(c,e,harm,direction(s,e),v.damage,'cut')
    if(!result)continue
    a.touched.add(e.id)
    if(result==='glance')continue
    if(!a.fed&&!(e.boss&&(e.state==='tell'||e.state==='bound'||e.state==='rush'))){
      a.fed=true
      shine(c,1)
      if(a.index===2){
        c.run.chains++
        if(has(c.run,'gold'))shine(c,1)
        if(has(c.run,'well')&&c.run.chains%4===0)restore(c,1)
      }
      impact(c,a.index===2?3:1,a.index===2?3:1)
    }
  }
}
function heroStep(s,c,dx,dy,run,input,walk){
  if(c.flinch){
    c.flinch--
    slide(s,walk,c.vx,c.vy)
    c.vx*=.74;c.vy*=.74
    s.moving=false
    return
  }
  if(c.action?.t>=c.action?.length)c.action=null
  initiate(c,s,walk,dx,dy,input)
  const a=c.action
  let scale=1, forward=0
  if(a){
    face(s,a.withdraw?a.angle+PI:a.angle)
    if(a.kind==='cut'){
      const cfg=cuts[a.index]
      const t=a.t-cfg.at
      const drive=cfg.drive*(a.slide?1.65:1)
      forward=t===-2?drive*.1:t===-1?drive*.23:t===0?drive*.35:t===1?drive*.23:t===2?drive*.09:0
      scale=t<0?.75:t<3?.39:t<7?.78:.98
      // Contact should never push the hero through the target.
      for(const m of c.foes){
        if(!alive(m)||Math.abs(turn(a.angle,direction(s,m)))>.68)continue
        forward=Math.min(forward,Math.max(0,distance(s,m)-m.r-(m.boss?19:9)))
      }
    }else if(a.kind==='dash'){
      forward=[3,6,7,7,6,6,5,4,3,2,1,1,.5,0][a.t]*(a.withdraw?.57:1)
      scale=a.t>9?.52:0
      if(!(a.t%2)&&a.t<=10)fx(c,'echo',s,11,{angle:a.angle,withdraw:a.withdraw})
    }else if(a.kind==='flare'){
      scale=.56
      if(a.t===6)fire(c,s,a.angle)
    }else if(a.kind==='mend'){
      scale=.18
      if(a.t===mendTime(c.run)){
        c.light-=mendCost(c.run)
        c.dew=!c.court||c.mode==='story';c.run.mends++
        restore(c,2);fx(c,'boon',s,40);tone(c,'recover',s)
      }
    }else if(a.kind==='mirror')scale=a.t<mirrorTime(c.run)?.64:.79
    else scale=.7
  }
  if(forward)go(s,walk,a.angle,forward)
  const maxSpeed=(run?2.58:c.combat||c.court?1.75:1.43)*scale/Math.max(1,Math.hypot(dx,dy))
  const moved=slide(s,walk,dx*maxSpeed,dy*PITCH*maxSpeed)
  s.moving=moved>.03
  if(moved){
    s.stride+=moved
    if(!a||a.kind==='cut'&&a.t>=cuts[a.index].at+7)face(s,Math.atan2(dy,dx))
  }
  if(a?.kind==='cut')cut(c,s,a,walk)
  if(a?.kind==='dash'&&has(c.run,'wind')){
    for(const m of c.foes)if(alive(m)&&distance(m,s)<=m.r+10&&!a.touched.has(m.id)){
      a.touched.add(m.id);hurtFoe(c,m,3,a.angle,3,'wind')
    }
  }
}
function canTouch(s,z){
  if(z.type==='lane')return segmentDistance(s,z,z.end)<z.r+4
  if(distance(s,z)>z.r+4)return false
  return z.type!=='arc'||Math.abs(turn(z.angle,direction(z,s)))<=z.span/2+.1
}

function rest(e,wait){
  e.state='ready';e.time=0;e.wait=wait;e.move=null
}
function recover(e){
  e.state='rest';e.time=0
}
function land(c,m,s,walk){
  if(c.court)plantHazards(c,m)
  const a=m.move
  if(a.shape==='lane'){
    m.state='rush';m.time=0;m.hit=false;m.opened=false
    tone(c,'lunge',m)
    return
  }
  if(a.shape==='fan'){
    for(const z of a.zones)launch(c,m,z.angle,a.speed,{kind:'spark',friend:false,r:a.radius,harm:a.harm,owner:m,life:135})
    tone(c,'volley',m)
  }else if(a.shape==='ring'){
    c.waves.push({...spot(m),owner:m,r:a.radius,speed:a.speed,age:0,life:108,hit:false,harm:a.harm})
    fx(c,'burst',m,15,{r:a.radius});tone(c,'quake',m);impact(c,1,2)
  }else{
    for(const z of a.zones){
      fx(c,'blast',z,16,{zone:z})
      if(canTouch(s,z)&&visible(s,z,walk)){
        hitHero(c,s,m,a.harm,direction(m,s))
        if(m.state==='stunned'||m.state==='fall')return
      }
    }
    tone(c,a.shape==='garden'?'sprout':'quake',m)
    impact(c,1,2)
  }
  if(m.move===a)recover(m)
}

function rush(c,m,s,walk){
  const a=m.move,end=a.zones[0].end
  const start=spot(m), left=distance(start,end)
  const moved=go(m,walk,a.angle,Math.min(left,a.speed),false)
  m.stride+=moved
  m.walk=moved>0
  if(!m.hit&&segmentDistance(s,start,m)<a.radius+4){
    m.hit=true
    const hearts=c.hp
    hitHero(c,s,m,a.harm,a.angle)
    // A caught traveller arrests the charge. To carry its momentum
    // through the bud, give it nothing but open ground after it commits.
    if(m.kind==='hart'&&c.hp<hearts){
      recover(m);m.time=26
      go(m,walk,a.angle+PI,9)
      tone(c,'land',m);fx(c,'dust',m,19)
      return
    }
  }
  if(m.state!=='rush')return
  if(m.time%3===0)fx(c,'dust',m,15,{angle:a.angle})
  if(left<=a.speed+.01||moved<.4||m.time>68){
    if(a.id==='charge'&&m.kind==='hart'){
      const bud=c.court.posts.find(b=>!b.cracked&&distance(b,m)<29)
      if(bud){
        bud.cracked=true;bud.born=c.clock;c.run.roots++;c.dew=true
        m.opened=true
        const away=direction(m,c.court)
        go(m,walk,away,23)
        fx(c,'flower',bud,55,{r:52})
        tone(c,'uproot',bud)
        impact(c,7,5)
        hurtFoe(c,m,12,a.angle,15,'root')
        if(alive(m)&&m.state!=='change'){
          m.move=null;m.time=0;m.state='stunned';m.stagger=112;m.poise=actors.hart.break
          face(m,away)
        }
        return
      }
    }
    recover(m);tone(c,'land',m)
    fx(c,'burst',m,12,{r:m.r+5})
  }
}

// Local detour until the target comes into view. Large movements still use
// swept ground checks. Walkers cannot cross water just because the hero can.
function detour(m,s,walk){
  const pending=[{x:m.x,y:m.y}],seen=new Set([0])
  for(let i=0;i<pending.length&&i<180;i++){
    const at=pending[i]
    if(at.first&&visible(at,s,walk))return at.first
    const shortlist=[]
    for(let d=0;d<8;d++){
      const q={x:at.x+Math.round(Math.cos(d*PI/4))*8,y:at.y+Math.round(Math.sin(d*PI/4))*6}
      const index=(q.x-m.x)*500+q.y-m.y
      if(seen.has(index)||!walk(q.x,q.y)||!walk((at.x+q.x)/2,(at.y+q.y)/2))continue
      q.first=at.first||q;seen.add(index);shortlist.push(q)
    }
    pending.push(...shortlist.sort((a,b)=>distance(a,s)-distance(b,s)))
  }
}

function approach(c,m,s,walk){
  const kind=m.kind,range=distance(m,s),next=nextMove(m,s,c)
  const inSight=m.boss||visible(m,s,walk)
  const arc=direction(m,s)
  face(m,arc)
  const live=c.foes.filter(q=>q.id!==m.id&&alive(q)&&(q.state==='tell'||q.state==='rush'))
  const slot=m.boss||live.length<2&&live.every(q=>q.state!=='tell'||q.time>17)
  const reach={pounce:72,spray:143,crush:44,rake:54,charge:235,briars:300,tremor:140,fist:114,
    crushLine:147,shards:185,flight:218,wheel:140,blossoms:320,talon:63,comets:229,torrent:373,skyfall:300,eclipse:190}[next]
  // A charge needs ground to read. Step out before lowering the rack.
  if(kind==='hart'&&next==='charge'){
    if(range<89&&!m.runup){
      let best, cost=Infinity
      for(let i=0;i<16;i++){
        const q=offset(s,arc+PI+i*PI/8,139)
        if(!walk(q.x,q.y)||q.y<112||c.court.edge(q.x,q.y)>.79)continue
        const score=distance(m,q)+.28*distance(c.court,q)
        if(score<cost){cost=score;best=q}
      }
      if(best){
        m.runup=true;m.state='bound';m.time=0;m.leap={from:spot(m),to:best}
        tone(c,'bound',m);return
      }
    }
    if(m.wait>0)return
  }
  if(m.wait<=0&&slot&&(range<reach||kind==='hart'&&next==='charge')&&inSight){
    m.runup=false;startTell(m,c.run,s,c)
    aimTell(m,s,walk)
    tone(c,'tell',m,{name:next,kindName:kind})
    return
  }
  const fly=kind==='silk'||kind==='moth'
  let angle=arc
  let speed=actors[kind].stride*(m.phase===2?1.17:1)
  if(!inSight){
    if(!m.routeAt||m.routeAt<c.clock||m.way&&distance(m,m.way)<2){
      m.routeAt=c.clock+15
      m.way=detour(m,s,walk)
    }
    if(m.way)angle=direction(m,m.way)
  }else{
    m.way=null
    if(fly&&range<reach*.8&&next!=='flight'){
      angle=arc+m.turn*(range<52?2.65:1.62)
      speed*=.84
    }else if(range<Math.max(30,reach*.55)&&m.wait>0){
      angle=arc+m.turn*(range<39?2.04:1.36);speed*=.73
    }else if(!slot&&range<reach*.86){
      angle=arc+m.turn*1.65;speed*=.66
    }
  }
  let moved=go(m,walk,angle,speed)
  if(moved<.15&&inSight){
    m.turn*=-1
    moved=go(m,walk,arc,speed)
  }
  m.stride+=moved;m.walk=moved>.02
}

function enemyStep(c,m,s,walk) {
  if(!alive(m)){m.dead++;return}
  m.walk=false
  const range=distance(s,m)
  if(!m.boss){
    if(!m.alert){
      // A resting animal keeps its patch. The first prowler watches the
      // bridge without dragging you into a fight on the southern path.
      const notice=m.home.first?54:m.kind==='moth'?94:m.kind==='cairn'?73:81
      if(!c.entered||range>notice||!visible(m,s,walk))return
      m.alert=true
      rest(m,m.wait)
      fx(c,'wake',m,26)
      tone(c,'alarm',m)
    }
    if(range>178||distance(m,m.home)>150||m.home.first&&distance(m,m.home)>99)m.back=true
    if(m.back){
      const origin={x:m.originX,y:m.originY}
      const a=direction(m,origin);face(m,a)
      m.move=null
      m.state='return'
      m.time++
      m.walk=true
      m.stride+=go(m,walk,a,1.72)
      if(distance(m,origin)<4||m.time>147){
        Object.assign(m,{x:m.originX,y:m.originY,alert:false,back:false,wait:28,time:0,walk:false,
          state:'sleep',hp:m.max,stagger:0,hurt:0,poise:actors[m.kind].break})
      }
      return
    }
  }
  c.threat=Math.max(c.threat,91)
  if(m.hurt>0)m.hurt--
  if(m.vx||m.vy){
    slide(m,walk,m.vx,m.vy);m.vx*=.74;m.vy*=.74
    if(Math.abs(m.vx)+Math.abs(m.vy)<.05)m.vx=m.vy=0
  }
  if(m.stagger>0){
    m.stagger--;m.time++
    if(m.stagger===0)rest(m,14)
    return
  }
  m.time++
  if(m.state==='bound'){
    const {from,to}=m.leap
    const t=clamp(m.time/35,0,1)
    const k=t*t*(3-2*t)
    m.x=from.x+(to.x-from.x)*k;m.y=from.y+(to.y-from.y)*k
    m.lift=Math.round(Math.sin(t*PI)*21)
    m.walk=true;m.stride+=2
    face(m,direction(m,s))
    if(t===1){rest(m,11);fx(c,'dust',m,14)}
    return
  }
  if(m.state==='change'){
    if(m.time>=62)rest(m,19)
    return
  }
  if(m.state==='ready'){
    m.wait--
    approach(c,m,s,walk)
  }else if(m.state==='tell'){
    const a=m.move
    if(m.time<=a.tell-a.lock){
      aimTell(m,s,walk)
      face(m,a.angle)
    }
    if(m.time===a.tell-9)tone(c,'warning',m)
    if(m.time>=a.tell)land(c,m,s,walk)
  }else if(m.state==='rush')rush(c,m,s,walk)
  else if(m.state==='rest'){
    const hold=Math.round(m.move.rest*(m.phase===2?.81:1))
    if(m.time>=hold)rest(m,m.boss?13:11)
  }
}

function projectiles(c,s,walk){
  for(const b of c.bolts){
    if(c.slow>0&&!b.friend)continue
    b.age++
    if(b.age>b.life)continue
    const pre=spot(b)
    b.prev=pre
    const step=go(b,walk,b.angle,b.speed,false)
    if(step<b.speed-.1){
      b.expired=true;fx(c,'spark',b,11,{ally:b.friend})
    }
    if(b.friend){
      for(const m of c.foes){
        if(!alive(m)||b.pierced?.has(m.id))continue
        if(segmentDistance(m,pre,b)>m.r+b.r)continue
        if(!hurtFoe(c,m,b.harm,b.angle,b.harm,b.kind==='reflection'?'reflection':'flare'))continue
        if(b.pierced)b.pierced.add(m.id)
        else {b.expired=true;break}
      }
    }else if(segmentDistance(s,pre,b)<=b.r+5){
      if(!hitHero(c,s,b.owner,b.harm,b.angle,b))b.expired=true
    }
  }
  c.bolts=c.bolts.filter(b=>!b.expired&&b.age<b.life)
  if(!c.slow){
    for(const w of c.waves){
      w.age++
      w.r+=w.speed
      if(!w.hit&&Math.abs(distance(s,w)-w.r)<=6){
        w.hit=true
        hitHero(c,s,w.owner,w.harm,direction(w,s))
      }
    }
    c.waves=c.waves.filter(w=>w.age<w.life)
  }
}

function unstack(c,s,walk){
  for(let i=0;i<c.foes.length;i++){
    const m=c.foes[i]
    if(!alive(m)||!m.alert||m.back||m.state==='rush'||m.lift>7)continue
    const dist=distance(m,s)
    // A higher foot is visually behind a giant's shoulders. Leave room
    // for the player's hands there, even when holding forward into a combo.
    const behind=s.y<m.y-8&&Math.abs(s.x-m.x)<25
    const clear=m.r+(m.boss?(behind?20:14):6)
    if(dist<clear&&c.action?.kind!=='dash'){
      const n=clamp(clear-dist,0,m.boss?3:2)
      const a=direction(s,m)
      if(m.state==='ready'&&!m.boss)go(m,walk,a,n)
      else go(s,walk,a+PI,n)
    }
    if(m.state!=='ready')continue
    for(let j=0;j<i;j++){
      const q=c.foes[j]
      if(!alive(q)||!q.alert)continue
      const r=m.r+q.r+4-distance(m,q)
      if(r>0)go(m,walk,direction(q,m),Math.min(r,2))
    }
  }
}
function gather(c,s){
  for(const drop of c.drops){
    drop.t++
    if(drop.t<=14)continue
    const dist=distance(s,drop)
    if(dist<9){
      drop.t=999
      shine(c,1)
      if(c.run.kills%3===0)restore(c,1)
      tone(c,'absorb',s);fx(c,'gain',s,18)
    }else if(dist<126){
      const p=offset(drop,direction(drop,s),Math.min(6,1+(drop.t-14)*.28))
      drop.x=p.x;drop.y=p.y
    }
  }
  c.drops=c.drops.filter(d=>d.t<480)
}

// Attack and defense are distinct taps. The first 7 ticks of a buffered
// response remain usable even when they arrive during a hit stop.
export function playStep(world,s,dx,dy,run,input={}){
  const c=s.hunt
  if(held(c))return
  const walk=c.court?.canWalk||world.canWalk
  for(const key of ['strike','mirror','dash','flare','mend']){
    if(input[key])c.latched[key]={age:0,aim:input.aim,
      vector:key==='dash'&&(dx||dy)?Math.atan2(dy,dx):undefined}
  }
  if(c.freeze>0){
    if(c.action?.kind==='cut'&&((input.dash&&!c.dash)||(input.mirror&&!c.mirror)))c.freeze=0
    else {c.freeze--;return}
  }
  c.clock++;c.phaseAge++;c.run.ticks++
  if(c.shake>0)c.shake--
  c.effects=c.effects.filter(e=>c.clock-e.born<e.duration)
  if(c.phase==='dying'){
    if(c.phaseAge>=48)shift(c,'down')
    return
  }
  if(c.phase==='released'){
    c.foes[0].dead=c.phaseAge
    s.moving=false
    if(c.phaseAge===16)face(s,direction(s,c.foes[0]))
    if(c.phaseAge===25)tone(c,'clear',s)
    if(c.phaseAge===103){
      if(c.court.key==='citadel'){shift(c,'ending');tone(c,'dawn',s)}
      else offer(c,c.court.key)
    }
    return
  }
  if(c.phase==='awaken'){
    c.threat=100
    if(c.phaseAge>=73||c.phaseAge>17&&(dx||dy||input.held||c.latched.strike))shift(c,'duel')
    else {s.moving=false;return}
  }
  const active=dx||dy||input.held||Object.keys(c.latched).length
  if(active)c.entered=true
  if(c.phase==='road'&&!c.entered)return
  if(c.immune>0)c.immune--
  if(c.dash>0)c.dash--
  if(c.mirror>0)c.mirror--
  if(c.empowered>0)c.empowered--
  if(c.threat>0)c.threat--
  if(c.slow>0)c.slow--
  heroStep(s,c,dx,dy,run,input,walk)
  for(const [key,token] of Object.entries(c.latched)){
    if(++token.age>8)delete c.latched[key]
  }
  if(!inBattle(c))return
  if(!c.slow)for(const m of c.foes){
    enemyStep(c,m,s,walk)
    if(!inBattle(c))return
  }
  if(c.court)stepHazards(c,s,{hitHero,hurtFoe,fx,tone,impact})
  if(!inBattle(c))return
  projectiles(c,s,walk)
  if(!inBattle(c))return
  unstack(c,s,walk)
  gather(c,s)
  if(c.action)c.action.t++
  c.combat=c.threat>0||!!c.court||c.bolts.some(b=>!b.friend)
}

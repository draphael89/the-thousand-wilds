import {chart,chartHit} from '../art/chart.js'
import {visibleRoads,trail,routeLength} from '../play/path.js'
import {shrines,gateAt} from '../play/valley.js'
import {showInk} from './ink.js'
const {round,hypot,max}=Math
const $=id=>document.getElementById(id)

export function travelAtlas(context,close){
  const map=$('chart'),panel=$('atlas')
  let selected,keys=[],image=null,stamp=-1,marks=[],preview=null
  function draw(t){
    const {world,s,reduce}=context()
    if(panel.hidden)return
    const tick=reduce?0:Math.floor(t/100)*6
    if(stamp===tick)return
    const sheet=chart(world,s,{tick,selected,revealed:s.hunt.run.revealed,visited:s.hunt.run.found,p:image})
    image=sheet.p;marks=sheet.marks
    showInk(map,image,true)
    stamp=tick
  }
  function choose(key){
    if(!keys.includes(key))return
    selected=key;stamp=-1
    const {world,s,details}=context(),run=s.hunt.run
    const [title,hint]=details(key)
    const guardian=shrines.find(v=>v.key===key)
    const route=trail(visibleRoads(world,run.revealed),s,key)
    const length=routeLength(route)
    const close=hypot(s.x-world.places[key].x,s.y-world.places[key].y)<31
    const restored=run.victories.includes(key)
    const locked=key==='citadel'&&run.victories.length<3
    const explored=run.found.has(key)
    const region=world.expeditions.find(e=>e.key===key)
    const attuned=region&&run.attuned.has(region.id)
    $('mapPlace').textContent=title
    $('mapHint').textContent=locked?'Free the three keepers of daylight to wake Vesper.':
      attuned?region.account:guardian&&!restored&&!s.hunt.quiet?guardian.name+'　·　'+guardian.sign:hint
    $('mapRange').textContent=(close?'Here':length?Math.ceil(length/30)+' strides':'Off the road')+
      (restored?'　·　Released':attuned?'　·　Read':explored?'　·　Visited':'')
    $('mapKey').value=key
    $('mapGo').textContent=close?'Back to the path':s.hunt.quiet?'Mark on chart':region?'Call the moths':'Guide me here'
    draw(performance.now())
  }
  function move(step){
    const i=(keys.indexOf(selected)+step+keys.length)%keys.length
    choose(keys[i])
  }
  function spatial(dx,dy){
    const origin=marks.find(m=>m.key===selected)
    if(!origin)return
    let answer,cost=Infinity
    for(const m of marks){
      const x=m.x-origin.x,y=m.y-origin.y,forward=x*dx+y*dy
      if(forward<=0)continue
      const lateral=Math.abs(y*dx-x*dy)
      const value=hypot(x,y)+lateral*1.2+lateral*lateral/max(1,forward)*.4
      if(value<cost){answer=m.key;cost=value}
    }
    if(answer)choose(answer)
    else move(dx+dy)
  }
  function open(){
    const {world,s,details}=context()
    keys=Object.keys(world.places).filter(k=>s.hunt.run.revealed.has(k))
    keys.sort((a,b)=>world.places[a].y-world.places[b].y||world.places[a].x-world.places[b].x)
    $('mapKey').replaceChildren(...keys.map(k=>new Option(details(k)[0],k)))
    $('mapWorld').textContent=world.seed+'　·　'+world.journey.name
    $('mapCount').textContent=s.hunt.run.found.size+(s.hunt.run.found.size===1?' place':' places')+'　·　'+s.hunt.run.attuned.size+'/4 watches'
    const go=s.beacon?.id?.replace(':','')||s.hunt.target||gateAt(world,s)?.key
    preview=null;panel.hidden=false;stamp=-1
    choose(keys.includes(go)?go:'forest')
    $('chart').focus({preventScroll:true})
  }
  function follow(){
    const {s,world}=context()
    const c=s.hunt
    s.tour=false;s.ford.guide=0;c.target=selected;c.silent=false;c.line=null
    s.beacon=world.relics.find(x=>x.id.startsWith('watch:')&&x.id.replace(':','')===selected&&!c.run.attuned.has(x.id))||null
    s.mothLine=null
    close(selected)
  }
  function getMark(e){
    const rect=map.getBoundingClientRect()
    return chartHit(marks,(e.clientX-rect.left)/rect.width*map.width,(e.clientY-rect.top)/rect.height*map.height,e.pointerType==='touch'?5:0)
  }
  map.onpointermove=e=>{
    const mark=getMark(e)
    map.style.cursor=mark?'pointer':'default'
    if(mark?.key===preview)return
    preview=mark?.key
    map.title=preview?context().details(preview)[0]:'Choose a landmark'
  }
  map.onclick=e=>{
    const mark=getMark(e)
    if(!mark)return
    if(mark.key===selected)follow()
    else choose(mark.key)
  }
  $('mapKey').onchange=e=>choose(e.target.value)
  $('mapPrev').onclick=()=>move(-1)
  $('mapNext').onclick=()=>move(1)
  $('mapGo').onclick=follow
  $('mapBack').onclick=()=>close()
  function key(e){
    if(e.repeat)return
    const k=e.key.toLowerCase()
    if(['escape','g','tab'].includes(k)){e.preventDefault();close();return}
    if(e.target.tagName==='SELECT')return
    if(e.target.tagName==='BUTTON'&&['enter',' '].includes(k))return
    e.preventDefault()
    if(k==='arrowup'||k==='w')spatial(0,-1)
    if(k==='arrowdown'||k==='s')spatial(0,1)
    if(k==='arrowleft'||k==='a')spatial(-1,0)
    if(k==='arrowright'||k==='d')spatial(1,0)
    if(k==='['||k==='q')move(-1)
    if(k===']')move(1)
    if(['e',' ','enter'].includes(k))follow()
  }
  return {draw,open,key}
}

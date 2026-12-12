import {mothTrail} from './art/guide.js'
import {choicesView} from './ui/choice.js'
import {travelAtlas} from './ui/atlas.js'
import {showInk} from './ui/ink.js'
import {keepsake} from './art/keepsakes.js'
import {ledger,nextJourney,restore} from './play/chronicle.js'
import {battleInput} from './play/input.js'
import {held,canWake} from './play/combat.js'
import {gateAt,shrines} from './play/valley.js'
import {guidePath,routePoint,lookAhead} from './play/path.js'
import {gifts,mendCost,maxHealth} from './play/gifts.js'
import { followShadow, shadowCue, enterLedge, leave } from './ford.js'
import { ambience } from './sound.js'
import { createWorld } from './world.js'
import { simulate } from './sim.js'
import { scene } from './scene.js'
import { Brush } from './brush.js'
import { overlook } from './overlook.js'
import { views } from './light.js'

const sound = ambience()
let audible = false, heard = false
const $ = (sel) => document.querySelector(sel)
const params = new URLSearchParams(location.search)
const canvas = $('#world'),
  message = $('#message'),
  guide = $('aside'),
  menu = $('#menu'),
  note = $('#note')
const stage = $('main'),
  touch = matchMedia('(pointer: coarse), (max-width: 760px)')
const lab = params.has('lab')
let world,
  sim,
  renderer,
  panX = 0,
  panY = 0,
  paused = lab,
  drag = null
let discoveries = new Set(),
  until = 0
const opt = { view: 'final', day: 1, gallery: '', time: 0 }
const keys = new Set()
const decision=$('#decision')
const reduce=matchMedia('(prefers-reduced-motion:reduce)')
const controls=battleInput(canvas,()=>sim,opt,
  ()=>!!sim&&guide.hidden&&book.hidden&&!paused&&!held(sim.hunt)&&!sim.ford.ledge&&!sim.ford.crossing&&!sim.hunt.quiet,
  ()=>{sim.tour=false;sim.ford.guide=0;message.hidden=true},
  key=>{if(!decision.hidden||!book.hidden)return; if(key==='guide')panel(guide.hidden);else if(guide.hidden)togglePause()})
function clearActions(){
  keys.clear();drag=null;controls.clear()
}
function togglePause(){
  paused=!paused;clearActions()
  if(audible)sound.toggle(!paused)
  note.hidden=true;message.textContent='Paused　·　P to continue';message.hidden=!paused
  render()
}
const stories=ledger((()=>{try{return window.localStorage}catch{return null}})())
const book=$('#atlas'), lead=$('#lead')
const rail=$('#statusRail'),label=$('#targetLabel'),resumeSaved=$('#resumeSaved')
let lastJourney=null
function showSaved(){
  const latest=stories.entries()[0]
  if(!latest)return
  lastJourney=latest
  resumeSaved.textContent='Resume '+latest.seed+'　·　'+latest.run.victories.length+'/4'
  resumeSaved.onclick=()=>{
    lastJourney=null;resumeSaved.hidden=true;begin(latest,latest)
  }
}
function showRail(c,f){
  const out=!!c.court||!f.ledge&&!sim.beacon
  rail.hidden=!!(lab||!guide.hidden||paused||!message.hidden||!note.hidden||!lead.hidden||!decision.hidden||!book.hidden||held(c)||!out||c.quiet||f.guide||f.crossing||sim.tour)
  if(!rail.hidden){
    const loc=c.court?.place||(c.target&&details(c.target)[0])||'The Thousand Wilds'
    const text=(c.court?'':c.run.victories.length+'/4　·　')+loc
    if(label.textContent!==text)label.textContent=text
    $('[data-cap=flare]').classList.toggle('ready',c.light>=4)
    $('[data-cap=mend]').classList.toggle('ready',c.hp<maxHealth(c.run)&&!!c.dew&&c.light>=mendCost(c.run))
  }
  resumeSaved.hidden=!(lastJourney&&!message.hidden&&guide.hidden&&!lab&&!paused&&!c.court)
}
const dialogues=choicesView(pick)
const atlas=travelAtlas(()=>({world,s:sim,reduce:reduce.matches,details}),closeMap)
function savePoint(){
  if(lab||sim?.hunt.rehearsal||sim?.hunt.tourOnly||!sim)return
  stories.tuck(sim)
}
function details(key){
  const district=world.expeditions.find(e=>e.key===key)
  return district?[district.name,sim.hunt.run.attuned.has(district.id)?district.account:district.omen]:places[key]||[key,'']
}
function fresh(mode=sim.hunt.mode){
  const entropy=crypto.getRandomValues(new Uint32Array(2))
  return {seed:nextJourney({seed:entropy[0]+'-'+entropy[1],cycle:0,gifts:[],returned:[],victories:[]}).seed,mode}
}
function begin({seed,mode='wild',cycle=0,inherit},record){
  if(!guide.hidden)panel(false)
  reset(seed,{mode,cycle,inherit})
  if(record&&restore(world,sim,record)){
    discoveries=sim.hunt.run.found
    showPlace(sim.hunt.checkpoint)
  }else{
    message.hidden=lab
    message.textContent=touch.matches?'Drag to walk　·　Follow the sunbird':walkHint
    if(cycle>0){
      note.querySelector('strong').textContent='The valley beyond　·　'+(cycle+1)
      note.querySelector('span').textContent=inherit?'You remember '+gifts[inherit].name+'.':'The mountains have moved again.'
      note.hidden=false;message.hidden=true;until=212
    }
  }
  paused=lab
  if(audible)sound.toggle(!paused)
  render()
}
function pick(row){
  const c=sim.hunt,run=c.run
  clearActions();decision.hidden=true
  stage.inert=false;guide.inert=false
  note.hidden=message.hidden=true
  if(row.action==='fresh')return begin({seed:run.seed,mode:c.mode})
  if(row.action==='heir')return begin(nextJourney(run))
  if(row.action==='new')return begin(fresh())
  if(row.action==='continue')sim.continue()
  if(row.action==='retreat')sim.retreat()
  if(row.action==='retry')sim.revive()
  if(c.phase==='choice'&&row.id){
    if(!sim.choose(row.id))return
    const back=row.return
    const goal=c.target&&details(c.target)[0]
    note.querySelector('strong').textContent=back?row.name+'　·　The road is quiet':row.name
    note.querySelector('span').textContent=goal?'Follow the sunbird to '+goal.replace(/^The /,'the ')+'.':'The valley is yours to wander.'
    delete note.dataset.kind
    note.hidden=false;until=sim.tick+188
  }
  if(audible)sound.tick(sim)
  if(!['retry','retreat'].includes(row.action))savePoint()
  render()
}
function showChoices(){
  const c=sim.hunt
  if(!decision.hidden||!held(c)||lab)return
  clearActions()
  if(c.phase==='down'&&c.mode==='eclipse'&&!c.rehearsal)stories.extinguish(c)
  stage.inert=true;guide.inert=true
  dialogues.show(world,sim,reduce.matches)
}
function openMap(){
  if(!book.hidden||lab||held(sim.hunt)||sim.hunt.court||sim.ford.ledge||sim.ford.crossing)return
  if(!guide.hidden)panel(false)
  clearActions()
  note.hidden=message.hidden=true
  stage.inert=true;guide.inert=true
  atlas.open()
}
function closeMap(selected){
  book.hidden=true
  stage.inert=false;guide.inert=false
  clearActions()
  if(selected) {
    const title=details(selected)[0]
    note.querySelector('strong').textContent=title
    note.querySelector('span').textContent=sim.hunt.quiet?'Marked on your chart.':sim.beacon?'Follow the blue moths.':'Follow the sunbird.'
    delete note.dataset.kind
    note.hidden=false;until=sim.tick+142
  }
  render()
}
$('#book').onclick=$('#openChart').onclick=openMap
function carry(){
  const c=sim.hunt,run=c.run
  const items=[...run.gifts,...run.returned.map(k=>'return:'+k)]
  const caption=$('#giftInfo')
  caption.hidden=true
  $('#carry').replaceChildren(...items.map(id=>{
    const row=gifts[id]
    const btn=document.createElement('button')
    const art=document.createElement('canvas')
    showInk(art,keepsake(id,0))
    btn.appendChild(art)
    btn.title=row.name+' — '+row.detail
    btn.setAttribute('aria-label',row.name)
    btn.onclick=()=>{caption.textContent=btn.title;caption.hidden=false}
    return btn
  }))
  $('#where').textContent=run.victories.length+'/4 guardians　·　'+run.attuned.size+'/4 watches　·　'+run.parries+' mirrors'
  $('#mode').value=c.mode
  $('#returning').replaceChildren(...stories.entries().map(record=>{
    const btn=document.createElement('button')
    const title=document.createElement('strong')
    title.textContent='Resume　·　'+record.seed
    const older=record.run
    const more=document.createElement('small')
    more.textContent=(record.cycle?'Journey '+(record.cycle+1)+'　·　':'')+record.mode+'　·　'+older.victories.length+'/4 guardians　·　'+(older.attuned?.length||0)+'/4 watches'
    btn.append(title,more)
    btn.onclick=()=>begin(record,record)
    return btn
  }))
}
const places = {
  citadel: ['Vesper Crown', 'A single tower outlived the city in the clouds.'],
  grove: ['The Mother Tree', 'The first roots have swallowed the old south road.'],
  entrance: ['The Hollow Door', 'Cool air seeps through the teeth of stone.'],
  breach: ['The Broken Stair', 'Climb through the gap, or follow the outer ridge.'],
  aqueduct: ['The High Channel', 'The old waterway is the last dry road.'],
  spillway: ['The Spillway', 'A surviving span leads back to the east road.'],
  village: ['The Empty City', 'The doors stand open. One path leads into the orchard.'],
  orchard: ['The Last Orchard', 'The fruit ripens without anyone to gather it.'],
  pass: ['The Way of Ash', 'A line of empty roofs points uphill.'],
  forest: ['The Sunwash', 'Pilgrims tied red silk to the trees above the falls.'],
  gate: ['The Cloven Sun', 'The same hour is missing from every sun.'],
  ridge: ['Copperpine Rise', 'The wind bends the pines low over the upper crossing.'],
  grotto: ['The Undersky', 'The old observatory still keeps time by the light of the caps.'],
  shrine: ['The Drowned Calendar', 'The river has worn the last row of dates smooth.'],
  ford: ['Reedwater Ford', 'The narrow road loops back to the Cloven Sun.'],
  spring: ['The First Light', 'The water is warm. Every root points upstream.'],
}
const inscriptions = {
  flood: [
    'The flood left a line of shells above the lintel.',
    'We floated the children out on the cedar doors.',
    'No rain here. The river came from under the hill.',
    'Water has reached the third step. Send boats.',
  ],
  landslide: [
    'At noon the mountain moved. Our shadows pointed east.',
    'We heard the stone break before we felt the ground shake.',
    'Leave the road open. They are still coming down.',
    'We counted seven voices under the slabs. At dawn, eight.',
  ],
  exodus: [
    'Leave water for those who follow.',
    'We took the hour of our leaving out of every dial.',
    'The last watch ends here. Fold the flags.',
    'There is another sky below. Bring seeds.',
  ],
}
function nearbyGuardian(){
  const c=sim.hunt
  if(c.phase!=='road'||c.quiet)return
  const g=gateAt(world,sim)
  if(canWake(c,g))return g
}
function awaken(key){
  if(!sim.awaken(key))return false
  clearActions()
  message.hidden=note.hidden=true
  if(audible)sound.tick(sim)
  if(!reduce.matches&&!lab)canvas.animate([{opacity:.19},{opacity:1}],{duration:440})
  render()
  return true
}
function nearCrown() {
  const target = world.places.citadel
  return !sim.hunt.court && target && sim.ford.friend && !sim.ford.ledge && Math.hypot(target.x - sim.x, target.y - sim.y) < 36
}
function readSun(only=false) {
  if (paused || !guide.hidden || sim.hunt.phase!=='road'||sim.ford.ledge||sim.ford.crossing) return
  const shrine=nearbyGuardian()
  if(!only&&shrine&&awaken(shrine.key))return
  if (!only&&nearCrown()) {
    enterLedge(sim)
    note.hidden = true
    return
  }
  const id = sim.read()
  if (!id) {
    if (sim.beacon) {
      sim.beacon = null
      note.hidden = true
    }
    return
  }
  sim.tour = false
  delete note.dataset.kind
  const house = id.startsWith('watch:')
  const site=world.expeditions.find(e=>e.id===id||e.origin===id)
  const title = house ? site?.name||'The watchkeeper’s hand' : 'The missing hour'
  const text = house
    ? (site?.account||inscriptions[world.era.cause][Number(id.at(-1))])
    : 'Follow the blue moths. '+(site?.omen||'They know a lost road.')
  note.querySelector('strong').textContent = title
  note.querySelector('span').textContent = text
  note.hidden = false
  message.hidden = true
  until = sim.tick + 340
  $('#read').hidden = true
  if(held(sim.hunt))showChoices()
  else savePoint()
}
$('#read').onclick = ()=>readSun()
$('#decode').onclick = ()=>readSun(true)
function fly() {
  if (paused || !guide.hidden||sim.hunt.phase!=='road') return
  const to = sim.passage()
  if (!sim.fly()) return
  clearActions()
  showPlace(to)
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches)
    canvas.animate([{ opacity: 0.22 }, { opacity: 1 }], { duration: 440 })
  render()
}
$('#fly').onclick = fly
const losses = {
  flood: 'the river swallowed the lower city',
  landslide: 'the ridge fell across the observatory',
  exodus: 'the last sunkeepers walked into the mountain',
}
function reset(seed = 'solstice',options={}) {
  lastJourney=null;resumeSaved.hidden=true
  world = createWorld(seed)
  sound.setWorld(world)
  const mode=['story','eclipse'].includes(params.get('mode'))?params.get('mode'):'wild'
  sim = simulate(world,{quiet:params.has('peace'),mode,...options})
  clearActions()
  decision.hidden=true
  $('#place').replaceChildren()
  choices('#place', {
    '': 'Current position',
    ...Object.fromEntries(Object.keys(world.places).map((k) => [k,details(k)[0]])),
  })
  discoveries = sim.hunt.run.found
  note.hidden = true
  panX = panY = 0
  opt.gallery = ''
  opt.view = 'final'
  opt.day = 1
  if (!lab) {
    // Synthesize the painted skyline before the crossing, when the browser is idle.
    const valley = world
    const prepare = () => {
      if (valley === world && !sim.ford.ledge)
        overlook(new Brush(480, 288), valley, {
          ...sim,
          tick: 0,
          x: 100,
          y: 235,
          ford: { ...sim.ford, friend: false },
        })
    }
    if (window.requestIdleCallback) requestIdleCallback(prepare, { timeout: 1800 })
    else setTimeout(prepare, 900)
  }
}
function render() {
  const distance = Math.hypot(sim.x - world.spawn.x, sim.y - world.spawn.y)
  const bias = Math.max(0, 1 - distance / 215)
  opt.camX = Math.round(sim.x + (world.startCam.x - world.spawn.x) * bias) - canvas.width / 2 + panX
  opt.camY = Math.round(sim.y - 26 + (world.startCam.y - world.spawn.y + 26) * bias) - canvas.height / 2 + panY
  const spire = world.places.citadel
  const approach =
    spire && !sim.ford.ledge ? Math.max(0, 1 - Math.hypot(sim.x - spire.x, sim.y - spire.y) / 210) : 0
  opt.camY -= Math.round(67 * approach * approach * (3 - 2 * approach))
  const c=sim.hunt
  if(c.shake&&!reduce.matches){
    opt.camX+=Math.round(Math.sin(c.clock*2.43)*c.shake*.64)
    opt.camY+=Math.round(Math.cos(c.clock*2.2)*c.shake*.42)
  }
  if(c.court)opt.camX=opt.camY=0
  opt.touch=matchMedia('(pointer:coarse)').matches
  opt.reduce=reduce.matches
  opt.hud=(opt.forceHud??!lab)&&!opt.gallery
  opt.time = sim.tick / 60
  const read = $('#read')
  const guardian=nearbyGuardian()
  const near = guardian || sim.nearby() || nearCrown()
  const f = sim.ford
  const clue = shadowCue(sim)
  if (!lab && !paused && guide.hidden && !sim.tour&&!c.court&&(!c.combat||f.ledge||f.guide||f.crossing)) {
    const urgent =
      f.guide ||
      f.ledge ||
      f.crossing ||
      (f.missed && f.grace) ||
      (f.returned != null && sim.tick - f.returned < 150)
    const hint =
      urgent ||
      (!f.friend && f.phase > 0 && f.phase <= 180) ||
      (f.revealed && Math.abs(sim.x - f.start) < 36 && Math.abs(sim.y - f.y) < 19)
    if (hint && clue && (urgent || sim.stride > 0) && (!sim.beacon || urgent)) {
      if (note.hidden || note.dataset.kind === 'wing' || urgent) {
        if (note.querySelector('span').textContent !== clue) {
          note.querySelector('strong').textContent = f.ledge ? 'The missing hour' : ''
          note.querySelector('span').textContent = clue
        }
        note.dataset.kind = 'wing'
        note.hidden = false
        message.hidden = true
        until = sim.tick + 3
      }
    } else if (note.dataset.kind === 'wing') {
      note.hidden = true
      delete note.dataset.kind
    }
  }
  if(c.court||c.combat&&!f.ledge&&!f.guide&&!f.crossing)note.hidden=true
  const show = guide.hidden && !lab && !paused && !sim.tour && !f.guide && !held(c) && !!near
  const action=guardian?'Wake '+guardian.name.replace(/^The /,'the '):nearCrown()?'Return to the nest':sim.nearby()?.id.startsWith('watch:')?'Read the watchkeeper’s mark':'Read the sun'
  if (read.hidden === show||action!==read.dataset.action) {
    read.hidden = !show
    read.dataset.action=action
    read.textContent = action + (touch.matches ? '' : '　·　E')
  }
  $('#decode').hidden=!(show&&guardian&&sim.nearby())
  $('#decode').textContent='Read the sun'+(touch.matches?'':'　·　V')
  const to = sim.passage()
  const flight = $('#fly')
  $('#book').hidden=lab||!guide.hidden||!!c.court||held(c)||f.ledge||f.crossing
  const alert=c.clock<c.alertUntil&&c.alert
  const showLead=alert&&guide.hidden&&note.hidden&&message.hidden&&book.hidden&&!lab&&!paused&&decision.hidden&&!sim.tour&&!f.guide
  if(lead.hidden===!!showLead)lead.hidden=!showLead
  if(showLead&&lead.firstElementChild.textContent!==alert)lead.firstElementChild.textContent=alert
  const offer = to && guide.hidden && !paused && !lab
  if (flight.dataset.place !== (offer ? to : '')) {
    flight.dataset.place = offer ? to : ''
    flight.hidden = !offer
    if (offer) flight.textContent = 'Fly to ' + places[to][0] + (touch.matches ? '' : '　·　Q')
  }
  $('#touch').hidden=lab||!guide.hidden||paused||sim.tour||f.guide||f.ledge||f.crossing||c.quiet||held(c)
  showRail(c,f)
  renderer.render(world, sim, opt)
  showChoices()
}
function showPlace(key) {
  discoveries.add(key)
  delete note.dataset.kind
  sim.hunt.run.revealed.add(key)
  const [title, text] = details(key)
  note.querySelector('strong').textContent = title
  note.querySelector('span').textContent = text
  note.hidden = false
  message.hidden = true
  until = sim.tick + 195
}
function findPlace() {
  if (sim.hunt.phase!=='road'||sim.tour||sim.ford.ledge || sim.ford.crossing || sim.ford.guide) return
  if (sim.tick >= until) note.hidden = true
  if(!sim.hunt.run.found.size&&sim.hunt.run.kills===1&&!sim.hunt.combat&&sim.hunt.light>=4&&!sim.hunt.firstLight&&!touch.matches){
    sim.hunt.firstLight=true
    sim.hunt.alert='Four light　·　F sends a sunbird　·　R mends two hearts'
    sim.hunt.alertUntil=sim.hunt.clock+165
  }
  const c=sim.hunt
  for(const e of world.expeditions){
    if(c.run.revealed.has(e.key))continue
    if(Math.hypot(e.x-sim.x,e.y-sim.y)<148){
      c.run.revealed.add(e.key)
      savePoint()
    }
  }
  if (!note.hidden && sim.beacon) return
  for (const [key, p] of Object.entries(world.places)) {
    if (key === 'forest' || discoveries.has(key) || Math.hypot(p.x - sim.x, p.y - sim.y) > 26) continue
    showPlace(key)
    if(!sim.tour&&!sim.ford.guide){
      if(!sim.hunt.combat&&!key.startsWith('watch'))sim.hunt.checkpoint=key
      savePoint()
    }
  }
  if (!sim.tour&&sim.beacon && sim.nearby()?.id === sim.beacon.id&&!sim.hunt.combat) readSun()
}
function tick(n = 1) {
  let x =controls.x+
    Number(keys.has('d') || keys.has('arrowright')) -
    Number(keys.has('a') || keys.has('arrowleft')) +
    (drag?.x || 0)
  let y =controls.y+
    Number(keys.has('s') || keys.has('arrowdown')) - Number(keys.has('w') || keys.has('arrowup')) + (drag?.y || 0)
  if (x || y) sim.tour = false
  for (let i = 0; i < n; i++) {
    const prior = sim.ford.ledge,oldKills=sim.hunt.run.kills
    sim.step(x, y, keys.has('shift') || drag?.run,controls.commands())
    // A held input belongs to the old camera. Do not let it carry
    // the traveller out of the landing circle before the fade clears.
    if (prior !== sim.ford.ledge) {
      clearActions()
      x = y = 0
    }
    if (audible) sound.tick(sim)
    if(!lab&&((prior&&!sim.ford.ledge)||oldKills!==sim.hunt.run.kills))savePoint()
    if (!lab && prior !== sim.ford.ledge && !matchMedia('(prefers-reduced-motion:reduce)').matches)
      canvas.animate([{ opacity: 0.18 }, { opacity: 1 }], { duration: 400 })
    if (!lab && sim.tick % 6 === 0) findPlace()
  }
}
const walkHint = message.textContent
function fit() {
  const w = stage.clientWidth,
    h = stage.clientHeight
  const k = Math.min(w / canvas.width, h / canvas.height)
  const scale = Math.floor(k) || k,
    space = h - canvas.height * scale
  canvas.style.width = canvas.width * scale + 'px'
  canvas.style.height = canvas.height * scale + 'px'
  stage.classList.toggle('tight', space < 126)
  stage.classList.toggle('compact', canvas.width * scale < 680)
  stage.classList.toggle('roomy', space >= 168)
  stage.classList.toggle('tall', space >= 352)
  stage.classList.toggle('lower-space', space >= 96)
  if (!paused && !message.hidden)
    message.textContent = touch.matches ? 'Drag to walk　·　Drag farther to run' : walkHint
  $('#sound span').textContent=touch.matches?'Sound':audible?'Sound on · M':'Sound · M'
  $('#book span').textContent=touch.matches?'Chart':'Chart · G'
  $('#controls').textContent = opt.touch
    ? 'Drag to walk, or drag farther to run. Drag during the guided walk to take over.'
    : 'WASD or arrows to walk. Shift runs. T follows the road, H replays the shadow from the start. Move to take over. E reads a sun. Q flies between lit circles. P pauses. M toggles sound. L closes the guide.'
}
function status() {
  const key = Object.keys(world.places).find(
    (k) => Math.hypot(world.places[k].x - sim.x, world.places[k].y - sim.y) <= 26
  )
  const c=sim.hunt
  const terrain = world.sample(sim.x, sim.y)
  const region = terrain.grotto > 0.5 ? 'The Undersky' : terrain.ridge > 0.5 ? 'Copperpine Rise' : 'The Sunwash'
  const x = Math.round(sim.x),
    y = Math.round(sim.y)
  $('#status strong').textContent = sim.ford.ledge ? 'The missing hour' : key ? details(key)[0] : region
  $('#status span').textContent =
    Math.abs(x) + (x < 0 ? ' W' : ' E') + '  ·  ' + Math.abs(y) + (y > 0 ? ' S' : ' N')
  const score=sound.info()
  $('#track').textContent=score?.title||'The music of this valley'
  $('#song-info').textContent=score?.title?world.seed+'　·　'+score.bpm+' bpm　·　'+(score.signature*2)+'/8':'The music follows you from place to place.'
  $('#sighting').textContent = sim.beacon
    ? 'Follow the blue moths to the lost watch house.'
    : key
      ? details(key)[1]
      : ''
  $('#history').textContent = world.era.age + ' years ago, ' + losses[world.era.cause] + '.'
  $('#account').textContent = world.journey?.name ?? 'The Thousand Wilds'
  $('#follow').textContent = sim.ford.guide ? 'Stop encounter' : 'Follow the shadow'
  $('#follow').disabled = !!sim.ford.disabled
  $('#tour').textContent = sim.tour ? 'Stop walk' : 'Guided walk'
  $('#seed').value = world.seed
  $('#place').value = opt.gallery || sim.ford.ledge ? '' : key || ''
  const studyLocked = sim.ford.ledge && !opt.gallery
  $('#view').disabled = studyLocked
  $('#sky').disabled = studyLocked
  if (studyLocked) {
    $('#status span').textContent = 'Above the falls'
    $('#sighting').textContent = shadowCue(sim)
  }
  $('#trail').textContent=c.silent?'Call the sunbird':'Dismiss sunbird'
  $('#retreat').hidden=!c.court||c.mode==='eclipse'
  $('#quiet').textContent=c.quiet?'Wake the wilds':'Peaceful walk'
  $('#journalCopy').hidden=c.quiet||!!c.court||c.run.victories.includes('citadel')
  $('#quest').textContent=c.quiet?'The masks are asleep. You can walk the valley in peace.':c.court?c.court.name: c.target?'Follow the sunbird to '+details(c.target)[0].replace(/^The /,'the ')+'.':'Daylight fills every dial.'
  for(const el of [$('#quiet'),$('#trail'),$('#tour'),$('#home'),$('#place'),$('#gallery')])el.disabled=!!c.court
  $('#follow').disabled=!!(c.court||sim.ford.disabled)
  if(c.court){
    $('#status strong').textContent=c.court.place
    $('#status span').textContent='In the ring'
    $('#sighting').textContent=c.court.sign
  }
  carry()
  $('#openChart').disabled=!!c.court||sim.ford.ledge||sim.ford.crossing
  $('#quiet').disabled=!!c.court||c.mode==='eclipse'
  if(c.mode==='eclipse')for(const id of ['tour','home','place','follow','retreat'])$('#'+id).disabled=true
  $('#resume').textContent=c.court?'Return to the fight':'Resume exploration'
  $('#view').value = opt.view
  $('#gallery').value = opt.gallery
  $('#sky').value = 100 * opt.day
}
function panel(on) {
  const closing = !on && !guide.hidden
  guide.hidden = !on
  menu.hidden = $('#sound').hidden = lab || on
  message.hidden = note.hidden = true
  menu.setAttribute('aria-expanded', String(on))
  clearActions()
  if (on) {
    status()
    $('#entries').scrollTop = 0
    $('#close').focus({ preventScroll: true })
  } else {
    opt.gallery = ''
    opt.view = 'final'
    paused = lab
    if (!lab && closing) menu.focus({ preventScroll: true })
  }
  if (audible) sound.toggle(!on && !paused)
  fit()
  render()
}
function encounter() {
  if(sim.hunt.court||held(sim.hunt)||sim.hunt.mode==='eclipse')return
  if (sim.ford.guide) sim.ford.guide = 0
  else {
    clearActions()
    opt.day = 1
    followShadow(sim)
    if (!lab) panel(false)
  }
  if (!guide.hidden) panel(false)
}
function audio(value=!audible) {
  if(lab)return
  audible=!!value;heard=true
  if(sound.toggle(audible&&!paused&&guide.hidden)===false){audible=false;heard=false}
  for(const btn of [$('#sound'),$('#audio')])btn.setAttribute('aria-pressed',String(audible))
  $('#audio').textContent=audible?'Sound on':'Sound off'
  $('#sound span').textContent=touch.matches?'Sound':audible?'Sound on · M':'Sound off · M'
  if(audible&&guide.hidden&&!paused)sound.tick(sim)
}
function mix(){
  const m=Number($('#music').value),fx=Number($('#effects').value)
  sound.volume(.90,m*.02,fx*.01)
  for(const id of ['music','effects'])$('output[for='+id+']').textContent=$('#'+id).value+'%'
}
$('#music').oninput=$('#effects').oninput=mix
mix()
$('#audio').onclick=$('#sound').onclick=()=>audio()
function firstGesture(e){
  if(lab||heard||paused||!book.hidden||!guide.hidden||!decision.hidden||e.ctrlKey||e.metaKey||e.altKey||params.has('mute'))return
  if(e.type==='pointerdown'&&(e.target===stage||e.target===canvas||e.target.matches('[data-act],#read,#fly'))||
    e.type==='keydown'&&(e.key.startsWith('Arrow')||(['w','a','s','d','j','k','z','x','f','r','i',' ','t','h','e','q'].includes(e.key.toLowerCase()))))audio(true)
}
addEventListener('pointerdown',firstGesture,true)
addEventListener('keydown',firstGesture,true)

$('#follow').onclick = encounter
function walk() {
  if(sim.hunt.court||held(sim.hunt)||sim.hunt.mode==='eclipse')return
  sim.tour = !sim.tour
  panel(false)
  if (sim.tour && !lab) {
    showPlace('forest')
  }
}
function choices(id, items) {
  for (const [value, text] of Object.entries(items)) $(id).add(new Option(text, value))
}
choices('#view', Object.fromEntries(views.map((v) => [v, v[0].toUpperCase() + v.slice(1)])))
choices('#gallery', {
  '': 'Living landscape',
  tree: 'Tree families',
  ancient: 'Ancient trees',
  fruit: 'Orchard trees',
  citadel: 'Vesper Crown',
  house: 'Village roofs',
  gate: 'Gates',
  bridge: 'River spans',
  cascade: 'Waterfalls',
  vault: 'Observatories',
  watch: 'Watch houses',
  mouth: 'Cave mouths',
  cliff: 'Rock strata',
  shrine: 'Sanctuaries',
  rock: 'Stone',
  bush: 'Understory',
  fern: 'Ferns',
  flower: 'Wildflowers',
  pillar: 'Broken columns',
  palette: 'Material ramps',
})
$('#place').onchange = (e) => {
  if (e.target.value) {sim.jump(e.target.value);sim.hunt.tourOnly=true;sim.hunt.checkpoint='forest'}
  opt.gallery = ''
  render()
  status()
}
$('#gallery').onchange = (e) => {
  opt.gallery = e.target.value
  render()
  status()
}
$('#view').onchange = (e) => {
  opt.view = e.target.value
  render()
}
$('#sky').oninput = (e) => {
  opt.day = e.target.value / 100
  render()
}
$('form').onsubmit = (e) => {
  e.preventDefault()
  const study = opt.gallery,
    mode = opt.view,
    day = opt.day
  reset($('#seed').value.trim() || 'solstice',{mode:$('#mode').value})
  opt.gallery = study
  opt.view = mode
  opt.day = day
  status()
  render()
}
$('#retreat').onclick=()=>{if(sim.retreat())panel(false)}
$('#quiet').onclick=()=>{if(sim.quiet(!sim.hunt.quiet))panel(false)}
$('#trail').onclick=()=>{sim.hunt.silent=!sim.hunt.silent;status();render()}
$('#newTrail').onclick=()=>begin(fresh($('#mode').value))
$('#tour').onclick = walk
$('#home').onclick = () => {
  sim.jump('forest')
  panel(false)
}
menu.onclick = () => panel(true)
$('#close').onclick = $('#resume').onclick = () => panel(false)
new ResizeObserver(fit).observe(stage)
fit()
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return
  const key = e.key.toLowerCase()
  if(key==='m'&&!e.repeat&&!e.target.matches('input,select')){audio();return}
  if(!decision.hidden){dialogues.key(e);return}
  if(!book.hidden){atlas.key(e);return}
  if (key === 'escape' && !guide.hidden) {
    panel(false)
    return
  }
  if (!guide.hidden && e.target.matches('input,select') && key !== 'escape') return
  if (e.repeat) return
  if (key === 'l'||key==='?') {
    panel(guide.hidden)
    return
  }
  if (!guide.hidden) return
  if (key==='g'||key==='tab'&&!e.target.closest('button')){
    e.preventDefault();openMap();return
  }
  if(key==='v'){readSun(true);return}
  if(key==='enter'&&!resumeSaved.hidden&&!e.target.closest('button')){resumeSaved.click();return}
  if (key === 'h') {
    encounter()
    return
  }
  if (key === 'escape' && sim.ford.ledge) {
    leave(sim)
    return
  }
  if (key === 'q') {
    fly()
    return
  }
  if (key === 'e') {
    readSun()
    return
  }
  if (key === 't') {
    walk()
    return
  }
  if(key==='p'||key==='escape'){
    togglePause();return
  }
  if (['w', 'a', 's', 'd', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'shift'].includes(key)) {
    e.preventDefault()
    keys.add(key)
    if (!paused) message.hidden = true
  }
})
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()))
addEventListener('blur', () => {
  clearActions()
})
// On a narrow phone the empty margin beneath the art doubles as a thumb pad.
stage.onpointerdown = (e) => {
  if (!guide.hidden||!decision.hidden||!book.hidden||e.button!==0||e.target.closest('button'))return
  if(e.target===canvas&&e.pointerType!=='touch'&&!sim.ford.ledge&&!sim.ford.crossing&&!sim.hunt.quiet)return
  if(drag)return
  stage.setPointerCapture(e.pointerId)
  drag = { id:e.pointerId,startX: e.clientX, startY: e.clientY, x: 0, y: 0 }
  message.hidden = true
  paused = lab
  sim.tour = false
}
stage.onpointermove = (e) => {
  if (!drag || drag.id!==e.pointerId) return
  const x = e.clientX - drag.startX,
    y = e.clientY - drag.startY
  const r = Math.hypot(x, y),
    scale = r < 5 ? 0 : 1 / Math.max(21, r)
  Object.assign(drag, { x: x * scale, y: y * scale, run: r > 70 })
}
stage.onlostpointercapture =
  stage.onpointerup =
  stage.onpointercancel =
    e => {
      if(drag?.id===e.pointerId) drag = null
    }
addEventListener('pagehide',e=>{if(!e.persisted)sound.close()})
let prev = 0,
  remainder = 0
function frame(t) {
  controls.poll()
  if(!book.hidden)atlas.draw(t)
  if(!decision.hidden)dialogues.paint(t,reduce.matches)
  if (!paused && guide.hidden && decision.hidden&&book.hidden) {
    remainder += Math.min(5, (t - prev) * 0.06)
    if (remainder >= 1) {
      tick(Math.floor(remainder))
      remainder %= 1
      render()
    }
  }
  if(audible&&!paused&&guide.hidden&&(!decision.hidden||!book.hidden))sound.linger(sim)
  prev = t
  requestAnimationFrame(frame)
}
try {
  renderer = scene(canvas)
  reset(params.get('seed') || 'solstice')
  if(!params.size)showSaved()
  if (lab) message.hidden = menu.hidden = $('#sound').hidden = true
  else if(params.has('trial')){
    const key=params.get('trial')
    if(shrines.some(g=>g.key===key)&&sim.jump(key)){sim.hunt.rehearsal=key;awaken(key)}
  }
  else if (params.has('shadow')) encounter()
  else if (params.get('place')) sim.jump(params.get('place'))
  window.wilds = {
    reset,
    render,
    tick,
    jump: (p) => sim.jump(p),
    wake:(key)=>sim.awaken(key),
    study:key=>{if(!lab||!shrines.some(g=>g.key===key))return false;sim.hunt.rehearsal=key;return sim.jump(key)&&sim.awaken(key)},
    quiet:on=>sim.quiet(on),
    hud:on=>{opt.forceHud=on},
    pick:id=>sim.choose(id),
    retry:()=>sim.revive(),
    fly: () => sim.fly(),
    view: (v) => (opt.view = v),
    day: (d) => (opt.day = d),
    tour: (on) => (sim.tour = on),
    encounter: () => followShadow(sim),
    act:(cmd={},frames=1)=>{
      for(let i=0;i<frames;i++)sim.step(cmd.dx||0,cmd.dy||0,cmd.run||false,i===0?cmd:{held:cmd.held,aim:cmd.aim})
    },
    info:()=>({
      run:{...sim.hunt.run,revealed:[...sim.hunt.run.revealed],cleared:[...sim.hunt.run.cleared],attuned:[...sim.hunt.run.attuned],found:[...sim.hunt.run.found]},
      objective:sim.hunt.target,moth:mothTrail(world,sim)?.target,guide:routePoint(guidePath(world,sim)?.points||[],lookAhead(world,sim,guidePath(world,sim))),guardian:nearbyGuardian()?.key,options:sim.hunt.gifts,clock:sim.hunt.clock,phase:sim.hunt.phase,mode:sim.hunt.mode,court:sim.hunt.court?.key,
      hp:sim.hunt.hp,light:sim.hunt.light,action:sim.hunt.action?.kind,actFrame:sim.hunt.action?.t,
      enemies:sim.hunt.foes.filter(m=>m.hp>0&&Math.hypot(sim.x-m.x,sim.y-m.y)<320).map(m=>({
        id:m.id,kind:m.kind,x:m.x,y:m.y,hp:m.hp,move:m.move?.id,state:m.state,time:m.time,tell:m.move?.tell})),
      events:sim.hunt.events.map(e=>e.kind),
    }),
    move: (x, y, frames = 1) => {
      if (x || y) sim.tour = false
      for (let i = 0; i < frames; i++) sim.step(x, y)
    },
    back: () => leave(sim),
    pan: (x, y) => {
      panX += x
      panY += y
    },
    gallery: (id) => (opt.gallery = id),
    music:()=>sound.info(),
    stats: () => ({
      x: sim.x,
      y: sim.y,
      tick: sim.tick,hp:sim.hunt.hp,light:sim.hunt.light,action:sim.hunt.action?.kind,phaseName:sim.hunt.phase,
      beacon: sim.beacon?.id,
      seed: world.seed,
      cause: world.era.cause,
      guide: sim.ford.guide,
      ledge: !!sim.ford.ledge,
      friend: !!sim.ford.friend,
      direction: sim.ford.direction ?? 1,
      refuge: sim.refuge,
      passage: sim.passage(),
      crossing: !!sim.ford.crossing,
      missed: !!sim.ford.missed,
      phase: sim.ford.phase,
      places: Object.keys(world.places),
      tour: sim.tour,
      camX: opt.camX,
      camY: opt.camY,
      ...renderer.stats(),
    }),
  }
  render()
  requestAnimationFrame(frame)
} catch (e) {
  message.hidden = false
  message.textContent = e.message
  throw e
}

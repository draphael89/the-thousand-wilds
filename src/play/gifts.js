// Choices modify the same verbs. A run can specialize in timing, mobility,
// ranged play or recovery without an inventory screen.
import {hashString,makeRng} from '../vendor/rng.js'

export const gifts = {
  flame: {name:'Firetail', detail:'Your third crescent sends a smaller sunbird through the pack.', icon:'feather', color:'#ffac58'},
  dew: {name:'Dew on the Thorn', detail:'A perfect mirror mends one heart. Each attack can heal once.', icon:'drop', color:'#7fead5'},
  bark: {name:'Ironwood', detail:'Grow two hearts and fill them now.', icon:'sprout', color:'#b0dc72'},
  twin: {name:'Twin Suns', detail:'Two smaller birds follow every Sunflight, one on each wing.', icon:'wing', color:'#ffda66'},
  wind: {name:'Wake of Leaves', detail:'Your step cuts through enemies and recovers a third faster.', icon:'wind',color:'#aceea4'},
  tide: {name:'Moonwell', detail:'Mending costs one less light and takes half the time.', icon:'moon', color:'#8ee1ff'},
  thorn: {name:'Crown of Thorns', detail:'A successful mirror throws a ring of thorns in every direction.', icon:'thorn', color:'#ff9286'},
  echo: {name:'Echo of Noon', detail:'Step through an attack to freeze enemies and double your next cut.', icon:'star',color:'#93ddff'},
  fang: {name:'Wolfheart', detail:'Keep three light in reserve to add one damage to every cut.', icon:'fang', color:'#ffac8c'},
  gold: {name:'A Longer Day', detail:'Store two more light. Finish a chain to gather one extra.', icon:'sun',color:'#ffda77'},
  veil: {name:'Spun Glass', detail:'Your mirror stays open longer and returns stronger counterattacks.', icon:'glass',color:'#b7ceff'},
  well: {name:'Sweet Sap', detail:'Every fourth full chain restores one heart.', icon:'bud',color:'#efb6ed'}
}

export const has = (run,id)=>run.gifts.includes(id)
export const maxHealth = run => (run.mode==='story'?9:6)+(has(run,'bark')?2:0)
export const capacity = run => has(run,'gold')?8:6
export const mendCost = run => has(run,'tide')?3:4
export const mendTime = run => has(run,'tide')?16:32
export const stepTime = run => has(run,'wind')?23:34
export const mirrorTime = run => has(run,'veil')?18:12

export function offerings(run, at) {
  const available=Object.keys(gifts).filter(k=>!has(run,k)&&!gifts[k].return)
  const r=makeRng(hashString([run.seed,'offer',at,run.cycle].join('/')))
  const choose=()=>available.splice(r.int(0,available.length-1),1)[0]
  const options=[]
  const family=watchGifts[at]||[]
  const locals=available.filter(k=>family.includes(k))
  while(locals.length&&options.length<3){
    const key=locals.splice(r.int(0,locals.length-1),1)[0]
    available.splice(available.indexOf(key),1)
    options.push(key)
  }
  if(gifts['return:'+at]){
    while(available.length&&options.length<2)options.push(choose())
    options.push('return:'+at)
  }else while(available.length&&options.length<3)options.push(choose())
  return options
}
const watchGifts={
  'watch:0':['dew','tide','veil'],
  'watch:1':['bark','thorn','well'],
  'watch:2':['wind','flame','twin'],
  'watch:3':['echo','gold','fang']
}
// An hour carried as a charm changes the hand. An hour given back
// lights the rest of a province and accompanies the keeper to Vesper.
for(const [key,realm,where] of [
  ['grove','Spring','forest'],['ridge','Noon','high passes'],['grotto','Starlight','caverns']
]){
  gifts['return:'+key]={name:'Return '+realm,icon:key,return:key,color:'#8deacb',
    detail:'Pacify the '+where+'. Begin each remaining duel with one more light.'}
}
export const reserve=run=>2+run.returned.length

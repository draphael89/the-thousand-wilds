// node tools/music-survey.mjs OUT [--worlds 2048] [--walks 160] [--holds 16] [--render]
// Everything but --render runs in Node. The optional auditions use the
// game's own OfflineAudioContext via tools/listen.mjs, Playwright and ffmpeg.
import {mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {join,resolve} from 'node:path'
import {parseArgs,isDeepStrictEqual} from 'node:util'
import {createWorld,VERSION} from '../src/world.js'
import {movements} from './songbook/catalogue.js'
import {surveySetting,summarize,control,identity,collisions,fraction} from './music-survey/measure.mjs'
import {venue,unnamed,walk,hold,interruptions,travelSummary,holdsSummary} from './music-survey/passages.mjs'

const root=fileURLToPath(new URL('../',import.meta.url))
function sources() {
  const paths=['src/world.js','src/ford.js','src/sim.js','src/sound.js','src/voice.js','src/main.js',
    'src/districts.js','src/vendor/rng.js','tools/songbook/catalogue.js','tools/listen.mjs',
    'tools/driver.mjs','tools/music-survey.mjs']
  for(const dir of ['src/music','src/play','tools/music-survey']) {
    for(const name of readdirSync(join(root,dir))) if(/\.m?js$/.test(name))paths.push(join(dir,name))
  }
  return Object.fromEntries(paths.sort().map(path=>[path,createHash('sha256').update(readFileSync(join(root,path))).digest('hex')]))
}

function choose(items,key,rank) {
  const sorted=[...items].sort((a,b)=>key(a)-key(b))
  return sorted[Math.floor(rank*(items.length-1))]
}

// Select before audio is rendered. No subjective scores or manual favourites.
// Use the same criteria for both ordinary and extreme captures.
function shortlist(named,tours,long) {
  const places=movements.filter(m=>!m.trial&&!['dawn','sky'].includes(m.region))
  const candidates=places.flatMap(m=>named[m.region]).filter(r=>r.nearest)
  const clips=[]
  for (const [level,q] of [['median',.5],['largest',1]]) {
    const a=choose(candidates,r=>r.nearest.leap,q)
    const place=places.find(m=>m.region===a.region).landmark
    clips.push({name:level+'-leap',criterion:'Maximum same-instrument leap at up to one beat of separation in bars 1–8',
      population:candidates.length,rank:q,region:a.region,example:a.nearest,seed:a.seed,place,
      seconds:Math.ceil(8*a.beats*60/a.bpm),levels:[1,1,0]})
    if(tours.length) {
      const row=choose(tours,r=>r.spans,q)
      clips.push({name:level+'-tour',criterion:'Region stretches completed in a 21-second in-game tour',
        population:tours.length,rank:q,seed:row.seed,route:'walk',expected:row.route,seconds:21,spans:row.spans})
    }
  }
  const returns=long.filter(r=>r.reprise && places.some(p=>p.region===r.region))
  if(returns.length) {
    const a=choose(returns,r=>r.returningBoth/r.pairs,1)
    const place=places.find(m=>m.region===a.region).landmark
    clips.push({name:'reprise',criterion:'Highest recurrence of four-bar lead intervals and accompaniment pitch-class sets at a full form repeat',
      population:returns.length,rank:1,region:a.region,seed:a.seed,place,levels:[1,1,0],
      seconds:Math.ceil((a.reprise.second+4)*a.reprise.secondsPerBar+.1),example:a.reprise})
  }
  return clips
}

export async function runSurvey(out,{worlds=2048,walks=160,holds=16,render=false}={}) {
  for(const [name,n] of Object.entries({worlds,walks,holds})) {
    if(!Number.isSafeInteger(n)||n<(name==='worlds'?2:0))throw Error('Bad sample size for '+name)
  }
  const revision=sources()
  const named={},country={},routes=[],tours=[],long=[],histories={},cellPairs={},coordinates=[]
  let stress
  const save=(name,data)=>writeFileSync(join(out,name+'.json'),JSON.stringify(data,null,2)+'\n')
  mkdirSync(out,{recursive:true})
  for(let i=0;i<worlds;i++) {
    const seed=i?'wild-'+String(i).padStart(2,'0'):'solstice'
    const world=createWorld(seed), cause=world.era.cause
    histories[cause]=(histories[cause]||0)+1
    let sim
    for(const m of movements) {
      sim=venue(world,m,sim)
      const sample=surveySetting({seed,cause,region:m.region,site:m.site})
      ;(named[m.region]??=[]).push(sample)
      if(i<holds)long.push(hold(world,m))
    }
    const local={}
    for(const {region,site,x,y} of unnamed(world,sim)) {
      const sample=surveySetting({seed,cause,region,site},4)
      ;(country[region]??=[]).push(sample)
      ;(local[region]??=[]).push(sample)
      coordinates.push([seed,region,site,x,y].join(','))
    }
    for(const [region,rows] of Object.entries(local)) {
      const p=cellPairs[region]??={pairs:0,one:0,two:0,four:0}
      p.pairs+=rows.length*(rows.length-1)/2
      for(const k of ['one','two','four'])p[k]+=collisions(rows,k).matchingPairs
    }
    if(i<walks) {
      routes.push(walk(world))
      tours.push(walk(world,true))
    }
    if(!i)stress=interruptions(world)
    if((i+1)%64===0 || i===0 || i+1===worlds)console.log('Worlds',i+1,'/',worlds,'walkable cells',coordinates.length)
  }
  const groups=obj=>Object.fromEntries(Object.entries(obj).map(([name,rows])=>[name,summarize(rows)]))
  for (const p of Object.values(cellPairs)) {
    p.probabilities=Object.fromEntries(['one','two','four'].map(k=>[k,fraction(p[k],p.pairs)]))
  }
  const report={
    worldVersion:VERSION,node:process.version,revision,
    worlds,histories,seedOrder:'solstice, then wild-01 through wild-'+String(worlds-1).padStart(2,'0'),
    settings:worlds*movements.length, unnamedCells:coordinates.length, named:groups(named),
    unnamed:groups(country),withinWorldSameRegionCellPairs:cellPairs,identity:identity(named),
    negativeControl:control(),walks:travelSummary(routes),tours:travelSummary(tours),
    holds:{runs:long.length,secondsPerRun:360,regions:holdsSummary(long)},stress,
  }
  const selected=shortlist(named,tours,long)
  save('selection',selected)
  save('survey',report)
  writeFileSync(join(out,'cells.csv'),'seed,region,site,x,y\n'+coordinates.join('\n')+'\n')
  if(render) {
    const {audition}=await import('./music-survey/audition.mjs')
    save('browser',await audition(out,selected))
  }
  if(!isDeepStrictEqual(revision,sources()))throw Error('Survey source changed during execution. Rerun on a stable checkout.')
  return report
}

if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const {values,positionals}=parseArgs({allowPositionals:true,options:{
    worlds:{type:'string'},walks:{type:'string'},holds:{type:'string'},render:{type:'boolean'},
  }})
  if(positionals.length!==1)throw Error('Pass an output directory')
  const options=Object.fromEntries(Object.entries(values).map(([key,v])=>[key,key==='render'?v:Number(v)]))
  const report=await runSurvey(resolve(positionals[0]),options)
  console.table(Object.fromEntries(Object.entries(report.named).map(([region,r])=>[region,{
    ...Object.fromEntries(Object.entries(r.variants).map(([k,v])=>[k,v.distinct])),
    overOctaveInLine:r.motion.overOctaveInLine,overOctaveAtSeam:r.motion.overOctaveAtSeam,
  }])))
}

// Render exactly the preselected cases through the game's browser graph.
// Keep the unmodified stereo mix. Only the paired reprise has edge fades.
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {printMusic} from '../listen.mjs'
import {withGame} from '../driver.mjs'
import {fingerprints} from './measure.mjs'

function save(out,pcm,rate) {
  execFileSync('ffmpeg',['-v','error','-y','-f','f32le','-ar',String(rate),'-ac','2',
    '-i','pipe:0','-c:a','aac','-b:a','240k','-movflags','+faststart',out],{input:pcm})
  execFileSync('ffmpeg',['-v','error','-xerror','-i',out,'-f','null','-'])
  const {streams:[stream]}=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',out]))
  assert.ok(Number(stream.sample_rate)===rate && stream.channels===2)
  assert.ok(Math.abs(Number(stream.duration)-pcm.length/(8*rate))<.055)
}

function pairedPassages({pcm,trace},{first,second,secondsPerBar}) {
  const bars=trace.log.filter(e=>e.kind==='bar')
  const tonic=trace.log.find(e=>e.kind==='enter').tonic
  const notes=trace.log.filter(e=>e.kind==='note')
  const length=Math.round(secondsPerBar*4*trace.rate)
  const gap=Math.round(.75*trace.rate)
  const fade=Math.round(.012*trace.rate)
  const passages=[first,second].map(index=>{
    const start=bars[index].at
    const measures=bars.slice(index,index+4).map(({at})=>
      notes.filter(e=>e.time>=at && e.time<at+secondsPerBar-1e-8))
    const signature=fingerprints(measures,tonic)
    const i=Math.round(start*trace.rate)
    const clip=Buffer.from(pcm.subarray(i*8,(i+length)*8))
    assert.equal(clip.length,length*8)
    const audio=new Float32Array(clip.buffer,clip.byteOffset,clip.length/4)
    for(let j=0;j<fade*2;j++) {
      const gain=Math.floor(j/2)/fade
      audio[j]*=gain
      audio[audio.length-1-j]*=gain
    }
    return {start,signature,clip}
  })
  const [a,b]=passages
  assert.equal(a.signature.all,b.signature.all)
  assert.equal(a.signature.support,b.signature.support)
  return {pcm:Buffer.concat([a.clip,Buffer.alloc(gap*8),b.clip]),
    originalStarts:[a.start,b.start],secondAt:(length+gap)/trace.rate}
}

export async function audition(dir,clips) {
  const captures=[]
  let transitions
  await withGame(async({page})=>{
    transitions=await nativeStress(page)
    assert.equal(transitions.created,transitions.ended)
    assert.ok(transitions.peak>0 && transitions.peak<1 && transitions.tail<1e-5)
    for (const candidate of clips) {
      const {name,example,expected}=candidate
      const result=await printMusic(page,candidate)
      const {trace}=result
      const route=[]
      for(const e of trace.log) {
        if(e.kind==='enter')route.push([e.region,e.site,e.bar,0])
        if(e.kind==='bar')route.at(-1)[3]++
      }
      if(expected)assert.deepEqual(route,expected)
      if(candidate.region)assert.equal(route[0][0],candidate.region)
      const lead=trace.log.filter(e=>e.kind==='note'&&e.line)
      if(example?.instrument) {
        const at=example.at+trace.log.find(e=>e.kind==='bar').at
        assert.ok(lead.some((n,i)=>n.id===example.instrument && n.midi===example.to &&
          lead[i-1]?.midi===example.from && Math.abs(n.time-at)<.0001))
      }
      const {pcm,...cut}=name==='reprise'?pairedPassages(result,example):{pcm:result.pcm}
      save(join(dir,name+'.m4a'),pcm,trace.rate)
      captures.push({name,rate:trace.rate,seed:trace.seed,cause:trace.cause,fullSeconds:trace.seconds,
        excerptSeconds:pcm.length/(8*trace.rate),...cut,peak:trace.peak,rms:trace.rms,route})
      console.log(name,trace.seed,trace.seconds,'seconds, source peak',trace.peak.toFixed(4))
    }
  })
  return {captures,transitions}
}

// Count real buffer-source endings separately from the score-level handles.
// Render one second at a time, switching every fourth game tick. A reset
// should drain each voice and leave only the room's finite reverberation.
async function nativeStress(page) {
  return page.evaluate(async()=>{
    const [{orchestra},{conductor},{createWorld},{simulate}]=await Promise.all(
      ['/src/music/instruments.js','/src/music/conductor.js','/src/world.js','/src/sim.js'].map(p=>import(p)))
    const w=createWorld('solstice'),s=simulate(w)
    if(!s.jump('grove'))throw Error('Unreachable grove')
    const rate=48000,seconds=8
    const ctx=new OfflineAudioContext(2,(seconds+4)*rate,rate)
    let created=0,ended=0,active=0,peakLive=0,notes=0
    const counts=[]
    const create=ctx.createBufferSource.bind(ctx)
    ctx.createBufferSource=()=>{
      const source=create()
      created++
      peakLive=Math.max(peakLive,++active)
      source.addEventListener('ended',()=>{ended++;active--})
      return source
    }
    const ensemble=orchestra(ctx,ctx.destination)
    const player=conductor(ensemble,e=>{if(e.kind==='note')notes++})
    function schedule(second) {
      for(let j=0;j<60;j++) {
        if(j%4===0 && !(s.hunt.court?s.retreat():s.awaken('grove')))throw Error('Failed hard switch')
        s.step()
        player.tick(w,s,second+j/60)
      }
      return ctx.suspend(second+1)
    }
    let pause=schedule(0)
    const render=ctx.startRendering()
    for(let i=1;i<=seconds;i++) {
      await pause
      counts.push(active)
      if(i<seconds)pause=schedule(i)
      else player.reset(i)
      await ctx.resume()
    }
    const output=await render
    let peak=0,tail=0
    for(let c=0;c<2;c++) {
      const a=output.getChannelData(c)
      for(let i=0;i<a.length;i++) {
        peak=Math.max(peak,Math.abs(a[i]))
        if(i>=a.length-rate)tail=Math.max(tail,Math.abs(a[i]))
      }
    }
    return {switches:seconds*15,notes,created,ended,peakLive,unendedAtBoundaries:counts,peak,tail}
  })
}

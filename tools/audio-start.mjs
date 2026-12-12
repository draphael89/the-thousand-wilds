// Measure the shipped file, including first keydown. Connect an analyser
// before a zero-gain output in this test tab. No microphone, system audio
// settings, or game-specific sound debug hooks are used.
import {withGame} from './driver.mjs'
import {pathToFileURL} from 'node:url'
import {writeFileSync,mkdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'

const out=resolve(process.argv[2]||'dist')
const file=pathToFileURL(join(out,'The Thousand Wilds.html')).href
const samples=[]
for(const mode of ['play','play','play','early-mute','denied']){
  await withGame(async({page})=>{
    await page.context().setOffline(true)
    await page.addInitScript(mode=>{
      window.measurement={frames:[],samples:[]}
      const m=measurement
      if(mode==='denied'&&'setSinkId'in AudioContext.prototype){
        AudioContext.prototype.setSinkId=()=>Promise.reject(Error('forced output denial'))
      }
      const connect=AudioNode.prototype.connect
      AudioNode.prototype.connect=function(to,...args){
        if(!(to instanceof AudioDestinationNode))return connect.call(this,to,...args)
        m.tap=this.context.createAnalyser()
        m.tap.fftSize=2048
        const silent=this.context.createGain()
        silent.gain.value=0
        connect.call(m.tap,silent);connect.call(silent,to)
        return connect.call(this,m.tap)
      }
      window.addEventListener('keydown',e=>{
        if(e.key!=='d'||m.began)return
        m.began=performance.now()
        const start=wilds.stats(),buffer=new Float32Array(2048)
        let previous=0
        function check(){
          const dt=performance.now()-m.began
          m.frames.push(dt-previous)
          previous=dt
          if(!m.motion&&Math.abs(wilds.stats().x-start.x)>0)m.motion=dt
          if(m.tap){
            m.tap.getFloatTimeDomainData(buffer)
            const peak=buffer.reduce((v,q)=>Math.max(v,Math.abs(q)),0)
            if(peak>.001&&!m.onset)m.onset=dt
            m.samples.push(peak)
          }
          if(dt<1440)requestAnimationFrame(check)
          else m.ready=true
        }
        requestAnimationFrame(check)
      },true)
    },mode)
    await page.goto(file)
    await page.waitForFunction(()=>window.wilds&&wilds.stats().tick>2)
    await page.evaluate(()=>window.addEventListener('keydown',e=>{
      if(e.key==='d')measurement.handler=performance.now()-measurement.began
    }))
    await page.keyboard.down('d')
    if(mode==='early-mute')await page.keyboard.press('m')
    await page.waitForFunction(()=>measurement.ready,null,{timeout:5500})
    await page.keyboard.up('d')
    const row=await page.evaluate(()=>{
      const m=measurement
      return {handler:m.handler,motion:m.motion,eventToSignal:m.onset||null,firstFrame:m.frames[0],maxGap:Math.max(...m.frames),
       peak:Math.max(...m.samples,0),frames:m.frames.length,rate:m.tap?.context.sampleRate,active:m.tap?.context.state,
       pressed:document.querySelector('#sound').getAttribute('aria-pressed'),region:wilds.music()?.region,
       offline:!navigator.onLine&&location.protocol==='file:'}
    })
    row.mode=mode
    samples.push(row)
    console.log(row)
    if(mode==='early-mute')assert.equal(row.pressed,'false')
    else assert(row.peak>.001&&row.pressed==='true'&&row.region&&row.active==='running')
    assert(row.motion&&row.offline)

  })
}
mkdirSync(join(out,'evidence','music'),{recursive:true})
writeFileSync(join(out,'evidence','music','boot.json'),JSON.stringify({units:'ms and linear sample peak',
  test:'Five fresh offline browser launches. Press D from spawn. Event to signal measures analyser output before game-tab mute, not acoustic latency. The forced routing failure exercises the default constructor path.',samples},null,2))

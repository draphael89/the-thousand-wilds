// Two unmodified games with the same world and equipment. Drive the visible
// keyboard handlers, once per real display tick. Record native GL output.
// Audio uses the identical inputs through the same graph, rendered offline.
import {once} from 'node:events'
import {spawn,execFileSync} from 'node:child_process'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'
import {withGame,decode} from './driver.mjs'
import {controlFrame,keyboard,at} from './replays/keyboard.mjs'
import {read,stand} from './replays/hart.js'
import {printMusic} from './listen.mjs'
const out=resolve(process.argv[2]||'dist/duels')
const seed='solstice'
mkdirSync(out,{recursive:true})
const rate=48000
const base=['-loglevel','error','-y']
const output=['-preset','fast','-c:v','libx264','-crf','13','-pix_fmt','yuv420p','-c:a','aac','-b:a','240k','-movflags','+faststart']
async function capture(page,open,name,script,hud=true){
  const route=script===read?'read':'stand'
  const {pcm,trace}=await printMusic(page,{seed,route,rate,seconds:18})
  const framesUntilEnd=trace.tick
  if(route==='read'){
    assert.equal(trace.phase,'choice')
    assert.equal(trace.hp,6)
    assert(trace.roots>=1&&trace.parries>=2)
  }else assert.equal(trace.phase,'down')
  const count=framesUntilEnd+45
  const file=join(out,name+'.mp4')
  const ff=spawn('ffmpeg',[...base,'-f','image2pipe','-c:v','png','-r','60','-i','pipe:0',
    '-f','f32le','-ar',String(rate),'-ac','2','-i','pipe:3','-vf','scale=1440:864:flags=neighbor',...output,file],
    {stdio:['pipe','ignore','inherit','pipe']})
  const done=once(ff,'close')
  const seconds=count/60
  ff.stdio[3].end(pcm.subarray(0,Math.round(seconds*rate)*8))
  const write=async buf=>{if(!ff.stdin.write(buf))await once(ff.stdin,'drain')}
  try {
    await open('?seed='+seed+'&trial=grove&mute=1')
    const press=keyboard(page)
    const initial=await page.evaluate(hud=>{wilds.hud(hud);wilds.render();return wilds.info()},hud)
    assert.deepEqual(initial.run.gifts,[])
    assert.equal(initial.hp,6);assert.equal(initial.light,2);assert.equal(initial.enemies[0].hp,140)
    const hits=[],stills=[1,73,110,132,149,160,182,220,342,352,514,627,637,746,810,867]
    let last=null
    for(let f=1;f<=framesUntilEnd;f++){
      await press(at(script,f),0)
      const v=await page.evaluate(()=>{
        advanceDisplay()
        const g=wilds.info()
        return {img:document.querySelector('#world').toDataURL(),hp:g.hp,light:g.light,hart:g.enemies[0]?.hp??0,
          phase:g.phase,events:g.events,clock:g.clock,tick:wilds.stats().tick,action:g.action??''}
      })
      const {img,...info}=v
      assert.equal(info.tick,f)
      if(info.events.length)hits.push(info)
      last=decode(img)
      if(stills.includes(f)&&name==='Briar Hart')writeFileSync(join(out,'hart-'+String(f).padStart(3,'0')+'.png'),last)
      await write(last)
    }
    await press('',0)
    for(let i=0;i<count-framesUntilEnd;i++)await write(last)
    const finish=await page.evaluate(()=>wilds.info())
    assert.equal(trace.hp,finish.hp)
    assert.equal(trace.phase,finish.phase)
    assert.deepEqual(hits.flatMap(v=>v.events.map(kind=>({kind,t:v.tick}))),trace.actions.filter(e=>e.t>0))
    await page.screenshot({path:join(out,name+' result.png')})
    const result={name,route,seed,hud,seconds,framesUntilEnd,world:trace.world,player:finish.hp,
      guardian:finish.enemies[0]?.hp??0,start:{hearts:6,light:2,gifts:[],hart:140},
      appliedKeys:script,phase:finish.phase,run:finish.run,peak:trace.peak,rms:trace.rms,actions:hits}
    writeFileSync(join(out,name+'.json'),JSON.stringify(result,null,2))
    console.log(name,result.player,result.guardian,finish.run.parries,'mirrors',finish.run.roots,'roots',trace.peak)
    await page.keyboard.press('1')
    const next=await page.evaluate(()=>wilds.info().phase)
    assert.equal(next,result.player?'road':'awaken')
  }finally{
    ff.stdin.end()
    const [code]=await done
    if(code)throw Error('Encoding failed with '+code)
  }
  execFileSync('ffmpeg',['-v','error','-i',file,'-f','null','-'])
  return seconds
}
await withGame(async({page,open})=>{
  await controlFrame(page)
  const win=await capture(page,open,'Briar Hart',read)
  await open()
  const lose=await capture(page,open,'Holding strike',stand)
  if(process.argv.includes('--clean')){
    await open()
    await capture(page,open,'Unmarked',read,false)
  }
  const a=join(out,'Holding strike.mp4'),b=join(out,'Briar Hart.mp4'),target=join(out,'Same seed.mp4')
  execFileSync('ffmpeg',[...base,'-i',a,'-i',b,'-filter_complex',
    '[0:v]scale=960:576:flags=neighbor,tpad=stop_mode=clone:stop_duration='+(win-lose)+'[l];[1:v]scale=960:576:flags=neighbor[r];[l][r]hstack=inputs=2:shortest=1[combined]',
    '-map','[combined]','-map','1:a',...output,target])
  execFileSync('ffmpeg',['-v','error','-i',target,'-f','null','-'])
})

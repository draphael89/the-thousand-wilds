// Render the real sound engine or the orchestra on its own, offline in the
// same browser as play. No prerecorded audio is used by the game.
import {execFileSync} from 'node:child_process'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {withGame} from './driver.mjs'
import {read,press,stand} from './replays/hart.js'

export async function printMusic(page,{seed='solstice',place='forest',journey,trial='grove',route='still',seconds=18,rate=48000,levels,inputs,mode='wild'}={}){
  const ticks=Math.round(60*seconds)
  const draws=inputs??(route==='read'||route==='stand'?Array.from({length:ticks},(_,i)=>press(route==='read'?read:stand,i+1)):null)
  const raw=await page.evaluate(async ({seed,place,journey,trial,route,ticks,rate,levels,draws,mode})=>{
    const [{createWorld},{simulate},{ambience},{followShadow}]=await Promise.all(['world','sim','sound','ford'].map(n=>import('/src/'+n+'.js')))
    const world=createWorld(seed),s=simulate(world,{mode})
    const c=s.hunt
    const ctx=new OfflineAudioContext(2,Math.round(rate*ticks/60),rate)
    const log=[],actions=[]
    const sound=ambience(ctx,e=>log.push(e))
    sound.setWorld(world)
    sound.toggle(true)
    if(levels)sound.volume(...levels)
    if(route==='shadow')followShadow(s)
    else if(route==='walk')s.tour=true
    else if(route!=='still'&&route!=='reise'){
      if(trial==='citadel')c.run.victories=['grove','ridge','grotto']
      if(!s.jump(trial)||!s.awaken(trial))throw Error('Unreachable trial '+trial)
    }else if(!s.jump(place))throw Error('Unreachable venue '+place)
    sound.tick(s)
    function emit(){
      for(const {kind} of c.events)actions.push({kind,t:s.tick})
    }
    emit()
    for(let i=1;i<=ticks;i++){
      if(journey&&journey[i]&&!s.jump(journey[i]))throw Error('Unreachable '+journey[i])
      const cmd=draws?.[i-1]||{}
      s.step(cmd.dx||0,cmd.dy||0,!!cmd.run,cmd)
      if(s.tick!==i)break
      sound.tick(s);emit()
    }
    const begin=performance.now()
    const audio=await ctx.startRendering()
    const elapsed=performance.now()-begin
    const channels=Array.from({length:audio.numberOfChannels},(_,i)=>audio.getChannelData(i))
    const buffer=new Float32Array(audio.length*2)
    let peak=0,power=0
    for(let j=0;j<audio.length;j++)for(let ch=0;ch<2;ch++){
      const val=buffer[2*j+ch]=channels[ch][j]
      peak=Math.max(peak,Math.abs(val));power+=val*val
    }
    if(!Number.isFinite(peak)||peak>=1||peak<.00001)throw Error('Unusable sound level '+peak)
    const bin=new Uint8Array(buffer.buffer)
    const blocks=[]
    for(let j=0;j<bin.length;j+=24000)blocks.push(String.fromCharCode(...bin.subarray(j,j+24000)))
    return {data:btoa(blocks.join('')),peak,rms:Math.sqrt(power/buffer.length),elapsed,rate,seconds:audio.length/rate,log,actions,
      world:world.version,cause:world.era.cause,seed,route,place,trial,phase:c.phase,tick:s.tick,hp:c.hp,parries:c.run.parries,roots:c.run.roots}
  },{seed,place,journey,trial,route,ticks,rate,levels,draws,mode})
  const pcm=Buffer.from(raw.data,'base64');delete raw.data
  return {pcm,trace:raw}
}
export function writeMusic(dest,{pcm,trace},format='m4a'){
  const codec=format==='m4a'?['-c:a','aac','-b:a','240k']:['-c:a','pcm_s16le']
  execFileSync('ffmpeg',['-loglevel','error','-y','-f','f32le','-ar',String(trace.rate),'-ac','2','-i','pipe:0',...codec,dest+'.'+format],{input:pcm})
  writeFileSync(dest+'.json',JSON.stringify(trace,null,2))
  console.log(dest.split('/').at(-1),trace.phase,'peak',trace.peak.toFixed(3),'rms',trace.rms.toFixed(3),'ms',Math.round(trace.elapsed),
   trace.log.filter(e=>e.kind==='enter').map(e=>[e.region,e.site,e.at.toFixed(2)]))
}
if(resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const dir=resolve(process.argv[2]||'dist/audio')
  mkdirSync(dir,{recursive:true})
  const demos={
    forest:{},hart:{route:'read',seconds:16},shadow:{route:'shadow',seconds:21},
    night:{seed:'wild-03',place:'watch3',seconds:24},salt:{place:'watch0'},road:{route:'walk',seconds:23},
    ports:{route:'reise',seconds:48,journey:{550:'watch0',1140:'watch2',1730:'watch3',2310:'citadel'}},
    nocturne:{seed:'wild-16',place:'forest',seconds:24},
    forestMusic:{levels:[1,1,0]},hartMusic:{levels:[1,1,0],route:'read',seconds:16}
  }
  const names=process.argv.slice(3)
  await withGame(async({page})=>{
    for(const name of names.length?names:Object.keys(demos)){
      const opts=demos[name]||{place:name}
      writeMusic(join(dir,name),await printMusic(page,opts))
    }
  })
}

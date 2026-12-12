// The Missing Hour's wind, river and wing shadow share their clock with
// the travelling orchestra. In the live game only a gesture opens this graph.
// The offline path runs the very same graph against the simulation time.
import {orchestra} from './music/instruments.js'
import {conductor} from './music/conductor.js'
import {voices} from './voice.js'
import {landscape} from './music/air.js'

export function ambience(offline=null,observe){
  let cursor=0,ctx,opening,master,ensemble,transport,effects,enabled=false
  let prior='',lastStep=-1,previous=0,world
  let level=.9,music=1.52,fx=.66,fxBus,field
  const time=()=>offline?cursor:ctx.currentTime
  function gain(to,parent){
    const node=ctx.createGain()
    node.gain.value=to;node.connect(parent)
    return node
  }
  // Some browsers open the output device synchronously and can swallow
  // a whole dodge on the first key. On these use a silent graph while the
  // default route opens. Do not request a device, microphone or permissions.
  function connect(){
    if(offline||!('setSinkId' in AudioContext.prototype))return false
    let bare
    try {
      bare=new AudioContext({latencyHint:'interactive',sampleRate:48000,sinkId:{type:'none'}})
      if(bare.sinkId?.type!=='none'){build(bare);return true}
      opening=bare
      const ready=Promise.all([bare.resume(),bare.setSinkId('')])
      ready.then(()=>{
        if(opening!==bare)return
        opening=null
        if(!enabled){bare.close().catch(()=>{});return}
        build(bare);toggle(true)
      },()=>{
        if(opening!==bare)return
        opening=null
        bare.close().catch(()=>{})
        if(enabled){build();toggle(true)}
      })
      return true
    }catch{
      opening=null
      bare?.close().catch(()=>{})
      return false
    }
  }
  function build(ready){
    ctx=offline||ready||new AudioContext({latencyHint:'interactive'})
    const limit=ctx.createDynamicsCompressor()
    limit.threshold.value=-11;limit.knee.value=7;limit.ratio.value=5
    limit.attack.value=.003;limit.release.value=.138
    limit.connect(ctx.destination)
    master=gain(0,limit);fxBus=gain(fx,master)
    ensemble=orchestra(ctx,master)
    transport=conductor(ensemble,observe)
    transport.volume(music,fx)
    effects=voices(ctx,ensemble)
    effects.volume(fx)
    field=landscape(ctx,fxBus)
  }
  function toggle(on){
    try{return activate(on)}catch(error){
      if(offline)throw error
      enabled=false
      return false
    }
  }
  function activate(on){
    if(!offline&&!globalThis.AudioContext)return false
    enabled=!!on
    if(!ctx&&on&&!opening&&!connect())build()
    if(!ctx)return
    if(on&&!offline&&ctx.state!=='running')ctx.resume().catch(()=>{})
    const n=time()
    master.gain.setTargetAtTime(on?level:0,n,on?.047:.021)
  }
  function setWorld(w){
    world=w
    const n=ctx?time():0
    transport?.reset(n)
    effects?.reset()
    ensemble?.reset?.()
    prior='';lastStep=-1;previous=0;field?.reset(n)
  }
  function volume(v,score=music,action=fx){
    const clamp=v=>Math.max(0,Math.min(1,v))
    level=clamp(v);music=Math.min(2,Math.max(0,score));fx=clamp(action)
    if(!ctx)return
    const n=time()
    transport.volume(music,fx)
    effects.volume(fx)
    fxBus.gain.setTargetAtTime(fx,n,.027)
    master.gain.setTargetAtTime(enabled?level:0,n,.023)
  }
  function tick(s,w=world){
    if(!ctx||!enabled||!s.ford)return
    if(w&&w!==world)setWorld(w)
    cursor=s.tick/60
    const n=time(),f=s.ford
    const c=s.hunt
    const near=!c.court&&!f.disabled&&!f.ledge&&Math.hypot(s.x-f.start,s.y-f.y)<265
    const k=near?Math.max(0,1-Math.abs(f.phase-155)/112):0
    const quiet=near&&f.phase>47&&f.phase<150
    transport.tick(world,s,n,quiet)
    const tr=transport.tonic-50
    effects.tick(s,n,quiet,tr,transport.call)
    if(world)field.tick(world,s,n,{quiet,near,shadow:k,region:transport.info().region})
    const play=(id,midi,gain,length,delay=0,pan=0)=>ensemble.play(id,n+delay,midi+tr,gain*fx,length,pan)
    if(k>.05&&previous<=.05){
      play('deep',31,.121,3.5)
      play('veil',40,.09,3.3,.08)
    }
    const crown=!c.court&&f.friend&&f.citadel&&Math.hypot(s.x-f.citadel.x,s.y-f.citadel.y)<34
    const event=f.ledge?f.friend?'nest':'sky':crown?'crown':f.missed?'fall':f.crossing?'run':''
    if(prior!==event){
      if(event==='sky'||event==='nest'){
        const notes=event==='sky'?[50,57,64,69,74]:[74,81,83,88]
        notes.forEach((m,i)=>play(i===0?'bow':'lute',m,.184/(i+1)**.29,3,i*.209,(i-2)*.16))
      }else if(event==='fall')play('deep',42,.163,.87)
      else if(event==='crown'){
        play('bow',45,.127,2.8);play('lute',57,.135,1.8,.12);play('lute',64,.13,1.65,.24)
      }
    }
    const step=event==='run'?Math.floor(f.age/24):-1
    if(step!==lastStep&&step>=0)play('lute',[57,62,64,65,69,72,74,76,77,81,84,86][step%12],.076,1.25)
    lastStep=step;prior=event;previous=k
  }
  function linger(s){
    if(enabled&&ctx&&world&&!offline)transport.tick(world,s,ctx.currentTime,false,true)
  }
  function close(){
    enabled=false
    if(opening){opening.close().catch(()=>{});opening=null}
    if(!ctx)return
    field?.close()
    field=null
    if(!offline)ctx.close()
    ctx=null;enabled=false
  }
  return {toggle,tick,linger,volume,setWorld,close,info:()=>transport?.info()}
}

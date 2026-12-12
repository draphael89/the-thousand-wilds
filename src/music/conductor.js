// The simulation decides where we are and who is listening. The audio
// clock decides the precise start of each note. Never time a tremolo or
// a point of contact by counting requestAnimationFrame callbacks.
import {reply} from './calls.js'
import {compose} from './composition.js'
import {musicSite} from './locality.js'

// Native and Tone timing probes each cleared 153–192 ms stalls at this
// value. Use it for the score alone. Defensive cues never wait for a beat.
const ahead=.225
const same=(a,b)=>a?.site===b?.site&&a?.region===b?.region
export function conductor(orchestra, observe){
  let cue,song,next=0,bar=0,seed,phase=1,energy=0,level=1,held=null
  let previous=-1000,ready=0,lastCheck=-10,last=-1,dug=-1,quieted=false,duckLevel=1
  let queue=[],playing=[]
  let tonic=50,call=[2,10,7,12,14,12],lastBird=-99,fx=1
  const visits=new Map()
  const send=(kind,fields)=>{if(observe)observe({kind,...fields})}
  function fade(v,at,length){
    if(v.until<=at)return
    v.handle.fade(at,length)
    v.until=Math.min(v.until,at+length)
  }
  function cut(now,length){
    // A quiet bar change can be overtaken by a charge or by the crossing
    // before either was heard. Only the audio clock retires its handles.
    for(const v of playing)fade(v,now,length)
    queue=[]
  }
  function reset(now=0){
    cut(now,.15);playing=playing.filter(v=>v.until>now)
    seed=null;visits.clear()
    cue=null;song=null;held=null
    lastCheck=previous=-1;last=dug=-1
    bar=0;next=0;phase=1;energy=0;ready=0
    duckLevel=1;quieted=false;lastBird=-99
  }
  function start(world,c,setting,at,urgent=false){
    const prior=cue
    const continueLine=!urgent&&prior?.region===setting.region
    if(prior&&prior.site!==setting.site&&!prior.hard){
      visits.set(prior.region+'/'+prior.site,bar)
      if(visits.size>128)visits.delete(visits.keys().next().value)
    }
    // A new address along a ridge changes the next bar but keeps the
    // unfinished sentence and its player's sustain.
    if(!continueLine)cut(at,urgent?.16:.58)
    cue=setting;held=null;next=at
    bar=setting.hard?0:continueLine?bar:visits.get(setting.region+'/'+setting.site)||0
    phase=c.court?.species?c.foes[0]?.phase||1:1
    song=setting.region==='rest'?null:compose({seed,cause:world.era.cause,cycle:c.run.cycle,...setting})
    if(song){tonic=song.tonic;call=song.call}
    send('enter',{at,bar,...cue,title:song?.title,bpm:song?.bpm,tonic})
  }
  function measure(c){
    const active=c.court?(c.phase==='duel'||c.phase==='awaken'?1:0):energy
    const period=60/song.bpm
    const notes=song.bar(bar,active,phase)
    const downbeat=next
    for(const note of notes){
      queue.push({...note,time:downbeat+note.at*period,seconds:note.len*period})
    }
    if(!cue.hard&&active<.11&&next-lastBird>=5.1){
      const bird=reply(seed,cue,song,bar,notes)
      if(bird){
        queue.push({...bird,time:downbeat+bird.at,id:'bird'})
        queue.sort((a,b)=>a.time-b.time)
      }
    }
    send('bar',{at:downbeat,bar,phase,energy:active,site:cue.site,notes:notes.length})
    next+=song.beats*period
    bar++
  }
  function duck(c,now,silent,idle){
    let k=1,wait=0
    // Let a moving body, a hiss of displaced air or the first seconds of
    // the immense shadow cut through the entire orchestra, including tails.
    if(!idle)for(const e of c.events){
      if(e.kind==='warning'){k=.38;wait=.26}
      else if(e.kind==='tell'&&k>.65){k=.64;wait=.34}
      else if(['parry','uproot','shift','wound','break','dawn'].includes(e.kind)){k=.48;wait=.28}
    }
    if(k<1){dug=now+wait;duckLevel=k}
    if(now>=dug)duckLevel=1
    const amount=level*(silent?.16:duckLevel)
    if(amount!==last||silent!==quieted){
      orchestra.musicBus.gain.setTargetAtTime(amount,now,amount<last?.019:.184)
      last=amount;quieted=silent
    }
  }
  function tick(world,s,now,silent=false,idle=false){
    const c=s.hunt
    if(!world||!c)return
    if(world.seed!==seed||s.tick<previous){
      reset(now);seed=world.seed
    }
    if(playing.length)playing=playing.filter(v=>v.until>now)
    if(c.combat||silent||c.court)for(const v of playing)if(v.bird){
      fade(v,now,.036);v.bird=false
    }
    const gap=Math.max(0,Math.min(s.tick-previous,10))
    energy+=((c.combat?1:0)-energy)*(1-Math.exp(-gap/(c.combat?19:105)))
    if((c.phase&&c.phase!=='duel'&&c.phase!=='awaken'&&c.phase!=='road')||
      cue?.hard&&!c.court&&!c.combat)energy=0
    previous=s.tick
    if(now>=lastCheck+.1||c.court||cue?.hard||s.ford.ledge||s.ford.crossing||!cue||!s.tick){
      const setting=musicSite(world,s,cue)
      lastCheck=now
      if(same(cue,setting)){held=null;cue=setting}
      else if(!cue||cue.hard||setting.hard){
        start(world,c,setting,now+.018,true)
      }else if(!same(held,setting)){
        if(held?.region!==setting.region)ready=now+(setting.region===cue.region?.77:.36)
        held=setting
      }
    }
    duck(c,now,silent,idle)
    if(!song)return
    // Sleeping tabs must never dump missed measures into the first frame.
    if(next<now-.24){
      cut(now,.09);next=now+.025
    }
    if(next<=now+ahead){
      if(held&&next>=ready)start(world,c,held,Math.max(now+.008,next))
      phase=c.court?c.foes[0]?.phase||1:1
      if(song)measure(c)
    }
    while(queue.length&&queue[0].time<=now+ahead){
      const e=queue.shift()
      if(e.time<now-.065)continue
      const n=Math.max(now,e.time)
      if(e.id==='bird'){
        if(quieted||energy>.11||c.combat||n-lastBird<5.1||!fx)continue
        for(const [i,midi] of e.notes.entries()){
          const at=n+i*e.delay
          const handle=orchestra.play('flock',at,midi,e.gain*fx,.175,e.pan)
          if(handle)playing.push({bird:true,handle,until:at+.175})
        }
        lastBird=n
        send('bird',{at:n,site:cue.site,pitches:e.notes})
        continue
      }
      const handle=orchestra.music(e.id,n,e.midi,e.gain,e.seconds,e.pan,e)
      if(handle)playing.push({handle,until:n+e.seconds})
      if(observe)send('note',{...e,start:n,site:cue.site})
    }

  }
  return {
    tick,reset,
    volume(v,effects=fx){level=v;fx=effects},
    get call(){return call},
    get tonic(){return tonic},
    info(){return {seed,...cue,bar,bpm:song?.bpm,signature:song?.beats,tonic,title:song?.title,phase,energy}}
  }
}

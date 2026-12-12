// Combat action sounds are short envelopes on pitched resonances and
// filtered air. The event determines the sound, never the render frame.
import {makeRng} from './vendor/rng.js'
const {min,max,abs,floor,hypot}=Math
// Vocal folds closing under pressure into a short, turbulent exhalation.
// Formants stay still as pitch bends. A distant rack cracking against a
// branch sits above the intake; the charge itself gets no ascending synth.
function throat(ctx,huge=false){
  const hz=ctx.sampleRate
  const voice=ctx.createBuffer(1,Math.round(hz*(huge?.94:.69)),hz)
  const out=voice.getChannelData(0),r=makeRng(huge?6834:53388)
  const pipes=(huge?[[189,52],[397,77],[890,161],[1780,230]]:[[434,77],[849,110],[1610,255],[3310,540]]).map(([f,b])=>{
    const radius=Math.exp(-Math.PI*b/hz)
    const g=2*radius*Math.cos(2*Math.PI*f/hz)
    let before=0,last=0
    return pressure=>{
      const y=pressure+g*last-radius*radius*before
      before=last;last=y
      return y*(1-radius)
    }
  })
  let peak=0,phase=0,breath=0,jitter=0
  for(let j=0;j<out.length;j++){
    const t=j/hz,u=j/out.length
    const dust=r.signed()
    jitter=jitter*.984+.016*dust
    const pressure=Math.sin(Math.PI*u)**.89
    const pitch=(huge?57:124)*(1+.13*Math.sin(u*4.6)+.42*jitter+.035*Math.sin(39*t)+.012*Math.sin(76*t))
    phase=(phase+pitch/hz)%1
    const cord=phase<.31?Math.sin(phase*10.13)**2:0
    const wind=dust*(.46+.21*Math.sin(42*t)+.25*Math.sin(18*t))
    breath=breath*.89+wind*.11
    const source=wind*.59+breath*.8+pressure*(cord-.15)*(.86+dust*.31)
    const shaped=pipes[0](source)*.31+pipes[1](source)*.69+pipes[2](source)*.92+pipes[3](wind)*.84
    out[j]=pressure*Math.tanh(shaped*2.2)
    peak=Math.max(peak,Math.abs(out[j]))
  }
  for(let j=0;j<out.length;j++)out[j]/=peak
  return voice
}

export function voices(ctx,ensemble){
  const {play,bus}=ensemble
  const air=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
  const buffer=air.getChannelData(0),r=makeRng(9664)
  for(let i=0;i<buffer.length;i++)buffer[i]=r()*2-1
  let volume=1,transposition=0,answer=[74,76,74]
  let footsteps=0,previous=0,heart=0
  const once=new Map(),calls=new Map()
  function breathe(n,pan,large){
    if(!calls.has(large))calls.set(large,throat(ctx,large))
    const source=ctx.createBufferSource(),gain=ctx.createGain()
    source.buffer=calls.get(large)
    gain.gain.value=.28*volume
    source.playbackRate.value=large?.98:1.025
    source.connect(gain);gain.connect(bus(pan,true))
    source.start(n)
    source.onended=()=>gain.disconnect()
  }
  const fall=(g,n,level,length,attack)=>{
    g.gain.setValueAtTime(.00001,n)
    g.gain.exponentialRampToValueAtTime(level,n+attack)
    g.gain.exponentialRampToValueAtTime(.00001,n+length)
  }
  function voice(n,pan){
    const rise=(f,last,length,gain,shape='sine',delay=0,attack=.009)=>{
      const t=n+delay
      const src=ctx.createOscillator(),g=ctx.createGain()
      src.type=shape;src.frequency.setValueAtTime(f,t)
      src.frequency.exponentialRampToValueAtTime(last,t+length)
      fall(g,t,max(.00001,gain*volume),length,attack)
      src.connect(g);g.connect(bus(pan,shape==='sine'))
      src.start(t);src.stop(t+length+.01);src.onended=()=>g.disconnect()
    }
    const rustle=(f,last,length,gain,attack=.025,delay=0,q=.95)=>{
      const t=n+delay
      const src=ctx.createBufferSource(),bp=ctx.createBiquadFilter(),g=ctx.createGain()
      src.buffer=air
      bp.type='bandpass';bp.Q.value=q
      bp.frequency.setValueAtTime(f,t)
      bp.frequency.exponentialRampToValueAtTime(last,t+length)
      fall(g,t,max(.00001,gain*volume),length,attack)
      src.connect(bp);bp.connect(g);g.connect(bus(pan,false))
      src.start(t,r()*.33);src.stop(t+length+.01)
      src.onended=()=>g.disconnect()
    }
    const note=(id,midi,gain,len,delay=0)=>play(id,n+delay,midi+(['bow','lute','reed','deep','veil'].includes(id)?transposition:0),gain*volume,len,pan)
    return {rise,rustle,note}
  }
  function event(s,e,n){
    const {kind,x,y}=e
    const tick=s.tick
    // Several creatures can be reached by the same sweep.
    if(once.get(kind)===tick)return
    once.set(kind,tick)
    const {rise,rustle,note}=voice(n,(x-s.x)/224)
    if(kind==='strike'){
      const high=e.index===1,big=e.index===2
      const pitch=e.boosted?1.4:1
      rustle(high?730:big?2060:1550,high?4470:182,big?.41:.255,big?.38:.24,big?.078:.038)
      rustle(335,143,.35,big?.48:.31,.045,.02)
      rise((high?346:big?258:282)*pitch,(high?932:130)*pitch,big?.46:.24,.084,'triangle',.024,.032)
      if(e.boosted)note('lute',81,.115,.66,.01)
    }else if(kind==='impact'||kind==='break'){
      const big=e.heavy||kind==='break'
      rustle(3570,310,.16,big?.42:.29,.002)
      rise(big?161:182,46,big?.38:.19,big?.285:.14,'triangle')
      if(big)note('drum',34,.222,.45)
      else rustle(1025,257,.131,.22,.008,.021)
      if(kind==='break'){
        rustle(6610,1340,.73,.23,.017)
        note('lute',67,.14,.86)
      }
    }else if(kind==='deflect'){
      note('hoof',68,.12,.21)
      rise(667,482,.14,.128,'triangle')
    }else if(kind==='guard'){
      rustle(1330,5830,.19,.23,.044)
      rise(554,1108,.22,.088,'sine',0,.047)
    }else if(kind==='parry'){
      rise(210,64,.51,.34)
      rustle(6280,990,.41,.33,.003)
      note('drum',44,.25,.5)
      for(const [i,t] of [69,76,86,93].entries())note('lute',t,.166/(i+1)**.41,.91,i*.021)
      rise(879,1318,.47,.085,'sine',.054)
    }else if(kind==='evade'||kind==='dash'){
      const perfect=kind==='evade'
      rustle(perfect?844:1586,perfect?5130:153,.39,.32,.034)
      rise(perfect?380:249,perfect?1174:99,.31,.10,'sine')
      if(perfect)note('lute',82,.185,.73)
    }else if(kind==='kindle'||kind==='mend'){
      rise(243,880,.39,.09,'sine',0,.088)
      rustle(540,2306,.53,.21,.12)
    }else if(kind==='flare'){
      rustle(226,4510,.67,.37,.056)
      note('lute',74,.18,1.5)
      note('lute',81,.15,1.5,.07)
      rise(1450,826,.48,.048,'sine',.01,.034)
    }else if(kind==='wound'||kind==='fall'){
      const down=kind==='fall'
      rustle(2204,130,down?1.1:.34,.45,.005)
      note('drum',32,.34,.57)
      rise(213,down?38:96,down?1.7:.53,.23,'triangle',.01,.031)
      if(down)note('bow',38,.16,2.7)
    }else if(kind==='alarm'){
      rustle(1240,2630,.19,.16)
      rise(223,520,.16,.062,'triangle',0,.037)
    }else if(kind==='tell'){
      if(e.name==='charge'){
        // Hooves score the grass. Two high partials of the same roar
        // climb together, then stop short of the moment of release.
        const high=e.kindName==='hart'
        for(let i=0;i<2;i++){
          note('hoof',high?52:37,.23,.36,i*.14)
          rustle(734,184,.34,.24,.027,i*.15)
        }
        breathe(n+.023,(x-s.x)/224,!high)
        rustle(220,410,.68,.16,.22,.042,1.48)
        note('hoof',64,.087,.32,.394)
      }else if(e.name==='briars'||e.name==='blossoms'){
        rustle(450,3550,.71,.29,.29)
        for(let j=0;j<4;j++)note('hoof',48+j*6,.114,.22,j*.085)
      }else if(e.kindName==='cairn'||e.kindName==='saint'){
        rustle(191,774,.65,.33,.15)
        rise(115,177,.7,.13,'triangle',0,.22)
      }else if(e.kindName==='vesper'){
        rise(64,167,.78,.21,'triangle',0,.17)
        rise(122,305,.78,.13,'triangle',0,.17)
        rustle(191,1131,.79,.38,.21)
      }else{
        rustle(340,1471,.54,.21,.19)
        rise(247,493,.36,.057,'sine',0,.093)
      }
    }else if(kind==='warning'){
      // A short intake. The player can hear the moment the pose goes still.
      rise(588,554,.115,.071,'triangle',0,.007)
      note('hoof',72,.158,.096)
      rustle(3100,6620,.18,.13,.04)
    }else if(kind==='lunge'||kind==='bound'){
      rustle(810,142,.55,.43,.057)
      note('drum',43,.20,.65)
      if(s.hunt.court){
        note('hoof',53,.24,.32,.11)
        note('hoof',48,.26,.42,.17)
      }
    }else if(kind==='land'||kind==='uproot'||kind==='quake'||kind==='sprout'){
      const big=kind!=='land'
      const crack=kind==='uproot'||kind==='sprout'
      note('drum',big?33:46,big?.31:.17,.75)
      rise(185,48,big?.64:.41,big?.23:.128,'triangle')
      rustle(1260,169,.66,big?.57:.31)
      if(crack)for(let j=0;j<6;j++)note('hoof',59+(j%3)*7,.21,.26,j*.052)
      if(kind==='uproot')for(const [i,m] of [62,69,74,81].entries())note('lute',m,.18,.97,.033*i)
    }else if(kind==='volley'){
      rustle(5741,514,.49,.26,.052)
      rise(1180,413,.38,.112,'triangle')
    }else if(kind==='shatter'||kind==='shift'||kind==='wake'){
      const big=e.boss||kind!=='shatter'
      rustle(1135,big?112:367,big?1.32:.58,.43,.028)
      rustle(4474,1915,.8,.103)
      if(big){
        note('drum',36,.25,.85)
        note('bow',38,.165,1.77)
        note('bow',45,.10,1.46,.062)
        if(kind!=='shatter')rise(105,212,.81,.14,'triangle',.073,.24)
      }else note('lute',74,.11,.67)
    }else if(['clear','dawn','recover','gift','absorb'].includes(kind)){
      const major=kind==='dawn'||kind==='clear'
      // Complete the three-note call that was cut short at the start
      // of the fight. Its last D follows this world's own tonal centre.
      if(major){
        note('deep',38,.146,2.48);note('bow',57,.106,2.12,.064)
        for(const [i,m] of answer.entries()){
          const t=[.022,.289,.54][i]
          note('reed',m,i===2?.164:.124,i===2?1.31:.27,t)
          note('lute',m-12,.171,1.4,t+.029)
        }
        note('lute',kind==='dawn'?66:65,.096,1.69,.61)
      }else {
        const notes=kind==='absorb'?[76]:[62,69,74]
        notes.forEach((m,j)=>note('lute',m,.10,1.5,j*.077))
      }
    }
  }
  function tick(s,now,quiet,tr=0,call=null){
    transposition=tr
    if(call)answer=call.slice(3).map(v=>v+62)
    if(volume<=0)return
    const c=s.hunt
    if(!c)return
    if(s.tick<previous){once.clear();heart=0}
    for(const e of c.events)event(s,e,now)
    const site=s.ford
    if(s.moving&&abs(s.stride-footsteps)>13&&!site.crossing){
      footsteps=s.stride
      const {note,rustle}=voice(now,0)
      const ground=c.court?.key
      if(ground==='grotto'||ground==='ridge'||ground==='citadel')note('hoof',65,.054,.115)
      else rustle(r.range(440,835),164,.175,.086,.01)
    }
    if(c.hp<=2&&c.hp>0&&c.combat&&s.tick>heart){
      heart=s.tick+(c.hp===1?38:55)
      play('drum',now,34,.14*volume,.41)
      play('drum',now+.115,30,.106*volume,.5)
    }
    previous=s.tick
  }
  return {tick,volume:v=>{volume=v},reset:()=>{once.clear();previous=heart=footsteps=0}}
}

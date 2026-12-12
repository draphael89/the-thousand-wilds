// The missing hour. A sixth opens into the light, falls a third, then
// reaches for the octave. In D the keeper sings E C' A D' | E' D'.
// Indexing by bar lets a conductor change the forces without starting over.
import { hashString, makeRng } from '../vendor/rng.js'

const { abs, floor, min, max } = Math
const mod = (n, d) => ((n % d) + d) % d
const clamp = (x, a, b) => max(a, min(b, x))
const fit = (n, a, b) => n < a ? n + 12 * Math.ceil((a - n) / 12) : n > b ? n - 12 * Math.ceil((n - b) / 12) : n

// Relative to the home minor, in semitones. The basses are written as
// independent lines. The small voicings above them leave space for a solo.
const harmony = {
  m:   [ 0,  7, 12, 15, 19, 26], // i add9
  m7:  [-2,  7, 12, 15, 19, 24], // i / VII
  m5:  [-5,  3,  7, 12, 14, 19],
  VI:  [-4,  3,  8, 12, 15, 19], // VI maj7
  IV:  [-7,  0,  5,  9, 12, 19],
  IV6: [-3,  0,  5,  9, 12, 19],
  iv6: [-4,  0,  5,  8, 12, 19],
  VI6: [ 0,  3,  8, 12, 15, 19],
  i6:  [ 3,  7, 12, 15, 19, 26],
  iv:  [-7,  0,  5,  8, 12, 19],
  III: [ 3, 10, 15, 19, 22, 26],
  III3:[-5,  3, 10, 15, 19, 26], // III / V
  VII: [-2,  5, 10, 14, 17, 24],
  VII3:[ 2,  5, 10, 14, 17, 24],
  v:   [-5,  2,  7, 10, 14, 19],
  sus: [-5,  2,  7, 12, 14, 17],
  V:   [-5,  2,  7, 11, 14, 17],
  IIb: [ 1,  8, 13, 17, 20, 27],
  eye: [ 0,  7, 13, 17, 19, 25], // bII over the immovable tonic
  far: [-6,  1,  6, 10, 13, 18], // tritone substitution, abyss only
  I:   [ 0,  7, 12, 16, 19, 26],
  I3:  [ 4,  7, 12, 16, 19, 26],
  vi:  [-3,  4,  9, 12, 16, 21],
  ii:  [ 2,  9, 14, 17, 21, 26],
  sky: [-2,  5, 10, 14, 17, 21], // bVII maj7
}
const minor = [0, 2, 3, 5, 7, 8, 10]
const dorian = [0, 2, 3, 5, 7, 9, 10]
const dusk = [0, 1, 3, 5, 7, 8, 10]
const day = [0, 2, 4, 5, 7, 9, 11]
const degree = (scale, n) => 12 * floor(n / 7) + scale[mod(n, 7)]

// Grouping and attacks are in eighths. Each call occupies two bars, then
// leaves its final two bars to the individual site. Different melodies
// share the rise, fold and reach of the first four degrees.
const keeper = [1, 6, 4, 7, 8, 7]
const themes = {
  forest: {
    title:'The Hour in the Boughs', bpm:82, groups:[4, 4], solo:'reed', scale:minor,
    call:keeper, time:[1, 2, 5, 6, 10, 11, 15],
    changes:['m VI III3 VII','m VII3 III VI','iv m5 VI sus','VI VII m5 m'],
  },
  river: {
    title:'Where the Herons Wait', bpm:92, groups:[3, 3], solo:'lute', scale:dorian,
    call:[4, 8, 7, 4, 6, 3], time:[0, 1, 3, 5, 7, 9, 11],
    changes:['m7 IV m VII','IV VII m5 m','v VII IV IV','VII IV sus m'],
  },
  ridge: {
    title:'Names Worn Smooth', bpm:99, groups:[3, 2, 2], solo:'bow', scale:minor,
    call:[4, 7, 6, 4, 2, 3], time:[0, 3, 5, 6, 8, 10, 13],
    changes:['m5 VI III VII','III VII iv m5','VI m7 iv V','iv VII m5 m'],
  },
  grotto: {
    title:'The Ceiling Breathes', bpm:69, groups:[3, 3, 3], solo:'reed', scale:dusk,
    call:[7, 3, 4, 1, 0, 2], time:[0, 4, 5, 9, 12, 13, 16],
    changes:['m IIb iv m5','eye iv m5 m','VI IIb eye sus','iv IIb m5 m'],
  },
  citadel: {
    title:'An Empty Throne at Noon', bpm:78, groups:[3, 3, 2], solo:'bow', scale:minor,
    call:[7, 4, 6, 1, 2, 0], time:[0, 3, 4, 7, 10, 12, 15],
    changes:['m VII3 VI sus','III3 VI m7 VII','IIb iv VI V','iv V m5 m'],
  },
  sky: {
    title:'First Wing', bpm:102, groups:[3, 3, 3], solo:'reed', scale:dorian,
    call:[1, 6, 4, 7, 9, 8], time:[2, 3, 7, 8, 12, 14, 17],
    changes:['m III IV sky','III VII IV m','IV m7 III VII','IV sky sus m'],
  },
  salt: {
    title:'The Whale on the Roof', bpm:72, groups:[2, 3, 3], solo:'bow', scale:dorian,
    call:[0, 4, 1, 6, 5, 3], time:[0, 2, 4, 5, 10, 12, 15],
    changes:['m7 IV VII m','IV sky III m5','m VII3 III IV','sky IV sus m'],
  },
  bower: {
    title:'A Knock from Inside the Tree', bpm:107, groups:[3, 3], solo:'lute', scale:minor,
    call:[2, 6, 4, 7, 4, 2], time:[0, 1, 2, 4, 7, 8, 11],
    changes:['III VI m VII','VI m III3 VII','iv III3 VI sus','VI VII m5 m'],
  },
  basalt: {
    title:'Steps That Never Fell', bpm:103, groups:[3, 2, 3, 2], solo:'bow', scale:minor,
    call:[0, 4, 2, 6, 3, 2], time:[0, 3, 5, 8, 12, 15, 18],
    changes:['m VI VII m5','VI III VII3 m','III3 iv VI V','iv VII m5 m'],
  },
  abyss: {
    title:'Still Eight Lamps', bpm:63, groups:[3, 2, 2], solo:'veil', scale:dusk,
    call:[7, 2, 4, 1, 3, 0], time:[0, 3, 5, 7, 9, 11, 13],
    changes:['eye IIb iv m','IIb m VI eye','eye far IIb sus','iv IIb eye m'],
  },
  hart: {
    title:'Spring Behind the Mask', bpm:124, groups:[3, 3], solo:'reed', scale:minor,
    call:keeper, time:[0, 1, 2, 3, 7, 9, 11],
    changes:['m m VI VII','m5 VI iv V','III VII VI iv','VI iv V m'],
  },
  saint: {
    title:'The Weight of Two Hands', bpm:115, groups:[3, 2, 2], solo:'bow', scale:minor,
    call:[0, 4, 2, 6, 3, 2], time:[0, 3, 4, 5, 9, 10, 13],
    changes:['m VI m5 V','VI m7 IIb V','III3 iv VI sus','iv IIb V m'],
  },
  silk: {
    title:'Two Windows in the Dark', bpm:132, groups:[3, 3, 3], solo:'reed', scale:dusk,
    call:[7, 3, 4, 1, 5, 4], time:[0, 3, 5, 8, 12, 15, 17],
    changes:['m IIb iv m5','iv VI IIb V','eye iv m VI','IIb iv sus m'],
  },
  vesper: {
    title:'Eater of Hours', bpm:144, groups:[3, 3, 2], solo:'bow', scale:minor,
    call:[7, 4, 6, 1, 2, 0], time:[0, 3, 5, 6, 10, 11, 15],
    changes:['m VII3 VI V','m eye iv V','IIb m VI VII','IV iv sus m'],
  },
  dawn: {
    title:'What the Animals Kept', bpm:79, groups:[4, 4], solo:'reed', scale:day,
    call:keeper, time:[0, 2, 5, 6, 10, 11, 15],
    changes:['I IV sus I','I3 IV ii V','vi IV I3 sus','IV iv sus I'],
  },
}

// Answering figures. The first three pitches recall the local call or
// turn away from it. The latter half is a descent back to the next phrase.
const replies = [
  [4, 6, 7, 4, 2, 1], [7, 4, 2, 3, 1, 0], [6, 4, 3, 1, -1, 0],
  [2, 3, 4, 7, 6, 4], [4, 2, 1, 3, 2, 0], [7, 9, 8, 4, 6, 7],
  [2, 6, 4, 3, 1, 0], [4, 3, 1, 2, 4, 6], [2, 1, -1, 0, 2, 4],
]
const places = {
  deep:[32,49], bow:[43,76], lute:[46,81], reed:[58,84], veil:[46,84],
  drum:[34,55], seed:[58,67],
}
const levels = { deep:0.076, bow:0.083, lute:0.108, reed:0.079, veil:0.051, drum:0.124, seed:0.034 }
const chair = { deep:-0.07, bow:0.19, lute:-0.36, reed:0.12, veil:0.39, drum:0.02, seed:0.44 }
const isBattle = name => ['hart','saint','silk','vesper'].includes(name)

// The pitch collection follows borrowed chords. A raised leading tone
// belongs to V only. The next line is free to return to the modal seventh.
function collection(scale, chord) {
  if (chord === 'V') return scale === day ? day : [0, 2, 3, 5, 7, 8, 11]
  if ((chord === 'IV'||chord==='IV6') && scale !== day) return dorian
  if (chord === 'iv'||chord==='iv6') return minor
  if (chord === 'eye' || chord === 'IIb') return dusk
  if (chord === 'far') return [1, 3, 5, 6, 8, 10, 11]
  return scale
}

// Trace one line through all its targets. Penalise changing direction
// against the written contour, repeating a pitch, or jumping an octave to
// reach an inversion. Keep the best route to each note until the cadence.
function lead(options, melodic = false) {
  let paths = [{ score:0, notes:[] }]
  for (const [target, candidates] of options) {
    paths = candidates.map(([pitch, cost]) => {
      let winner, score = Infinity
      for (const path of paths) {
        const move = pitch - (path.notes.at(-1) ?? pitch)
        const wanted = target - (path.target ?? target)
        const loss = path.score + abs(move - wanted) * 0.45 + max(0, abs(move) - 7) ** 2
          + (melodic && !move && path.notes.length ? 3.4 : move * wanted < 0 ? 2 : 0)
        if (loss < score) { score = loss; winner = path }
      }
      return { score:score + cost, target, notes:[...winner.notes, pitch] }
    })
  }
  return paths.sort((a, b) => a.score - b.score)[0].notes
}

function sing(theme, chords, contour, times, written) {
  const size = theme.groups.reduce((a, b) => a + b)
  return lead(contour.map((n, j) => {
    const chord = chords[+(times[j] >= size)]
    const scale = collection(theme.scale, chord)
    n = clamp(n, -1, 10)
    const pitch = degree(scale, n)
    const members = harmony[chord].map(v => mod(v, 12))
    const choices = []
    for (let step = max(-1, n - 2); step <= min(10, n + 2); step++) {
      const note = degree(scale, step)
      const inChord = members.includes(mod(note, 12))
      const accent = times[j] % size === 0 || times[j + 1] - times[j] >= 3
      const cost = inChord ? 0 : accent || j === 5 ? 4.4 : 0.45
      if (written && step !== n) continue
      choices.push([note, abs(note - pitch) + cost])
    }
    return [pitch, choices]
  }), true)
}

function inflect(times, rng, amount) {
  const result = [...times]
  for (const i of [0, 2, 4, 5]) {
    if (!rng.chance(amount)) continue
    result[i] = clamp(times[i] + rng.pick([-1, 1]), i ? result[i - 1] + 1 : 0, result[i + 1] - 1)
  }
  return result
}

// A world remembers a particular way to sing the six-note call. Its contour
// and delivery recur even when the climate, metre and available players
// change. The leap is always answered by a fall and a second reach. Grant
// the last note to the landscape on a release rather than the guardian.
const cadences=[
  [0,2,3,6,8,10,14], [0,1,4,7,10,12,16], [0,3,4,5,9,12,15],
  [2,3,6,8,9,11,16], [1,3,4,7,11,13,16], [0,1.5,3,5,7,10,15],
  [2,4,5,7,8.5,11,15], [1,2,5,6,10,11,15]
]
const voices=[
  ['lute','reed','bow'],['reed','reed','lute'],['lute','bow','reed'],
  ['reed','lute','bow'],['bow','bow','reed'],['reed','bow','lute'],
  ['bow','reed','veil'],['reed','reed','bow']
]
function inheritance(family,cause){
  const r=makeRng(family^0x295021)
  const style=(family>>>23)&7
  const rhythm=(family>>>11)&7
  const open=[0,1,-1,2,0,1,2,1][(family>>>16)&7]
  const rise=open+r.pick([5,5,5,4])
  const bend=rise-r.pick([1,2,2,3,4])
  const goal=max(bend+1,min(9,r.pick([rise+1,7,7,6,5])))
  const settle=goal>6?7:goal<=4?2:4
  const leading=settle===7?r.pick([6,8,9]):r.pick([2,3,5,7])
  const timber=voices[style].slice()
  // The departing people take their reed with them. Hear it only after
  // the low string has answered. Flood songs still begin on the bank.
  if(cause==='exodus'&&style!==7)timber.splice(0,3,'bow','bow','reed')
  if(cause==='flood'&&timber[0]==='lute')timber.splice(0,3,'reed','lute','bow')
  return {style,rhythm,voices:timber,
    motif:rhythm===7?keeper:[open,rise,bend,goal,leading,settle],
    walk:cadences[rhythm], answering:r.chance(.69), space:r.int(0,5)}
}

function anatomy(seed, site, theme, cause, region) {
  const family = hashString('hour/' + seed)
  const voice = makeRng(family)
  const kin=inheritance(family,cause)
  const local = hashString(seed + '/song/' + site)
  const r = makeRng(local)
  const response = [...replies[(family + r.int(0, replies.length - 1)) % replies.length]]
  const lift = cause === 'flood' ? 1 : cause === 'exodus' ? -1 : 0
  response[0] += lift + r.pick([0, 0, 1, -1])
  response[1] += voice.pick([1, -1, 0])
  response[2] += r.pick([-1, 0, 1])
  response[3] += r.pick([-1, 0, 1])
  response[4] += r.pick([-1, 0, 1])
  const time = region === 'hart' ? theme.time : inflect(theme.call===keeper?kin.walk:theme.time, r, 0.53)
  const tail = inflect(theme.time, r, 0.93)
  let call = [...(theme.call===keeper?kin.motif:theme.call)]
  let solo = theme.solo
  // Open ground is crossed more quickly than a landmark. Put a local
  // inflection in the very first bar, before the player can walk past it.
  const country = site.startsWith('wild:') || site.startsWith('road:')
  const fragment = country || region === 'forest' && site !== 'forest'
  if (fragment) {
    const shift = r.pick([-2, -1, 0, 1, 2])
    const reflect = r.chance(0.44)
    // The path can keep the long leap, sing through it in steps, or
    // hold a height for a moment before answering from the hollow.
    if(country&&r.chance(.62)){
      const choice=r.pick([ [0,2,4,6], [1,4,6,5], [6,3,1,2], [7,6,4,2], [2,4,3,1] ])
      call=[...choice,...call.slice(4)]
      if(abs(call[4]-call[3])>4)call[4]=Math.round(.55*call[3]+.45*call[4])
    }
    call = call.map(n => (reflect ? 8 - n : n) + shift)
    call[2] += r.pick([-1, 0, 1])
    solo = r.pick([theme.solo, 'lute', 'bow'])
  } else if (theme.call === keeper) {
    // Keep the leap out of the wood and the return to the crown intact.
    const turn=voice.pick([-1,0,0,1])
    call[2]=clamp(call[2]+turn,call[0]+1,call[1]-1)
    if(cause==='exodus'&&region==='forest'&&kin.style%2===0)
      time.splice(0,7,2,3,6,7,9,12,15)
    if(region==='forest')solo=kin.voices[0]
    if(region==='dawn')solo=kin.voices[1]
  } else {
    // An arriving player may stay for only a bar. Preserve the second
    // tone as the landmark and vary the pickup and first answer around
    // it. A mountaintop and its brass guardian inherit the same inflection.
    const themeKey=theme.call.slice(0,4).join('/')
    const player=makeRng(family^hashString(themeKey))
    const shape=player.pick([-1,0,0,1,2])
    const pickup=player.pick([-2,-1,0,0,1,1,2])
    const safe=(i,change)=>{
      const a=call[i],b=call[1],u=clamp(a+change,-1,9)
      return a===b||Math.sign(u-b)===Math.sign(a-b)&&abs(u-b)<=6?u:a
    }
    call[0]=safe(0,pickup)
    call[2]=safe(2,shape)
    if(kin.rhythm%3!==0)call[3]=clamp(call[3]+player.pick([-1,0,1]),0,9)
    if(call[3]===call[2])call[3]=clamp(call[3]+Math.sign(theme.call[3]-theme.call[2]),0,9)
    if(!isBattle(region)&&!['abyss','grotto'].includes(region)){
      if(kin.style===5&&solo==='reed')solo='bow'
      if(kin.style===3&&solo==='lute')solo='reed'
    }
  }
  call[4] += r.pick([-1, 0, 0, 1])
  if (call[4] === call[5]) call[4] += Math.sign(theme.call[4] - theme.call[5])||1
  if(call[4]===call[3])call[4]+=call[4]>=7?-2:1
  if(call[4]===call[5])call[4]+=1
  if (country) call[5] += r.pick([-1, 0, 1])
  // Avoid an accidental register jump on one player's breath. Across
  // different voices a wide reply is still a useful compositional move.
  for(let i=1;i<call.length;i++)call[i]=clamp(call[i],call[i-1]-6,call[i-1]+6)
  return {
    // The tuning and position of the octave belong to the whole world.
    tonic:[50,53,48,51,55,52,49,54][family % 8],
    response, call, time, tail, local, kin, ripple:r.int(0, 3), country, fragment, solo,
    turn:r.pick([1, -1, 2, -2]), tempo:r.pick([-3, -1, 0, 1, 3]),
  }
}

function progression(theme, section, cause, r, phase) {
  const bass=r.fork(321)
  return theme.changes[section].split(' ').map((id, i) => {
    // The bass can stay under a neighbouring harmony or step round it.
    // The endpoints anchor changes of scene and calls across the valley.
    if(i===1||i===2){
      const under={IV:'IV6',iv:'iv6',VI:'VI6',m:'i6',m5:'m7',IIb:'eye',eye:'IIb',I:'I3'}
      if(under[id]&&bass.chance(.31))return under[id]
    }
    if (i === 0 || i === 3) return id
    if (id === 'iv' && cause === 'flood' && theme.scale === minor && phase === 1) return 'IV'
    if (id === 'VII' && r.chance(0.4)) return 'VII3'
    if (id === 'III' && r.chance(0.4)) return 'III3'
    if (id === 'm' && r.chance(0.42)) return 'm5'
    if (id === 'VI' && phase === 2 && r.chance(0.5)) return 'iv'
    return id
  })
}

// A four-bar sentence. Parts rotate between a statement, rising sequence,
// inversion, recitative and reprise. Only the first appearance is literal.
// On a long vigil there are unaccompanied calls and entire empty measures.
function sentence(theme, region, dna, cause, cycle, phrase, phase) {
  const battle = isBattle(region)
  const form = battle ? [0,1,2,0,3,1,2,3] : [0,1,2,3,0,2,1,3,2,0,1,3]
  const part = mod(phrase, form.length)
  const section = form[part]
  const reprise = phrase > 0 && section === 0
  const sparse = !battle && (part === 4 || part === 8)
  const stream = makeRng(dna.local ^ hashString(cycle + '/' + phrase))
  const changes = progression(theme, section, cause, stream, phase)
  const nextSection=form[(part+1)%form.length]
  const nextChord=theme.changes[nextSection].split(' ')[0]
  // Resolve an exposed inner voice over the actual boundary. Recreate
  // only the previous plan's final pitch so random access stays O(1).
  const line=(progression,section)=>progression.map((id,j)=>{
    const target=[9,10,12,10][j]-(section===2?4:0)
    return [target,harmony[id].slice(1,5).map(n=>[n,abs(n-target)*.55])]
  })
  const sequence=line(changes,section)
  let middle=lead(sequence)
  if(phrase>0&&!battle&&!sparse){
    const prevSection=form[mod(part-1,form.length)]
    const prior=progression(theme,prevSection,cause,makeRng(dna.local^hashString(cycle+'/'+(phrase-1))),phase)
    const last=lead(line(prior,prevSection))[3]
    if(abs(last-middle[0])>7){
      const choices=sequence[0][1].filter(([n])=>abs(n-last)<=7)
      if(choices.length){
        sequence[0][1]=choices
        sequence[3][1]=[[middle[3],0]]
        middle=lead(sequence)
      }
    }
  }
  let call = dna.call, time = dna.time
  let answer = dna.response, tail = dna.tail
  const pitchTurn = stream.pick([1, -1, dna.turn])
  if (section === 1) {
    call = call.map((n, i) => n + (i < 4 ? dna.turn : pitchTurn))
    answer = [...answer.slice(0, 3), ...stream.pick(replies).slice(3)]
  } else if (section === 2) {
    call = call.map(n => 8 - n)
    answer = stream.pick(replies)
  } else if (section === 3) {
    call = [answer[0], answer[1], answer[2], 6, 4, 3]
    answer = [4, 6, 4, 2, 1, 0]
  }
  if (phrase || cycle) {
    if (phrase || region !== 'hart') time = inflect(time, stream, 0.51)
    tail = inflect(tail, stream, 0.67)
  }
  if (region === 'vesper' && (phase === 2 || section !== 0)) {
    // The three hours return, but Vesper forces all of them into his metre.
    call = [dna.kin.motif, themes.saint.call, themes.silk.call, dna.kin.motif][section]
  }
  const fixed = section === 0 && !sparse && !dna.fragment
  const first = sing(theme, changes, call, time, fixed)
  const second = sing(theme, changes.slice(2), answer, tail, false)
  const leadId = region==='hart'&&phrase?'bow':sparse ? 'lute' : reprise && dna.solo !== 'bow' ? 'bow' : dna.solo
  const secondId = region==='hart'?'bow':region==='forest'&&!dna.fragment&&!phrase ? dna.kin.voices[2] : region === 'vesper' ? 'reed' : region === 'saint' ? 'bow'
    : leadId === 'lute' ? 'reed' : leadId === 'veil' ? 'bow'
    : section === 1 || section === 3 ? 'lute' : leadId
  return { first, second, time, tail, leadId, secondId, middle, changes, section, sparse, part,kin:dna.kin,nextChord }
}

// Asymmetric figures share a low open course. The thumb walks in contrary
// motion to the melody. Higher strings may ring into the following group.
const thumbs = [
  [[1, 0], [3, 1], [4, 2.5], [2, 3]],
  [[2, 0], [1, 1.5], [3, 2], [5, 3.5]],
  [[1, 0], [4, 1], [2, 2], [3, 3.5]],
  [[3, 0], [2, 0.5], [1, 2], [4, 3]],
]
const dynamic = [0.81, 1, 0.75, 1.06, 0.81, 0.68]

function melody(write, plan, b, size, scale, volume, battle, changed, region, phrase, r, tonic) {
  const early = b < 2
  const line = early ? plan.first : plan.second
  const time = early ? plan.time : plan.tail
  const id = early ? plan.leadId : plan.secondId
  const lift = id === 'bow' || id === 'veil' || tonic + max(...line) + 12 > places[id][1] ? 0 : 12
  const firstCharge = region === 'hart' && !phrase && early
  const empty = !battle && (plan.sparse && !early || plan.part === 11 && b === 3 ||
    plan.part === 2 && early || plan.part === 6 && !early)
  if (empty) return
  for (let j = 0; j < line.length; j++) {
    const t = time[j] - size * (b % 2)
    if (t < 0 || t >= size) continue
    if (firstCharge && t + size * b >= 3) continue
    if (j && line[j] === line[j - 1] && time[j] - time[j - 1] <= 1) continue
    if (plan.sparse && (j === 2 || j === 4)) continue
    const p = line[j] + lift
    let len = time[j + 1] - time[j]
    if (line[j + 1] === line[j] && len <= 1) len = time[j + 2] - time[j]
    if (firstCharge) len = min(len, 3.7 - t)
    const v = volume * dynamic[j] * (early ? 1 : 0.9)
    const grace = j === 3 && len >= 2 && (changed || (phrase && !plan.sparse && r.chance(0.23)))
    // One breath, with a turn stealing its time from the main note.
    const ornament = grace ? min(0.31, len * 0.16) : 0
    if (grace) {
      const above = scale.find(x => x > mod(p, 12)) ?? 12
      write(id, t, p + above - mod(p, 12), v * 0.55, ornament * 1.06)
    }
    const short = region === 'basalt' && j !== 3 || region === 'bower' && early
    const hold = (len - ornament) * (short ? 0.64 : j === 5 ? 0.77 : len > 2 && j !== 3 ? 0.87 : 1.055)
    const handoff=region==='forest'&&early&&!phrase&&!plan.sparse&&id===plan.kin.voices[0]&&j>=3
    const voice=handoff?plan.kin.voices[1]:id
    const pitch=handoff&&voice!==id?line[j]+(voice==='bow'?0:12):p
    write(voice, t + ornament, pitch, v * (voice === 'lute' ? 0.97 : 1), hold,undefined,true)
    if (battle && changed && (j === 1 || j === 3 || j === 5) && id !== 'lute') {
      const partner = region === 'silk' || region === 'vesper' ? 'veil' : 'bow'
      write(partner, t, line[j] + (lift ? 0 : 12), v * 0.58, len * 0.95, -0.24)
    }
  }
}

// The footwork is written separately from the tune. Keep the brightest
// transients away from the pitch and double strike of the warning sounds.
function footwork(write, region, b, shape, changed, force, solo, groups) {
  const hit = (at, pitch, amp) => write('drum', at, pitch, amp * force, pitch < 42 ? 2.1 : 0.91)
  const air = (at, amp) => write('seed', at, 61 + (b % 2) * 3, amp * force, 0.58)
  const cut = (at, course, amp, span = 0.91) => write('bow', at, shape[course], amp * force, span, -0.27)
  const pick = (at, course, amp) => {
    if (solo !== 'lute') write('lute', at, shape[course], amp, 2.35, -0.32)
  }
  switch (region) {
    case 'hart':
      // A long step and a short one. In the second phase the drum
      // gallops in two against the bow's three even downstrokes.
      hit(0, 37, .85)
      hit(3, 43, .51)
      if (changed && b % 2 === 0) hit(5.5, 52, .28)
      if (b===1 || changed) air(4.5, .32)
      if (changed) {
        cut(0, 0, 0.93)
        cut(2, 1, 0.86)
        cut(4, b % 2 ? 2 : 0, 0.98)
        if (b !== 3) cut(5, 1, 0.61, 0.69)
      } else {
        cut(0, 0, 0.73, 1.64)
        cut(3, 1, 0.67)
      }
      if(!changed&&b===3)pick(4, 3, .36)
      break
    case 'saint':
      // The hands exchange weight in seven. The last accent often
      // disappears, leaving a ledge of silence after the descending hand.
      hit(0, 35, 1.04)
      hit(changed ? 2 : 3, 43, 0.92)
      if (b !== 3) hit(changed ? 4 : 5, 37, 0.84)
      cut(0, 0, 0.83, 1.86)
      cut(changed ? 2 : 3, 1, 0.74, 1.12)
      if (changed) {
        cut(4, 0, 0.98, 1.43)
        hit(5.5, 46, 0.52)
        hit(6, 52, 0.38)
      }
      if (b % 2 === 0) write('veil', 2.5, shape[4], 0.81, 4.7, 0.45)
      break
    case 'silk':
      // A fan of upper notes folds toward the centre. The low instrument
      // inhales across the bar, with almost no audible percussion.
      hit(0, 41, 0.81)
      for (let g = 0; g < 3; g++) {
        const t = 3 * g
        air(t + 1.5, 0.37)
        pick(t, 4 - g, 0.6)
        pick(t + 2, 1 + g, 0.48)
        if (changed) {
          pick(t + 1, 5 - g, 0.41)
          cut(t + 2, 1, 0.52, 0.76)
        }
      }
      if (changed) hit(6, 47, 0.66)
      write('veil', 1, shape[3] + 12, 0.62, 6, -0.29)
      break
    case 'vesper': {
      // Bring the earlier guardians' gestures up through the low register.
      // The extra semitone appears before the shadow, then falls inward.
      const accents = changed ? [[0, 3, 6], [0, 2, 4, 7], [0, 2, 5], [0, 3, 5]][b] : [0, 3, 6]
      for (const [i, t] of accents.entries()) {
        hit(t, i % 2 ? 42 : 34, i ? 0.82 : 1.05)
        cut(t, i % 2, 0.86, 1.3)
        if (changed && t < 7) {
          cut(t + 1, 2, 0.54, 0.67)
          if (b === 2) pick(t + 0.5, 4 - i, 0.47)
        }
      }
      if (b === 1 || b === 3) {
        hit(5.5, 46, 0.57)
        hit(7, 52, 0.46)
      }
      if (b === 0 || b === 2) {
        write('veil', 0, shape[4] + 1.05, 0.79, 3.1, -0.36)
        write('veil', 2.7, shape[4], 0.86, 4.5, -0.36)
      } else write('veil', 1.1, shape[4], 0.7, 6.3, -0.36)
      break
    }
    default: {
      let t = 0
      for (const [g, span] of groups.entries()) {
        hit(t, g ? 45 : 38, g ? 0.56 : 0.97)
        if (g) cut(t, 1, 0.61)
        if (b % 2 === 0 || force > 0.75) air(t + span - 1, 0.55)
        if (span >= 3 && force > 0.54) cut(t + span - 1, 2, 0.49, 0.68)
        t += span
      }
    }
  }
}

// Brief replies from the landscape. They enter after the main voice and
// leave before its next sentence. Even the isolated districts remember
// whether the valley was flooded, broken in two or abandoned.
function reply(write, region, cause, b, chord, size, plan) {
  const shape = harmony[chord]
  if (b === 1 && plan.part % 3 !== 2) {
    if (cause === 'flood') {
      write('lute', size - 2.5, shape[2], 0.41, 1.9, 0.46)
      write('lute', size - 1.5, shape[4], 0.34, 2.3, 0.58)
    } else if (cause === 'exodus') {
      write('veil', size - 3.5, plan.first[5] + 12, 0.61, 3.88, -0.64)
    } else if (plan.section) {
      write('bow', size - 2, shape[2], 0.45, 0.73, -0.38)
      write('bow', size - 1, shape[1], 0.34, 0.9, -0.24)
    }
  }
  if (b === 3 && (chord === 'sus' || chord === 'V')) {
    // The suspended fourth gives way to a leading tone just before home.
    write('bow', 0, 12, 0.41, size * 0.52, 0.41)
    write('bow', size / 2, 11, 0.52, size * 0.49, 0.4)
  }
  if (region === 'salt' && b % 2 === 0) {
    write('veil', 0.65, shape[3] + 12.04, 0.74, size - 0.2, -0.57)
  } else if (region === 'bower' && b === 1) {
    // Two knocks from the other side of the clearing.
    for (const t of [0, 0.75]) write('lute', t, shape[1], 0.69, 0.52, 0.6)
  } else if (region === 'basalt' && b % 2 === 0) {
    write('drum', 5, 47, 0.44, 1.1, 0.52)
    write('drum', 8, 50, 0.24, 0.97, -0.58)
  } else if (region === 'abyss' && b % 2 === 0) {
    // A star drifts out of tune over the held pedal.
    write('veil', 1.5, shape[4] + 12.14, 0.54, size * 0.82, -0.6)
    write('bow', 1.68, shape[4] - 0.09, 0.31, size * 0.71, 0.45)
  } else if (region === 'grotto' && b === 0) {
    write('veil', 2, 13.05, 0.65, 5.6, -0.48)
    write('veil', 5, 12, 0.54, 3.5, 0.42)
  }
}

function measure(theme, dna, region, cause, plan, index, intensity, phase) {
  const battle = isBattle(region), changed = battle && phase === 2
  const phrase = floor(index / 4), b = mod(index, 4)
  const dark = ['grotto','abyss','citadel','vesper'].includes(region)
  const airy = ['sky','salt','river','silk','dawn'].includes(region)
  const force = battle ? (changed ? 1 : 0.79) : intensity
  const charged = force > 0.02
  const groups = theme.groups
  const size = groups.reduce((a, v) => a + v)
  const chord = plan.changes[b], shape = harmony[chord]
  const r = makeRng(dna.local ^ hashString('bar/' + index))
  const notes = []
  const firstCharge = region === 'hart' && index < 2
  const bare = plan.sparse && !charged
  const rest = !charged && (plan.part === 11 && b === 3 || bare && b >= 2)
  if (rest) return notes
  const mute = (!charged && (plan.section === 3 && b === 3 || bare))
  const amplitude = [0.92, 0.91, 1.03, 0.85][b] * (bare ? 0.74 : 1)
  // Durations and positions become quarter notes only at this boundary.
  function write(id, at, tone, gain, duration, pan = chair[id], line=false) {
    if (at >= size || gain < 0.012 || duration <= 0) return
    const midi = id === 'drum' || id === 'seed' ? tone : fit(dna.tonic + tone, ...places[id])
    if (notes.some(note => note.id === id && note.midi === midi && abs(note.at * 2 - at) < 0.13)) return
    const late = id === 'drum' || at === 0 && id === 'deep' ? 0 : r.range(0.008, 0.043)
    notes.push({ id, midi, at:min(size - 0.001, at + late) / 2, len:duration / 2,
      gain:levels[id] * gain * r.range(0.956, 1.04), pan,...(line?{line:true}:{}),
      ...(id==='lute'&&(region==='ridge'||region==='saint'||region==='basalt')&&at%2===0?{bright:true}:{}) })
  }
  if(region==='abyss'&&!b&&(!phrase||!charged&&phrase%11===0)&&!bare){
    // The iris surfaces once. Two slightly different partials slide
    // through unison then open out again, like trying to focus two eyes.
    write('deep',0,-12,.98,size*1.15)
    for(const d of [-1,1]){
      write('veil',.09,24.5+d*.36,1.14,size*1.42,d*.64)
      notes.at(-1).crossing=-d
    }
    if(charged)footwork(write,region,b,shape,changed,force,'veil',groups)
    return notes.sort((a,b)=>a.at-b.at)
  }
  const scale = collection(theme.scale, chord)
  melody(write, plan, b, size, scale, amplitude * (1.06 + force * 0.15), battle, changed, region, phrase, r, dna.tonic)

  // Leave the first scrape, locked antlers and charge exposed. This also
  // leaves room for the opening when a player rushes through the bow.
  if (firstCharge) {
    if (!index) {
      write('deep', 0, -12, 0.97, 5.2)
      write('bow', 0, 7, 0.79, 4.2, -0.36)
      write('lute', 0, 0, 0.92, 2.7)
    }
    return notes.sort((a, b) => a.at - b.at)
  }

  const solo = b < 2 ? plan.leadId : plan.secondId
  const early = !phrase && b < 2
  if (!bare) {
    // From the road one hears a player or two. Save the full spreading
    // chord for a crest, a discovery or the return after a long silence.
    const exposed = !charged && (dna.country || early && ['forest','bower','river'].includes(region))
    if(exposed&&solo==='lute'&&b===0)write('bow',.18,shape[1],.68,size*1.17,.27)
    const bass = shape[0] - 12
    if (exposed && (b === 0 || b === 2)) {
      write('lute', 0, shape[0], 0.74, 4.8, -0.21)
    } else {
      const width = mute ? 0.56 : battle ? 0.93 : b % 2 ? 0.76 : 1.08
      const weight = (dark ? 0.82 : airy ? 0.52 : 0.66) + force * 0.26
      write('deep', 0, bass, amplitude * weight, size * width)
    }
    const inner = plan.middle[b]
    if (!mute && !exposed && (b !== 1 || battle || cause !== 'exodus')) {
      const id = airy || dark || solo === 'bow' ? 'veil' : 'bow'
      const entry = battle ? 0.09 : b === 1 || b === 2 ? 0.55 : 0.11
      write(id, entry, inner, amplitude * (id === 'veil' ? 0.71 : 0.43), size * 0.8, 0.31)
    }
    if (b === 2 && !mute && !dna.country || changed && b === 0) {
      write('veil', groups[0] * 0.5, shape[4] + (airy ? 12 : 0), dark ? 0.61 : 0.46, size * 0.9, -0.48)
    }
    if (!battle && !mute && !dna.country) reply(write, region, cause, b, chord, size, plan)
    if (!battle && !mute && !(region==='abyss'&&!phrase) && solo !== 'lute' && !(region === 'salt' && b < 2)) {
      let t = 0
      const rise = cause === 'flood' || airy
      for (const [g, n] of groups.entries()) {
        if (g && b === 3 && !charged) break
        if (dark) {
          if (g === 1 || b === 2) {
            write('lute', t + 0.5, shape[3], 0.47, 3.2, -0.39)
            if (r.chance(0.57)) write('lute', t + 1, shape[4], 0.34, 3.1, 0.44)
          }
        } else {
          const thumb = thumbs[mod(dna.ripple + g + b % 2 + plan.section, 4)]
          for (const [course, offset] of thumb) {
            if (offset >= n || offset >= 2 && !charged && b % 2) continue
            if (offset && !rise && !charged && g === 1 || exposed && g && offset > 0) continue
            const pos = t + offset
            if (pos > size - 1 && !charged) continue
            const accent = offset === 0 ? (g ? 0.61 : 0.73) : 0.5
            write('lute', pos + (exposed && !pos ? 0.11 : 0), shape[course],
              accent * (offset ? amplitude : 1), min(size - pos + 0.4, 3.75))
          }
        }
        t += n
      }
    }
  }
  // A breath can cross a bar line. Connect a shared tone in two
  // successive chords, or lean into the answer with an unaccented pickup.
  if(!battle&&!bare&&!mute&&!charged&&b%2===1){
    const next=b<3?plan.changes[b+1]:plan.nextChord
    const common=shape.filter(n=>n>=2&&harmony[next].some(u=>mod(u-n,12)===0))
    const turn=(dna.kin.space+index)%6
    if(common.length&&turn!==1){
      const pitch=common[0]+(turn>2?0:12)
      write(airy||solo==='bow'?'veil':'bow',size-2.08,pitch,.52,5.61,-.18)
    }else if(turn!==5){
      write('lute',size-1,shape[4],.57,2.61,.33)
      write('lute',size-.5,shape[2],.36,2.02,.36)
    }
  }
  if (charged) footwork(write, region, b, shape, changed, force, solo, groups)
  else if ((region === 'basalt' || region === 'ridge') && b !== 3 && !bare) {
    write('drum', 0, 42, 0.34, 1.1, -0.22)
  }
  return notes.sort((a, b) => a.at - b.at)
}

/**
 * Return an independent, seekable score. Nothing here reads a clock, creates
 * audio nodes or advances world RNG. Adjacent calls share only one immutable
 * phrase. A revisit and a direct seek give exactly the same performance.
 */
export function compose({ seed, cause, site, region, cycle = 0 }) {
  const theme = themes[region]
  if (!theme) throw Error('Unknown musical region ' + region)
  const dna = anatomy(seed, site, theme, cause, region)
  const beats = theme.groups.reduce((a, v) => a + v) / 2
  const bpm = theme.bpm + dna.tempo
  let previous = -1, previousPhase, plan
  function bar(index, intensity = 0, phase = 1) {
    const phrase = floor(index / 4)
    if (phrase !== previous || phase !== previousPhase) {
      plan = sentence(theme, region, dna, cause, cycle, phrase, phase)
      previous = phrase
      previousPhase = phase
    }
    const notes=measure(theme, dna, region, cause, plan, index, intensity, phase)
    const fingers={}
    // A cancelled future note must not change the touch or breath of
    // any later note. Its place in the score identifies the gesture.
    for(const e of notes){
      const hand=e.id+'@'+e.pan
      fingers[hand]=(fingers[hand]||0)+1
      e.articulation=(index*31+fingers[hand]+(dna.local%183))>>>0
    }
    return notes
  }
  const call=sing(theme,theme.changes[0].split(' '),theme.call===keeper?dna.call:dna.kin.motif,dna.kin.walk,true)
  return { tonic:dna.tonic, bpm, beats, title:theme.title, bar, call,
    family:dna.kin.style,reply:dna.kin.answering}
}

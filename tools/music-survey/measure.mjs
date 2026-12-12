// Work from the notes a player gets, independent of voices, gain and clock.
// Report both register-sensitive jumps and octave-insensitive intervals.
// An octave transfer should neither invent a tune nor hide a register break.
import assert from 'node:assert/strict'
import {compose} from '../../src/music/composition.js'

const pitchClass = n => ((Math.round(n) % 12) + 12) % 12
const isTuned = n => n.id !== 'drum' && n.id !== 'seed'
const deltas = pitches => pitches.slice(1).map((p,i) => p - pitches[i])
const signature = notes => notes.length ? '0,'+deltas(notes).map(pitchClass).join(',') : '-'
const fixed = n => Number(n.toFixed(6))
export const fraction = (n,d) => d ? fixed(n / d) : null
export function distribution(values) {
  if (!values.length) return null
  const sorted = [...values].sort((a,b) => a-b)
  const at = p => fixed(sorted[Math.floor(p * (sorted.length - 1))])
  return {n:sorted.length, min:at(0), median:at(.5), p95:at(.95), max:at(1)}
}

// Compare attacks within a bar regardless of doubling or order. Taking the
// bass from the lowest pitched accompaniment at the downbeat also covers
// exposed bars where the lute carries it. No inferred chord names.
export function fingerprints(bars, tonic) {
  const lead=[], bass=[], support=[]
  let one,two,four
  for (const [i,notes] of bars.entries()) {
    const pitched = notes.filter(n => !n.line && isTuned(n))
    const down = pitched.filter(n => n.at < .125)
    bass.push(down.length ? pitchClass(Math.min(...down.map(n=>n.midi)) - tonic) : '-')
    const classes = new Set(pitched.map(n => pitchClass(n.midi - tonic)))
    support.push([...classes].sort((a,b)=>a-b).join('.'))
    for (const note of notes) if (note.line) lead.push(Math.round(note.midi))
    if (i===0) one=signature(lead)
    if (i===1) two=signature(lead)
    if (i===3) four=signature(lead)
  }
  const changes = deltas(lead)
  return {
    one, two, four, all:signature(lead), contour:changes.map(n=>Math.sign(n)).join(','),
    bass:bass.join('/'), support:support.join('/'), first:changes.slice(0,5).map(pitchClass),
  }
}

export function collisions(records, key) {
  const counts = new Map()
  for (const r of records) counts.set(r[key], (counts.get(r[key]) || 0)+1)
  let pairs=0,largest=0
  for (const n of counts.values()) {
    pairs+=n*(n-1)/2
    largest=Math.max(largest,n)
  }
  const n = records.length
  return {distinct:counts.size, largest, matchingPairs:pairs, probability:fraction(pairs,n*(n-1)/2)}
}

export function surveySetting(config, count=16) {
  const song=compose(config)
  const trial=config.site.startsWith('trial:')
  const bars=[], leaps={line:0, seam:0, exchange:0}
  let last, repeated=0, run=0, longest=0, sameVoice=0, total=0, peakBar=0
  let largest=null, nearest=null
  for (let i=0;i<count;i++) {
    const notes=song.bar(i,+trial,trial && i>=4 ? 2 : 1)
    bars.push(notes)
    peakBar=Math.max(peakBar,notes.length)
    let prior=0
    for (const n of notes) {
      assert.ok(n.at>=prior && n.at<song.beats && n.len>0 && n.len<song.beats*2 &&
        n.midi>0 && n.midi<128 && n.gain>0 && n.gain<1 && Math.abs(n.pan)<=1,
      'Invalid note at '+config.seed+'/'+config.site+'/'+i)
      prior=n.at
      total++
      if (!n.line) continue
      const at=i*song.beats+n.at
      const gap=last ? at-last.end : Infinity
      const same=last && n.id===last.id && gap<=1
      const leap=Math.abs(n.midi-last?.midi)
      if (same) {
        sameVoice++
        if (!leap) repeated++
      }
      run=same && !leap ? run+1 : 1
      longest=Math.max(longest,run)
      if (last && gap<=1 && leap>12) {
        const kind = !same ? 'exchange' : (i>>1)===(last.bar>>1) ? 'line' : 'seam'
        leaps[kind]++
      }
      // Limit the audition shortlist to the first eight bars, close enough
      // to hear in one excerpt. The full survey retains the longer extrema.
      if (same && (!largest || leap>largest.leap)) largest={
        leap, bar:i, from:last.midi, to:n.midi, instrument:n.id,
        withinLine:(i>>1)===(last.bar>>1), at:fixed(at*60/song.bpm), gap:fixed(gap*60/song.bpm),
      }
      if (i<8) nearest=largest
      last={midi:n.midi, end:at+n.len, bar:i, id:n.id}
    }
  }
  return {
    ...config, beats:song.beats, bpm:song.bpm, tonic:song.tonic, trial,
    total, peakBar, leaps, sameVoice, repeated, longest, largest, nearest,
    ...fingerprints(bars,song.tonic),
  }
}

const signatures=['one','two','four','all','contour','bass','support']
export function summarize(records) {
  if (!records.length) return null
  const sum=fn=>records.reduce((n,r)=>n+fn(r),0)
  const worst = records.reduce((a,b)=>(a.largest?.leap??-1)>=(b.largest?.leap??-1)?a:b)
  return {
    settings:records.length, notes:sum(r=>r.total), peakBar:Math.max(...records.map(r=>r.peakBar)),
    variants:Object.fromEntries(signatures.map(k=>[k,collisions(records,k)])),
    motion:{
      sameVoiceIntervals:sum(r=>r.sameVoice), repeats:sum(r=>r.repeated), maxRun:Math.max(...records.map(r=>r.longest)),
      overOctaveInLine:sum(r=>r.leaps.line), overOctaveAtSeam:sum(r=>r.leaps.seam),
      overOctaveOnHandoff:sum(r=>r.leaps.exchange),
      largest:{seed:worst.seed,site:worst.site,region:worst.region,...worst.largest},
    },
  }
}

// Same notes, many keys and infinitely many touches. Any measured structural
// variety here would disqualify the corresponding comparison.
export function control(n=128) {
  const song=compose({seed:'solstice',cause:'landslide',region:'forest',site:'forest'})
  const bars=Array.from({length:16},(_,i)=>song.bar(i))
  const records=[]
  for(let j=0;j<n;j++) {
    const shift=j%12-6
    const take=bars.map(bar=>bar.map(note=>({
      ...note, midi:note.midi+shift, gain:note.gain*(1+j/n), pan:1-2*j/n, at:note.at+j/n*.001,
    })))
    records.push({...fingerprints(take,song.tonic+shift),raw:JSON.stringify(take)})
  }
  const result=Object.fromEntries(['raw',...signatures].map(k=>[k,collisions(records,k).distinct]))
  assert.equal(result.raw,n)
  for (const k of signatures) assert.equal(result[k],1,k+' accepted decorative changes as new music')
  return result
}

// A forced-choice test of the notes alone. For each actual world, compare
// each region with every region in the following world. Ties split credit.
// The first six lead notes are used, irrespective of barlines or tempo.
function separation(a,b) {
  assert.equal(a.length,5)
  assert.equal(b.length,5)
  let sum=0
  for (let i=0;i<5;i++) {
    const diff=Math.abs(a[i]-b[i])
    sum+=Math.min(diff,12-diff)
  }
  return sum/5
}
export function identity(byRegion) {
  const regions=Object.keys(byRegion)
  const N=byRegion[regions[0]].length
  const rows={}
  for (const region of regions) {
    let score=0, same=0, different=0
    const pairs={}
    for(let j=0;j<N;j++) {
      const ref=byRegion[region][j].first
      const distances=regions.map(other=>separation(ref,byRegion[other][(j+1)%N].first))
      const best=Math.min(...distances)
      const ties=distances.filter(x=>x===best).length
      for (const [i,d] of distances.entries()) {
        const k=regions[i]
        if (d===best) pairs[k]=(pairs[k]||0)+1/ties
        if (k===region) {
          same+=d
          if(d===best) score+=1/ties
        } else different+=d
      }
    }
    const rival=Object.entries(pairs).filter(([k])=>k!==region).sort((a,b)=>b[1]-a[1])[0]
    rows[region]={same:fixed(same/N),different:fixed(different/(N*(regions.length-1))),
      nearest:fraction(score,N), rival:rival?{region:rival[0],share:fraction(rival[1],N)}:null}
  }
  const recalls={}
  for (const [region,name] of [['forest','hart'],['forest','dawn'],['citadel','vesper'],['basalt','saint']]) {
    let exact=0,detached=0,own=0,foreign=0
    const home=byRegion[region]
    const other=byRegion[name]
    for(let j=0;j<N;j++) {
      const a=home[j].first, b=other[j].first
      const same=p=>a[0]===p[0] && a[1]===p[1]
      exact+=Number(same(b))
      own+=separation(a,b)
      foreign+=separation(a,other[(j+1)%N].first)
      for(let k=0;k<N;k++)if(k!==j&&same(other[k].first))detached++
    }
    recalls[name]={origin:region,sameWorldFirstThree:fraction(exact,N), otherWorldFirstThree:fraction(detached,N*(N-1)),
      sameWorldSixNoteDistance:fixed(own/N), nextWorldSixNoteDistance:fixed(foreign/N)}
  }
  return {regions:rows, randomChoice:fraction(1,regions.length),
    meanNearest:fixed(Object.values(rows).reduce((s,r)=>s+r.nearest,0)/regions.length), recalls}
}

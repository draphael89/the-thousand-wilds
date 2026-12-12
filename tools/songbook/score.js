import { arrangement, book } from './catalogue.js'
import { makeRng } from '../../src/vendor/rng.js'

// This is a seekable reduced score, never a decorative random waveform.
// Each stroke has the onset, duration and pitch of an actual note.
export function printScore(canvas, song, page, trial, tension, solo) {
  const ratio = Math.min(3,window.devicePixelRatio || 1)
  const w = canvas.clientWidth, h = canvas.clientHeight
  canvas.width = Math.round(w*ratio)
  canvas.height = Math.round(h*ratio)
  const g = canvas.getContext('2d')
  g.scale(ratio,ratio)
  const width = w / book
  for (let i=0; i<=book; i++) {
    g.fillStyle = i%4 ? '#b9d5be25' : '#e2c8924c'
    g.fillRect(i*width,4,1,h-8)
  }
  for (let i=0; i<book; i++) {
    const notes = arrangement(song,page+i,trial,tension)
    for (const n of notes) {
      g.globalAlpha = solo && !n.line ? 0.16 : 1
      const x = (i+n.at/song.beats)*width
      const y = 4 + (h-9)*(1 - Math.max(0,Math.min(1,(n.midi-32)/52)))
      const len = Math.max(1.4, width*n.len/song.beats*.95)
      if (n.id === 'drum' || n.id === 'seed') {
        g.fillStyle = '#cbdab790'
        g.fillRect(x,h-3,1.3,2)
      } else {
        g.fillStyle = n.line ? '#ffda8b' : n.id === 'lute' ? '#b7dfbd99' : '#84b7a983'
        g.fillRect(x,y,len,n.line ? 2.4 : 1.35)
      }
    }
  }
}

// A pressed fern and a gold seed, repeated around the centre fold.
export function branches(root) {
  const r = makeRng(89)
  const path = d => '<path d="'+d+'"/>'
  let leaves = path('M36 318 Q146 210 92 28')
  for (let i=1; i<=12; i++) {
    const t=i/13, u=1-t
    const x=u*u*36+2*t*u*146+t*t*92, y=u*u*318+2*t*u*210+t*t*28
    const a=180/Math.PI*Math.atan2(-108*u-182*t,110*u-54*t)
    for (const side of [1,-1]) {
      const len = (26+53*Math.sin(Math.PI*t))*r.range(.81,1.15)
      const angle = a + side * (66-t*35)
      const v='translate('+x+' '+y+') rotate('+angle+') scale('+(len/74)+' '+(side*len/74)+')'
      leaves+='<g transform="'+v+'"><path d="M0 0Q20 13 43 9T74 0Q43 2 35 -5T0 0" fill="currentColor" fill-opacity=".14"/>'
        +path('M0 0Q34 7 64 2M22 2l10 7M33 3l11 5M41 3l6-2')+'</g>'
    }
  }
  leaves+=path('M92 28 Q74 18 81 1Q97 15 92 28M36 318l0 21M36 341l4 8-4 8-4-8z')
  const bough='<g stroke-width=".95" opacity=".76">'+leaves+'</g>'
  root.innerHTML=('<svg viewBox="0 0 214 700" focusable="false">'+bough+
    '<g transform="translate(0 700) scale(1 -1)">'+bough+'</g></svg>').repeat(2)
}

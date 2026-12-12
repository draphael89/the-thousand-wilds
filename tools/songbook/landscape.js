import { createWorld } from '../../src/world.js'
import { simulate } from '../../src/sim.js'
import { scene } from '../../src/scene.js'
import { enterLedge } from '../../src/ford.js'
import { movements } from './catalogue.js'

// Stillness is deliberate. Only the visual clock advances in these
// disposable studies. No game, input handler, save or combat loop runs.
export function study(world, movement) {
  const {landmark,region,trial} = movement
  const s = simulate(world, {quiet:!trial})
  if (!s.jump(landmark)) throw Error('No approach to ' + movement.place)
  if (trial) {
    if (landmark === 'citadel') s.hunt.run.victories = ['grove','ridge','grotto']
    if (!s.awaken(landmark)) throw Error('No guardian at ' + movement.place)
  } else if (region === 'sky') {
    s.ford.friend = true
    s.ford.hatched = -90
    if (!enterLedge(s)) throw Error('The nest is out of reach')
  } else if (region === 'dawn') {
    s.ford.friend = true
    s.dy = -1
  }
  const home = region === 'forest'
  const center = home ? world.startCam : s
  const lift = home ? 0 : landmark === 'citadel' ? 93 : landmark.startsWith('watch') ? 36 : 26
  const camX = trial ? 0 : Math.round(center.x - 240)
  const camY = trial ? 0 : Math.round(center.y - 144 - lift)
  return ({tick,tension,reduce}) => {
    s.tick = tick
    s.hunt.clock = tick
    if (trial) {
      s.hunt.phaseAge = Math.min(68,tick)
      s.hunt.foes[0].phase = tension ? 2 : 1
    } else {
      // The crossing wing passes over the ford. Keep its shadow off the
      // opening plate until the listener has had time to see the bridge.
      s.ford.phase = (tick + 1200) % 2420
    }
    const day = region === 'dawn' ? 0.63 : region === 'citadel' ? 0.42 : tension ? 0.59 : 1
    return [world,s,{camX,camY,time:tick/60,view:'final',gallery:'',hud:false,reduce,day}]
  }
}

function painter(canvas,send) {
  let draw, world, view, index
  const worlds = new Map()
  return request => {
    const {seed, movement, token} = request
    let cause
    try {
      if (world?.seed !== seed) {
        const valley = worlds.get(seed) || createWorld(seed)
        worlds.set(seed,valley)
        if (worlds.size > 2) worlds.delete(worlds.keys().next().value)
        world = valley
        view = null
      }
      cause = world.era.cause
      if (!view || index !== movement) {
        send({token,seed,cause,ready:true})
        view = study(world,movements[movement])
        index = movement
      }
      draw ??= scene(canvas)
      draw.render(...view(request))
      const frame = canvas.transferToImageBitmap ? canvas.transferToImageBitmap() : canvas
      // Portrait sleeves crop the outer margin. The distant eye can lie
      // on either side of its watch house depending on this valley.
      const region = movements[movement].region
      const focus = region === 'abyss' ? (world.expeditions[3].dir > 0 ? 100 : 0) :
        region === 'forest' ? Math.max(35,Math.min(65,50+(world.spawn.x+world.places.gate.x-2*world.startCam.x)/3)) : 50
      send({token,seed,cause,frame,focus},[frame])
    } catch (error) {
      send({token,seed,cause,error:error.message})
    }
  }
}

export function worker() {
  const frame = new OffscreenCanvas(480,288)
  self.onmessage = e => paint(e.data)
  const paint = painter(frame,(data,transfer=[]) => self.postMessage(data,transfer))
}

// Painting a new seed can be slower than a musical subdivision. Keep the
// renderer off the audio scheduler's thread when the browser permits it.
// At most one frame is ever in flight. Fast changes skip obsolete views.
export function landscape(source, target, backdrop, onWorld, onError) {
  const image = target.getContext('2d',{alpha:false})
  const haze = backdrop.getContext('2d',{alpha:false})
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  let thread, url, send, pending, last = -Infinity, request, token = 0
  let painted = -1, initialized = false
  function local() {
    if (thread) thread.terminate()
    if (url) URL.revokeObjectURL(url)
    thread = url = null
    const frame = document.createElement('canvas')
    frame.width = 480
    frame.height = 288
    send = painter(frame,receive)
    pending = false
    last = -Infinity
  }
  function receive(msg) {
    if (msg.ready) {
      onWorld(msg.seed,msg.cause)
      return
    }
    pending = false
    if (msg.token !== token) {
      msg.frame?.close?.()
      return
    }
    if (msg.error) {
      if (thread && !initialized) return local()
      if (msg.cause) onWorld(msg.seed,msg.cause)
      request = null
      onError(msg.error,Boolean(msg.cause))
      return
    }
    initialized = true
    image.drawImage(msg.frame,0,0)
    if (painted !== token) {
      haze.drawImage(msg.frame,0,0,backdrop.width,backdrop.height)
      target.dataset.landscape = movements[request.movement].region
      target.dataset.seed = request.seed
      target.style.objectPosition = msg.focus+'% 50%'
      target.parentElement.setAttribute('aria-busy','false')
      onWorld(msg.seed,msg.cause)
      painted = token
    }
    msg.frame.close?.()
  }
  try {
    if (!window.OffscreenCanvas) throw Error('OffscreenCanvas unavailable')
    url = URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
    thread = new Worker(url)
    thread.onmessage = e => receive(e.data)
    thread.onerror = e => { e.preventDefault(); local() }
    send = data => thread.postMessage(data)
  } catch { local() }
  function paint(now) {
    if (pending || !request || document.hidden || (still.matches && painted === token)) return
    if (painted === token && now - last < (thread ? 78 : 104)) return
    last = now
    pending = true
    const tick = still.matches ? 84 : 84 + Math.floor(now*0.06)
    send({...request, tick, token, reduce:still.matches})
  }
  function change(seed,movement,tension) {
    request = {seed,movement,tension}
    token++
    target.parentElement.setAttribute('aria-busy','true')
    paint(performance.now())
  }
  function dispose() {
    thread?.terminate()
    if (url) URL.revokeObjectURL(url)
  }
  return {change,paint,dispose}
}

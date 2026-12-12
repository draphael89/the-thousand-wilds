// Input policies shared by the simulator and the actual keyboard probe. A
// string is the set of keys currently down. Spaces are dodge, + is Shift.
// These agents approximate play styles. Their samples are not human data.
import { hashString, makeRng } from '../../src/vendor/rng.js'
import { distance, direction } from '../../src/play/space.js'

export function buttons(now, before = '') {
  const has = key => now.includes(key)
  const tap = key => has(key) && !before.includes(key)
  return {
    dx: +has('D') - has('A'), dy: +has('S') - has('W'), run: has('+'),
    held: has('j'), strike: tap('j'), mirror: tap('k'), dash: tap(' '),
    flare: tap('f'), mend: tap('r'),
  }
}

const directions = ['D', 'DS', 'S', 'AS', 'A', 'AW', 'W', 'DW']
export const steer = angle => directions[(8 + Math.round(angle * 4 / Math.PI)) % 8]

// Blind controls cannot read the encounter. Noise varies the interval between
// taps. Offset is counted from tick zero, so 0 presses on the first frame.
export function blind(keys = '', period = 60, offset = 0, jitter = 0, trial = 0) {
  const rng = makeRng(hashString('blind/' + trial))
  let next = offset
  return frame => {
    if (frame < next) return 'j'
    next = frame + Math.max(2, period + rng.int(-jitter, jitter))
    return 'j' + keys
  }
}

// Aim with eight-way movement, hold attack, and optionally spend light.
// This control deliberately ignores the boss's pose and incoming attacks.
export function pursue(spend = true) {
  let walk = ''
  return (frame, {hero, foe, light}) => {
    if (frame % 6 === 0) {
      walk = distance(hero, foe) > 51 ? steer(direction(hero, foe)) + '+' : ''
    }
    return walk + 'j' + (spend && light >= 4 && frame % 12 === 0 ? 'f' : '')
  }
}

// Discretise animation progress into thirds, with a separate final flash.
// These are telemetry proxies, not proof that a player can read the pose.
// Do not pass absolute animation times, future hits or hit boxes to a policy.
export function observe(hero, hunt, foe) {
  const tell = foe.state === 'tell'
  const move = foe.move
  const total = move?.tell ?? foe.tell
  return {
    hero: {x: hero.x, y: hero.y}, foe: {x: foe.x, y: foe.y},
    light: hunt.light, hp: hunt.hp, action: hunt.action?.kind ?? hunt.action,
    pose: foe.state, attack: tell ? (move?.id ?? move) : '',
    third: tell ? Math.floor(foe.time * 3 / total) : 0,
    flash: tell && foe.time >= total - 9,
  }
}

// Observe a pose roughly every 50 ms and re-aim the feet every 100 ms.
// An experienced policy responds to the last third of the wind-up. A
// reactive one waits for the bright flash. None uses a frame script.
export function reader({
  defense = 'mixed', cue = 'third', delay = 9, jitter = 0, trial = 0,
  poll = 3, chase = true, spend = true, side = 1, lure = false,
} = {}) {
  const rng = makeRng(hashString('timing/' + trial))
  let attack = '', pending, responded = false, walk = '', nextSpell = 0
  let startHP = 0, waiting = lure
  return (frame, view) => {
    const {hero, foe, hp, light, action, pose} = view
    if (!startHP) startHP = hp
    const range = distance(hero, foe)
    const toward = direction(hero, foe)
    if (waiting && (frame % poll || !view.attack)) return ''
    if (frame % poll === 0) {
      waiting = false
      if (attack !== view.attack) {
        attack = view.attack
        responded = false
      }
      const charge = attack === 'charge' || attack === 'flight'
      if (frame % (2 * poll) === 0) {
        walk = chase && range > 52 && !charge && pose !== 'rush' && pose !== 'bound'
          ? steer(toward) + '+' : ''
      }
      const ready = cue === 'flash' ? view.flash : view.third === 2
      if (attack && ready && !responded && !pending && defense !== 'none') {
        responded = true
        const step = defense === 'step' || (defense === 'mixed' && charge)
        const fan = ['shards', 'comets', 'wheel'].includes(attack)
        const ring = ['tremor', 'eclipse'].includes(attack)
        // Approximate the travel of a visible charge or a wave. No query
        // for actual projectile speed, collision distance or launch tick.
        const travel = fan ? range / 3 : ring ? Math.max(0, (range - 24) / 2)
          : charge && !step ? range / 8 : 0
        const turn = ring || fan ? 0 : side * Math.PI / 2
        pending = {
          at: frame + Math.max(1, Math.round(delay + travel) + rng.int(-jitter, jitter)),
          keys: step ? steer(toward + turn) + ' ' : 'k',
        }
      }
    }
    if (pending && frame >= pending.at) {
      const keys = pending.keys
      pending = null
      walk = ''
      return keys
    }
    if (action === 'mend') return ''
    const open = pose === 'rest' || pose === 'stunned' || pose === 'ready'
    if (spend && open && light >= 4 && !pending && frame >= nextSpell && frame % (2 * poll) === 0) {
      nextSpell = frame + 30
      return hp <= startHP - 2 && pose === 'stunned' ? 'r' : 'f'
    }
    const brace = attack === 'charge' || attack === 'flight' || pose === 'bound'
    return brace ? '' : walk + (range < 67 && pose !== 'change' ? 'j' : '')
  }
}

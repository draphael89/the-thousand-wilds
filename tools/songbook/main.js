import { compose } from '../../src/music/composition.js'
import { movements, preset, wrap, two, timeLabel, scoreLength, book } from './catalogue.js'
import { transport } from './transport.js'
import { landscape, worker } from './landscape.js'
import { branches, printScore } from './score.js'

// The single bundled script also runs the landscape in an isolated worker.
if (typeof document === 'undefined') worker()
else player(document.currentScript.textContent)

function player(source) {
  const $ = selector => document.querySelector(selector)
  const all = selector => [...document.querySelectorAll(selector)]
  const params = new URLSearchParams(location.search)
  const text = (id,v) => { $(id).textContent = v }
  const pressed = (id,on) => $(id).setAttribute('aria-pressed',String(on))
  const icon = (id,name) => $(id+' use').setAttribute('href','#'+name)
  const seeds = [params.get('seed')?.trim().slice(0,56) || preset[0], 'wild-05']
  if (seeds[1] === seeds[0]) seeds[1] = 'wild-03'
  const history = new Map()
  let active = 0, editing = 0, cycle = 0, tension = false
  let index = Math.max(0,movements.findIndex(m => m.region === params.get('movement')))
  let song, page = 0, toast, scrub = null, reset = true, oldVolume = 0.8
  const values = movements.map(m => compose({...m,seed:'solstice',cause:'landslide'}).title)
  const art = landscape(source,$('#world'),$('#haze'),remember,missing)
  const audio = transport(() => select(index+1),notice)
  function notice(message) {
    clearTimeout(toast)
    text('#toast',message.message || message)
    $('#toast').hidden = false
    toast = setTimeout(() => { $('#toast').hidden = true },2200)
  }
  function missing(message,hasWorld) {
    if (!hasWorld && seeds[active] !== 'solstice') {
      notice('This valley could not be grown. Returning to solstice.')
      seeds[active] = 'solstice'
      redraw()
      return
    }
    $('figure').setAttribute('aria-busy','false')
    $('#visual-error').hidden = false
    text('#visual-error',message)
  }
  function remember(seed,cause) {
    if (history.has(seed)) return
    history.set(seed,cause)
    if (history.size > 132) history.delete(history.keys().next().value)
    if (seed === seeds[active]) tune()
  }
  function engrave() {
    if (song) printScore($('#ink'),song,page,movements[index].trial,tension,audio.solo)
  }
  function tune() {
    const seed = seeds[active], cause = history.get(seed)
    if (!cause) return
    const movement = movements[index]
    song = compose({...movement,seed,cause,cycle})
    audio.change(song,movement.trial,tension,reset ? 0 : undefined)
    reset = false
    page = Math.floor(audio.position()/book)*book
    engrave()
    const key = ['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'][song.tonic%12]
    text('#credits',seed+' · '+cause+' · '+key+' · '+song.bpm+' BPM')
  }
  function redraw() {
    const movement = movements[index]
    if (audio.playing) document.title = values[index]+' · Songs of the Wilds'
    for (const [i,slot] of all('.slot').entries()) {
      const button = slot.querySelector('.listen')
      button.setAttribute('aria-pressed',String(active===i))
      button.title = (active === i ? 'Choose a different seed for ' : 'Listen to ') + seeds[i]
      button.querySelector('span').textContent = seeds[i]
    }
    text('#title',values[index])
    text('#trackNumber',two(index+1)+' / '+movements.length)
    text('#place',movement.place)
    text('#quiet',movement.trial ? 'Phase I' : 'Calm')
    text('#tension',movement.trial ? 'Phase II' : 'Tension')
    text('#cycle',two(cycle+1))
    $('#subtract').disabled = cycle === 0
    pressed('#quiet',!tension)
    pressed('#tension',tension)
    $('#movement').setAttribute('aria-label','Choose movement. '+values[index]+', '+movement.place)
    $('#world').setAttribute('aria-label',movement.place+' in '+seeds[active])
    $('#visual-error').hidden = true
    tune()
    art.change(seeds[active],index,tension)
  }
  function select(i) {
    index = wrap(i,movements.length)
    reset = true
    tension = false
    redraw()
  }
  function compare(slot,seed) {
    if (slot === active && (!seed || seed === seeds[slot])) return
    active = slot
    if (seed) seeds[slot] = seed
    redraw()
  }
  function cycleSeed(delta) {
    const i = preset.indexOf(seeds[active])
    compare(active,preset[wrap((i < 0 ? 0 : i)+delta,preset.length)])
  }
  function variation(delta) {
    if (!cycle && delta < 0) return
    cycle = Math.max(0,cycle+delta)
    text('#cycle',two(cycle+1))
    $('#subtract').disabled = cycle === 0
    tune()
  }
  function arrange(value) {
    if (tension !== value) { tension = value; redraw() }
  }
  async function toggle() {
    if (audio.playing) audio.pause()
    else await audio.play()
    const label = audio.playing ? 'Pause' : 'Play'
    $('#play').setAttribute('aria-label',label)
    $('#play').title = label + ' (Space)'
    icon('#play',audio.playing ? 'stop' : 'start')
    document.title = audio.playing ? values[index]+' · Songs of the Wilds' : 'Songs of the Wilds'
  }
  function tour() {
    audio.tour = !audio.tour
    pressed('#tour',audio.tour)
    notice(audio.tour ? 'Tour · 16 bars per movement' : 'Staying in '+movements[index].place)
    if (audio.tour && !audio.playing) toggle()
  }
  function mixer(open) {
    $('#mixer').hidden = !open
    $('#volume').setAttribute('aria-expanded',String(open))
  }
  function volume(v) {
    audio.volume = v
    if (v) oldVolume = v
    for (const id of ['#volume','#muteButton']) icon(id,v ? 'vol' : 'mute')
    $('#muteButton').setAttribute('aria-label',v ? 'Mute' : 'Unmute')
    pressed('#muteButton',v === 0)
    text('#amount',Math.round(v*100)+'%')
    $('#level').value = Math.round(v*100)
  }
  function mute() { volume(audio.volume ? 0 : oldVolume) }
  function solo(value) {
    if (audio.solo===value) return
    audio.solo = value
    pressed('#ensemble',!value)
    pressed('#solo',value)
    $('#volume').title = value ? 'Volume · Melody only' : 'Volume'
    $('#volume').classList.toggle('isolated',value)
    engrave()
    notice(value ? 'Melody only · S' : 'Full ensemble')
  }
  function open(dialog, current) {
    mixer(false)
    $(dialog).showModal()
    current?.focus({preventScroll:true})
    current?.scrollIntoView({block:'nearest'})
  }
  function contents() {
    const tracks = all('#tracks button')
    tracks.forEach((b,i) => b.setAttribute('aria-current',String(i===index)))
    open('#contents',tracks[index])
  }
  function worlds(slot) {
    editing = slot
    text('#allWorlds',slot ? 'World B' : 'World A')
    $('#seed').value = seeds[slot]
    $('#seed').setCustomValidity('')
    const choices = all('#seeds button')
    choices.forEach((b,i) => b.setAttribute('aria-current',String(preset[i]===seeds[slot])))
    open('#valleys',choices[preset.indexOf(seeds[slot])])
  }
  function choose(seed) {
    if (!seed) return
    $('#valleys').close()
    compare(editing,seed)
  }
  for (const [i,m] of movements.entries()) {
    const row = document.createElement('button')
    row.innerHTML = '<small>'+two(i+1)+'</small><span>'+values[i]+'</span><em>'+m.place+'</em>'
    row.onclick = () => { $('#contents').close(); select(i) }
    $('#tracks').append(row)
  }
  for (const seed of preset) {
    const row = document.createElement('button')
    row.textContent = seed
    row.onclick = () => choose(seed)
    $('#seeds').append(row)
  }
  all('.slot').forEach((slot,i) => {
    slot.querySelector('.listen').onclick = () => i===active ? worlds(i) : compare(i)
    slot.querySelector('.edit').onclick = () => worlds(i)
  })
  for (const button of all('.close')) button.onclick = () => button.closest('dialog').close()
  for (const dialog of all('dialog')) dialog.onclick = e => {
    const box = dialog.getBoundingClientRect()
    if (e.target === dialog && (e.clientX < box.left || e.clientX > box.right ||
        e.clientY < box.top || e.clientY > box.bottom)) dialog.close()
  }
  $('#custom').onsubmit = e => {
    e.preventDefault()
    const seed = $('#seed').value.trim()
    if (!seed) {
      $('#seed').setCustomValidity('Enter a world seed.')
      $('#seed').reportValidity()
      return
    }
    choose(seed)
  }
  $('#seed').oninput = () => $('#seed').setCustomValidity('')
  $('#movement').onclick = contents
  $('#help').onclick = () => open('#about')
  $('#prev').onclick = () => select(index-1)
  $('#next').onclick = () => select(index+1)
  $('#subtract').onclick = () => variation(-1)
  $('#add').onclick = () => variation(1)
  $('#quiet').onclick = () => arrange(false)
  $('#tension').onclick = () => arrange(true)
  $('#play').onclick = toggle
  $('#tour').onclick = tour
  $('#restart').onclick = () => audio.seek(0)
  $('#volume').onclick = () => mixer($('#mixer').hidden)
  $('#level').oninput = e => volume(e.target.valueAsNumber/100)
  $('#muteButton').onclick = mute
  $('#ensemble').onclick = () => solo(false)
  $('#solo').onclick = () => solo(true)
  document.addEventListener('pointerdown',e => { if (!e.target.closest('.utilities')) mixer(false) })
  const seek = $('#seek')
  // Scrubbing previews a position without striking dozens of notes as
  // the thumb slides over them. Arrow keys make one seek at a time.
  seek.onpointerdown = () => { scrub = audio.position() }
  window.addEventListener('pointerup',() => {
    if (scrub !== null) audio.seek(scrub)
    scrub = null
  })
  window.addEventListener('pointercancel',() => { scrub = null })
  seek.oninput = () => {
    const target = page + seek.valueAsNumber
    if (scrub === null) audio.seek(target)
    else scrub = target
  }
  let tabbing = false
  document.addEventListener('pointerdown',() => { tabbing = false })
  document.addEventListener('keydown',e => {
    if (e.metaKey || e.ctrlKey || e.altKey || $('dialog[open]')) return
    if (e.key === 'Tab') tabbing = true
    if (tabbing && e.key === ' ' && e.target.matches('button')) return
    if (e.key === 'Escape') { mixer(false); return }
    if (e.target.matches('input') && ['Home','End','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) return
    const shortcuts = {
      ' ':toggle, arrowleft:() => select(index-1), arrowright:() => select(index+1),
      home:() => audio.seek(0), l:contents, a:() => compare(0), b:() => compare(1),
      '[':() => cycleSeed(-1), ']':() => cycleSeed(1), t:tour, m:mute,
      c:() => arrange(!tension), s:() => solo(!audio.solo), '-':() => variation(-1), '+':() => variation(1),
      '=':() => variation(1), '?':() => open('#about'),
    }
    const action = shortcuts[e.key.toLowerCase()]
    if (typeof action === 'function') {
      e.preventDefault()
      if (!e.repeat) action()
    }
  })
  let seen = -1, shown = -1
  function frame(now) {
    requestAnimationFrame(frame)
    art.paint(now)
    if (!song) return
    const bar = scrub ?? audio.position(), number = Math.floor(bar)
    if (scrub === null && (number >= page+book || number < page)) {
      page = Math.floor(bar/book)*book
      engrave()
    }
    const seconds = Math.floor(bar*scoreLength(song))
    if (shown !== seconds) { text('#time',timeLabel(seconds)); shown = seconds }
    if (seen !== number) {
      text('#bar','Bar '+two(number+1))
      seek.setAttribute('aria-valuetext','Bar '+(number+1))
      seen = number
    }
    if (scrub === null) seek.value = bar-page
    $('#cursor').style.left = (bar-page)/book*100 + '%'
  }
  branches($('.etch'))
  new ResizeObserver(engrave).observe($('#score'))
  document.addEventListener('visibilitychange',audio.pump)
  window.addEventListener('pagehide',e => { if (!e.persisted) { art.dispose(); audio.close() } })
  if (params.has('verify')) window.songbook = () => ({
    ...audio.status(), index, seed:seeds[active], cycle, tension, page, bpm:song?.bpm,
    title:song?.title, region:movements[index].region, beats:song?.beats, tour:audio.tour,
  })
  redraw()
  requestAnimationFrame(frame)
}

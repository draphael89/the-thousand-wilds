// Run after inspect.mjs corpus. Place Atlas.html beside the game and evidence/.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PNG } from 'pngjs'
import { createWorld, VERSION } from '../src/world.js'

const out = process.argv[2]
if (!out) throw Error('Usage: node tools/atlas.mjs OUTDIR')
const seeds = ['solstice', ...Array.from({ length: 31 }, (_, i) => 'wild-' + String(i + 1).padStart(2, '0'))]
const bounds = createWorld().bounds
const width = bounds.right - bounds.left,
  height = bounds.bottom - bounds.top

// A small relief plate for the whole projected world. Sample the same signed
// shore distance as collision so island channels and broad lakes stay open.
function relief(world) {
  const step = 6
  const p = new PNG({ width: width / step, height: height / step })
  const q = {},
    prev = new Float32Array(p.width)
  for (let j = 0; j < p.height; j++) {
    let left = 0
    for (let i = 0; i < p.width; i++) {
      world.sample(bounds.left + (i + 0.5) * step, bounds.top + (j + 0.5) * step, q)
      const band = Math.floor(q.height * 16)
      const contour = (i && band !== left) || (j && band !== prev[i])
      left = prev[i] = band
      const value = Math.round((q.height - 0.5) * 16 - 14 * q.shade) + (contour ? 9 : 0)
      const colors =
        q.river < -10
          ? [20, 119, 150]
          : q.river < 0
            ? [68, 177, 192]
            : [
                32 + 69 * q.ridge + 9 * q.grotto + value,
                74 + 6 * q.ridge - 18 * q.grotto + value,
                67 - 5 * q.ridge + 38 * q.grotto + value,
              ]
      p.data.set([...colors, 255], 4 * (j * p.width + i))
    }
  }
  return PNG.sync.write(p, { colorType: 2 }).toString('base64')
}

function record(seed) {
  const w = createWorld(seed)
  const { width, height } = PNG.sync.read(readFileSync(join(out, 'evidence', 'seeds', seed + '.png')))
  if (width !== 480 || height !== 288) throw Error('Expected a native frame for ' + seed)
  const { journey, era, places, bridges, route, trails } = w
  const xy = ({ x, y }) => [x, y]
  const track = (points) => points.map(xy).join(' ')
  const step = (p, i) => (i ? Math.hypot(p.x - route[i - 1].x, p.y - route[i - 1].y) : 0)
  const stops = journey.stops.map((id) => ({ id, ...places[id] }))
  return {
    seed,
    story: journey.name,
    cause: era.cause,
    age: era.age,
    form: w.relics.find((o) => o.id === 'gate').form,
    stops,
    route: track(route),
    side: trails.slice(1).map((t) => track(t.points)),
    decision: journey.decision,
    returnPoint: journey.return,
    bridges: bridges.map(({ x, y, width }) => ({ x, y, width })),
    watches: w.relics.filter((o) => o.id.startsWith('watch:')).map(xy),
    citadel: places.citadel,
    cam: w.startCam,
    distance: Math.round(route.map(step).reduce((a, b) => a + b)),
    offset: places.ridge.y - places.grotto.y,
    terrain: relief(w),
  }
}

// Serialized below to keep the local-file edition free of fetch and imports.
function atlas(data) {
  const $ = (id) => document.getElementById(id)
  const causes = [...new Set(data.map((d) => d.cause))].sort()
  const forms = [...new Set(data.map((d) => d.form))].sort()
  const names = {
    forest: 'Start',
    gate: 'Gate',
    ridge: 'Ridge',
    grotto: 'Grotto',
    village: 'City',
    aqueduct: 'Aqueduct',
    breach: 'Breach',
    entrance: 'Mouth',
    spillway: 'Spillway',
  }
  const accounts = {
    landslide:
      'Take the breach or follow the rim. Beyond the ridge, the old stair doubles back south into the rock.',
    flood:
      'Cross on the high channel or head for the citadel. A second span at the spillway rejoins the two banks.',
    exodus:
      'The village stands between two channels. A second bridge leads through the orchard, bypassing the high street.',
  }
  const image = (d) => 'evidence/seeds/' + d.seed + '.png'
  const game = (d) => 'The%20Thousand%20Wilds.html?seed=' + encodeURIComponent(d.seed)
  const number = (n) => n.toLocaleString('en-US')
  const offset = (n) => Math.abs(n) + ' px ' + (n < 0 ? 'south' : 'north')
  const range = (list) => {
    const a = Math.min(...list),
      b = Math.max(...list)
    return a === b ? number(a) : number(a) + '–' + number(b)
  }
  const stroke = (points, color, width) =>
    '<polyline points="' + points + '" stroke="' + color + '" stroke-width="' + width + '"/>'
  const circle = (p, radius, fill) =>
    '<circle cx="' +
    p.x +
    '" cy="' +
    p.y +
    '" r="' +
    radius +
    '" stroke="#0a2022" stroke-width="9" fill="' +
    fill +
    '"/>'
  const tag = (p, label, right) =>
    '<text x="' +
    (p.x + (right ? 49 : -49)) +
    '" y="' +
    (p.y + 23) +
    '" text-anchor="' +
    (right ? 'start' : 'end') +
    '">' +
    label +
    '</text>'

  function chart(d) {
    const start = d.stops[0],
      end = d.stops.at(-1)
    const ridge = d.stops.find((p) => p.id === 'ridge')
    $('terrain').src = 'data:image/png;base64,' + d.terrain
    $('routes').innerHTML =
      '<g fill="none" stroke-linejoin="round" stroke-linecap="round">' +
      d.bridges
        .map((b) => stroke(b.x - b.width / 2 + ',' + b.y + ' ' + (b.x + b.width / 2) + ',' + b.y, '#081719', 34))
        .join('') +
      d.side.map((t) => stroke(t, '#b0cdc5', 10)).join('') +
      stroke(d.route, '#44331b', 27) +
      stroke(d.route, '#ffce6c', 17) +
      '<rect x="' +
      (d.cam.x - 240) +
      '" y="' +
      (d.cam.y - 144) +
      '" width="480" height="288" stroke="#fff2c4" stroke-width="6" stroke-dasharray="19 19"/>' +
      '</g>' +
      d.watches
        .map(
          ([x, y]) =>
            '<path transform="translate(' +
            x +
            ' ' +
            y +
            ')" fill="#fc9277" stroke="#351d1f" stroke-width="7" d="M0 -36 31 0 0 36 -31 0Z"/>'
        )
        .join('') +
      d.stops.map((p) => circle(p, 20, '#ffdc85')).join('') +
      circle(start, 34, '#fff0c4') +
      circle(end, 34, '#fff0c4') +
      tag(start, 'Start', start.x > 0) +
      tag(end, 'Grotto', end.x > 0) +
      tag(ridge, 'Ridge', ridge.x > 0) +
      '<path transform="translate(' +
      d.citadel.x +
      ' ' +
      d.citadel.y +
      ')" fill="#f6d9a0" d="M-29 21V-19L-8 -2 0 -40 9 -2 29 -19V21Z"/>' +
      tag(d.citadel, 'Citadel', d.citadel.x > 0)
    $('map').setAttribute(
      'aria-label',
      d.seed +
        '. ' +
        d.stops.map((p) => names[p.id]).join(' to ') +
        '. Grotto ' +
        offset(d.offset) +
        ' of the ridge.'
    )
  }

  let selected,
    subset = data
  function choose(d, scroll = false) {
    selected = d
    $('seed').value = d.seed
    $('story').textContent = d.story
    $('facts').textContent = d.cause + ' · ' + d.age + ' years ago · ' + d.form
    $('account').textContent = accounts[d.cause]
    const stage = $('stage').value
    const shot = stage === 'opening' ? image(d) : 'evidence/journeys/' + d.seed + '-' + stage + '.png'
    $('frame').src = shot
    $('frame').alt = d.seed + ' · ' + stage + '. Play this valley.'
    $('open').href = $('play').href = game(d)
    $('distance').textContent = number(d.distance) + ' px'
    $('bridges').textContent = d.bridges.length
    $('trails').textContent = d.side.length
    $('direction').textContent = offset(d.offset)
    chart(d)
    const label = document.createElement('small')
    label.textContent = 'Locate on map'
    $('stops').replaceChildren(label)
    const mark = (p) => {
      $('locator').innerHTML = p ? circle(p, 47, '#ff966f') + circle(p, 18, '#fff7d4') : ''
    }
    for (const p of [...d.stops, { id: 'Fork', ...d.decision }, { id: 'Return', ...d.returnPoint }]) {
      const button = document.createElement('button')
      button.textContent = names[p.id] || p.id
      button.onmouseenter = button.onfocus = () => mark(p)
      button.onclick = () => {
        mark(p)
        if ($('map').getBoundingClientRect().top < 0) $('map').scrollIntoView({ block: 'center' })
      }
      button.onmouseleave = () => {
        if (button !== document.activeElement) mark(null)
      }
      button.onblur = () => mark(null)
      $('stops').append(button)
    }
    const points = {
      vista: d.bridges[0],
      decision: d.decision,
      entrance: d.stops.at(-2),
      landmark: d.stops[2],
      grotto: d.stops.at(-1),
      citadel: d.citadel,
    }
    mark(points[stage])
    for (const b of $('strip').children) b.setAttribute('aria-pressed', b.dataset.seed === d.seed)
    if (location.hash !== '#' + d.seed) location.replace('#' + d.seed)
    if (scroll) {
      window.scrollTo(0, 0)
      $('seed').focus({ preventScroll: true })
    }
  }

  function fill(preferred) {
    subset = data.filter(
      (d) => (!$('cause').value || d.cause === $('cause').value) && (!$('form').value || d.form === $('form').value)
    )
    $('strip').replaceChildren()
    for (const d of subset) {
      const b = document.createElement('button')
      b.dataset.seed = d.seed
      b.innerHTML = '<img alt="" src="' + image(d) + '">' + d.seed
      b.title = d.story + ' · ' + d.form
      b.onclick = () => choose(d, true)
      $('strip').append(b)
    }
    $('count').textContent = subset.length + ' / ' + data.length
    $('empty').hidden = !!subset.length
    const options = subset.length ? subset : data
    $('seed').replaceChildren(...options.map((d) => new Option(d.seed, d.seed)))
    choose(options.includes(preferred) ? preferred : options[0])
  }

  $('stage').onchange = () => choose(selected)
  for (const s of causes) $('cause').add(new Option(s, s))
  for (const s of forms) $('form').add(new Option(s, s))
  for (const c of causes) {
    const group = data.filter((d) => d.cause === c)
    const row = $('summary').insertRow()
    const north = group.map((d) => d.offset)
    const values = [
      group[0].story,
      group.length,
      range(group.map((d) => d.bridges.length)),
      range(group.map((d) => d.side.length)),
      range(group.map((d) => d.distance)),
      range(north.map(Math.abs)) + (north[0] < 0 ? ' S' : ' N'),
    ]
    for (const v of values) row.insertCell().textContent = v
    const cause = document.createElement('small')
    cause.textContent = c
    row.cells[0].prepend(cause)
  }
  const navigate = (n) => {
    const list = subset.length ? subset : data
    choose(list[(list.indexOf(selected) + n + list.length) % list.length])
  }
  $('prev').onclick = () => navigate(-1)
  $('next').onclick = () => navigate(1)
  document.onkeydown = (e) => {
    if (e.target.matches('select') || e.ctrlKey || e.metaKey || e.altKey) return
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') navigate(e.key === 'ArrowLeft' ? -1 : 1)
  }
  $('seed').onchange = (e) => choose(data.find((d) => d.seed === e.target.value))
  $('cause').onchange = $('form').onchange = () => fill(selected)
  $('reset').onclick = () => {
    $('cause').value = $('form').value = ''
    fill(selected)
  }
  $('extent').onclick = () => {
    const zoom = $('map').classList.toggle('wide')
    $('extent').textContent = zoom ? 'Valley' : 'Full map'
  }
  fill(data.find((d) => '#' + d.seed === location.hash))
}

const rows = seeds.map(record)
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Valley atlas · The Thousand Wilds</title><link rel="icon" href="data:,">
<style>
*{box-sizing:border-box} :root{color-scheme:dark;--gold:#f4c476;--paper:#f6e7c4;--sub:#adc7bf;--line:#38534f}
body{background:radial-gradient(ellipse at 26% 0,#173532,transparent 650px),#091a1f;color:var(--paper);font:16px/1.45 Georgia,serif;margin:0}
main{width:min(1190px,94%);margin:26px auto 60px}
header,nav,.line,.controls,.legend,#stops,.stats{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
header,.line,.stats{justify-content:space-between}
header{padding-bottom:16px;border-bottom:1px solid var(--line)}
header div{font-variant:small-caps;letter-spacing:.12em;font-size:22px}
header span,h2 span,#facts,small,th,.legend{font:600 11px/1.4 system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--gold)}
button,select,#play{background:#10282a;color:var(--paper);font:15px Georgia,serif;border:1px solid var(--line);padding:9px 13px;border-radius:3px;cursor:pointer;min-height:40px}
button:hover,select:hover,:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
select{text-transform:capitalize}#seed{font:14px monospace;text-transform:none}
#play{text-decoration:none;background:var(--gold);color:#091a1f;font-weight:bold}
#facts{margin:21px 0 3px}h1,h2{font-weight:400;line-height:1.15;margin:0}h1{font-size:clamp(34px,4vw,48px)}h2{font-size:29px}h2 span{margin-left:8px}
p{margin:8px 0 17px;color:var(--sub)}#account{font-size:18px}
.spread{display:grid;grid-template-columns:1.52fr 1fr;gap:22px}
#open,#map{display:block;outline:1px solid #92744599;position:relative}
img,svg{display:block;width:100%}img{image-rendering:pixelated}
#frame,#strip img{aspect-ratio:5/3}
#map{aspect-ratio:8/7;overflow:hidden}#map svg{position:absolute;inset:0;height:100%}
#map:not(.wide) img,#map:not(.wide) svg{transform:translateY(3.15%) scale(1.21)}
#extent{position:absolute;left:8px;bottom:8px;min-height:30px;padding:5px 9px;font:12px system-ui}
text{font:600 76px Georgia,serif;fill:#ffefcb;stroke:#0b191d;stroke-width:17px;paint-order:stroke}
#map:after{content:'▲ N';position:absolute;top:9px;right:12px;color:#fff3d8;font:600 12px system-ui}
.stats{padding:16px 0 0}.stats div{font-size:20px;line-height:1.25}small{display:block;color:var(--sub);font-size:10px;margin-bottom:4px}
.legend{margin-top:12px;font-size:10px;letter-spacing:.06em;gap:6px 12px;color:var(--sub)}
.legend span:before{content:'━';color:var(--gold);margin-right:4px}.legend span:nth-child(2):before{color:#b0cdc5}.legend span:nth-child(3):before{content:'◆';color:#fc9277}.legend span:nth-child(4):before{content:'⬚';color:var(--paper)}
#stops{border-top:1px solid var(--line);margin:20px 0 26px;padding-top:15px}#stops button{font-size:14px;min-height:34px;padding:6px 10px}#stops button:nth-last-child(-n+2){color:#9bd9dc}
#stops small{margin:0 6px 0 0}
section{border-top:1px solid var(--line);padding-top:20px;margin-top:25px}
.compare{display:flex;align-items:center;gap:12px;margin-top:14px}.compare select{flex:1;min-width:0}#strip{display:grid;grid-template-columns:repeat(8,1fr);gap:9px;margin-top:16px}
#strip button{padding:4px 4px 7px;font:13px monospace;color:var(--sub)}
#strip img{margin-bottom:6px}#strip [aria-pressed=true]{color:var(--gold);border-color:var(--gold);background:#32362a}
table{width:100%;border-collapse:collapse;text-align:right}th,td{padding:11px 6px;border-bottom:1px solid var(--line)}th:first-child,td:first-child{text-align:left}td{font-variant-numeric:tabular-nums}
footer{font:13px/1.6 system-ui;color:var(--sub);margin-top:22px}
@media(max-width:960px){#strip{grid-template-columns:repeat(6,1fr)}.spread{gap:14px}.stats div{font-size:16px}small{font-size:9px}}
@media(max-width:750px){main{margin-top:15px}.spread{grid-template-columns:1fr}.stats{padding-bottom:6px}#map{max-width:470px;margin:auto}.legend{justify-content:center}#strip{grid-template-columns:repeat(4,1fr)}#account{font-size:16px}header div{font-size:19px}header{gap:12px}table{font-size:13px}td,th{padding:8px 3px}th{font-size:9px;letter-spacing:0}}
@media(max-width:515px){#strip{grid-template-columns:repeat(3,1fr)}nav,.controls{gap:5px}select,button,#play{font-size:14px;padding:8px}#seed{font-size:13px}h2{font-size:24px}.stats{display:grid;grid-template-columns:1fr 1fr}.stats div{font-size:17px}.controls{margin-top:8px}th:nth-child(5),td:nth-child(5){display:none}}
@media(min-width:751px) and (max-height:510px){main{margin-top:6px}header{padding-bottom:6px}header div{font-size:18px}#facts{margin:4px 0;font-size:10px}h1{font-size:23px}#account{font-size:14px;margin:2px 0 7px}nav button,nav select,#play{padding:4px 8px;min-height:32px}.spread{max-width:182vh;margin:auto;grid-template-columns:1.5fr 1fr}.legend{margin-top:6px;font-size:9px}.stats{padding-top:8px}}
</style></head><body><main>
<header><div>The Thousand Wilds <span>✦ &nbsp; Valley atlas</span></div>
<nav aria-label="Choose valley"><button id="prev" aria-label="Previous seed">←</button><select id="seed" aria-label="Seed"></select><button id="next" aria-label="Next seed">→</button><a id="play">Play valley ↗</a></nav></header>
<div aria-live="polite"><div id="facts"></div><h1 id="story"></h1><p id="account"></p></div>
<div class="spread"><div><a id="open"><img id="frame" alt=""></a>
<label class="compare"><small>Compare stops</small><select id="stage" aria-label="Compare stops across seeds"><option value="opening">Arrival</option><option value="decision">Fork in the road</option><option value="landmark">Regional landmark</option><option value="entrance">Cave entrance</option><option value="grotto">Underground observatory</option><option value="vista">Hidden overlook</option><option value="citadel">Citadel with the hatchling</option></select></label>
<div class="stats"><div><small>Guided walk</small><span id="distance"></span></div><div><small>Bridges</small><span id="bridges"></span></div>
<div><small>Side trails</small><span id="trails"></span></div><div><small>Grotto from ridge</small><span id="direction"></span></div></div></div>
<div><div id="map" role="group"><img alt="" id="terrain"><svg viewBox="${bounds.left} ${bounds.top} ${width} ${height}" aria-hidden="true"><g id="routes"></g><g id="locator"></g></svg><button id="extent">Full map</button></div>
<div class="legend"><span>Guided walk</span><span>Side trail</span><span>Watch house</span><span>Opening frame</span></div></div></div>
<div id="stops" aria-label="Locate a stop on the map"></div>
<section><div class="line"><h2>Choose a valley <span id="count"></span></h2><div class="controls"><select id="cause" aria-label="History"><option value="">All histories</option></select><select id="form" aria-label="Opening"><option value="">All openings</option></select><button id="reset">Reset</button></div></div>
<p id="empty" hidden>No valley in this set combines those two choices. Try a different opening.</p><div id="strip"></div></section>
<section><h2>How the roads survived</h2><p>All 32 valleys, grouped by the event that changed their roads. Distances use the game’s projected pixel grid.</p>
<table><thead><tr><th>Journey</th><th>Seeds</th><th>Bridges</th><th>Side trails</th><th>Walk · px</th><th>Grotto from<br>ridge · px</th></tr></thead><tbody id="summary"></tbody></table></section>
<footer>Generator v${VERSION} · These 480 × 288 frames come from the game. Change stops and switch seeds to compare the same moment on the road. Select the image to play from the beginning. The map samples terrain every six pixels with north up. Green marks forest, copper marks high ground and indigo marks caverns. Distances follow the guided route. Grotto offsets measure only the change in latitude. The map shows permanent crossings. The overlook marker points to the bridge where the encounter begins.</footer>
</main><script>(${atlas.toString()})(${JSON.stringify(rows)})</script></body></html>`
writeFileSync(join(out, 'Atlas.html'), html)
console.log('Atlas.html · ' + rows.length + ' valleys · generator v' + VERSION)

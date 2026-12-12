// An itinerary for listening. Site IDs are the same ones the game hears.
export const movements = [
  ['forest','forest','The Sunwash'],
  ['river','ford','Reedwater Ford'],
  ['sky','aerie','The High Nest','citadel'],
  ['salt','watch:0','The Salt Mirror','watch0'],
  ['bower','watch:1','The Walking Wood','watch1'],
  ['hart','trial:grove','The Briar Hart','grove'],
  ['basalt','watch:2','The Red Stair','watch2'],
  ['ridge','ridge','Copperpine Rise'],
  ['saint','trial:ridge','The Brass Saint','ridge'],
  ['grotto','grotto','The Undersky'],
  ['silk','trial:grotto','Mother of Moths','grotto'],
  ['abyss','watch:3','The Inverted Sky','watch3'],
  ['citadel','citadel','Vesper Crown'],
  ['vesper','trial:citadel','Vesper, Eater of Hours','citadel'],
  ['dawn','freed:citadel','The Returning Sun','citadel'],
].map(([region,site,place,landmark=site]) => ({region,site,place,landmark,trial:site.startsWith('trial:')}))

export const preset = ['solstice', ...Array.from({length:127}, (_,i) => 'wild-' + String(i + 1).padStart(2,'0'))]
export const wrap = (i, n) => (i % n + n) % n
export const two = i => String(i).padStart(2,'0')
export const timeLabel = sec => Math.floor(sec / 60) + ':' + two(Math.floor(sec % 60))
export const scoreLength = song => song.beats * 60 / song.bpm
export const book = 16

export function arrangement(song, bar, trial, tension) {
  return song.bar(bar, trial || tension ? 1 : 0, trial && tension ? 2 : 1)
}

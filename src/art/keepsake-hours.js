// Portraits of the three keepers of the hours. Designed for the book,
// independently of the poses and proportions the fight requires.
import { map } from './ink.js'

const shade = { y:0xffd468, g:0xf8a33c, o:0xbf5636, a:0x763141, w:0xffedab }
const sprig = map(
  '..........y',
  '.....g....gy',
  '....yg....go',
  '.g..yo....go....y',
  '.g..yo....gy....yg',
  '.yg.yg....gy....go',
  '..ygyg...ygay...yg',
  '...gyg...yga.y..yo',
  '...aoygggyga.go.yo',
  'y...aogyyyga.gyygo',
  'ogo...aogyyo..gyga',
  '.oyggggggoyyo..gyga',
  '..agggggggooyggggya',
  '....aaogaaaogyggggy',
  '......yo....aaooogyg',
  '......go.......aaogy',
  '......o..........ag',
  '.....og',
  '.....gy',
  '.....ao',
)
const halo = map(
  '...gyy....yg',
  '..yga.....ag',
  '.gy........og',
  'gy....g.....go',
  'yo...gyg....ag',
  'g....gwo.....g',
  'g.....g......g',
  'gy....o.....go',
  '.go........go',
  '..gyg....gyo',
  '...ogyyyygo',
  '.....aooa',
)
const flower = map(
  '.LL..X',
  '.XLLXXP',
  'LLXXPXP',
  'XPXwXP',
  '.PPXPPr',
  '..RPr',
)
const auricle = map(
  'cw',
  'wwwc',
  '.cwccwcc',
  '.bcpsbcccw',
  '..bplsbbbccc',
  '..sbvvvpsbbb',
  '...bpvpnnsssb',
  '....sbbpssbcc',
  '......sbbbp',
)
const face = map(
  '....gg....gg',
  '...cgyg..gygw',
  '..cwcyyyyygccw',
  '.cwwwwoggowwwc',
  '.cwwwgywwygwwcc',
  'hcwwwogyygowccch',
  'fhwwwcoggoowccff',
  'mfwkbwcwwcwbkcft',
  'tfwkkbcwwcbkkcft',
  'mfckhkbwwbkhkbft',
  'hfcbkkcwwckkbbhf',
  'fmfbbbcwwcbbbfmf',
  'fmfhbcwwcccbhfmm',
  'mthfwcwwcccbhftm',
  'tmhfcwwwcccbfhmt',
  '.mfhbwwcccbchfm',
  '..tsscwcccbssm',
  '..ttscwcccbttt',
  '...fshbcbbpsf',
  '...mfbknnkbft',
  '....fcbkkbcf',
  '....tfcbbcft',
  '.....fbwcbf',
  '......bwc',
  '.......w',
)
const petal = [map('LX','XP'), map('.X','XP'), map('XPX'), map('X','P')]
const closed = map('ccb','bss', 'pkp', 'sbb')
const shoot = map('ee', '.fei', '..ifm', '...mf')
function grove({put, spark}, t) {
  put(halo, 17, 5)
  put(sprig, 2, 6)
  put(sprig, 26, 5, true, shade)
  put(shoot, 2, 8)
  put(shoot, 40, 6, true)
  put(flower, 3, 10)
  put(flower, 10, 5, true)
  put(flower, 31, 7)
  put(flower, 39, 9, true)
  put(auricle, 5, 20)
  put(auricle, 30, 20, true, shade)
  put(face, 16, 19)
  if (t === 16 || t === 17) {
    put(closed, 19, 26)
    put(closed, 26, 26, true)
  }
  const fall = t - 4
  if (fall >= 0 && fall < 16) {
    const drift = [6,6,7,8,9,9,9,8,7,6,5,5,6,7,9,11][fall]
    put(petal[Math.floor(fall / 2) % 4], drift, 13 + fall * 2)
  }
  spark(t - 10, 23, 10)
  spark(t - 23, 36, 12, 'X')
}

// Copper primaries, a row of glass apertures and the suspended weight.
// The weight dwells at both extremes of its short arc.
const dome = map(
  '..........y',
  '..........w',
  '.........gyg',
  '........gygyg',
  '........agtga',
  '......ggygygygg',
  '....ggymgygoymygg',
  '...gymfoghtogfmmyg',
  '..gymmgohfttogmttog',
  '..ymtgohttnttogmtgo',
  '.gymtogfttnnttogttoy',
  'gygggygggggggggyggggo',
  'agyyyyyygggggyyyyggga',
  'kraooogaaogoaagooorak',
  '.goatggnkgggknggtaog',
  '.gkftgytgywygtygtfkg',
  '.gkhtgtogwhwgotgthkg',
  '.gkmtgktgywygttgmtkg',
  '.gokkgokngggnkogkkog',
  'aggggyygggggggyyggggo',
  'kyggoooggyyyggoooogyk',
  '.ogagggoywwwyogggago',
  '..oakkgywwkwwygkkao',
  '...g..oywwkwwyo..g',
  '...g...gywkwwg...g',
  '...og..agyyygak.go',
  '....oyg.aogoakgyo',
  '.....aogga.aggoa',
  '........g.a.g',
)
const primary = map(
  '........gygg',
  '......gywwyyygo',
  '....ggywyggggyyg',
  '...gyyygggooaogg',
  '..gyyggoaooggggo',
  '..gygoagggyyyyyy',
  '.gygoagyygoooogo',
  '.ygoagyoagooaggo',
  'gyoagyoggyogoorr',
  'ygogyogyogaoygor',
  'yoagyaggoaoygor',
  'yogyoggoaoygor',
  'goygoyoroygor',
  'aoygagorogar',
  'o.yoago.oor',
  'a.goro..or',
  '..or.o..r',
  '..a..ago',
  '.....ao',
  '.....a',
)
const counterweight = map(
  '...o',
  '...y',
  '..gog',
  '.ygfgo',
  'gyfhfoo',
  '.ogmgo',
  '..ogo',
  '...g',
)
const chain = [map('g','g','o','g'), map('g','g','.o','.g'), map('g','.g','.o','..g')]
function ridge({put, spark}, t) {
  put(primary, 2, 15)
  put(primary, 30, 15, true, shade)
  put(dome, 13, 5)
  const sway = [0,1,2,2,2,1,0,-1,-1,-2,-2,-2,-2,-1,0][Math.floor(t / 2)]
  put(chain[Math.abs(sway)], 23 + Math.min(sway, 0), 31, sway < 0)
  put(counterweight, 20 + sway, 35)
  spark(t - 3, 23, 7)
  spark(t - 12, 23, 21)
  spark(t - 22, 23 + sway, 39, 'h')
}

// Four rose windows around a white face. The eyespots are separated
// from the large blue panes by a single dark vein.
const sails = [
  map(
    'lllvv',
    'lHlVVVVBBV',
    'vlHHDVSSSSBV',
    '.vlHHDVHhSSSBV',
    '.vlVHHDBSSSSSSB',
    '..vlVHHDVBBVVBSBV',
    '..lvVgHDpkDnhVVSSB',
    '...lggygnVDDHhDnBSB',
    '...VygoganHVnhVDDSSB',
    '....ngaaDVhSBntStDBH',
    '....vDnnSHHfffnBBShH',
    '.....VSSHhhfffmnBhhH',
    '......VShhhhffmndffh',
    '.......VBttmmmtVBSSB',
    '.........VBBBBDVVVV',
    '...........vvVVD',
  ),
  map(
    '.llv',
    '.lHlvVVBB',
    '.vHHVVSSSBV',
    '.vlHHDVShSSBV',
    '..vlHHDVSSSSSB',
    '..vlVHHDBSSSSSBV',
    '...lVVHDDDVVVBBSB',
    '...lggygnpDnhVVBBSB',
    '...VygognVDDHhDnBSBB',
    '....ngaaDVHVnhVDDBSB',
    '....vDnnSHhSBntStDBH',
    '.....VSSHhhfffnBBShH',
    '......VShhhfffmnBhhH',
    '.......VBhhfffmndffh',
    '........BBttmmtVBSSB',
    '.........VBBBBDVVVV',
    '...........vvVVD',
  ),
  map(
    '..ll',
    '..lHlVV',
    '..lHlvVVBV',
    '..vHHVBSHSBV',
    '..vlHHDVShSSB',
    '...lVHHDVSSSSBV',
    '...lVVHHDVSSSSSB',
    '...llVHHDDDVVVBSBV',
    '...VggygnpDnhVVBBSB',
    '....VygognVDHhDnBSBB',
    '....vgaaDVHVnhVDDBSB',
    '.....VDnSHhSBntStDBH',
    '......VSHhhfffnBBShH',
    '.......VShhfffmnBhhH',
    '........Vhhfffmndffh',
    '........BBttmmtVBSSB',
    '.........VBBBBDVVVV',
    '...........vvVVD',
  ),
]

const train = map(
  '.........nDVBShh',
  '......VBSHhhffmB',
  '....VSHhfffmmBSB',
  '...BShhffmmBBSSB',
  '..VShffmmBBSSBVD',
  '..VhfmBBSSSBVDD',
  '.VSlmBBSSBVDVVD',
  '.BSVBDVVVdllvV',
  'VShDnggDVHVlp',
  'VSHDgyogVHlvp',
  '.VBDogakVHlvp',
  '..VVDnnDVHlp',
  '...llppVHlvp',
)
const tails = [
  map('.VSHlp', '.VHlvp', 'VSHlp', 'BShl', 'BHl', 'SHl', 'Sh', '.h'),
  map('.VSHlp', '.VHlvp', '..VSHlp', '..VShl', '..BShl', '..BSh', '..Sh', '.h'),
  map('.VSHlp', '..VHlvp', '...VSHlp', '....BShl', '....VShl', '....BHh', '....Sh', '...h'),
]
const mothcomb = map(
  'gg',
  '.oyy',
  '..gyy..g',
  '...ogygo',
  '....ggygo',
  '.....aggyo',
  '.......ago',
  '........go',
  '.........o',
)

const mask = map(
  '..w...w',
  '..ygygy',
  '.cwyygwc',
  'bwwwwwwcb',
  'cbkwwwkbc',
  '.bkwcwkb',
  '..bcwcb',
  '...bcb',
  '...gyg',
  '..oywyo',
  '.oywwwyo',
  'ooywywyoo',
  '.ogywygp',
  '..ooyop',
  '...gog',
  '...cwc',
  '...lHl',
  '....l',
)
const night = { S:0x50abee, H:0x9ef4ff, f:0x28b2cc, h:0x6dfbe0, B:0x4461bd, V:0x674bb2 }
function grotto({put, spark}, t) {
  const pose = Math.floor(t / 3)
  const tip = [0,0,0,0,1,2,2,2,1,0][pose]
  const tail = tails[[0,0,0,0,0,1,2,2,2,1][pose]]
  put(train, 5, 23, false, night)
  put(train, 27, 23, true)
  put(tail, 10, 36, false, night)
  put(tail, 38 - tail.width, 36, true)
  put(sails[tip], 2, 8 - tip)
  put(sails[tip], 26, 8 - tip, true, night)
  put(mothcomb, 13, 8)
  put(mothcomb, 24, 8, true, shade)
  put(mask, 19, 16)
  spark(t - 1, 7, 15)
  spark(t - 8, 23, 27)
  spark(t - 15, 40, 15)
}

// Moonwell, the eclipse and the last sunrise are three impressions of
// one die. The missing arc of the ring only returns at the end.
const ring = [
  '..........gyyyyyyyg',
  '........gyyygggggyyyg',
  '......gyygoooooooooggyg',
  '.....gygoaa.......aaogyg',
  '....ywgoa...........aogyg',
  '...gwgo...............ogyg',
  '..gwgo.................oggo',
  '..ygo...................ogo',
  '.gyoa...................aogo',
  '.wgo.....................ogo',
  'gyoa.....................aogo',
  'gyo.......................ogo',
  'ygo.......................ago',
  'ggo.......................ogo',
  'gya.......................gyo',
  'ggo.......................ogo',
  'ogo.......................ago',
  'ogo.......................ogo',
  'ogoa.....................aogo',
  '.ogo.....................ogo',
  '.oga.....................ago',
  '..ogo...................ogo',
  '..agoo.................ooga',
  '...ogoo...............ooga',
  '....ogooa...........aoogo',
  '.....oogooa.......aoogoo',
  '......aooggoooooooggooa',
  '........aoogggggggooa',
  '..........aaaoooaaa',
]
const fullRim = map(ring)
export const brokenRim = map(ring.map((row, i) => i >= 4 && i <= 11 ? row.slice(0, 10) : row))

const points = [
  '.....................y',
  '.....................w',
  '....................gy',
  '....................gy',
  '...........g.......ogy',
  '...........yg......ogy',
  '............ygo...ogyw',
  '............gygo..ogyy',
  '.............gyg..ogyg',
  '....y........agg..oogo',
  '.....yyg......oo..aaa',
  '......gyygo...a',
  '.......oyygg',
  '........aoyygo',
  '.........aoggo',
  '..........aoo',
  '.......g',
  '......gyo',
  '.......g',
  '......ggg',
  '...ggyyyo',
  'gywyyyygo',
  '...ggggoo',
  '......aog',
  '.......a',
  '......ago',
  '.......g',
  '..........aoo',
  '.........aoggo',
  '........aoyygo',
  '.......gyygg',
  '......gyygo...a',
  '.....gyg......oo..aaa',
  '....g........agg..oogo',
  '.............gyg..ogyg',
  '............gygo..ogyy',
  '............ygo...ogyw',
  '...........og......ogy',
  '...........o.......ogy',
  '....................go',
  '....................go',
  '.....................g',
  '.....................o',
]
const rays = map(points)
const fractured = map(points.map((row, i) => i > 7 && i < 19 ? '' : row))

const sun = map(
  '........aaaoooaaa',
  '......aaoogggggooaa',
  '.....aogggyyyyygggoa',
  '....aogywwwwwwwwwygga',
  '...aoywwyyygggyyywwyoa',
  '..aoywyygggooogggyywyoa',
  '.aogwyygooggyggooggywgoa',
  '.ogwwyggoogywygooggywwgo',
  'aogwyggggogywyogggggywgoa',
  'agwyyggoogywwwygooggyywga',
  'ogwyygoogywwwwwygoogyywgo',
  'ogwygoggywwwwwwwyggogywgo',
  'ogwygoywwwwwwwwwwwyogywgo',
  'ogwygoggywwwwwwwyggogywgo',
  'ogwyygoogywwwwwygoogyywgo',
  'agwyyggoogywwwygooggyywga',
  'aogwyggggogywyogggggywgoa',
  '.ogwwyggoogywygooggywwgo',
  '.aogwyygooggyggooggywgoa',
  '..aoywyygggooogggyywyoa',
  '...aoywwyyygggyyywwyoa',
  '....aogywwwwwwwwwygga',
  '.....aogggyyyyygggoa',
  '......aaoogggggooaa',
  '........aaaoooaaa',
)
const eclipse = map(
  '........aRRAAARRa',
  '......aRRAAogggoRRa',
  '.....rRAaarrnrrraaRA',
  '....rRarnnpppppnrrRF',
  '...rRarnnppppppnrRF',
  '..rRarnnppppnnnrRF',
  '.rRarnnppnnnnnrRF',
  '.rRrnnppnnnnnrRF',
  'rRrnnnnnnnnnrRF',
  'rRrnnnnnnnnrRF',
  'rRrnnnnnnnraFF...aaFFAAFR',
  'rFrnnnnnnnrAFAFFFAAARRRRr',
  'rFrnnnnnnnrrraRrrrnnnnnrr',
  'rRrnnnnnnnnkraRnnnnnnkkrr',
  'rrrnnnnnnkkraRnnnnnnkkkrr',
  'arrnnnnnkkraRnnnnnnkkkkrr',
  '.rrrnnnkkraRnnnnnnkkkkrrr',
  '.rRrnnnkrARnnnnnnkkkknrr',
  '.arrnnkrARnnnnnnkkkkknra',
  '..arrnrARnnnnnkkkkkknra',
  '...arRArrnnnnkkkkknnra',
  '....rArrrnnkkkkknnrra',
  '.....Rrarnnkkknnnrra',
  '......raarrrnnrrraa',
  '........aaarrraaa',
)
const chip = map(
  '....y',
  '...ygo',
  '..gRro',
  '.orprg',
  'grnaA',
  'Raoo',
  'o',
)
const crack = map(
  '.....a',
  '......o',
  'o.....o',
  '.aga..a',
  '....ogao',
  '.......Ag',
  '........go',
  '........yg',
  '.......oAorrrr',
  '........ogaa',
  '........oFr',
  '.......oFr',
  '......gFrr',
  '......go...rrr',
  '.....go...r',
  '....ygAraa',
  '...gygo',
  '..gAo',
  '..Ao',
  '.gAr',
  'goa',
  'Fo',
)
const mote = map('.g', 'Ao', 'R')
const rivet = map('..g', '.ogo', 'agyga', '.ogo', '..a')
const hotRivet = { a:0x823143, o:0xc76426, g:0xffc54a, y:0xffffcd }
const dusk = { y:0xff7745, g:0xc22c50, o:0x8e2149, a:0x492041 }
const gilt = { y:0xfff5bb, g:0xffb838, o:0xba572a, a:0x661f41 }
const warming = { y:0xfff59f, g:0xffc645, o:0xdb792e, a:0x933732 }
const radiant = { y:0xfff593, g:0xffdb46, o:0xf7a332, a:0xb74f2c }
function down({put, spark}, t) {
  put(rays, 2, 2, false, dusk)
  put(fractured, 23, 2, true, dusk)
  put(eclipse, 11, 11)
  put(brokenRim, 9, 9, false, dusk)
  put(crack, 13, 15, false, (t >= 13 && t <= 19) ? dusk : undefined)
  const split = t > 8 && t < 22 ? 1 : 0
  put(chip, 33 + split, 12 - split)
  put(mote, 40, 15)
  if (t < 16) put(mote, 14 - Math.floor(t / 5), 34 + Math.floor(t / 2))
  spark(t - 10, 22, 22, 'P')
  spark(t - 24, 36, 15, 'A')
}
function ending({put, spark}, t) {
  put(rays, 2, 2)
  put(rays, 23, 2, true, shade)
  const noon = Math.abs(t - 14)
  put(sun, 11, 11, false, noon < 3 ? radiant : noon < 6 ? warming : gilt)
  put(fullRim, 9, 9, false, gilt)
  put(rivet, 6, 21, false, hotRivet)
  put(rivet, 36, 21, false, hotRivet)
  put(rivet, 21, 6, false, hotRivet)
  put(rivet, 21, 36, false, hotRivet)
  spark(t - 4, 14, 13)
  spark(t - 12, 32, 16)
  spark(t - 21, 29, 35)
}

export const hours = { 'return:grove': grove, 'return:ridge': ridge, 'return:grotto': grotto, down, ending }

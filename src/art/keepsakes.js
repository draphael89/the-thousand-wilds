// Illuminations for the journal and the keeper's choices. Fixed light,
// exact colours, one cell to one art pixel. The player's ink and the
// creatures' enamels share a few extra ramps for glass, fire and leaves.
import { Brush } from '../brush.js'
import { brokenRim, hours } from './keepsake-hours.js'
import { baseInk, map } from './ink.js'

const ink = {
  ...baseInk,
  k: 0x110f25, n: 0x292141, p: 0x4b3466, v: 0x8256a0, l: 0xc899de,
  a: 0x984134, o: 0xe9802c, g: 0xffc44a, y: 0xffec8c, w: 0xfffee3,
  r: 0x781c41, R: 0xcb2743, F: 0xff572d, A: 0xff9836,
  P: 0xf3578f, X: 0xffafc6, L: 0xffd9e9,
  t: 0x1b4663, m: 0x23777d, f: 0x38c8aa, h: 0x9affd6,
  d: 0x16524c, i: 0x3f9552, e: 0x94d651, u: 0xedf986,
  D: 0x282b67, V: 0x51479e, B: 0x427fce, S: 0x75cdf8, H: 0xc3f8ff,
}

function page(p) {
  function put(part, x, y, flip = false, tones = ink) {
    for (const [u, v, len, letter] of part.runs) {
      const c = tones[letter] ?? ink[letter]
      if (c === undefined) throw Error('Missing keepsake ink ' + letter)
      p.ink(c, 'magic').rect(x + (flip ? part.width - u - len : u), y + v, len, 1)
    }
  }

  // Held pinprick, cross, long reflection, then a shorter afterglow.
  function spark(t, x, y, tone = 'y') {
    const r = [1, 1, 2, 3, 2, 1][(t + 30) % 30]
    if (!r) return
    p.ink(ink[tone], 'magic').rect(x, y - r + 1, 1, r * 2 - 1)
    if (r > 1) {
      p.rect(x - r + 1, y, r * 2 - 1, 1)
      p.ink(ink.w, 'magic').rect(x, y - r + 2, 1, r * 2 - 3)
    }
  }
  return { put, spark }
}

// The flight feather in the keeper's hood. A thread of ivory runs through
// the vanes toward a turquoise eye. The cut quill is tied in silk.
const plume = map(
  '..................................Ag',
  '...............................gAFFR',
  '...........................ggAAFRAg',
  '........................ggAAFFRAggF',
  '.......................ggFAFRFAggFR',
  '................g.....gFAFRFAywyAFR',
  '...............gA...gAFRrFAgywygAF',
  '..............ggF..gFFrrAgywwygAFR',
  '..............gFR.AFFAggywyyggygFR',
  '.............gFFRAFggywyonnaagygR',
  '...........ggFRRAFggywgonkkagyAR',
  '..........gAAR.FAgywwgakwhkoygF',
  '..........AFR.FAgywygakmhfkgyAF',
  '.........AFRrFAgywwgakmtmkoyAFR',
  '........gFFRFAgywygornnkkgyAFR',
  '.......gAFRFAgywygoaarggygAFR..F',
  '.......FFRAAgywygoggyyyyAAR..gFR',
  '.....g.RRFAgywyggyyggAAFR..gAFR',
  '....AFR.FAgywygaoooAFFR.AAgFFR',
  '....FFRFAgywygaoooAFRrRFFFFRr',
  '...AFRFAgywygoAAAFRrRAAAFRrr',
  '...FRFAgywygAAFFRrRAAAFFRr',
  '...RFAgywygAFFRrRAFFRrr',
  '..AFRgywygFRrrrRRrr....gA',
  '..FRgywggFr...RRRAAAgAAFr',
  '..RAgywgFFRRRAAFFFFRRrr',
  '..rgywgAAFFFFRRRrr',
  '.rgywgARrrRRrr...Ag',
  '.aywggRrrrRRAAAFFRr',
  '.ogygoRFFFFFFRRrr',
  'agygoaRRRRRrrr',
  'ygoarrRRrr',
  'goa',
  'oa',
)
const tie = map(
  '..RPPR......yo',
  '....PPRRrraggoa',
  '......Roygyoga',
  '.....agygmfygo',
  '...aagyoahfgoRFFRr',
  '..agygoaoygoa.RFFFRr',
  '.ogygoa.aaoa...rRRFFRr',
  'oygoa...rRFF.....rRRRR',
  'goa....rRPFR.......rRr',
  'a.....rRFRr.........r',
  '......RRr',
)
const sparks = [map('g','F'), map('.A','gy','FR'), map('.g','Ag','FF','R'), map('A','F')]
const flicker = [
  map('......A', '.....Ag', '...AgA', '..gAF'),
  map('.......g','......gy','....ggAF','...gyAF','..ggyF'),
  map('.......y', '......yg', '....A.yF', '...g.gAF', '..gggyF', '...gyF'),
]
function firetail({put, spark}, t) {
  put(plume, 7, 5)
  const lick = [0,0,1,1,2,2,1,0][t - 8]
  if (lick !== undefined) put(flicker[lick], 36, 4 - lick)
  put(tie, 4, 33)
  function ember(i, x, y) {
    if (i >= 0 && i < 11) {
      const k = [0,1,1,2,2,1,1,0,3,3,3][i]
      put(sparks[k], x + [0,0,0,1,1,2,2,2,1,0,0][i], y - i)
    }
  }
  ember(t, 11, 18)
  ember(t - 15, 34, 34)
  spark(t - 3, 31, 16, 'h')
  spark(t - 15, 14, 37)
  spark(t - 22, 20, 22, 'A')
}

// A water pearl on the hook of a living spur. The top of the reflected
// arch is dark. The underside throws the light back into the viewer's eye.
const tear = map(
  '...........H',
  '...........H',
  '..........hHf',
  '..........hHf',
  '.........hHHhf',
  '.........hHhhf',
  '........hHHhhfm',
  '.......hHHhhffmm',
  '......hHhhffmmmmt',
  '.....hHHhffmmtttmt',
  '....hHHhffmtttttmmt',
  '...hHhhffmtDDDDttmmt',
  '..hHhhffmtDDDDDttmmmt',
  '..hHwwhmtDDDDDDDttfmt',
  '.fHwwwHmDDDDDDDDttffmt',
  '.hHwwhftDDDttttttmffmt',
  'fhHHhfmtDDttttttmmfhfmt',
  'fhHhhfmtDttttttmmffhfmt',
  'ffffhfmtDtttttmmffhhfmt',
  'fmffffmtttttmmmffhhHfmt',
  'fmfmmmttttmmmffhhHHHfmt',
  '.mfmttttmmmffhhHHwHhmt',
  '.tfmttmmfffhhHHwwHhfmt',
  '..tfmmfffhhHHwwHHhfmt',
  '...tfffhhHHHHHHhhfmt',
  '....tfhhhhhHHhhffmt',
  '.....tmffffffffmmt',
  '.......tmfffffmt',
  '..........ttt',
)
const spur = map(
  '.....................................g',
  '....................................yg',
  '....................................go',
  '...................................ygo',
  '...............................y...goa',
  '...............................yg.ygo',
  '..h............................ygoyga',
  '..hff..........................oyygoa',
  '...fffhff.......................ogoa',
  '...mffhhffm....................ygoa',
  '....mffmhhhm.................yygoa',
  '.....mfffmhf...............yyggoa',
  '......tmmffm.............yygggaag',
  '.........mgmyg..........ygggoa.oyg',
  '......yg..oggoyyyyyyyyyygggoa...ago',
  '.......ggyggggoggggggggoooaa......o',
  '........ogggoaaooooooaaaoa',
  '.........ygoar.agoaarrr.ogo',
  '........ygoar...go.......ogo',
  '.......ygoar....g.........og',
  '......ygoar',
  '....yygoar',
  '...ggoaa',
)
const bead = map('.h', 'hwh', 'hfm', '.t')
const focus = map('...h', '..hHh', '.hHwh', '.hwH', 'hHh')
const dawn = map('..h', '.fh.', 'fHwhf', '..h', '..m')
function dew({put, spark}, t) {
  put(tear, 12, 4)
  put(dawn, 22, 16)
  put(spur, 4, 20)
  put(bead, 10, 13 + [0,0,0,0,-1,-1,-2,-2,-2,-1][Math.floor(t / 3)])
  const light = [0,0,1,2,3,4,5,5,5,4,3,2,1,0,0][Math.floor(t / 2)]
  put(focus, 25 + light, 26 - light)
  spark(t - 10, 16, 18, 'H')
  spark(t - 20, 28, 27, 'h')
  spark(t - 27, 36, 33)
}

// A carved seed. Two living hearts fit one inside the other. Only
// the small one beats. The outer one is a dark, heavy setting of oak.
const cap = map(
  '..................ygy',
  '.................gywgo',
  '................gygooak',
  '...............gygoak',
  '..............yyoaak',
  '..............ygoak',
  '.............gygoak',
  '..........eeuygooadiie',
  '........euueeigeedeeeiei',
  '......euueeideueidieeeiiie',
  '....euuieeideeeiidhiiiddeiei',
  '...uuuedeidiieiddieeiiidieeid',
  '..ueeideuueiidieeeeiidieeiiidd',
  '..eeiieueeiidiuueeiidieeiiiddi',
  '.ieidiieeiidieeeiiddieiiidiiidd',
  'gygeediiddiiieiiiddiiiiddiiidog',
  'wygggddddiieeiiiddddiiddtttgyyg',
  'aogyyyygggddddddttttoggggyyyggo',
  '.raaooggyywwyyggggyyygggoooooa',
  '...kkraaaoooggoggooooaaaarrk',
)

const seed = map(
  'aaaaaaooooooooooooooaaaa',
  'arrrroaoaaaaaarraaarrroa',
  'ygoaaoorraarrraaooraaogk',
  'wygorarrraaaaaarrrroooak',
  'gygorarraayyygaarrroaoak',
  '.gygooaragyyggaaraoagoa',
  '.oggoarargooggoorragoak',
  '.oygoararrgaggrrrrogoak',
  '..ogoarrarrrrarrraogak',
  '..agoarrraarraarraoaak',
  '...ogorrrraaaarraogak',
  '....ogorarrrrraaooak',
  '.....aggooorooooga',
  '.......aogggggoa',
  '.........aoyga',
  '..........ago',
  '...........o',
)

const emerald = map(
  '..gggg...gggg',
  '.gyyyygaooyygo',
  'gygkkkgygakkkgo',
  'ygkhhhkgkhhhkgo',
  'ygkwuuhkhuuhkgo',
  'ogkhheeeeeeikgo',
  '.ggkhheeieikgo',
  '..ggkheeeikgo',
  '...ggkheikgo',
  '....ggkikgo',
  '.....ggkgo',
  '......ogo',
)
const oakLeaf = map(
  'ueeee',
  '.uueeeee..e',
  '.iuueeeeueuee',
  '...eueeeiuueee',
  '.ieeeueeieiieei',
  '..ieeeeeuieeeeid',
  '...diiiieueieeid',
  '.....eeeiieueiid',
  '......diiidieuei',
  '.........ddddieyg',
)
const quiet = { w:0xedf986, u:0x94d651, h:0x94d651, e:0x5eae4c, i:0x196454 }
function bark({put, spark}, t) {
  put(oakLeaf, 5, 7)
  put(oakLeaf, 27, 9, true)
  put(seed, 12, 25)
  put(cap, 8, 6)
  put(emerald, 16, 27, false, (t > 6 && t < 10 || t > 11 && t < 16) ? quiet : undefined)
  spark(t - 14, 20, 31, 'h')
  spark(t - 22, 10, 22)
  spark(t - 1, 32, 8, 'u')
}

// They meet back to back. The bird of the morning rises before the
// one of the evening. Keep air between the two tips on the downstroke.
const flight = map(
  '..................gyy',
  '................ggyyygo',
  '...............gywwkkogggg',
  '.............ogywwwygroa',
  '..........yygwwwwyyygoa',
  '........gywwwwyyygggoa',
  '......ggyyyyygggooak',
  '....gyygggoooooaak',
  '..ggoaooooaoaa',
  '.oa..agoa',
  '...ogga',
)
const primaries = [
  map(
    'yy',
    '.ywwyg',
    '..yywwygg',
    '...ogyywwyg',
    '.yyyaggywwyg',
    '..gyyyggyywwg',
    '...ogyyyggywwg',
    '....aogyyggywwg',
    '...gygaoggyyywy',
    '....gyyyogggyyyg',
    '......agyyggyyy',
    '.......aogygyy',
    '.........oyyo',
    '..........ao',
  ),
  map(
    'yyyyyygg',
    '.ogywwwwyygg',
    '...oggyywwwwygo',
    '..yyggoogywywwwg',
    '...ggyyggoyyywwwg',
    '.....ogyygggyywwy',
    '....gyaoggggyyyy',
    '.....ogyggggyyy',
    '.........aoggo',
  ),
  map(
    '..........gyyyy',
    '.......gyyywwwyg',
    '.....gywwwyyyyygo',
    '....gywwyggoooggo',
    '..ogywyggooyyygo',
    '.gywygoyyyggooa',
    'gyyogyggggoyg',
    'yggyoaggyggo',
    'aggo.ogaao',
    'oa...a',
  ),
]
const arc = [
  '...........yg',
  '........gygo',
  '......gyoa',
  '.....yga',
  '....gya',
  '...goa',
  '..yg',
  '..go',
  '.yg',
  '.go',
  'yg',
  'go',
  'go',
  'go',
  'oo',
  'ao',
  '.o',
  '.ao',
  '..a',
]
const rising = map(arc)
const setting = map([...arc].reverse())
const farWing = map(
  '.......yy',
  '.....gygg',
  '....gygo',
  '..oogygo',
  '.ooggyo',
  'oygggoa',
  'gggggoa',
  'gooooa',
  'aaaaa',
)
const dayStar = map(
  '.....g',
  '....ygy',
  '..goyyyog',
  '..gywwwyg',
  '.gywwwwyyg',
  'gywwwwwyyog',
  '.ogwwwyygo',
  '..ogwwwgo',
  '..gooooog',
  '....ogo',
  '.....g',
)

const dusk = { y:0xffc44a, g:0xff802b, o:0xe7422d, a:0x871738, w:0xfff5aa }
function twin({put, spark}, t) {
  function pass(x, y, beat, flip, tones) {
    const wing = [0,0,0,1,2,2,1,0,0,0,0,0,0,0,0][beat % 15]
    const joint = y + (wing === 2 ? -1 : 0)
    if (wing) put(farWing, x + (flip ? 5 : 11), joint - 5, flip, tones)
    put(flight, x, joint, flip, tones)
    put(primaries[wing], x + (flip ? 8 : 1), joint + [-8, -3, 2][wing], flip, tones)
  }
  put(rising, 3, 8)
  put(setting, 32, 20, true, dusk)
  put(dayStar, 7, 13, false, dusk)
  put(dayStar, 29, 24)
  pass(18, 11, t, false)
  pass(4, 32, t + 11, true, dusk)
  spark(t - 3, 9, 15)
  spark(t - 18, 31, 26)
  spark(t - 10, 4, 17)
  spark(t - 25, 42, 29)
}

// One long cut parts the air. The young leaves are carried by its curl.
const leadingLeaf = map(
  '....................ye',
  '...............uueeuy',
  '...........uueeeeuuye',
  '.........uueeiiiuuyie',
  '.......uueeeeiieuyiee',
  '......ueeeeiieiuyieid',
  '.....ueeeeeeiiuyieiid',
  '....ueeeieeeiuyieeiid',
  '...ueeeiieeiuyieiiid',
  '...eeeiieeeuyieeeiid',
  '..eeeiieeeuyieiiidd',
  '..eeiiieeuyiiieeid',
  '.ieiiieuyiiieeid',
  '.ieieuyidiieidd',
  '.iieyidiiiidd',
  '.duyiddddd',
  '..yg',
  '.yo',
  'go',
)
const drifting = [
  map('ehhf','ihhefff','.ihhefffm','..diihfm','.....dd'),
  map('......f','..ffhhe','ehhheii','ieeiid','..dd'),
  map('....h','...he','..hei','.hei','fei','id'),
]
const current = map(
  '.....ffm',
  '...fhhhhh',
  '..hHfm..hf...........................h',
  '.hHf....mh..........................hf',
  '.Hf....ff.........................hhf',
  'fHf....f.......................fhHhf',
  'hHhf........................ffhHHhf',
  'fhHhf...................ffhhHHhhfm',
  'mhHHhhfff.........fffhhHHHHhhfmmt',
  '.mfhHHHHHhhhhhhhhHHHHHhhffmmtt',
  '..mmffhhHHHHHHHHHHhhffmmtt',
  '....tmffffffffffmmmtt',
  '.........tttt............ffffhhhffm',
  '....................ffhhHHHHHHHhhhff',
  '...............ffhhHHHHhhffmmtt..mhhf',
  '...........ffhHHHhhffmmtt.........mhHf',
  '.........fhHHhhffmmtt..........ff..fhf',
  '......fhHHhffmt...............fm..fhf',
  '....fhHhfmm..................fhfffhm',
  '...fhffmt.....................mffmt',
  '..ffmt',
  '.fm',
)
const trailingLeaf = map(
  '..........ee',
  '.......iuueii',
  '.....iuueeiid',
  '...iuueeeiiid',
  '..iuueeiieid',
  '.ieeeiiieid',
  '.ieiiieeid',
  'eeieeiidd',
  'iiiddd',
)
function wind({put, spark}, t) {
  const i = Math.floor(t / 3)
  const gust = [0,0,0,1,2,2,2,1,0,0][i]
  put(current, 4, 15)
  put(leadingLeaf, 19 + gust, 5 - gust)
  put(trailingLeaf, 12 + gust, 34 - gust)
  put(drifting[[0,0,1,1,2,2,1,0,0,0][i]], 7 + gust * 2, 10 - gust)
  put(drifting[2], 26 - gust, 33 + gust)
  spark(t - 3, 14, 25, 'h')
  spark(t - 11, 37, 13, 'u')
  spark(t - 25, 8, 32, 'h')
}

// The white surface of the crescent breaks into gold at the tip. One
// drop is suspended over the open water until its reflection catches it.
const moon = map(
  '............HHHHH',
  '.........HHHwwwH',
  '.......HHwwwwwH',
  '......HwwwwwwH',
  '.....HwwwwwwHS',
  '....HwwwwwHHS',
  '...SHwwwwHHSB',
  '...HwwwwHHSB',
  '..SHwwwHHSSB',
  '..HHwwwHHSB',
  '.SHwwwHHSSB',
  '.SHwwwHHSSB',
  '.SHwwwHHSSB',
  '.SHwwwHHHSSB',
  '.BSHwwwHHHSB',
  '.BSHwwwwHHSSB',
  '.BSHHwwwwwHHSSB',
  '..BSHwwwwwwwHHSSS.........H',
  '..BSHHHwwwwwwwwHHSSSS...HH',
  '...BSSHHwwwwwwwwHHHHHHHHS',
  '....VBSSHHwwwwwwwwwHHHSB',
  '.....VVBSSHHwwwwwHHHSSB',
  '......VVBBSSHHHHHHSSBB',
  '.......VVVBBSSSSSSBB',
  '.........DVVVBBBBV',
  '............VVV',
)
const water = map(
  '.........BSSSSS...........SSBB',
  '......BSSHHS.................SSB',
  '....BSS.......BBSSSSSSSB.........BB',
  '..BSH.....BSSHHHSSSB...SSSS.......BS',
  '.BSH....SHH.......SSSS.....HS......SB',
  'VSH.....BSHHHSSHHHSSSSSSSSHB.......HB',
  '.BSSS......BBSSSSHHHHHHSSSB.....BSSH',
  '...BBSS..............BB.....BSHHHSB',
  '......BSSSSSSB..........BSSHHHSBB',
  '..........BBSSSSHHHHHHSSSSBBB',
)
const moonbeam = map('..y','..w','.ywy','gywyg','.gyg','..o')
const stud = map('.g', 'gyg', '.o')
const mist = map('..SSS..HH....S', 'SH....SSSB')
const glassRing = { y:0xaee2ff, g:0x6f8fe2, o:0x51509a, a:0x302958 }
const ripple = [
  map('...SSHSS'),
  map('.HSSSSSSSHS'),
  map('HHS......SHH'),
]
function tide({put, spark}, t) {
  put(water, 6, 33)
  put(brokenRim, 11, 3, false, glassRing)
  put(moon, 12, 4)
  put(stud, 33, 5)
  put(stud, 36, 14)
  put(stud, 23, 29)
  const drop = [0,1,2,4,8,13,19][t - 10]
  if (t < 17 || t > 21) put(moonbeam, 27, 11 + (drop || 0))
  if (t > 18 && t < 26) put(mist, 17, 38)
  if (t >= 17 && t < 23) put(ripple[Math.floor((t-17)/2)], 23, 37)
  spark(t - 5, 17, 12, 'H')
  spark(t - 16, 29, 37, 'H')
  spark(t - 25, 37, 18, 'S')
}

// The crown is woven in depth. Its far edge is old blood and bronze.
// Three long teeth on each side fold around a polished pomegranate.
const thornBack = map(
  '...............F',
  '..........A....FR',
  '..........FF...FRR',
  '....R.....AFR..RFRrr',
  '....FR.....FFRrrFRRraaa',
  '....FFR....RAAaFFRRoogo',
  '....RFFRrraAAFFRRaaoaa',
  '.....RFAAAFFRRaaraarr',
  '.....aFAFrrr',
  '....aFRr',
  '....ar',
)
const briars = map(
  '...........X',
  '...........XP',
  '...........XPR',
  '...........XPRr',
  'g..........XPRr',
  'yg.........XPRR',
  'gygo.......XPPFR',
  '.oyyo......XPAFR',
  '..ogyyo....XPAAFR......y',
  '...agyygo..RXAAFFR....gy',
  '....agoyygorRXPAAFR..ogy',
  '.....aoogyygoRXPAAFR.oog',
  '...R..aooogyyoRXPAAFogga',
  '...FR..aRaooogyooPAogga',
  '...AFR..RPRAoggygoggaa',
  '...RAFFRRXPRAoogggaarr',
  '....RFAAAFFPRAooooarrR',
  '..XR.RRFFAAAFAaooooRRF',
  '...PXrrRRFFFFRaoooorrR',
  '....RPXrrrrrrrrrrrooaa',
  '......PXXPXPPPRrrRaooa',
  '.....FFRRPXXXXXPRRaooa',
  '....RRraaoRRPPPXXXPPPR',
  '.........gygoaRRRPPPPR',
  '........ggakkaaaarRRRR',
  '.......ggak......aarrr',
  '......oak',
)
const garnet = map(
  '......g',
  '.....gyg',
  '....ywgog',
  '...ygorrog',
  '..ygorXXrog',
  '.ygorXwXProg',
  'gygoPXwwPProo',
  'oygRXPXXPRRog',
  '.ygRPPPRRRrog',
  '.ogPRRPRRrrog',
  '..ogRRRrrrog',
  '...ogRrrrog',
  '....oggaog',
  '.....oygo',
  '......go',
  '......yo',
  '......og',
  '......o',
)
const bloom = map(
  '...X',
  '..XLX',
  '.XXgXX',
  '.PXXPP',
  'aRPPPRa',
  'oaRRRao',
  '.goaog',
  '..gyg',
  '...g',
)
const opened = map(
  '....X',
  '...XLX',
  'XL.XXP.XP',
  '.XLXgXXP',
  '.PXgwyXP',
  '.rPXXPPr',
  '.aRPPPRa',
  '..oRPRo',
  '...ogo',
)
const shadedGold = { w:0xffefa1, y:0xffcd59, g:0xf69a37, o:0xc55a32, a:0x763141 }
const glowing = { r:0x912043, R:0xe23d43, P:0xff808e, X:0xffd8ca }
function thorn({put, spark}, t) {
  put(thornBack, 3, 6)
  put(thornBack, 22, 6, true, shadedGold)
  put(briars, 2, 11)
  put(briars, 22, 11, true, shadedGold)
  if (t >= 9 && t < 18) put(opened, 19, 14)
  else put(bloom, 20, 15)
  put(garnet, 17, 23, false, t >= 13 && t <= 18 ? glowing : undefined)
  spark(t - 1, 13, 13, 'X')
  spark(t - 10, 23, 19, 'X')
  spark(t - 14, 22, 29, 'X')
  spark(t - 22, 37, 17)
}

// The second light is the shadow a star leaves on the ice.
const flake = map(
  '................H',
  '................w',
  '...............Sw',
  '...............Hw',
  '..............SHw',
  '..............SHw',
  '......H.......SHw',
  '.......HS....BSHw',
  '.......HHS...BSHw',
  '........SHH..BHHw',
  '.........SSB..Hww',
  '..........BB.SHww',
  '............SHwwH',
  '.......BB..SHwwHS',
  '....SHHHHHHwwwHHS',
  '..SHHwwwwwwwwwwww',
  'Hwwwwwwwwwwwwwwww',
  '..BSSSSSSSHHHHHHH',
  '....BBSSSSHHHHHHS',
  '.......BB..SHHHHS',
  '............SHHHS',
  '..........VB.BSHH',
  '.........BSS..SHH',
  '........SHS..BSHH',
  '.......SHH...BSSH',
  '.......HS....BSSH',
  '......S.......BSS',
  '..............BSS',
  '..............BSS',
  '...............BS',
  '...............BS',
  '................B',
  '................B',
)
const shard = map(
  '...........S',
  '...........H',
  '..........SH',
  '..........SH',
  '....S....BSH',
  '.....H...BHH',
  '......HS.BHH',
  '.......BSHHw',
  '........SHww',
  '....SBSSHHww',
  '..SHHHHHHwww',
  'SHHwwwwwwwww',
  '..BSSSSSSHww',
  '....BBBSHHHw',
  '........BSHH',
  '.......BSSHH',
  '......HS.BSS',
  '.....H...BSS',
  '....S....BSS',
  '..........BS',
  '..........BS',
  '...........B',
  '...........B',
)

const starCut = map(
  '......y',
  '.....gyg',
  '....gyoyg',
  '...gyotoyg',
  '..gyotHhog',
  '.gyothwhhog',
  'gyothwwwhhog',
  '.goothwhmoga',
  '..goomhmoga',
  '...goomoga',
  '....googa',
  '.....oga',
  '......o',
)
const ice = map('..H','.HHS','HHSBB','.BSV','..V')
const reflectedStar = map('...B', '..SHB', '.SShHB', 'BHhhhHB', '.BShSB', '..BSB', '...B')
const whiteIce = { w:0x95e9ff, H:0x5db7ef, S:0x3374c2, B:0x504799 }
const blueShade = { w:0x5791da, H:0x414cac, S:0x423f8d, B:0x2f285e }
const echoLight = { w:0x9cedff, H:0x6386ea, S:0x5147a6, B:0x332967 }
function echo({put, spark}, t) {
  const stride = [0,0,0,1,2,2,2,1,0,0][Math.floor(t / 3)]
  const tones = t >= 8 && t < 16 ? echoLight : blueShade
  put(shard, 5 - stride, 21, false, tones)
  put(shard, 16 - stride, 21, true, tones)
  put(reflectedStar, 13 - stride, 29, false, t >= 8 && t < 16 ? whiteIce : tones)
  put(flake, 27, 3, true, whiteIce)
  put(flake, 11, 3)
  put(starCut, 21, 13)
  put(ice, 6, 6)
  put(ice, 35, 34)
  spark(t - 1, 8, 8, 'H')
  spark(t - 7, 27, 19)
  spark(t - 14, 16 - stride, 32, 'S')
  spark(t - 18, 37, 36, 'S')
}

// Three small lights along the collar buy the cut. Keep the fang on
// the muzzle, and let the gold stop the tongue from joining the heart.
const howl = map(
  '......c',
  '......wc..............c',
  '......wwc............cw',
  '......wcccb........cbww',
  '......wcbbcb......cbccw',
  '......wcbpscbbbbsccbbcw',
  '.....cwcsppcccccwcspbcw',
  '.....cwbpcwwccccwppspcwc',
  '.....cwbpcwwwccwbspbccwwc',
  '....cwcbscwwwcccbcccwwwwb',
  '....wwbccwwwccbccwwwwcbcc',
  '...cwbccwwwcbccwwwcbbsccc',
  '...cbcccbcbccwwwckkkkkcccbc',
  '..cbccbsbpccwwcbkkgykccwwcccb',
  '.csbcbppbcwwwccpkkaabwwwwwwccc..vllnk',
  'csbcsppsbcwwccbpnbbcwwwccwwwwwwcbpnnnk',
  '..cspplbcwwccbpnbcwwwwwccccwwwwwccknk',
  '.lbspplcwwwcbpnscwwwccbbbbbbcccwwcbk',
  '.bspplcwwccbpnsbwwccbbbbbbbbcccccbbk',
  '.sppvlcwwcbpnscwccbbssssssssbbcccba',
  '..pvvbcccbpnbcwccbspppppkwccbkccwk',
  '..vvlcccbpnscwcbbpnnkkkrkwcbk.kcwk',
  '.vvvlccbpnscwcbbpnnkkrrrkcbk...cw',
  '.vlccbbppbcwccbsppnkrRrkkbk....b',
  'vlcbbsppbcwccbsppnkrRPrkk...sbb',
  'vlbspnnscwccbpnnkkrrPPrrsbcccbbbs',
  'lspn..nbccbspnnkknnnbsbcccccbbbk',
  'sp....pbbsppnnnnnnpsbccbbbssppn',
  '......bpspnnnppppnnnpppsppnn',
  '.....bsp...ppppsppnnkkk',
  '....bsp...pspspnn',
  '....sp...pplpnn',
  '....p...pplpn',
  '.......pllp',
  '.......lp',
)
const chain = map(
  '.gygk',
  '.ogoka.g',
  '..kagooogo',
  '....kgywgok.........go',
  '......ogkogyg.....gygo',
  '.......kkgywyg..ggoa',
  '..........oygoooo',
  '...........aggo',
)
const heartbeat = map(
  '.RPPP..RPPP',
  'PXwXXPRPXPPP',
  'PXwwXPXXPPPR',
  'PXXPPPPPPPRR',
  'RPPPPPRRRRRr',
  '.RPPPPRRRRr',
  '..RPPPRRRr',
  '...RPRRRr',
  '....RRRr',
  '.....Rr',
)
const red = { r:0x7c1736, R:0xcf292e, P:0xff543b, X:0xffa260 }
const shut = map('ssnnn', 'nnnnb', 'sbbc')
function fang({put, spark}, t) {
  put(howl, 6, 3)
  put(chain, 11, 27)
  put(heartbeat, 18, 34, false, (t === 2 || t === 3 || t === 6 || t === 7) ? glowing : red)
  if (t === 16 || t === 17) put(shut, 23, 15)
  spark(t - 7, 25, 16)
  spark(t - 18, 20, 36, 'X')
  spark(t - 25, 13, 27)
}

// Trapped light in the last intact hourglass. Bright grains collect
// below while the upper surface turns from honey to deep fire.
const glass = map(
  'BSSSSSSSSSSSSSSSSSSSSB',
  'SHHBBBBBBBBBBBBBBBBSSB',
  'SHVDDDDDDDDDDDDDDDDVSB',
  'SHBBBBVVVVVVVVVVVVVVSB',
  'SHSSHHHHHHHHHHHHHSSSBB',
  'BSHwwyyyyyyyyyyygggoBB',
  'BSHwygggggggggggooaaVB',
  '.BSHyygggggggggoooaVB',
  '..BHHwygggggggooaaVB',
  '...BSHyygggygoooaVB',
  '....BSHygggygoaaVB',
  '.....BSHygggoaaVB',
  '......BSSygoaaVB',
  '.......BSHgoaVB',
  '........BHgoVB',
  '........BHgoVB',
  '.......BSSgoDVB',
  '......BSHDDDDDDVB',
  '.....BSHBDDDDDDDVB',
  '....BSHBVDDDDDDVBVB',
  '...BSHBVDDDDDDDVVSVB',
  '..BSHSBVDDggDDDDVBSVB',
  '.BSHBVDVgyyyggDDDVBSVB',
  '.SHBVggyyyyyyggggDDVSB',
  'BSHggyyyygggggggggggSB',
  'SHyyygggggooooooggggSB',
  'SHHgggooooooooooooaaVB',
  'BSHHSSSSSSSSSSSSSSSSBB',
  '.BBBBBBBBBBBBBBBBBBBB',
)
const stile = map(
  '....y',
  '...gyyo',
  '..gywggoooo',
  '.gwygggggyyygggy',
  '.gygoaooyyyyyyyo',
  '..ygoaaraaaaaaaa',
  '...goarrrr',
  '...yoga',
  '...yoa',
  '...yoa',
  '..ggoak',
  '..gygoa',
  '..ywgga',
  '.gygoak',
  '.ggoak',
  'ggoak....g',
  'ygok....gy',
  'ygoag..yoa',
  'ygaoyggoa',
  'gyoaaoaa',
  '.ygoaa',
  '.ygak',
  '.ygoa',
  '..ygoa',
  '..gygoa',
  '...yoga',
  '...yoa',
  '...goa',
  '...goa',
  '..gygoa',
  '..gywoak',
  '.gywgyggoooogggg',
  '.gygggyyyyyyyyyg',
  'ggooaaoggggggggo',
  'ggoaaaaaoooooooa',
  'ooakkkaaaaaaaaak',
  '.ak',
)
const sunStop = map(
  '......y',
  '.....gyg',
  '..y..gwg..y',
  '...gywwwyga',
  '...gywwyyga',
  'gggywwwwwyggg',
  '.aoyyyygyyoa',
  '...aggygga',
  '.....ogo',
)
const grain = map('w', 'g')
const bezel = map('..g', '.gfo', 'yfhmo', '.amo', '..a')
const sunSpark = map('.y','ywy','.y')
function gold({put, spark}, t) {
  put(glass, 13, 10)
  put(grain, 24, 26 + t % 5)
  put(stile, 8, 6)
  put(stile, 24, 6, true, shadedGold)
  put(sunStop, 18, 2)
  put(bezel, 9, 21)
  put(bezel, 22, 4)
  put(bezel, 34, 21, true, shadedGold)
  put(bezel, 22, 36)
  if (t % 5 === 4) put(sunSpark, 23, 31)
  spark(t - 4, 11, 18)
  spark(t - 15, 24, 6)
  spark(t - 22, 36, 38)
}

// A mirror wound in silver silk. The blue panes and the two knots
// take their colours from the eyespots on the moth's wings.
const handglass = map(
  '.........llHHlll',
  '......lHHHHllvvvlv',
  '....lHHlllvpplSHHll',
  '...lHHlvpppSwwHSSSHl',
  '..lHHlvpBVSHwwHHHSSHll',
  '.lHHlpVBBSSHHSSSHHSSHll',
  '.HllpVBBSSHHSSSSSHHSSHll',
  'lHlpBBSHHHHSSBBBBSSSSSHlp',
  'lHlVBSSHwwHHSSBBBBBSSSHHlp',
  'HlpVBSHwwHHSSBBBBBBBSSSHlp',
  'HlVBBSHwwHSSBBBBBSSSSSSHlp',
  'HlVBBSHHHSSBBBBSSSSBBBSSlp',
  'HlVBBSSHHSSBBBSSSBBBBBBSll',
  'lHVBBSHHSSBBBSSSBBBBBBBSlv',
  'lHVBBSSSBBBBSSSBBBBBBBBSlv',
  'lvVBSSSBBBSSSBBBBBBVVVBSvv',
  '.lvBBBSSSSSSBBBBBVVVVVSlvp',
  '.llVBBSSSSSBBBBVVVVVVBHlv',
  '..lHVBBBBBBBBBVVVVVVBSlvp',
  '...lHVBBBBBBVVVVVVVBSlvp',
  '...vlHSBBBBVVVVVVVBHlvp',
  '...plHHHSBBBBBVVBSHlvp',
  '....pvlHHHSSSSSHHllvp',
  '.....pvvlHHHHHHllvvpp',
  '.......pvvlllllvvvp',
  '.........ppvvvvpp',
)
const spindle = map(
  '.........llH',
  '.......lHllv',
  '......lHlvp',
  '.....lHllpp',
  '..g..lHlp',
  'gyygoHHlp',
  '.ooyyyglo',
  '...oogyglo',
  '......ogyglo',
  '.......ooyglo',
  '.........oyglo',
  '..........oHglo',
  '...........oHglo',
  '............oHglol',
  '.............oHlllvp',
  '..............lHlvvl',
  '..............lHfvvl',
  '...............vHHlv',
  '................pvp',
)
const wisp = map(
  '........................lp',
  '.........................lv',
  '.........................Hl',
  '........................lHl',
  '.......................lHl',
  '.....................lHHl',
  '..................llHHll',
  '...............llHwHll',
  '..........lllHHwwlll',
  '.....lllHHwwHHlll',
  '...llHHHHllll',
  '.llHHll',
  '.lHlv',
  'lwlp',
  'lHl',
  '.lHll',
  '..llHl',
  '....vlll',
)
// The face in the glass has a second of its own. Its eyes close once,
// while the reflected light walks down the silk.
const reflection = map(
  '.........w',
  '......g.yw.g',
  '......gywyg',
  '.....ywggo',
  '....XRRr',
  '...XPRRRr',
  '..XPPggoRr',
  '..PRgDDDoR',
  '.PRgDDnDDoR',
  '.RgDyDnnwDR',
  'RgoDwDnnwDor',
  'rRRDDnnnnnpr',
  '.rRRppnnppv',
  '..rRRPrrrv',
)
const silvering = { r:0x513a91, R:0xa44f8e, P:0xe378a7, X:0xffaabb, g:0xf4cb94, o:0xc07496 }
const eyelids = map('DDDnn','nnnnn')
const twist = map(
  '.H',
  '.HHll..H',
  '..lHHllHp',
  '...llHlHp',
  '..Hlvgygo',
  '.HHlgyhgo',
  '.l..oggoa',
  '..HHlllv',
  '...llvv',
)
const flash = map('..H','.HH','HH','H')
const knob = map('..g', '.gHo', 'gHfmo', '.gmo', '..o')

function veil({put, spark}, t) {
  put(handglass, 8, 7)
  put(twist, 6, 4)
  if (t > 15 && t < 25) put(flash, 12 + (t - 16), 18 - (t - 16))
  put(reflection, 15, 12, false, silvering)
  if (t === 8 || t === 9) put(eyelids, 19, 21)
  put(spindle, 24, 25)
  put(wisp, 9, 18)
  put(knob, 38, 39)
  spark(t - 6, 15, 14, 'H')
  spark(t - 12, 27, 27, 'l')
  spark(t - 22, 40, 41, 'h')
}

// The gift is the nectar. Five cups open by degrees, then hang still
// while a bead swells beneath them.
const sepal = map(
  'h',
  '.hhff',
  '..hhfffmm',
  '...hhefffmm',
  '....fhhehfffmm',
  '.....mfhhhhffmmm',
  '......tmffhhhhffmm',
  '........ttmmffffffm',
  '..........mmmfmfmdd',
  '..........mffmdd',
  '.........fmmd',
  '........hmd',
)
const rear = map(
  '.....L',
  '.....LX',
  '....LwLX',
  '...LwLLLX',
  '..LwLLLXXP',
  '..LLLXLLXP',
  '.LLXXPXLXP',
  '.LXPPPXLLXP',
  '.XLXPPXXLXP',
  'PXLLXPPXPXP',
  'PXXLPPrPPPR',
  'rPPXPRRPPPr',
  '.rPPRrrPPr',
  '..rRrrrrr',
)
const petal = map(
  '...L',
  '...LLX',
  '...LLLXX',
  '...XLwLLX',
  '...XLLwLLX',
  '...PXLLwLLX',
  '...PXPLLwLLX',
  '...PrPPXLwLLX',
  '....rPPrPLwLLX',
  '....rRrPPXLwLL',
  '.....rPrPPXLLLX',
  '.......rPPPXLLLP',
  '........rPPPXLLP',
  '..........rrPXXP',
  '............rPP',
)
const lip = map(
  'LLX',
  '.LwLLXXX',
  '..XLwwLLLXX',
  '..PXLLwwLLLLX',
  '...PXXLLwwLLLLX',
  '....PPPXXLwwLLLX',
  '.....rPPPPXLwLLLP',
  '......rPPPPXLLLXP',
  '.......rrPPPXXLPPr',
  '.........rrPPPXPPr',
  '............rPPPrr',
  '.............rrr',
)
const pollen = map(
  '..g..y..g',
  '.....w',
  '...g.y.g',
  '...ogygo',
  '..ogywygo',
  '.ogywwwygo',
  '.ogywywygo',
  '.roygygoyr',
  '..rogygor',
  '....ogo',
  '.....g',
  '.....w',
  '.....y',
  '.....g',
)

const nectar = map(
  '.....g',
  '.....w',
  '....gyg',
  '....gwy',
  '...gywyg',
  '..gywwygg',
  '.oywwygggo',
  'oywwygggogo',
  'gywwyggoggA',
  'ogyygggooyA',
  'oggggooogyo',
  '.Aooooogyo',
  '..ogggggo',
  '....ooo',
)
const nectarLow = map(
  '....g',
  '....y',
  '....w',
  '...gyg',
  '..gywyg',
  '..ywwyg',
  '.ywwyggo',
  'oywyggggo',
  'gyyyggogo',
  'oygggogyo',
  '.oooogyo',
  '..oggggo',
  '....oo',
)
const shadeRose = { w:0xffeef4, L:0xffc8e7, X:0xff87be, P:0xdf438a, R:0x973578, r:0x63265f }
function well({put, spark}, t) {
  const open = t >= 5 && t < 17 ? 1 : 0
  const unfurl = t >= 7 && t < 20 ? 1 : 0
  put(sepal, 5, 22)
  put(sepal, 24, 21, true)
  put(rear, 18, 5)
  put(petal, 6 - open, 9 + open)
  put(petal, 25 + open, 9 + open, true, shadeRose)
  put(lip, 5 - unfurl, 16)
  put(lip, 25 + unfurl, 16, true, shadeRose)
  put(pollen, 18, 16)
  if (t < 9 || t > 23) put(nectarLow, 19, 28)
  else put(nectar, 18, 28 + (t >= 14 && t < 21 ? 1 : 0))
  spark(t - 13, 20, 36)
  spark(t - 24, 35, 18, 'X')
  spark(t - 4, 12, 13, 'X')
}

const drawings = { flame: firetail, dew, bark, twin, wind, tide, thorn, echo, fang, gold, veil, well, ...hours }
const recent = new Map()
const blank = new Brush(48, 48)

// The 60 Hz clock holds each pose for six ticks, 30 poses in a loop.
// Treat the Brush as read-only. Keep just one cel per subject even if
// the entire collection is on screen at once.
export function keepsake(id, tick = 0) {
  if (typeof id !== 'string' || !Object.hasOwn(drawings, id)) return blank
  const step = Number.isFinite(tick) ? Math.floor(tick / 6) : 0
  const cel = (step % 30 + 30) % 30
  const last = recent.get(id)
  if (last?.cel === cel) return last.p
  const p = new Brush(48, 48)
  drawings[id](page(p), cel)
  recent.set(id, { cel, p })
  return p
}

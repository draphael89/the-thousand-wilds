// Vesper, Eater of Hours. Every lit point on the spine is another
// glimpse of the same broken sun. The wings have hands of their own.
import {painter,map,baseInk} from './ink.js'
import {cels,joint,windup,recovery,transformation,flare,sealInk,sealBeat,seal} from './god-anatomy.js'

const night={
  ...baseInk,...sealInk,k:0x110c24,n:0x221437,p:0x362052,v:0x664287,l:0xb377b6,
  j:0x1e1a40,t:0x2f2a58,m:0x48437c,f:0x6866aa,h:0xa89cdc,
  d:0x5c255e,i:0x873673,e:0xcd5987,
  a:0xa4472f,o:0xf28628,g:0xffbd52,y:0xffe695,w:0xfffbea,
  r:0x6b1438,R:0xcb203d,P:0xff4461,X:0xffbca7,
  b:0xbf7d73,c:0xffe7c6,s:0x805472
}
const rent={...night,j:0x241039,t:0x43184c,m:0x762966,f:0xb54878,h:0xffb695,
  d:0x852032,i:0xbd352f,e:0xf77f43,a:0xad172f,o:0xf14528,g:0xff9937,y:0xffd26e}
const lastLight={...night,n:0x321e47,p:0x4f395e,t:0x493961,m:0x8f5679,f:0xd88083,h:0xffde90,
  d:0x923449,i:0xef744a,e:0xffb560,P:0xffaa45,R:0xec7631}
const deep={...night,j:0x161d3c,t:0x202e53,m:0x274a73,f:0x407fa0,h:0x93d7d7,
  d:0x482c6a,i:0x634c91,e:0xac6ead}
const exile={...night,t:0x392453,m:0x55366c,f:0x905791,h:0xdba3b2,
  d:0x65234e,i:0x9b3758,e:0xe36864}
const hides=[night,deep,exile,rent,lastLight]

// The narrow bridge of the muzzle continues past the cheek scales.
// A thin dark cap over each bright eye keeps the expression at one pixel.
const face=map(
 '...........g.....g...........',
 '....g......og...go......g....',
 '....og.....yg.n.go.....go....',
 '.....gof...ogptgo...fog.....',
 '.....ofmm..agyogp..mfgo.....',
 '....nagmfttngygnttfmgapn....',
 '.f..jpopmmtngwgnmmmpoap..f..',
 '..mfjtgpmtpnogoaptmpgtjfm...',
 '...tfmtptfvkogokvftptmft....',
 '...jtfmmplvpgogpvlpmmftj....',
 '....ktfmvpvnogonvpvmftk.....',
 '....nnmmmppnaoanppmmmnn.....',
 '.....nkfmlmvpopvmfmmkn......',
 '.....nkgyfmvmpmvmmagkn......',
 '.....nkXwymlmpmlmwwXkn......',
 '....ntjkRwymlplmywRkjtn.....',
 '...jtpknkaohtnthoaaknktj....',
 '..jmpnkttkvmlnlmvkttknpmj...',
 '.pmtnkntjtvmlnlmvtjtnkntmp..',
 'pvtnnknpntpvlmlvptnpnknntvp.',
 '..nnpkktmpnvlflvnptmkknpn...',
 '....nktmtpnhmfmhnptmktn.....',
 '.....npttnpvfhfvpnttpn......',
 '......kpnnpvlhlvpnnnk.......',
 '.......knpovlhlvopnk........',
 '.........napvhvpan..........',
 '..........knvhvnk...........',
 '..........knpfpnk...........',
 '...........njmjn............',
 '...........knmnk............',
 '............nfn.............',
 '............kmk.............',
 '.............k..............')
// The hooked ends of the horns frame the breach without closing it.
const greatHorn=map(
 '...........y..........',
 '............g.........',
 '.............go.......',
 '.............yggo.....',
 '..............gygo....',
 '..............oyygo...',
 '..............oggyyo..',
 '..............aoyygo..',
 '..............aoygyyo.',
 '..............oygggyo.',
 '..............gygogygo',
 '.............ogyoooygo',
 '.............gyaaooggo',
 '............gyggggoyga',
 '...........gyyygygogoa',
 '..........gyyggoogggo.',
 '.........gyygooggggoo.',
 '........gyggagggooaa..',
 '.......gygoagggaaan...',
 '......gyggoggoaamn....',
 '.....gyygggoaaammn....',
 '....gyyggoaatmmmn.....',
 '...gygggaapmmmtn......',
 '..ogogoaaffmttn.......',
 '.ogooommffmmtn........',
 '.goomfmmtttnn.........',
 'omffmmtttknn..........',
 'fmtmtttkk.............',
 'mttjnnn...............',
 'nnnn..................')
const beak=map(
 '.....g...........g....',
 '.....yg.........gy....',
 '..g..oyo..mfm..gyo..g.',
 '..oyg.yyotfhftoyy.gyo.',
 '...ggoayoofhfooyaggo..',
 '...oaaogoyfhlfygoao...',
 '....tfgagyfhfygaft....',
 '..mmffffgolflofgmffm..',
 '...nyhfmvolflovmfhy...',
 '....XwyflvlfhlvfywX...',
 '.....oXwmlvhlvmwXo....',
 '......anflvhlvfnn.....',
 '......nmflvllvfmn.....',
 '.....ngtvlvhvvlvgn....',
 '.....ogtmvlllvmogo....',
 '....agtnpvlhlvpnoga...',
 '....otnnpvlhlvpnnmo...',
 '....ntnntvlhlvtnnk....',
 '.....nnntvlhlvtnn.....',
 '......nnkvfhlvkn......',
 '......knkvmhlvkn......',
 '.......nkvmflvkn......',
 '.......nkvmflvkn......',
 '........kvlfvkn.......',
 '.........klflk........',
 '.........kvfvk........',
 '..........klk.........',
 '...........v..........')
const jaws=map(
 '...g...............g...',
 '..yo...............oy..',
 '.goa...............aog.',
 'oga.g.............g.ago',
 '.o.ag.............ga.o.',
 '..oga.ng.......gn.ago..',
 '..yg.knyg.....gynk.gy..',
 '.gyoknkag.....gaknkoyg.',
 '.gonynkno.....onknynog.',
 '.aknynnnr.....rnnnynka.',
 '.aanynngnk...kngnnynaa.',
 '..kagknynrr.rrnynkgak..',
 '..nnonkgnrRPRrngknonn..',
 '...nkankrPXwXPrknakn...',
 '...nkynkPXwwwXPknynk...',
 '....nykrXwwwwwXrkyn....',
 '....ngnrPwwwwwPrngn....',
 '.....aonPXwwwXPnoa.....',
 '......gonPPwPPnog......',
 '......nooRXXXRoon......',
 '.......kooXPXook.......',
 '........naogoan........',
 '.........kogok.........',
 '..........kak..........')
const profile=map(
 '.........g..........go...............',
 '.......ggga........ogo...............',
 '...g..oggmt...tm..ogg................',
 '....ogofmmt...ffmoggo................',
 '....ogmmfttffmhhfggo.....g...........',
 '.afmffmmffhhhffhfygg....go...........',
 '..tmttmffmffmmffmfygo.aggo...........',
 '...nttmtfffmttttttmfyggyo............',
 '..ttmnnjmmmmjjnnnnnffggo.............',
 '...ttmfnntmmtkkkkyylmmfta............',
 '...ptmmfthfffmyywwXpmmffmmtm.........',
 '....kfmmmnnmmgwwXRknpmmfffmtt........',
 '....nfmmtjnkRooonktnntmmmfhhfmm......',
 '...tmfmmmttkkkkntmmttttttmffhffmt....',
 '..mmttjtmffmttmfmmmtffmtjjmtfmhhfmo..',
 '.ffmptjnnnmfffmmtjntmfmmttjntmffgggo.',
 'fmtptfjknnnnjjjjnnkjjtmtttffmmtjokmo.',
 'nknpmtntmtnnnknttmtnnnggyttmmffmttgo.',
 '..nmmnkmmfffmnfmmnttggoggtttmffmtoan.',
 '.nmnkknfmmtffmmtaoogygrraaggttmmaapn.',
 '..nnkmfmtjntffggaaapnkkyonkoggoaann..',
 '..nktnnnkkktgoaknnkkn..ogn.kagyank...',
 '...nkn..nkknaakk.......an...kogn.....',
 '...........knk...............ka......')
// A three-quarter bridge between the open mask and the long side view.
// The off-side eye is just the two hot pixels beyond the nasal ridge.
const cheek=map(
 '..........gg...................',
 '..........yg....g..............',
 '.......f..oy...og..............',
 '....tmfmt.oogoogo.........o....',
 '....tfffftnoyogy...a.....og....',
 '.f...mffmfmgoygo..oo....og.....',
 '..ffmftmmffnggoogooggggg.......',
 '...tmttffmffgoaoaggmgggo.......',
 '...nfffmffmfgmmfoogtfmt........',
 '.mmfjtmnntmffmhfmttmfmm........',
 '..mtttntknntffmhhmttmtm........',
 '...nfttnknogghffhfmmtfmo.......',
 '...mtmmnnnXwwyffffmttmfgo......',
 '...nfmmmnnnrXwwymhfmnkyyn......',
 '..fmmtmtnknkoaRgmmhhffmatn.....',
 '.mmntmtjtnnkknntmmffhfmmtn.....',
 'tmtnkmtmtfftnntffmlllhffttn....',
 'ppnktntnmtffmttjtmmfhlfmttn....',
 'n..nnjtnnmtffmmtjtmvhlhfmttn...',
 '....nttknnmtffmmtjtmflvlvftn...',
 '...tmnnknnkmttffmyopvllhlmtnn..',
 '..mmn..knnpnnjtmongmmflflhftn..',
 '.....nnnk.knnnnanntgmmfhlfffn..',
 '..........nnk.angknnttmfhffmt..',
 '...............nakkntmmfhffmtn.',
 '..................naoagmfmmtn..',
 '....................agottmton..',
 '......................agttga...',
 '........................aano...',
 '.........................nn....')
const lowerJaw=map(
 '...............o......o.....y....',
 '.............ago....ay.....gy....',
 '.............ogo....gg....ogy....',
 '............agaa.g.ogo...ogg.....',
 '..........noggraagoaaoaaagga.....',
 '.........ntaoPPPrrraaaoggyga.....',
 '......nnntmmaRRXXPPPPPXgoann.....',
 '...nttmttffmmtaggooaagggaat......',
 '..mmttmmffffmttttmfttmoaan.......',
 'nmmtttjmmmttttttttttooann........',
 'ntjnnnnnttttttjjjnnnann..........',
 'nnknnnnnnnnnnnnnkkknk............')
const wake=map(
 '..........g..............',
 '........gg...............',
 '.......gy..........g.....',
 '......gyo.......ogg......',
 '.....oyg......oogg.......',
 '...ooyyg....ogygo........',
 '..oggyggo..oggoa.........',
 '.oggyggggoogygoa...ao....',
 'ogyyggogggoooggaoggg.....',
 'gygggaaaoaaagggoaaoo.....',
 'ggaoaaoaaoogggooogggoooa.',
 'aaamfftmaagttoaannnnooa..',
 'tmmffmmmttttnnn..........',
 'fmmtmttjnnn..............',
 'mttjjjn..................',
 'jnnn.....................')
const fissure=map(
 '......r......',
 '.....aPa.....',
 '....oyXyo....',
 '...aPXwXPa...',
 '...rXwwwwr...',
 '..rXwkkkwXr..',
 '.rPwnkkknwPr.',
 '.PwnkkkknnwP.',
 'aXwnkkkkknwXa',
 'aXwnkkkkknwXa',
 '.PwnknkknnwP.',
 '.rPwnkkknwPr.',
 '..rXwkkkwXr..',
 '...rXwwwXr...',
 '...aPXwXPa...',
 '....oyXyo....',
 '.....aPa.....',
 '......r......')

const antler=map(
 '...........g...',
 '..........go...',
 '.........ggo...',
 '.........yg....',
 '........gyo....',
 '........go.....',
 '.......got.....',
 '.......gft.....',
 '......gmtn.....',
 '......gmn......',
 '.....ofmn......',
 '....offmn......',
 '...ogfmtn......',
 '..ggfmtpn......',
 '.ofmmttn.......',
 'ofmmttnk.......',
 'fmtttkn........',
 'tmttnk.........',
 'ttnkk..........',
 'pnk............')
const crown=map(
 '.........y.........',
 '.........w.........',
 '.........y.........',
 '.........g.........',
 '....g...oyo...g....',
 '....go..gyg..og....',
 '....goaogygoaog....',
 '.g..gygogygoog...g.',
 '.ygoaggyyyyyggagyo.',
 '..oyyyggaaaggggyo..',
 '...aooaggggggaoa...',
 '....oaogyyygooao...',
 '.....oogywygoo.....',
 '......aogygoa......',
 '.......aogoa.......',
 '........aaa........')
const scale=map(
 '...........f..',
 '........ffm...',
 '.....fffmma...',
 '...hffmmtto...',
 '..ffmmttnng...',
 '.fmttttnna....',
 'fmtjttnpn.....',
 'mttjnnkn......',
 'ttjjkkk.......',
 'jjnkk.........',
 'nnk...........')
const spur=map(
 '............g',
 '.........ogy.',
 '.......ogyo..',
 '......oggo...',
 '.....ogfao...',
 '...ogfmta....',
 '..gffmttn....',
 '.gmmttnn.....',
 'ommtjnk......',
 'ttjnnk.......',
 'tjnkk........',
 'nnk..........')
const plate=map(
 '...................g',
 '..................ot',
 '..............ttmmtj',
 '..........ttmmffmtjn',
 '......ttmmmfmmttjjn.',
 '..ttmmffmtttttjjnnk.',
 '.ttmtmmttttjjjknnk..',
 '.ttttttjtjjknnkn....',
 'okpjjjjkkknnkk......',
 'agopnnkkkkk.........',
 '.ygoaapnn...........',
 '..ogggga............',
 '...aogyo............',
 '....aooa............')
const chest=map(
 '..................nmf..',
 '............fm....tmf..',
 '......of...fft..tmftt..',
 '.....gomt.fmmt.mfftmt..',
 '....agtmtmffmtmffmtmo..',
 '...aottfmfftfmfmtttog..',
 '...gtmmfffmmtmttttoaa..',
 '..gmmfffffmtmtttggoap..',
 '..mfmmfffmttttogoamtt..',
 '.ffffmmffmttggoammtjn..',
 '.fmmfffmttogaamfmttnn..',
 '.mmtttmmgooogmftttjn...',
 'fttmmgoagggmfftjjnn....',
 'mttgoaogggfmtjtjnnk....',
 'tgoaogffffmtjnnnnn.....',
 'oaggffmmmtjnnnnkkn.....',
 'ogfmmtttjjnnkkk........',
 'mmtjjjjnnnkkk..........',
 'ttnnnnnnkk.............',
 'knnnnkk................',
 'nkkk...................')
const foreArm=map(
 '................g..',
 '...........oo.gya..',
 '..........ggotyg...',
 '........ogffogo....',
 '.......ogfmmtn.....',
 '......ogmttttn.....',
 '....tmmtttggon.....',
 '...tmmttogymn......',
 '..tmmtooyftn.......',
 '..mftgofmmtn.......',
 '.fmftofmmtnn.......',
 '.ffmtttttnk........',
 'hffmttjjnnk........',
 'fmfttjntgn.........',
 'mfttjntygn.........',
 'mttjntygan.........',
 'mtjntogap..........',
 'tjjnmmtn...........',
 'jjnmmtn............',
 'nknmtnk............',
 'kkntnk.............',
 '..nnk..............')
const paw=map(
 '...........og..........',
 '.......f..ogm...a......',
 '......ofmggmmmtog......',
 '....tgmffmffmmttg......',
 '...tgffmmmmfmmttttt....',
 '...gmmmtffmmfttmfftt...',
 '..tmmftmmttffjjjtmffa..',
 '.tffttjttnjmfttnnnmggt.',
 'ommmttnyotjtftnoggjmggt',
 'mmtjjtygotnjntogggotttn',
 'ttnntogttjnnntggtttnnkn',
 'jjnggtttoaatjntttootnkk',
 'nngotttogyyojnnogyyonk.',
 'ngatttogyygannnooyga...',
 'pntnnknygoankkknaaa....',
 '..nnkknnaank...........',
 '.......kk..............')
const claw=map(
 '....ago..',
 '...oggyg.',
 '..ogywoa.',
 '.ogywgon.',
 '.gyygoan.',
 'oyygoank.',
 'ggoaapk..',
 'ggoapn...',
 'goapn....',
 'gan......',
 'ga.......',
 'g........')
const digit=map(
 '..ogg...',
 '.oyygo..',
 '.ogyygo.',
 '.aogyyo.',
 '..pogygo',
 '...pogygo',
 '....poga',
 '.....pga',
 '......og',
 '.......o')
const heel=map(
 '......tf....',
 '.....fmt....',
 '....mftm....',
 '...tmtttt...',
 '..mmtjtmtt..',
 '.gttnngggtt.',
 'gottnoaoyggt',
 'gannogokkoog',
 'pnkngannknaa',
 '...ka......n')
const sunrise=map(
 '..............gayyyyy',
 '...........oyyyoggygy',
 '.........gyyogaaooggy',
 '.......gyggan..naaoog',
 '......yyga........nap',
 '.....ygo.............',
 '....yga..............',
 '...ygo...............',
 '..gyo................',
 '..ygo................',
 '.gyo.................',
 '.yga.................',
 'ogo..................',
 'ygo..................',
 'yga..................',
 'yo...................',
 'yo...................',
 'yo...................',
 'go...................',
 'go...................',
 'ga...................',
 'go...................',
 'go...................',
 'yo...................',
 'og...................',
 'og...................',
 'oya..................',
 '.yg..................',
 '.oyo.................',
 '..yg.................',
 '..oyo................',
 '...yg................',
 '....yg...............',
 '.....go..............',
 '......og.............',
 '.......oga...........',
 '.........oga.........')
const ember=map(
 '.......o.......',
 '......ogo......',
 '.....ogygo.....',
 '...aaoywyoaa...',
 '..agoywwwyoga..',
 '.oggywwwywyggo.',
 'ogywwwwwwwwyygo',
 '.aggywwwwwygga.',
 '..aaoywwwyoaa..',
 '....aoywyoa....',
 '.....aogoa.....',
 '......aoa......',
 '.......a.......')

// Four finger bones grow out of the wing hand. Index, middle and little
// finger are bowed independently, then the long leading edge rolls over
// them. All lengths and joints are laid out for the native projection.
const spread={
  wrist:[58,-42], elbow:[41,-13],
  spars:[
    [[42,-19],[35,-12],[24,-9]],
    [[65,-24],[69,-4],[71,20]],
    [[83,-27],[101,-8],[111,24]],
    [[95,-30],[120,-8],[131,25]],
    [[103,-35],[133,-14],[150,33]]
  ]
}
const up={
  wrist:[61,-55], elbow:[45,-28],
  spars:[
    [[41,-29],[31,-22],[21,-6]],
    [[64,-35],[70,-16],[73,5]],
    [[87,-45],[99,-32],[109,-7]],
    [[101,-50],[124,-48],[140,-21]],
    [[95,-60],[125,-65],[152,-56]]
  ]
}
const arch={
  wrist:[49,-66], elbow:[32,-28],
  spars:[
    [[37,-38],[28,-24],[20,-6]],
    [[50,-39],[56,-20],[51,4]],
    [[66,-49],[77,-25],[71,2]],
    [[78,-56],[96,-38],[95,-14]],
    [[70,-74],[94,-80],[112,-79]]
  ]
}
const down={
  wrist:[55,-23], elbow:[39,-11],
  spars:[
    [[43,-12],[32,-10],[21,-6]],
    [[59,-9],[63,2],[65,24]],
    [[78,-8],[89,11],[94,29]],
    [[88,-14],[106,0],[118,32]],
    [[98,-20],[121,0],[137,27]]
  ]
}
const drawn={
  wrist:[43,-40], elbow:[32,-16],
  spars:[
    [[33,-23],[28,-16],[20,-7]],
    [[47,-22],[48,-7],[47,16]],
    [[59,-21],[68,-2],[63,28]],
    [[66,-24],[83,-2],[80,27]],
    [[73,-27],[92,-3],[96,28]]
  ]
}
const furled={
  wrist:[35,-24], elbow:[26,-6],
  spars:[
    [[27,-12],[20,-9],[19,-5]],
    [[39,-10],[40,4],[39,15]],
    [[41,-12],[50,4],[50,22]],
    [[49,-15],[59,2],[57,19]],
    [[56,-16],[65,-1],[64,14]]
  ]
}
// Between strokes the membrane lags behind the wrist. Only the distal
// joints move on these passing cels. The root stays on the shoulder.
const intake={
  wrist:[57,-43],elbow:[40,-14],
  spars:[
    [[42,-20],[35,-12],[24,-9]],
    [[65,-25],[69,-5],[71,18]],
    [[83,-28],[101,-9],[111,22]],
    [[95,-31],[120,-10],[131,22]],
    [[103,-36],[133,-16],[149,29]]
  ]
}
const summit={
  wrist:[57,-44],elbow:[40,-14],
  spars:[
    [[42,-21],[35,-13],[24,-9]],
    [[65,-26],[69,-6],[71,16]],
    [[83,-29],[101,-11],[111,19]],
    [[95,-32],[120,-12],[132,19]],
    [[103,-37],[133,-18],[148,25]]
  ]
}
const guard={
  wrist:[31,-30],elbow:[22,-11],
  spars:[
    [[23,-20],[18,-12],[13,-6]],
    [[29,-13],[30,-1],[29,9]],
    [[34,-12],[35,0],[34,15]],
    [[38,-13],[39,-4],[38,9]],
    [[41,-17],[42,-8],[41,3]]
  ]
}
// Over the back rim a full upswing would leave the screen. A flatter
// elbow still gives the star shower a peak above the shoulder.
const bank={
  wrist:[48,-43],elbow:[32,-20],
  spars:[
    [[36,-27],[26,-18],[20,-6]],
    [[48,-25],[53,-11],[50,9]],
    [[65,-32],[79,-18],[76,6]],
    [[76,-36],[94,-24],[93,-6]],
    [[69,-48],[93,-51],[112,-50]]
  ]
}
const breaths=[spread,spread,intake,summit,summit,summit,intake,spread]
const sails=[spread,intake,summit,up,arch,bank,down,drawn,furled,guard]
const pinion=map(
 '................h...',
 '..............ff....',
 '.......o....fffm....',
 '......ag..offfm.....',
 '......gygofmmmo.....',
 '....oyyoygoomgo.....',
 '...oyyottmmygg......',
 '..gygottmmgyga....o.',
 '.gggofttmhggo...ogo.',
 'oygoftmmtogo..ogyo..',
 'ggaommttagoogyygo...',
 'gagtttgggoggggoa....',
 'agttoogooyggaa......',
 '.aoaooaaggnn........',
 '..aaaaammtjj........',
 '..ntjjjtttmj........',
 '..nnttjtjntm........',
 '...kntmtn..n........',
 '....ktn.............')
const hook=map(
 '........oggo..',
 '.....ogyyggoa.',
 '...ogygggooga.',
 '..gyygoaaango.',
 '.gygoapn...aoa',
 '.ygoan......go',
 'ggoap........a',
 'gaon.........o',
 'oan...........',
 'aa............')
const eclipse=map(
 '.....gggooo....',
 '...ggoagggggo..',
 '..goannttnnog..',
 '.goantkkkkntgo.',
 '.ognnkkkkkknog.',
 'ogtnkkkkkkkknog',
 'ygntkkkkkkkknog',
 'ygntkkkkkkkknog',
 'ognnkkkkkkkknog',
 'ogntkkkkkkkknoo',
 '.ognnkkkkkknog.',
 '.aogntkkkktnoo.',
 '..aogntntntog..',
 '...aogoooooa...',
 '.....aogga.....')
const tinyEye=map(
 '....rrPPX',
 '..rPXwwP.',
 '.RPwnkwP.',
 'rPwknkwR.',
 'XwnkknP..',
 'PXwkPR...',
 '.PPR.....')
const vein=map(
 '.......o',
 '.....og.',
 '....gy..',
 '...oga..',
 '.aoya...',
 'ooa.....')
const mist=map(
 '..........f...',
 '......ffmm....',
 '....ffmmm..f..',
 '...fmmt...mm..',
 '..mmtt..mm....',
 '..mt...m...f..',
 '.mt......mm...',
 '.t......m.....',
 't.............')
// A vanishing army left its colours knotted to the wing wrist. In a
// flooded world the same hooks are overgrown with luminous fins.
const pennant=map(
 '....g..',
 '...ogo.',
 '..ogyo.',
 '..ooga.',
 '.oggo..',
 '.geia..',
 '.geida.',
 '.geid..',
 '.oiid..',
 'oggiio.',
 'oeygio.',
 'oggyig.',
 '.oggio.',
 '.adido.',
 '.agido.',
 '..gido.',
 '..gida.',
 '..oiia.',
 '..oido.',
 '.oiid..',
 '.oida..',
 '.id.a..',
 '.d.....',
 'i......')
const fin=map(
 '.............h.',
 '...........fh..',
 '........ffhf...',
 '....h..ffhf....',
 '...ff.mfhff....',
 '..ffmmfhff.....',
 '..fmhffmf...f..',
 '.mhffmmfffff...',
 '.fffmmmffm.....',
 'hffmmtmm...f...',
 'ffmttmmmfff....',
 'fmtmmffmm......',
 'mtttmmt........',
 'ttmmt..........',
 'nnt............')

// Dark fabric split by broad, unstretched holes along the lower hem.
// Coordinates across a gore are sixteenths of its width and length.
// Seams follow the bones, including when the same hand draws right in.
const cuts=[
  [[0,16],[2,14],[3,15],[4,13],[6,12],[7,13],[8,12],[9,12],[10,13],[11,14],[12,13],[13,13],[14,14],[16,16]],
  [[0,16],[1,14],[2,13],[3,11],[4,11],[5,13],[6,11],[8,11],[10,12],[10,14],[11,11],[12,11],[13,12],[15,13],[16,16]],
  [[0,16],[1,14],[3,11],[4,11],[5,12],[6,13],[7,11],[9,11],[10,13],[11,10],[12,10],[13,12],[14,12],[15,15],[16,16]],
  [[0,16],[1,14],[2,12],[4,11],[5,12],[7,11],[8,13],[9,10],[10,10],[12,11],[13,13],[14,12],[16,16]]
]
function membrane(q,frame,i,rent){
  const [ax,ay]=frame.wrist
  const a=frame.spars[i],b=frame.spars[i+1]
  const pt=([u,v])=>{
    const l=Math.min(2,Math.floor(v/6)),m=l?6*l:0,r=(v-m)/(l===2?4:6)
    const A=l?a[l-1]:frame.wrist,B=l?b[l-1]:frame.wrist
    const x=A[0]+(a[l][0]-A[0])*r,y=A[1]+(a[l][1]-A[1])*r
    const h=B[0]+(b[l][0]-B[0])*r,j=B[1]+(b[l][1]-B[1])*r
    return [Math.round(x+(h-x)*u/16),Math.round(y+(j-y)*u/16)]
  }
  const path=(ink,points)=>q.fill(ink,points.map(pt))
  const seam=cuts[i]
  q.fill('k',[[ax,ay],a[0],...seam.map(pt),b[1],b[0]])
  q.fill(i===1?'t':'p',[[ax,ay],a[0],...seam.map(([x,y])=>pt([x,y-1])),b[0]])
  // Torn silks under the stiffer leading ray.
  const band=i===1?'m':i===2?'v':'i'
  const flap=i===1?'f':i===2?'l':'e'
  path(band,[[0,11],[4,8],[9,7],[10,8],[16,6],...seam.slice().reverse().map(([x,y])=>[x,y-1])])
  path(i===1?'t':'d',[[0,13],[0,3],[5,7],[9,8],[6,8],[2,11]])
  path(i===1?'m':'d',[[14,6],[16,5],[16,14],[10,9]])
  path(flap,[[13,7],[13,9],[15,12],[14,10]])
  path('n',[[1,1],[12,4],[14,6],[9,5],[5,7],[2,6],[4,9],[1,8]])
  q.stroke('n',[[6,3],[10,7],[9,8]].map(pt))
  q.stroke(i===1?'v':'t',[[3,2],[6,4],[8,7]].map(pt))
  q.stroke('n',[[9,5],[8,9],[7,11]].map(pt))
  if(i&&frame!==furled){
    path('k',[[7,9],[6,11],[5,10],[4,11],[5,9],[6,8]])
    path('k',[[12,8],[13,10],[11,9],[12,7]])
    q.stroke('v',[[3,6],[4,9],[3,11]].map(pt))
    q.stroke('p',[[12,4],[10,8],[11,9]].map(pt))
  }
  if(rent&&i===1)q.stroke('o',[[2,6],[5,8],[8,9],[10,10]].map(pt))
}

function sail(k,frame,glare,haunt,wheel,design,color){
  const q=joint(k,0,0,1)
  const [a,b]=frame.wrist
  for(let i=0;i<4;i++)membrane(q,frame,i,haunt)
  for(let i=0;i<5;i++){
    const [p,r,s]=frame.spars[i]
    const edge=i===4||!i
    const path=[frame.wrist,p,r,s]
    q.limb(path,edge?[8,6,4,1]:[6,4,3,1],'j','k')
    q.limb(path.map(([u,v])=>[u,v-1]),edge?[5,4,3,1]:[4,3,2,1],edge?'m':'t','n')
    const lip=glare?'P':i===1||i===4?'o':'v'
    q.stroke(lip,[[a,b-1],[p[0],p[1]-2],[r[0],r[1]-1],[s[0],s[1]]])
    if(i&&i<4){
      q.put(vein,p[0]-4,p[1]-4)
      q.stroke('g',[[r[0]-3,r[1]-4],[r[0],r[1]],[r[0]+1,r[1]+3]])
    }
  }
  const [root,rim,tip]=frame.spars[4]
  const folded=frame===drawn||frame===furled||frame===guard
  if(!folded){
    q.put(spur,root[0]-9,root[1]-7,true)
    q.put(hook,rim[0]-9,rim[1]-4)
    q.stroke('g',[[rim[0],rim[1]],[tip[0],tip[1]]])
    q.put(mist,root[0]-10,root[1]+5,true)
    q.dot('b',root[0]-4,root[1]+9)
    q.dot('h',rim[0]-9,rim[1]-1)
  }
  // A miniature eclipse pinned between each pair of wing fingers.
  const [u,v]=frame.spars[2][0]
  if(!folded){
    const X=u-8,Y=v+5
    for(const [dx,dy] of [[-14,-7],[-10,-12],[-1,-16],[11,-10],[16,2],[11,10],[0,15],[-11,8],[-17,4]]){
      q.stroke(glare?'P':'o',[[X,Y],[X+dx,Y+dy]])
    }
    q.put(eclipse,X-7,Y-7)
    if(wheel||haunt)q.put(tinyEye,X-4,Y-3)
    if(glare)flare(k,...q.at(X,Y))
    if(design===2||haunt)q.put(vein,X+12,Y+13)
  }
  q.put(hook,a-10,b-7)
  if(!folded)q.put(spur,a+12,b-10)
  const [ex,ey]=frame.elbow
  q.limb([[18,-6],[ex,ey],[a,b]],[13,9,6],'j','k')
  q.limb([[18,-9],[ex,ey-3],[a,b-2]],[9,6,4],'m','t')
  q.stroke('f',[[18,-13],[ex,ey-6],[a,b-3]])
  q.put(spur,ex-10,ey-13)
  q.put(antler,ex-4,ey-16,true)
  q.put(scale,ex-10,ey-5)
  if(color===exile&&!folded)q.put(pennant,ex-4,ey)
  if(color===deep&&!folded){
    q.put(fin,ex-11,ey-23)
    q.put(fin,a+5,b-11,true)
  }
  q.put(pinion,a-6,b-10)
}

// A full opening contains eight torn panels and ten ribs. Cache the
// painted half, with its material and normals, independently of head,
// stride and claw placement. The hinges can move on different beats.
const membranes=cels(2*1024*1024)
function paintWing(k,d,y,frame,glare,haunt,wheel,design,color,room){
  const layer=membranes([sails.indexOf(frame),glare,haunt,wheel,design,hides.indexOf(color)],()=>{
    const side=painter(318,140,1,color,96)
    sail(side,frame,glare,haunt,wheel,design,color)
    return side
  })
  const dst=k.p
  for(let row=0;row<layer.h;row++){
    const source=row*layer.w
    const fold=frame===guard?Math.max(0,44-room):0
    const dest=(y+dst.ay+row-layer.ay)*dst.w+dst.ax-d*(layer.ax+fold)
    for(let i=0;i<layer.w;i++){
      const ink=layer.color[source+i]
      if(ink){
        dst.color[dest+d*i]=ink
        dst.form[dest+d*i]=layer.form[source+i]
      }
    }
  }
}

// The opening points to the missing hour on the floor and the player's
// mantle. Only the sun is on the buffer when the rift is cut. On release
// the gold grows back and the two ends touch at last.
const breaches=[[0,-16,0,-27],[8,-14,15,-26],[15,-8,29,-16]]
function sun(k,x,y,shine,eclipse,design,notch){
  for(const d of [-1,1]){
    const q=joint(k,x,y,d)
    if(eclipse){
      q.fill('k',[[0,-19],[8,-18],[14,-15],[20,-9],[21,2],[17,12],[11,17],[0,19]])
    }else if(notch!=null){
      // The disk of the city can shine straight through the horns.
      // A narrow amethyst crescent separates the nearer crown from it.
      q.fill('n',[[0,-21],[9,-20],[16,-16],[20,-12],[23,-5],[23,4],[20,8],
        [18,-1],[15,-7],[8,-11],[0,-12]])
      q.fill('j',[[0,-15],[9,-13],[17,-9],[19,-4],[18,7],[8,11],[0,10]])
      q.fill('t',[[0,-9],[6,-8],[14,-6],[17,-3],[18,3],[14,5],[10,0],[7,-1],[5,-4],[0,-6]])
      q.dot('h',6,-9+d)
      q.dot('g',11,-5+d*2)
      q.dot('h',3,-3-d)
      q.fill('v',[[0,-18],[10,-16],[16,-11],[18,-5],[13,-10],[8,-13],[0,-15]])
      q.stroke('p',[[0,-13],[8,-12],[15,-8],[18,-1]])
    }
  }
  k.put(sunrise,x-22,y-20)
  k.put(sunrise,x+2,y-20,true)
  k.rect('o',x-1,y-20,3,4)
  k.rect('y',x-2,y-20,5,1)
  for(const d of [-1,1]){
    const q=joint(k,x,y,d)
    const edge=shine?'P':'o'
    for(const [u,v,a,b] of [[4,-18,6,-25],[10,-17,14,-22],[16,-13,21,-19],[19,-9,29,-15],[21,-5,27,-7],
      [21,0,34,0],[22,5,29,7],[20,10,27,15],[15,14,20,21]]){
      const long=(design===1?u>15&&v<0:design===2?u<15:v===0)
      const p=[[u,v],[long?a+d*2:a,long?b-2:b]]
      if(notch!=null&&v<0)q.limb(p,[4,1],'p','n')
      q.limb(p,[3,1],edge,'a')
      q.stroke(shine?'w':'y',p)
    }
    q.stroke('y',[[2,-20],[11,-18],[16,-14],[21,-7],[22,-2]])
    q.stroke('g',[[22,3],[20,10],[15,15]])
  }
  if(notch!=null){
    const [a,b,u,v]=breaches[Math.abs(notch)],d=notch<0?-1:1
    k.p.c=0
    k.p.f=0
    k.p.line(x+d*a,y+b,x+d*u,y+v,6)
  }
}
function coil(k,d,travel,turn,room){
  const q=joint(k,0,0,d)
  if(room<39)return
  if(room<65){
    q.put(scale,19,-24,true)
    q.put(spur,23,-18)
    return
  }
  if(room<106){
    q.limb([[9,-22],[21,-17],[38,-12],[51,-8],[56,-10],[58,-16],[54,-22],[49,-22]],
      [19,14,12,9,7,5,3,1],'t','n')
    q.put(scale,38,-21)
    q.put(spur,44,-19)
    q.stroke('o',[[58,-14],[55,-21],[52,-23],[46,-22]])
    return
  }
  const long=d===turn
  const a=long?12:0
  const bend=long?travel:-travel
  const base=long?[[1,-26],[17,-20],[37,-19],[52,-22],[69+a,-22+bend],[82+a,-17+bend],[88+a,-12+bend],
    [89+a,-8],[84+a,-5],[74+a,-5],[64+a,-8],[58+a,-8],[53+a,-6]]:
    [[1,-26],[17,-20],[37,-19],[53,-16],[67,-10+bend],[75,-9+bend],[82,-10+bend],
      [87,-13+bend],[90,-17+bend],[89,-21+bend],[84,-25+bend],[79,-26+bend],[75,-26+bend]]
  q.limb(base,[19,19,17,14,12,10,8,6,5,4,3,2,1],'n','k')
  q.limb(base.map(([x,y])=>[x,y-2]),[16,15,13,10,9,7,6,4,3,3,2,1,1],'t','p')
  q.stroke('v',base.slice(3,7).map(([x,y])=>[x,y+3]))
  for(const [i,[x,y]] of [[39,-19],[46,-21],[54,-22],[62,-22],[70,-21],[77,-19],[84,-17]].entries()){
    if(i===6&&!long)continue
    const X=x+(long?i*2:0),Y=y+(i>2?bend:0)+(long?0:[1,3,6,8,10,9][i])
    q.put(i===2||i===4?spur:scale,X-5,Y-12,i===1||i===5)
    q.stroke('m',[[X-4,Y+1],[X-1,Y-2],[X+1,Y-3]])
    q.dot('o',X-3,Y)
  }
  q.stroke('o',base.slice(-4))
  q.stroke('m',base.slice(5,9).map(([x,y])=>[x+1,y-1]))
  if(!long)q.put(spur,73,-34+bend)
}

function torso(k,x,y,sunder,burn){
  k.limb([[x,y-10],[x,y+5],[0,-23],[0,-10]],[37,42,31,16],'n','k')
  for(const d of [-1,1]){
    const q=joint(k,x,y,d)
    q.put(antler,17,-34)
    q.put(spur,18,-22)
    q.put(spur,21,-14,true)
    q.put(chest,5,-15)
    q.put(scale,9,-18)
    q.put(scale,14,-8)
    q.put(plate,1,-7)
    q.put(plate,0,0)
    for(const [i,[u,v]] of [[1,0],[2,7],[1,14],[0,20]].entries()){
      const mid=sunder?3:i>1?0:1
      if(y+v>-12)continue
      const end=16-i*2
      q.fill('n',[[u,v],[end,v-8],[end+2,v-3],[end-2,v+2],[mid,v+10]])
      q.fill('t',[[u,v+2],[end,v-6],[end-2,v-1],[u,v+7]])
      q.stroke('m',[[mid,v+4],[end-4,v-2],[end,v-5]])
      q.limb([[mid,v+7],[end-5,v+3],[end,v-2]],[4,2,1],burn?'P':'a','r')
      q.stroke(burn?'w':'g',[[mid,v+6],[end-5,v+2],[end,v-2]])
    }
  }
  k.limb([[x,y-5],[x,y+8],[0,-14],[0,-8]],[5,sunder?8:4,3,1],burn?'P':'o','a')
  k.stroke(burn?'w':'y',[[x,y-6],[x,y+9],[0,-14]])
  k.put(ember,x-7,y+3)
}

function arm(k,d,x,y,u,v,reach){
  const q=joint(k,x,y,d)
  const w=d*(u-x),h=v-y
  const pulling=h>38
  const elbow=pulling?Math.round(w*.4)+10:reach?Math.round(w*.58):12
  const curve=[[0,0],[elbow,Math.round(h*.38)],[w-3,h-8],[w,h]]
  q.limb(curve,[18,pulling?19:15,10,13],'n','k')
  q.limb(curve.map(([i,j])=>[i,j-4]),[13,pulling?15:10,8,9],'t','n')
  q.put(spur,1,-17)
  q.put(spur,8,-9)
  q.put(chest,-9,-12)
  q.put(scale,0,-1)
  q.put(spur,elbow-2,curve[1][1]-9)
  q.put(foreArm,elbow-8,curve[1][1]-9)
  if(pulling){
    const wrist=Math.round((elbow+w)*.5)
    q.put(scale,wrist-7,h-29)
    q.put(scale,wrist-9,h-22)
    q.put(spur,wrist-3,h-23)
  }
  q.stroke('f',[[elbow+1,curve[1][1]-2],[w+1,h-10],[w+1,h-4]])
  q.stroke('o',[[elbow-4,curve[1][1]+2],[w-4,h-5],[w-1,h-3]])
  q.put(paw,w-10,h-9)
  q.put(claw,w-13,h-1)
  q.put(claw,w-6,h+1)
  q.put(digit,w+4,h+1)
  q.put(digit,w+10,h-2)
  return [u,v+7]
}
function neck(k,x,y,bx,by,split){
  const midX=Math.round((x+bx)*.5),midY=Math.round((y+by)*.5)
  k.limb([[bx,by],[midX,midY],[x,y+6]],[33,27,20],'n','k')
  for(const d of [-1,1]){
    const q=joint(k,midX,midY,d)
    q.put(antler,9,-16)
    q.put(spur,10,-4)
    q.put(plate,1,-7)
    q.put(plate,0,-1)
    q.put(plate,0,6)
    q.stroke(split?'R':'a',[[0,12],[6,8],[13,3]])
    q.stroke(split?'P':'o',[[1,12],[5,9]])
  }
}
function skull(k,x,y,look,lit,open,split,asleep,quarter){
  if(quarter){
    const q=joint(k,x,y,look),mane=joint(k,x,y,-look)
    q.put(greatHorn,0,-24,true)
    q.put(antler,6,-10)
    mane.put(wake,4,-18)
    mane.put(greatHorn,3,-19)
    mane.put(antler,8,-10)
    mane.put(spur,6,4)
    q.put(crown,-11,-18)
    if(open)q.put(jaws,-1,7)
    q.put(cheek,-13,-7)
    if(split)q.put(tinyEye,-3,-3)
    if(lit)flare(k,...q.at(2,7))
    return q.at(12,20)
  }
  if(look){
    const q=joint(k,x,y,look)
    const mane=joint(k,x,y,-look)
    mane.put(wake,1,-19)
    mane.put(antler,5,-16)
    mane.put(spur,7,-3)
    mane.put(scale,4,6)
    mane.put(scale,1,9,true)
    q.put(lowerJaw,-5,open?17:7)
    q.put(profile,-12,-8)
    if(lit)flare(k,...q.at(8,3))
    if(open)q.stroke('X',[[7,14],[12,19],[17,20]])
    if(asleep)q.stroke('n',[[1,4],[5,4],[9,2]],2)
    if(split)q.put(tinyEye,-7,0)
    return q.at(20,12)
  }
  for(const d of [-1,1]){
    const q=joint(k,x,y,d)
    q.put(antler,11,-15)
    q.put(spur,10,-4)
    q.put(scale,7,3)
    q.put(scale,7,7,true)
    q.put(spur,4,11,true)
  }
  k.put(greatHorn,x-23,y-26,true)
  k.put(greatHorn,x+2,y-26)
  k.put(crown,x-9,y-18)
  if(open)k.put(jaws,x-11,y+11)
  k.put(face,x-14,y-8)
  k.put(beak,x-11,y-4)
  if(split)k.put(fissure,x-6,y-10)
  if(lit)flare(k,x,y+24)
  return [x,y+(open?28:23)]
}

// Shoulder, muzzle, wing stroke. The cue for a talon comes from a
// single raised shoulder. The skyfall opens both wrists straight up.
// The rays keep the wrists broad, a charge pulls them tight to the neck.
const threats={
  talon:[[-39,-70,drawn],[-38,-69,drawn],[-34,-60,drawn],[-34,-60,drawn],[-33,-58,down]],
  comets:[[-44,-81,down],[-46,-85,down],[-46,-88,down],[-46,-88,down],[-42,-76,down]],
  torrent:[[-42,-65,spread],[-37,-56,spread],[-36,-48,spread],[-36,-48,spread],[-35,-44,spread]],
  charge:[[-39,-68,drawn],[-35,-57,drawn],[-30,-44,furled],[-30,-44,furled],[-33,-43,furled]],
  skyfall:[[-36,-65,up],[-40,-72,arch],[-43,-82,arch],[-43,-82,arch],[-39,-72,up]],
  eclipse:[[-37,-56,furled],[-36,-56,furled],[-33,-47,furled],[-33,-47,furled],[-32,-41,drawn]],
  wheel:[[-44,-72,up],[-42,-73,up],[-41,-75,up],[-41,-75,up],[-39,-70,spread]]
}
const walk=[
  [4,0,0],[1,0,1],[-2,0,2],[-4,0,1],
  [-6,1,0],[-3,6,-1],[1,9,-2],[5,4,-1],
]
const bound=[
  [-32,-41,5,4],[-35,-42,9,8],[-35,-44,13,6],[-31,-43,8,1],
  [-27,-40,1,0],[-30,-42,-2,4]
]
function foldNear(frame,room){
  if(room<67)return guard
  if(room<98||frame===furled)return furled
  if(room<114||frame===drawn)return drawn
  if(frame===arch||frame===bank||room>=154)return frame
  if(frame===up)return arch
  return room<139?drawn:down
}
function rake(m,stage,lead){
  const radius=m.move.radius*.8
  const a=(m.move.angle??Math.PI*.5)+lead*[-.5,-.16,.22,.63][stage]
  const x=Math.round(m.x??240),y=Math.round(m.y??146)
  return [
    Math.max(19-x,Math.min(460-x,Math.round(Math.cos(a)*radius))),
    Math.max(12-y,Math.min(273-y,Math.round(Math.sin(a)*radius*.78)-14))
  ]
}
function after(k,stage,room,top){
  // As the last dark plates drop, the crown remains on the ground.
  // The final light rises straight through the folded neck.
  const high=Math.max(top+28,[-36,-38,-41,-45,-50,-55,-62,-69,-75,-79,-82][stage-6])
  const x=room[0]<39?6:room[1]<39?-6:0
  sun(k,x,high,false,false,0)
  for(const d of [-1,1]){
    const q=joint(k,0,0,d)
    const space=room[d>0?1:0]
    const t=stage-6
    if(t<5){
      // The plates and their gilding leave at different speeds.
      if(t<2&&space>64){
        q.put(foreArm,33+t*4,-27+t*3,true)
        q.put(paw,32-t,-17+t*2)
        q.put(claw,26,-11)
        q.put(digit,42,-10)
      }
      if(t<3){
        q.put(chest,0,-23+t*3,true)
        q.put(plate,0,-12+t,true)
        if(space>64)q.put(spur,27+t*4,-17+t)
      }
      if(space>64){
        q.put(antler,29+t*3,-29-t*2)
        q.put(vein,40+t*3,-17-t*2)
        q.put(scale,18+t*6,-12-t)
      }
      if(space>96){
        q.put(spur,48+t*5,-18-t*3,true)
        q.put(vein,64+t*5,-17-t*4)
        q.put(hook,48+t*6,-11-t*3)
      }
      q.put(vein,13+t,-11-t*3)
    }
    q.put(vein,11,-9)
    q.put(vein,20,-7)
    q.stroke('y',[[6,-7],[7,-13],[10,-17]])
  }
  k.put(crown,-9,-16)
  k.put(ember,x-7,high-5)
  return {p:k.p,focus:[x,high],left:[-9,-3],right:[9,-3]}
}

const book=cels()
export function vesper(m,z,tick){
  const {beat,view,side,state,dash}=z
  const design=(m.seed>>>7)%3,freed=!!m.redeemed
  const turn=(m.seed&32)?1:-1
  const prep=windup(m)
  const hold=recovery(m)
  const id=prep||hold||dash?m.move.id:''
  const link=id==='charge'||id==='torrent'?sealBeat(m):0
  const impact=hold===1||hold===2
  const breakage=state==='stunned'?m.time<6?1:m.time<12?2:3:0
  const change=transformation(m)
  const haunt=m.phase===2&&(!change||change>=4)
  const color=freed?lastLight:haunt?rent:m.cause==='flood'?deep:m.cause==='exodus'?exile:night
  const notch=Math.max(-2,Math.min(2,3+Math.round(6*(m.notch??-Math.PI/2)/Math.PI)))
  const loose=z.fall?Math.min(4,1+Math.floor(m.dead/4)):freed?Math.min(16,4+Math.floor((m.release??25)/3)):0
  const stride=dash?Math.floor(m.time/2)%6:m.walk?z.gait:-1
  const screenX=m.x??240
  // Turning during a telegraph must never swap the lifted forelimb.
  const lead=id==='talon'&&screenX<96?1:id==='talon'&&screenX>384?-1:
    id!=='talon'&&view&&view!==4?side:(m.plan&1)?turn:-turn
  const strike=impact&&id==='talon'?rake(m,Math.floor(m.time/2),lead):[]
  const room=[screenX,480-screenX].map(w=>w<39?30:w<48?39:w<67?48:w<98?67:w<114?98:w<139?114:w<154?139:154)
  const top=Math.max(-133,4-Math.round(m.y??146))
  return book([design,hides.indexOf(color),notch,turn,lead,side,view,beat,prep,hold,id,link,breakage,change,haunt,loose,freed,dash,stride,top,...room,...strike],()=>{
    const k=painter(352,strike.length?236:178,1,color,156)
    if(loose>=6)return after(k,loose,room,top)
    const travel=[0,2,3,3,1,-1,-3,-2][beat]
    let y=-41+(stride<0?[0,1,2,3,2,1,0,-1][beat]:walk[stride][2])
    let headY=y-35,wing=spread
    if(prep)[y,headY,wing]=threats[id][prep-1]
    else if(dash){
      ;[y,headY]=bound[stride]
      wing=stride<3?drawn:furled
    }else if(hold||breakage){
      y=breakage?[0,-34,-28,-26][breakage]:[0,-29,-30,-31,-34,-39][hold]
      headY=breakage?[0,-49,-36,-29][breakage]:[0,-41,-43,-46,-49,-65][hold]
      wing=breakage?down:hold===5?spread:impact&&id==='wheel'?spread:down
    }else if(change){
      y=[0,-37,-32,-31,-49,-46,-43,-42][change]
      headY=[0,-64,-55,-49,-84,-82,-78,-77][change]
      wing=change<=3?drawn:change<=5?arch:up
    }else if(loose){
      y=[0,-42,-38,-33,-26,-21][loose]
      headY=[0,-72,-61,-49,-31,-22][loose]
      wing=loose===1?up:loose===2?spread:loose===3?down:loose===4?drawn:furled
    }
    y=Math.max(y,top+57)
    headY=Math.max(headY,top+27)
    const profileTurn=loose||breakage?turn:id==='comets'&&prep?lead:
      view===2||view===3||view===1?side:0
    const low=!!loose||!!breakage
    const quarter=!low&&(view===1||view===3)&&id!=='comets'
    const aim=profileTurn*(low?5:quarter?6:dash?22:15)+side*[0,3,4,3,0][view]
    const x=Math.max(26-room[0],Math.min(room[1]-26,aim))
    const lit=prep>=4,bright=lit||impact
    const gap=id==='eclipse'&&prep
    const sunY=Math.max(top+28,gap?-86:headY-12)
    const flareWings=id==='wheel'||id==='skyfall'||id==='eclipse'
    if(loose<5){
      const haloX=Math.max(36-room[0],Math.min(room[1]-36,Math.round(x*.6)))
      sun(k,haloX,sunY,lit,haunt||gap,design,notch)
      if(gap)k.put(fissure,haloX-6,sunY-9)
    }
    const hands=[],feet=[]
    for(const d of [-1,1]){
      const space=room[d>0?1:0]
      const chosen=prep&&id==='talon'?(d===lead?furled:up):
        !prep&&!hold&&!low&&!change&&!dash?breaths[(beat+(d>0?1:0))%8]:wing
      let frame=foldNear(chosen,space)
      if((frame===arch||frame===up)&&y-82<top)frame=bank
      const offset=Math.max(top+55,low?Math.min(-33,y):y+(!prep&&!dash?Math.round(d*travel*.5):0))
      paintWing(k,d,offset,frame,flareWings&&lit,haunt,id==='wheel',design,color,space)
      coil(k,d,travel,turn,space)
      const q=joint(k,0,0,d)
      const hitch=dash?bound[stride][3]:stride<0?0:walk[(stride+(d>0?0:4))%8][1]
      q.limb([[12,-24],[23,-18-hitch],[18,-8-hitch]],[18,16,9],'t','n')
      q.put(heel,11,-13-hitch)
      q.put(scale,13,-22-hitch,true)
      feet.push({x:d*17,y:-4,lifted:hitch})
    }
    const spine=room[0]<39?6:room[1]<39?-6:prep&&id==='talon'?-lead*4:0
    torso(k,spine,y,haunt,bright||change>=4)
    neck(k,x,headY,spine,y,haunt)
    for(const d of [-1,1]){
      const active=d===lead
      const step=stride<0?[0,0]:dash?bound[stride].slice(2):walk[(stride+(d>0?4:0))%8]
      let px=d*(40+d*2+step[0]),py=-12-step[1]
      if(prep){
        if(id==='talon'&&active){
          px=d*[0,53,64,73,75,65][prep]
          py=[0,-30,-40,-51,-52,-36][prep]
        }else if(id==='charge'||id==='eclipse')px=d*(31-prep)
        else if(id==='wheel'||id==='torrent')px=d*(44+prep*3)
        else if(id==='skyfall')py=-12-prep*3
      }else if(active&&strike.length){
        ;[px,py]=strike
      }else if(hold||breakage||loose){
        px=d*(low?54:47)
      }
      const space=room[d>0?1:0]
      px=d*Math.min(d*px,space-19)
      const shoulder=space<39?6:space<48?15:space<67?18:21
      hands.push(arm(k,d,(space<48?0:spine)+d*shoulder,y+2,px,py,d*px>50||py<-21))
      if(lit&&(id==='charge'||id==='talon'&&active))flare(k,px,py+5)
      feet.push({x:px,y:py+12,lifted:Math.max(0,-12-py)})
    }
    const open=bright||dash||prep&&['comets','torrent','charge'].includes(id)||change>=4
    const focus=skull(k,x,headY,profileTurn,lit,open,haunt,low,quarter)
    if(breakage||hold>=3)k.put(ember,-7,-17)
    seal(k,focus,link)
    return {p:k.p,focus,left:hands[0],right:hands[1],feet}
  })
}

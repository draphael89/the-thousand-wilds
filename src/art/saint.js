// Brass Saint. The clock tower is the skull. The lintel, pendulum, two
// cuffs and each flight of feathers move on different beats.
import {painter,map,baseInk} from './ink.js'
import {cels,joint,windup,recovery,transformation,flare,sealInk,sealBeat,seal} from './god-anatomy.js'

const brass={
  ...baseInk,...sealInk,k:0x1b1029,n:0x32213d,p:0x563045,v:0x965246,
  a:0x963f27,o:0xd57622,g:0xffb635,y:0xffea83,w:0xfffee6,
  t:0x143450,m:0x257074,f:0x52bcb1,h:0xa7fff1,
  b:0xb78973,c:0xf1ceb2,s:0x786071,
  r:0x4f1538,R:0x9d1838,L:0xe34535,G:0xff8b4a,
  P:0xff3172,X:0xffb5bd,
}
const cursed={...brass,p:0x442047,a:0x933443,o:0xd95935,
  t:0x32153d,m:0x922b62,f:0xf34983,h:0xffa1a4,r:0x321334,R:0x6d1950,L:0xba244c}
const absolved={...brass,a:0x97626b,o:0xe79742,g:0xffcf6c,y:0xfff7b6,
  r:0x184a58,R:0x258c85,L:0x77e0b9,G:0xbaffe2}
const verdigris={...brass,t:0x125157,m:0x1b8d83,f:0x71d4a6,p:0x413248,a:0x8b4947,o:0xd78438}
const vigil={...brass,t:0x2b214d,m:0x41418c,f:0x7196df,p:0x412040,r:0x301b44,R:0x5b3268,L:0xb0597f}

// The dome is a pollard of overlapping copper leaves, punctured by
// openings through the eaves. The battlements are separate broken teeth.
const dome=map(
 'oygoggyoa.....................',
 'ygmfooyyygoo..................',
 'ogmfmmoygggggoa...............',
 'gommfmmogfmmgyyggo............',
 'yommmfmmogmmmfgoyggg..........',
 'gattmmfmmogtmmmfooyygo........',
 'gaatmmmmmogaotmmfmooygg.......',
 'gatttmmmmoogattmmfmaoygo......',
 'gattttmmmmoogtttmmfmoggyg.....',
 'gatttttmmmogottttmmmaooygo....',
 'oattktttmmmogottttmmmaooygo...',
 'oatttttttmmogatttttmmmaogygo..',
 'ggootttttttogottttttmmaaooyo..',
 'oyyygggoottogotttttttmmmagggo.',
 'aaaaooyyyggggggggottttttmaogo.',
 'kknnaaaaooyyyyyyygggggooogoogo',
 'ttttnnnnnaaaaaaaaaoogyyyyygggo',
 'kkkkttttttttttntnnnaaaooogggoa',
 'kkkkkknnnkkktktkttttttnnnaaaan',
 '.....kkkkkkkkkkkkkkkkktttknnk.')
const arch=map(
 '....y.....',
 '...gyg....',
 '..gyogo...',
 '.ygapag...',
 'ggaptpao..',
 'yoaktkago.',
 'gankmtkgo.',
 'gotmfmkgo.',
 'gotmhmkgo.',
 'gatmftkgo.',
 'gattmtkga.',
 'goatttkgo.',
 'ogogoooyo.',
 'aygyyygyo.',
 'naaaaooan.')
const aisle=map(
 '....gy....',
 '...gygo...',
 '..gyaogo..',
 '.ogaknogo.',
 '.ygktkoga.',
 '.gotktkga.',
 '.gatmtkga.',
 '.gatttkga.',
 '.gakktkga.',
 '.gatktkgo.',
 'oggggyggo.',
 'anoaoooan.',
 '.kknnnnk..')
const finial=map(
 '....y....',
 '....w....',
 '...gwg...',
 '..gyogo..',
 'yggomoggy',
 '..ogogo..',
 '...oyo...',
 '...gyg...',
 '...oao...',
 '..oyygo..',
 '.oygggoo.',
 'aaaoooaaa')
const mullion=map(
 'ogyyo.',
 '.ygoa.',
 '.goa..',
 '.gga..',
 '.ogp..',
 '.oga..',
 '.aoa..',
 'ogggo.',
 '.ogn..',
 '.nao..',
 '..a...')
const tear=map(
 '...g...',
 '..ogo..',
 '..gyo..',
 '.gyygo.',
 '.ygfgo.',
 'ogyfoga',
 'ogmtoa.',
 '.oago..',
 '..oa...',
 '..g....',
 '..y....')
// In the drowned cities the lower windows are drowned too. Strips of
// green glass still hang from their frames.
const hangingGlass=map(
 '...go...',
 '..ogy...',
 '.ogmgo..',
 '.gmhmo..',
 '.gffmog.',
 '.gfmmgo.',
 '.gfmmtg.',
 '.gfmmtg.',
 '.gfmttg.',
 '.ogmttg.',
 '..gfmtg.',
 '..gfmgo.',
 '..ogggo.',
 '..tgto..',
 '..mhg...',
 '..gfo...',
 '..ogo...',
 '...o....',
 '...f....',
 '...h....')
const nave=map(
 '............go.............',
 '...........gyyo............',
 '..........oygogo...........',
 '........agyoggyygo.........',
 '.....aogygoaaaaogygoa......',
 '...ogygoaattttttaaooygo....',
 '..ogogaattmmmmmmttaaoogo...',
 '.oygaatmmffmmmfmfmtkaagoa..',
 '.ygantmfmmtttttmmmmtkapgo..',
 'ogoattmtttkkkkkttttmtkaoga.',
 'goaktmttkkkkkkkkktttttkaoa.',
 'ganttttkkkkkkkkkkkktttkaoa.',
 'aakttkkkkkkkkkkkkkkktttkaa.',
 'nkkttkkkkkkkkkkkkkkktttkan.',
 'nktkkkkkkkkkkkkkkkkkkttknk.',
 'kkkkkkkkkkkkkkkkkkkkkkkkkk.',
 'kknkkkkkkkkkkkkkkkkkkkknkk.',
 '.nnknkkkkkkkkkkkkkkkkknnn..',
 '..nknntkkkkkkkkkkkkkntkn...',
 '....nnntttkkkkkkktttnn.....',
 '.......nnntttttttnn........',
 '.........annkkkna..........',
 '...........nkan............')
const iris=map(
 '........aoooooogoa.......',
 '......aoggyyyyygggoa.....',
 '....aogyyaaooaaaoyygo....',
 '...agygaooyyyyygoaoyyo...',
 '..oyyaogyyywwwwyygoaogo..',
 '..ygaogyywwwwwwwwygoayo..',
 '.gyooyyywwwwwwwwwyygoga..',
 '.ygagyywwwwwwwwwwyygoago.',
 'ogooyywwwwwwwwwwwwyygogo.',
 'ygagyywwwwwwwwwwwwyygagoa',
 'ygagywwwwwwwwwwwwwyygagoa',
 'ygagyywwwwwwwwwwwyyggagoa',
 'ogoogywwwwwwwwwwyyygoago.',
 '.ygooyyywwwwwwyyyyggooga.',
 '.gygogggyyyyyyyygggooao..',
 '..ogaoggggggygggggoaogo..',
 '...ogoaooggggggooaaggo...',
 '....oggoaaaoooaaaooga....',
 '......aogggggggggga......',
 '........aaaoooaaa........')
const slit=map(
 '..a..',
 '..n..',
 '.aka.',
 '.nkn.',
 '.kkn.',
 '.kkk.',
 'nkkkn',
 'nkkkn',
 'nkkkn',
 'nkkkn',
 '.kkk.',
 '.nkn.',
 '.aka.',
 '..k..',
 '..a..')
const closed=map(
 '...o.................o...',
 '..ago...............oga..',
 '...oygo...........ogyo...',
 '....ogygoa.....aogygo....',
 '......aoggyyyyyggoa......',
 '.........aaaoaa..........',
 '...........ogo...........',
 '............g............')
const witness=map(
 '..maama..',
 '.okoaago.',
 'aokhhkkoa',
 'okfhkfkkg',
 '.okfffka.',
 '..akkkp..',
 '...aaa...')
const bead=map(
 '..g..',
 '.gyo.',
 '.ooa.',
 '..a..')
const pivot=map(
 '....go.....',
 '...gygo....',
 '..gyoogo...',
 '.gyafmao...',
 'ogamhtkag..',
 'yofhmmtaog.',
 'ogammttago.',
 '.ogoaaogo..',
 '..oggygo...',
 '...ogoa....',
 '....aa.....')
const ember=map(
 '......g......',
 '.....gyo.....',
 '....oyygo....',
 '...oyogogo...',
 '..oyowwyoga..',
 '.gyowwwwyogo.',
 'ogooywwyygoga',
 'aygogywyyogo.',
 '.oggooyggoga.',
 '..ogaaaoogo..',
 '...ogygyga...',
 '....aoga.....',
 '.....ao......',
 '......g......',
 '......y......')

// A bronze palm with four cupped fingers and an opposing thumb.
// The wrist socket lies above and outside the flared skirt of the hand.
const palm=map(
 '..........................gyg...',
 '.........................gyyoa..',
 '........................ygoggo..',
 '......................ogygoaon..',
 '.................aaa.oyyygaak...',
 '.................oggggogoaaa....',
 '................ogygggoaaapn....',
 '......go.......oyyggoaaaapn.....',
 '.....gyyo.....oyygggaaaon.......',
 '.....ogga....oygggoaaoogon......',
 '......agoa.aoyggggooooogggap....',
 '..ogo.gyogagyyggggggaoggggoaa...',
 '.gyyogyoagoyygggooaaoooggooaan..',
 '.ygagogaoagooggoaaaaaaoggoaaan..',
 '.oggaoyggggooaoaapnpaagggoaapn..',
 'agoygoogggoooapnpaaggggggoaapn..',
 'ygogogaaogoaanpooyygggggoaaap...',
 'ogyoagoaapaooogygggggoooaaapn...',
 '.ogygoagggogggggooaooaaaapnn....',
 '..aoyyogyyggoaaaaappppnnnn......',
 '...aogggoooaaoonnnnknnn.........',
 '....naaaaaannn..................',
 '......npppn.....................')
// Seen almost end-on as the wrist comes in over the parapet.
const cupped=map(
 '..gyo...............',
 '.oygo...oga.........',
 '.oyopa.ogyyo........',
 '.aooagooygo.........',
 '.ggyoaogoan.........',
 'ogoygaogoaa..oyyo...',
 'ggogooaaggggoyygo...',
 'ogyyggoggggoogaapa..',
 '.oggggaoggoaagoooga.',
 '.aogggooaooogygggoa.',
 '..aaoggggggggggooan.',
 '...paaooooggggoaan..',
 '....npaaooooooapn...',
 '......nnnppnnnn.....')
const cuff=map(
 '........oyyygggoa.......',
 '......ogyogggooygga.....',
 '.....oyogaaaaaaoggyga...',
 '....oygattmmmmttkagyga..',
 '...ogyotmhfmtmmmtkaoyo..',
 '..oygatmhfmgomtttmkagoa.',
 '.oygaotffmoggoftttkaogo.',
 '.ygattmmogyaygfmmttkago.',
 'gyoatmmogyomogytmtttaoa.',
 'ygatttmogoahmogmtttmygo.',
 'ggotttmogommogttttmggap.',
 'ogootttoggooattttmogapn.',
 'poggatttogogttttmoygank.',
 'paoygoatttttttmoggoak...',
 '.naoygggoooooggygoak....',
 '..npaoggyyyygggoaak.....',
 '....npaagggoaapnk.......',
 '......nnnapnnn..........')
const cuffTie=map(
 '........aLLLa.....',
 '......agLLRRLa....',
 '.....agLRRRRRRa...',
 '....gyLRRRrrrraa..',
 '...ggLRRRrraaagg..',
 '..ogLRRrraaaogoa..',
 '..gLLRraaaoggapn..',
 '.ogLRraaogggan....',
 '.gRRraogggan......',
 'ogRraoggoan.......',
 'gLraoggoan........',
 'gRaoggoan.........',
 'gRaogoan..........',
 'oRagoan...........',
 '.aaoa.............')

// Lamellae. From outermost primary clockwise through the trailing points,
// the overlap changes from dark tarnish to thin sheets of hammered gold.
const quill=map(
 '.......gygo...',
 '.....ogygggo..',
 '....gyygggoo..',
 '...ogygggooa..',
 '...gyyygoooa..',
 '..oyyyggooa...',
 '..gyyggoooa...',
 '.oyygggooga...',
 '.gyygygooa....',
 '.gygggggoa....',
 '.yggggggoa....',
 'gygggogoaa....',
 'gygggogoaa....',
 'ygggoogoaa....',
 'ygggoogoap....',
 'gggooogoap....',
 'gggoaogap.....',
 'ggoaaggoa.....',
 'gooaggoap.....',
 'ooaoggaap.....',
 'gaoggoap......',
 'ooggoaap......',
 'oggoaap.......',
 'agoaap........',
 '.oaap.........',
 '.oap..........',
 '.ap...........',
 '.p............')
const primary=map(
 '..ogo..........',
 '.oggggoo.......',
 '.gggggygoo.....',
 '.gggggyyggo....',
 '.ogogggyyggo...',
 '..ooggggyyogo..',
 '..aogogggyogo..',
 '...oogoggyygg..',
 '...ogggoggyygo.',
 '....oggoggyygo.',
 '....aoogoggygo.',
 '.....ogggggyyo.',
 '.....aoggoogygo',
 '......oggoogygo',
 '......aogoggygo',
 '......aogoggygo',
 '.......ogoggygo',
 '.......aogogygo',
 '.......aogogygo',
 '.......aogogygo',
 '........agogygo',
 '........aoogyg.',
 '........pogggo.',
 '........aogggo.',
 '........aogggo.',
 '........aoogo..',
 '.........oggo..',
 '.........ogo...',
 '.........aoa...',
 '.........ao....',
 '.........oa....',
 '.........a.....')
const jointPlate=map(
 '........................gggo....',
 '.....................ggyyyo.....',
 '..................ggyywygoo.....',
 '................ggyywyygoga.....',
 '..............ggyyyyyygooa......',
 '............ogyyyyyygggooa......',
 '..........ogyyyyyyggggooag......',
 '........ooyyyyyygggogooogygo....',
 '......oogygyyygggooooagyygo.....',
 '....oogygyyygggooaogyyygoo......',
 '..aogyygygggooaggyyygooaag......',
 '.ogygggggooaggyyygggoaagygo.....',
 'aggoggggoaogyygoooaagoggoao.....',
 'oggggooaogygooaoagygggaaa.......',
 'oggooaogygooaogyyggooappn.......',
 'oaaaggggoaoggygggooapnn.........',
 'aaggooaaogyggoaaapnn............',
 'oogaaggygggoapnn................',
 'aaooggoaappnn...................',
 '..apppnn........................')
const cover=map(
 '........oggyg...',
 '.......ggyygo...',
 '.....ogywygo....',
 '....gyyygaoa....',
 '..ogygggogga....',
 '.oyggoooygo.....',
 'ogooaogygoao....',
 'oaaogygoaogo....',
 'aoggoaoggoa.....',
 'ooaaogggoa......',
 'aaogggoap.......',
 '.ogooap.........',
 '..aap...........')

// The thumb clears the index finger in the lift. In the strike the four
// fingertips disappear under the broken row of stone knuckles.
const blessing=map(
 '..............go............',
 '............ogyo............',
 '..........aogyga............',
 '.........agygoap............',
 '........oyygoan.......go....',
 '.......ogygoan......ogyga...',
 '.......ggaapn.....agyyogp...',
 '......gggaap.....oyygoap....',
 '.....ogyggo.....oyygoan.....',
 '.....gyaogoa...ogyoaan......',
 '....gggaoaa...ogygaap.......',
 '....agaogoa..ogygoap.....ga.',
 '....ygaogoa..oyggoa....ogygo',
 '...oyoaoga..oggoaon...oygga.',
 '...ggggaon.oggggoo...oygoap.',
 '...gaagoon.agygaaa..oggoan..',
 '...googaapagyggga..ogogap...',
 '...goggoaoyygooa..oygogo....',
 '...gggoooggggoaa.ogggoa.....',
 '...ogaaogggooaaoogggaa......',
 '....ogooyygggggogggpo.......',
 '....ggggoooggggggooap.......',
 '...oyyggooooooggaapn........',
 '...ygggoooaaaogaapn.........',
 '..ogoogooaaaaapnpn..........',
 '..ggoooaogggganpn...........',
 '...ooaaaggggaapn............',
 '....aapooggooppn............',
 '.....npooaaaann.............',
 '......nnaapn................')
const fist=map(
 '........ggooooooaa..........',
 '.....oggoyyyyyggggoo........',
 '....ogygoogggoooogggga......',
 '...ogyogaaaaaaaapaoogga.....',
 '..aogaammmmmmtmmmttaaogo....',
 '..ogotfhhfmtmgffmmtkaogo....',
 '..ogaommggggggomtmtaagoa....',
 '..agaagyggggaaygggggaaaap...',
 '...agygoyyyyaagyoghggooga...',
 '..aooagaoggaagaookgggooyo...',
 '.aogyygooaaaogygggoaaaggoa..',
 '.oyygoooggygggoaayggyyaoona.',
 '.ygoaaogyyggaaagyyyyogggga..',
 'oggaooogygoaaogygggaogyygoa.',
 'oyyoaapnnpaaoggoopaagygggoga',
 'oyggoooaoaaaygooooaaggoooggo',
 'oygggooyyyyggggggooaaoooggoa',
 'agooooogggooooaaaappnngogaap',
 '.nagooggaaaaaappnnnaaggogaan',
 '..ppaooggapnnkaaaaaaogoaan..',
 '..poaapnnaaoogyyggoaggggan..',
 '..aoggggggggaoygggaogygooan.',
 '..ogygggooogaoggggoaggggoan.',
 '..ogggggoaagaooggooagoogoan.',
 '..aogggooaagpoooaaannoaoan..',
 '...aaooaapnnnnnnnkkkknnnn...',
 '....nnnnn...................')
const salute=map(
 '....gyg..............',
 '...agyo....og........',
 '...gygo...aygo.......',
 '...gyoa...oygo.......',
 '...ggoa...oygo.......',
 '...ggoa...oggo.......',
 '...aooa...ogoa.......',
 '...gooan..apga..go...',
 '...gygoa.aggga.oygo..',
 '...gygoa.ogggp.oygo..',
 '...oggoa.agggp.oggo..',
 '...oggoa.aooan.oggo..',
 '...aaooa.naaan.aooa..',
 '...goooagyygooaggga..',
 '...ygyyogggoaooygoa..',
 '...ogggogggoaogggoa..',
 '...ogooogggaoogggan..',
 '...aaoooaoaoaaaoan...',
 '...ogggoooooooggoa...',
 '..oyyygoooogyyyyga...',
 '.oygoaooggooggggoa...',
 '.gygooggooggooonn....',
 'ogaaoggoogoaaaaa.....',
 'ggoggggaaaaaaapn.....',
 'aggoaaaoogggaap......',
 '.aooggyygggoapn......',
 '..pooggggaaan........',
 '....npnaapn..........')
const wingBlade=map(
 '............................ggy',
 '.........................ggyyyo',
 '......................ggywwyyoa',
 '.................ogggyywwyygga.',
 '.............oggyyyyyyyyygggo..',
 '..........ogyyyyyyyyyyyggggo...',
 '.......oggyyyyyyggggoogggoa....',
 '.....ogyygggggggooooogggoa.....',
 '...aggggggggoaoooggggoaa.......',
 '..ogygggoooogggggggoaa.........',
 '.ogyggoogyggggggoaap...........',
 '.oggoagggggoaaaap..............',
 'oagoogggoaapn..................',
 '.aooaaappn.....................',
 '..pnnn.........................')
const mantling=map(
 '.......o....',
 '......oga...',
 '....ogyga...',
 '..oogyooo...',
 '.ogyooaLa...',
 '.gaoLRRgo...',
 '.oaRRrRgo...',
 '.goRRrRog...',
 '.goRrRog....',
 'oRRrRRoao...',
 'ogRrRRgo....',
 'ogRrRRgo....',
 '.goRRRgo....',
 '.ogRRRog....',
 '..goRRRgo...',
 '..agoRRgo...',
 '..pgoRRgo...',
 '..ngRRRg....',
 '...oRRoa....',
 '..ogRgo.....',
 '..goRo......',
 '.oRra.......',
 'agRa........',
 'oRa.........',
 'ra..........')
const sunRay=map(
 '....y....',
 '....g....',
 '....g....',
 '...oyo...',
 '...gyg...',
 '...gwo...',
 '..ogwgo..',
 '.oggyygo.',
 '..oygyo..',
 '...ogo...',
 '....g....')
const blaze=map(
 '........rP.........',
 '........PX.........',
 '.....RPXwwXPR......',
 '....PXwwwwwXPr.....',
 '...RXwwXPPXwwXR....',
 '..PXwwPRrrrPXwXP...',
 '..XwwPrnkkkrPwwXr..',
 '.PwwXrkkkkkkrXwwP..',
 'PXwwPknkkkkknPwwXP.',
 'XwwXrkknkkknkrXwwX.',
 'PwwXrkknkkknkrXwwP.',
 '.XwwPkknkkknkPwwX..',
 '.PXwXrkkkkkkrXwXP..',
 '..PwwPrnkkkrPwwP...',
 '...PXwXPrPPXwXP....',
 '....PXwwwwwXXP.....',
 '.....rPXXXXPr......',
 '........PP.........')

function wing(k,x,y,d,rise,rust,spread,tuck,narrow){
  const q=joint(k,x,y,d)
  if(narrow){
    q.put(quill,1,-1,rust)
    q.put(quill,-3,-7)
    q.put(cover,-1,-13)
  }else if(tuck){
    q.fill('p',[[2,2],[17,-8],[25,-4],[20,18],[15,9],[13,14],[5,6]])
    q.put(primary,17,6,true)
    q.put(primary,14,-4)
    q.put(quill,12,6,true)
    q.put(quill,9,-1)
    q.put(quill,4,-5,true)
    q.put(cover,6,-7)
    q.put(jointPlate,0,-17)
  }else if(spread){
    // The whole wing rolls over. The old underside becomes the high lip.
    q.fill('a',[[0,2],[23,-21],[51,-26],[33,-7],[17,4],[14,9]])
    q.put(wingBlade,17,-5,true)
    q.put(wingBlade,26,-11,true)
    q.put(wingBlade,31,-18,true)
    q.put(wingBlade,34,-25)
    q.put(wingBlade,32,-32)
    q.put(wingBlade,26,-37)
    q.put(wingBlade,19,-41)
    q.put(wingBlade,13,-40)
    q.put(wingBlade,7,-33)
    q.put(cover,14,-8,rust)
    q.put(cover,9,-6,true)
    q.put(jointPlate,12,-28)
    q.put(jointPlate,0,-18)
  }else{
    q.fill('p',[[2,0],[20,-11-rise],[31,-17-rise],[46,-3-rise],[52,20-rise],[50,35-rise],
      [40,13-rise],[38,22-rise],[25,7-rise],[23,13-rise],[6,7]])
    q.fill('a',[[2,1],[22,-15-rise],[29,-18-rise],[46,-3-rise],[51,21-rise],
      [45,10-rise],[41,14-rise],[36,8-rise],[35,15-rise],[30,8-rise],[26,9-rise],[23,7-rise],[18,10]])
    q.put(primary,42,14-rise,rust)
    q.put(primary,38,4-rise)
    q.put(primary,34,-4-rise)
    q.put(primary,29,-10-rise)
    q.put(primary,25,-17-rise)
    q.put(quill,32,-9-rise,true)
    q.put(quill,26,-10-rise,true)
    q.put(quill,21,-9-rise,rust)
    q.put(quill,15,-10-rise,true)
    q.put(quill,10,-13-rise,true)
    q.put(quill,6,-12-rise,rust)
    q.put(cover,4,-8-rise)
    q.put(cover,12,-12-rise)
    q.put(cover,19,-16-rise)
    q.put(jointPlate,1,-21-rise)
  }
  q.put(pivot,-3,-6)
  q.put(bead,0,5)
  q.put(tear,1,10)
}

function veil(k,x,y,d,u,v,sway,loose){
  const q=joint(k,x,y,d)
  const a=d*(u-x),b=v-y
  const path=loose?[[1,0],[4,10],[11,13],[17,12+sway],[22,15+sway],[24,21+sway]]:
    [[1,0],[4,10],[11,14],[18,13+sway],[23,17+sway],[a,b]]
  q.limb(path,[3,5,4,6,4,loose?1:6],'r','k')
  q.limb(path.map(([x,y])=>[x,y-2]),[2,3,3,5,3,loose?1:6],'R','a')
  q.stroke('L',path.slice(1,4).map(([x,y])=>[x,y-3]))
  q.stroke('g',[[9,15],[12,15],[15,14+sway]])
  q.put(mantling,-7,3,d>0)
}

function hand(k,x,y,d,sway,pose,hot,trail,near){
  const q=joint(k,x,y,d)
  if(pose==='fist'){
    if(trail>=26){
      q.limb([[-1,-9],[-6,-18],[-4,-trail+7],[-7,-trail]],[7,4,4,1],'R','r')
      q.limb([[5,-10],[10,-15],[8,-trail+10],[11,-trail+4]],[10,6,3,1],'L','a')
      q.stroke('X',[[15,-1],[16,-12],[15,-24]])
      q.stroke('P',[[-17,-8],[-18,-19],[-16,-Math.min(32,trail)]])
    }else if(near){
      q.put(mantling,2,-6)
    }else{
      q.limb([[3,-8],[16,-11],[19,-4],[17,10],[22+sway,18],[20+sway,26]],
        [8,6,6,5,3,1],'R','r')
      q.stroke('L',[[16,-12],[20,-5],[19,6],[20+sway,12]])
      q.put(mantling,9,-8)
    }
    q.put(fist,-13,-14)
    if(hot)flare(k,x,y+5)
    return [x,y+5]
  }
  if(pose==='raised'||pose==='prayer'){
    if(!near){
      q.limb([[3,-1],[10,9],[17,11],[22+sway,16],[20+sway,23],[19+sway,30]],
        [6,6,4,5,3,1],'R','r')
      q.stroke('L',[[5,0],[12,7],[18,9],[23+sway,15]])
    }
    q.put(cuff,-11,-5)
    q.put(mantling,-4,5)
    q.put(pose==='raised'?blessing:salute,-13,-28)
    q.put(pivot,-5,-2)
    if(hot)flare(k,x,y-17)
    return q.at(-4,-15)
  }
  if(near){
    q.put(cuff,-10,-10)
    q.put(cuffTie,-11,-4)
    q.put(cupped,-16,-1)
    q.put(mantling,2,0)
    if(hot)flare(k,...q.at(-9,4))
    return q.at(-8,7)
  }
  q.limb([[2,0],[10,10],[15,14],[22+sway,10],[27+sway,11],[30+sway,17],[34+sway,21]],
    [6,9,7,4,7,3,1],'R','r')
  q.limb([[19+sway,11],[23+sway,16],[22+sway,21],[19+sway,23]],
    [6,4,2,1],'r','k')
  q.stroke('L',[[9,6],[14,10],[16,10],[21+sway,8],[27+sway,8],[30+sway,12]])
  q.stroke('o',[[11,12],[16,15],[22+sway,12],[26+sway,13]])
  q.put(cuff,-10,-10)
  q.put(cuffTie,-11,-4)
  q.put(palm,-34,-5)
  q.put(pivot,-7,5)
  q.stroke('a',[[-2,14],[-1,18],[-3+sway,22]])
  q.put(bead,-5+sway,19)
  if(hot)flare(k,...q.at(-17,4))
  return q.at(-18,10)
}

function shrine(k,x,y,design,haunt,split,top,cause,sway){
  for(const d of [-1,1]){
    const q=joint(k,x+d*split,y,d)
    q.put(dome,0,-41)
    q.put(aisle,18,-23)
    q.put(arch,6,-27)
    q.put(finial,13,-38)
    q.put(mullion,20,-12)
    if(cause==='flood'){
      q.put(hangingGlass,20,-2)
      q.put(bead,21+sway,19)
      if(d<0)q.put(tear,25,-8)
    }else if(cause==='exodus'){
      q.put(mantling,19,-7)
      q.put(tear,21+sway,9)
    }else q.put(tear,20,-2)
    q.put(mullion,11,-16)
    q.put(bead,13,-6)
    if(design===1)q.put(finial,22,-32)
    if(design===2&&y-44>=top)q.put(sunRay,15,-44)
    if(haunt){
      q.put(witness,7,-24)
      q.put(witness,19,-21)
      q.put(witness,26,-14)
    }
  }
  k.put(arch,x-4,y-28)
  if(y-51>=top)k.put(finial,x-4,y-51)
  k.put(haunt?witness:pivot,x-(haunt?4:5),y-(haunt?22:19))
}

function lens(k,x,y,u,v,shut,haunt,light){
  for(const d of [-1,1]){
    const q=joint(k,x,y,d)
    q.limb([[7,0],[16,0],[24,0]],[7,3,1],'g','a')
    q.limb([[5,-2],[14,-8],[18,-14]],[6,2,1],'g','a')
    q.limb([[3,3],[12,11],[15,17]],[5,2,1],'o','a')
    q.limb([[5,1],[15,5],[19,6]],[4,2,1],'o','a')
    q.stroke('y',[[9,0],[15,0],[20,0]])
    if(haunt){
      q.limb([[5,3],[17,10],[23,8],[28,13]],[7,4,2,1],'R','r')
      q.put(witness,13,6)
    }
  }
  k.put(nave,x-13,y-11)
  if(shut)k.put(closed,x-12,y-3)
  else{
    k.put(iris,x-12,y-10)
    if(haunt||light)k.put(blaze,x-9,y-9)
    k.put(slit,x-2+u,y-7+v)
    k.dot('w',x+u-1,y-4+v)
    if(light)flare(k,x+u,y+v)
  }
}

// Wrist positions on each anticipation cel, relative to the feet. The
// one-handed blow and the crosswise double blow start on opposite sides
// of the shoulder. A prayer closes edge-on, a quake opens palm-up.
const wrists={
  fist:[[70,-48,'raised'],[77,-64,'raised'],[77,-95,'fist'],[75,-101,'fist'],[75,-101,'fist']],
  crushLine:[[65,-41,'raised'],[72,-42,'raised'],[73,-56,'fist'],[73,-58,'fist'],[73,-58,'fist']],
  shards:[[35,-26,'prayer'],[21,-22,'prayer'],[13,-22,'prayer'],[13,-22,'prayer'],[17,-22,'prayer']],
  tremor:[[55,-27],[46,-22],[36,-20],[36,-21],[40,-19]]
}

function mark(m,i){
  const zone=m.move.zones?.[i]
  if(!zone)return [i===1?-51:51,0]
  return [Math.round(zone.x)-Math.round(m.x),Math.round(zone.y)-Math.round(m.y)]
}

// The roof parts and a much smaller pair of wings carry away the light.
// Columns fall first, pendants swing loose and the primaries come last.
function unhouse(k,age,sway,room,top){
  const y=Math.max(top+19,[-32,-33,-36,-42,-48,-53,-55][age])
  const hands=[]
  for(const d of [-1,1]){
    const q=joint(k,0,0,d)
    const space=room[d>0?1:0]
    if(age<3){
      if(space>55){
        q.put(arch,18+age*5,-55+age*9)
        q.put(mantling,28+age*3,-34+age*3)
      }
      if(space>66){
        q.put(cuff,40-age*3,-23+age*2)
        q.put(bead,38-age*2,-8)
      }
      if(!age&&space>54)q.put(cupped,31,-13)
    }
    if(age<4&&space>88){
      q.put(wingBlade,46+age*2,-59-age*2)
      q.put(cover,58+age*3,-45-age*3)
      if(age<2)q.put(quill,44+age*2,-39)
    }
    if(age<5){
      q.put(tear,Math.min(space-8,20+age*5),-20-age*6)
      if(space>43)q.put(finial,36,-60+age*3)
    }
    const y0=y+d*sway
    if(space>44)q.put(wingBlade,6,y0-16)
    q.put(cover,1,y0-10)
    q.put(cover,7,y0-9)
    hands.push([d*12,y0-4])
  }
  k.put(ember,-6,y-6)
  return {p:k.p,focus:[0,y],left:hands[0],right:hands[1]}
}
const book=cels()
export function saint(m,z,tick){
  const {beat,view,side,state,fall}=z
  const design=(m.seed>>>6)%3,freed=!!m.redeemed
  const prep=windup(m)
  const hold=recovery(m,8,13)
  const id=prep||hold?m.move.id:''
  const link=id==='fist'?sealBeat(m):0
  const impact=hold===1||hold===2
  const breakage=state==='stunned'?m.time<5?1:m.time<11?2:3:0
  const change=transformation(m)
  const haunt=m.phase===2&&(!change||change>=4)
  const loose=fall?Math.min(4,1+Math.floor(m.dead/4)):freed?Math.min(13,4+Math.floor((m.release??33)/4)):0
  const screenX=m.x??240
  const handSide=screenX<101?1:screenX>379?-1:m.move?.side??((m.plan&1)?1:-1)
  // The hammers land together. The one that rises first also starts
  // the second sweep. Zone order reverses when the attack faces north.
  const row=id==='crushLine'?m.move.zones:null
  const first=row?.[3]?((row[1].x<=row[3].x)===(m.move.side===1)?-1:1):0
  const room=[screenX,480-screenX].map(w=>w<45?30:w<66?44:w<89?65:w<105?88:w<121?104:121)
  const descend=prep===5?4-(m.move.tell-m.time):0
  const drop=impact||descend
  const markA=drop&&id==='fist'?mark(m,0):drop&&id==='crushLine'?mark(m,1):[]
  const markB=drop&&id==='crushLine'?mark(m,3):[]
  const top=Math.max(-116,3-Math.round(m.y??135))
  const shut=z.blink||breakage||fall||freed||change&&change<4
  const gait=m.walk?z.gait:-1
  return book([view,side,beat,gait,prep,descend,hold,id,link,first,breakage,change,haunt,loose,freed,handSide,design,m.cause,top,shut,...room,...markA,...markB],()=>{
    const drive=prep>=4
    const big=!!markA.length
    const base=m.cause==='flood'?verdigris:m.cause==='exodus'?vigil:brass
    const k=painter(big?412:250,big?387:176,1,freed?absolved:haunt?cursed:base,big?230:154)
    const sway=[0,1,3,3,2,0,-2,-2][beat]
    if(loose>=7)return unhouse(k,loose-7,sway,room,top)
    const moving=gait<0?0:[0,-2,-3,-2,0,2,3,2][gait]
    const hover=[0,-1,-2,-2,0,2,3,2][beat]
    const low=side*[0,3,5,2,0][view]
    const x=Math.max(38-room[0],Math.min(room[1]-38,side*[0,2,4,2,0][view]))
    const sink=loose?[0,-4,2,9,16,21,23][loose]:
      change?[0,7,13,15,-8,-6,-3,-1][change]:breakage?[0,5,17,19][breakage]:
      prep?(id==='tremor'?-6:id==='shards'?2:-3):hold?[0,10,12,15,11,5][hold]:hover+moving
    const y=Math.max(-59+sink,top+42)
    const spread=freed&&loose>=6||change>=4&&change<=6||
      id==='tremor'&&prep>=2||id==='shards'&&impact||id==='crushLine'&&prep>=2
    const fracture=loose?[0,2,4,6,8,12,16][loose]:change?[0,1,2,3,6,5,4,3][change]:haunt?2:0
    const split=Math.min(fracture,room[0]+x-36,room[1]-x-36)
    const arms=[]
    for(const d of [-1,1]){
      const lead=id!=='fist'||d===handSide
      const space=room[d>0?1:0]
      const u=d*54+x,v=Math.min(-23,y+24+d*(low-3)+sway-moving)
      let a=u,b=v,shape
      if(prep&&lead&&!big){
        const w=wrists[id][prep-1]
        a=w[0]*d
        const lift=first===d?[0,11,8,5,3][prep]:0
        b=Math.max(w[1]-lift,top+(w[2]==='raised'?29:15))
        shape=w[2]
      }else if(lead&&big){
        // The striking hand leaves the shrine. It hits the same projected
        // point as the combat disc, including shots behind the tower.
        const target=id==='fist'?markA:
          (markA[0]<=markB[0])===(d<0)?markA:markB
        if(descend){
          // Three individually timed passing poses. The hand travels
          // across the top of the arc before it falls to meet the mark.
          const start=wrists[id][3]
          const run=[0,.27,.66,.92][descend],fall=[0,.05,.22,.57][descend]
          const high=Math.max(start[1]-(first===d?3:0),top+15)
          a=Math.round(d*Math.min(start[0],space-17)*(1-run)+target[0]*run)
          b=Math.round(high*(1-fall)+(target[1]-12)*fall)
        }else{
          a=target[0];b=target[1]-(hold===1?12:14)
        }
        shape='fist'
      }else if(impact){
        a=d*(id==='shards'?68:58)
        b=id==='tremor'?-19:-23
      }else if(change){
        a=d*[0,48,40,32,68,71,65,60][change]
        b=[0,-24,-21,-20,-47,-55,-49,-39][change]
        if(change>=4)shape='raised'
      }else if(hold||loose||breakage){
        a=d*(loose?57+split:breakage?63:hold===5?52:58)
        b=loose?-20:breakage?-18:hold===5?-27:-21
      }
      const near=!(big&&lead)&&space-d*a<39
      if(near)a=d*Math.min(d*a,space-17)
      if(shape==='raised')b=Math.max(b,top+29)
      const rise=prep&&lead?5:breakage||impact||loose?-5:sway
      const narrow=space<65,tuck=space<88||prep&&lead&&id==='fist'
      const width=narrow?16:tuck?33:spread?66:58
      const jointX=d*Math.min(space-width,d*x+28+Math.min(split,9))
      const jointY=Math.max(top+(spread?42:26),Math.min(-44,y-13+d*2+(prep&&lead&&id==='fist'?9:0)))
      wing(k,jointX,jointY,d,rise,d>0,spread,tuck,narrow)
      if(!narrow)veil(k,x+d*22,y+4,d,a,b,sway,!!shape||!!loose)
      arms.push([a,b,d,shape,lead,near])
    }
    const focus=[x-sway,breakage||impact?-10:hold?-12:loose?-16:prep&&id==='tremor'?-12:-16+sway]
    for(const d of [-1,1]){
      const q=joint(k,x,y,d)
      q.stroke('a',[[21,-8],[20,12],[16,22],[7,30],[-sway*d,33]],2)
      q.stroke('g',[[21,-9],[20,11],[16,21],[7,29],[-sway*d,32]])
      q.put(bead,14,19)
      q.put(bead,5,27)
    }
    k.stroke('g',[[x,y+8],[x,y+17],[focus[0],focus[1]-5]])
    k.put(tear,x-3,y+10)
    shrine(k,x,y,design,haunt,split,top,m.cause,sway)
    const lensY=y+(breakage?13:hold&&hold!==5?10:change&&change<4?5:0)
    lens(k,x,lensY,low,[2,1,0,-1,-2][view],shut,haunt,drive)
    k.put(ember,focus[0]-6,focus[1]-6)
    if(drive||breakage||impact)flare(k,...focus)
    const [left,right]=arms.map(([a,b,d,shape,lead,near])=>
      hand(k,a,b,d,sway,shape,drive&&lead,big&&lead&&(hold===1||descend>1)?Math.min(52,b-top):0,near))
    const source=id==='fist'?(handSide<0?left:right):focus
    seal(k,source,link)
    return {p:k.p,focus,left,right,source}
  })
}

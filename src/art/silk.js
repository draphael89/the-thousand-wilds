// Mother of Moths. Four hinged windows, four trailing silks, one small
// white mask. The two biggest eyes watch the keeper before the mask turns.
import {baseInk,map,painter} from './ink.js'
import {cels,joint,windup,recovery,transformation,flare,sealInk,sealBeat,seal} from './god-anatomy.js'

const tide={
  ...baseInk,...sealInk,k:0x120e2e,n:0x24194d,p:0x412c76,v:0x754ca4,l:0xbe8fd9,
  j:0x202361,t:0x293c8b,m:0x3062bb,d:0x2599c5,
  f:0x35dbcb,h:0x92ffea,u:0xd8ffff,
  s:0x776cae,b:0xb6b3e3,c:0xece5ff,w:0xfffceb,
  a:0xbb4f35,o:0xff9228,g:0xffcd54,y:0xffef9c,
  r:0x6e194f,R:0xc93468,P:0xff3c76,X:0xffb6bd
}
const dusk={...tide,j:0x351a63,t:0x473282,m:0x6f43bf,d:0x9e53d7,
  f:0xe664db,h:0xffadc8,u:0xffe9da,a:0xa01a4c,o:0xf63a4e,g:0xff9135,y:0xffd36f}
const seafoam={...tide,j:0x194d65,t:0x156a7c,m:0x1b98b1,d:0x1eceba,
  f:0x78ffcf,h:0xcdffdf,g:0xb7fff4,y:0xe5fff4,o:0x2cdac6,a:0x157fa8}
const brine={...tide,t:0x1f4871,m:0x11669a,d:0x1596a1,f:0x33d49e,h:0x8bffbd}
const dawn={...tide,j:0x2c1d61,t:0x483288,m:0x5250c3,d:0x597eea,f:0x68c9ff,h:0xaeffff}

// The white face escapes from a much darker hood. The cheek plate and
// the gold combs face outward, above the first window.
const mask=map(
 '.....y.....y.....',
 '....gyg...gyg....',
 '....wyyg.gyyw....',
 '..ccwwygggywwcc..',
 '...bwcwcycwcwb...',
 '...cbcwwwcwbcc...',
 '..cnkccwwwccknc..',
 '...pkkncwcnkkp...',
 '...cnokbwckonb...',
 '....ckkbwbkkc....',
 '.....bncwcnb.....',
 '......bcwcb......',
 '......scwcs......',
 '.......bwb.......',
 '........c........',
 '........s........')
const profile=map(
 '........y...y....',
 '......ggy..yg....',
 '...bcwcygggy.....',
 '..scwwccgygwcc...',
 '.bwwwccccwwwwcc..',
 '.cwwbbbccwwwwbb..',
 'bvccbnknbcwwccb..',
 '.slcbkkkkbcwcbn..',
 '.vbbbcnykkbwcnp..',
 '...ssbbknknbcc...',
 '....svbsnnkbwwb..',
 '......pbscbwwwb..',
 '.......pnbbcwc...',
 '..........sbwb...',
 '...........ss....')
const comb=map(
 '.....................ggo..',
 '...................gggo...',
 '..................gya.....',
 '................gyg..gyg..',
 '..............oyygooyyo...',
 '.............gyyogyya.....',
 '...........gyygoyyg...ogy.',
 '..........gyyoyyggoooogy..',
 '.........gygoggoogygggo...',
 '........gygayggyggoa......',
 '.......gygoogoaoa...ggo...',
 '......gygoggggggggggga....',
 '.....gygogggoaaaaa........',
 '....oggooooo....aggg......',
 '....ygoayggggggggga.......',
 '...gyooggaaaaa............',
 '...yoaoa...oogo...........',
 '..goaggoggggga............',
 '..yoaoggoaa...............',
 '.goaoga...................',
 '.oaaooo...................',
 'ogaooo....................',
 'oaa.......................')
const bentComb=map(
 '...............go...',
 '............oggg....',
 '..........gyyga...og',
 '........gygoaogygg..',
 '......oygaogggyoo...',
 '.....gygggggoo...o..',
 '....gygoaaooogggo...',
 '...ogoaoogggooa.....',
 '..ogygooa...........',
 '.ogoaa..............',
 'oga.................')
const crescent=map(
 '.....................ggo...',
 '.......................ygo.',
 '.......................gya.',
 '.......................ogyo',
 '.......................oyyg',
 '..................y....oyyg',
 '..................go..ogygo',
 '..................ygogyyyo.',
 '...........g....oggyyyggo..',
 '...........ygagyyyyyoggo...',
 '...........nyyyggggggoa....',
 '..........ogygggyyaa.......',
 '........oyyggooaa..........',
 '......oyyggoa..............',
 '.....oyggoa................',
 '....oygoa..................',
 '...gygo....................',
 '..gyga.....................',
 '.oyga......................',
 'oga........................',
 'ga.........................')
const ruff=map(
 '..................cb...',
 '...............bccb....',
 '.............bwcbs...b.',
 '...........cccbsv..bb..',
 '.......bbccbbvssscbs...',
 '......wwcbbbsbbccbs....',
 '....bcwwccccccccbss....',
 '...bcwwbcccbbsbbsb.....',
 '..bcwwbcbbspscccbbbc...',
 '.bcwwbccsvbsbbcbccccc..',
 'bcwwbccbvbcsccbbsssbbb.',
 'cwcbcwcsbsbscbsbb..sss.',
 'cwbccwbbpbcbcbssbbbs...',
 'wbcwwbcbscbcsbvssbbcb..',
 'wbcwccbsbbcbss..svssbc.',
 'bcwcbcbsbcbsbb...v...sb',
 'ccwbbbcscbssscb.......s',
 'bcbcscbscbs..sb........',
 'ccbscbsbvbs...sb.......',
 'cbsccbvv.vb....s.......',
 'bscbsvs..vs............',
 'bcbssvv...v............',
 'cbsv..v................',
 'bbs....................',
 'bs.....................')
const abdomen=map(
 '.....vcc...ccv.....',
 '....sbccwbwccbs....',
 '...sbcwwcccwwcbs...',
 '..sbccbscwcsbccbs..',
 '..sccbsbbcbbsbccs..',
 '.sbcbsvscwcsvsbcbs.',
 '.bcbsnsbcccbsvsbcb.',
 '.scsvnccwwwccnvsbs.',
 '.bbvnbcwwwwwcbnvbb.',
 'sbsvbcbscwcbbcbvssb',
 'sspvcbsbccccsbcvpss',
 'bspvbsbbbwbbbvbvpsb',
 'bvpvbsbscwcbsbbvpvb',
 'svnpbsbcwcwcbvpvnvs',
 'spnvcscbbbcbsvbvnps',
 '.svsbcsbsbbsbcsbvs.',
 '.bvpbbvsbcbsbbbpvb.',
 '.snpbssbcccbsbbpns.',
 '..vpsbbcbcbcbbspp..',
 '..vpvbssbcbssbvpp..',
 '..npsbsbbcbbsbspn..',
 '...vpbvbcccbvbpv...',
 '...npsbbbcbbbspn...',
 '...svpvbbcbvpvps...',
 '....spvbbcbvvps....',
 '....vvsbsbsssvp....',
 '....pnvbcbcbvpn....',
 '.....vpsbcbspv.....',
 '.....pvvbcbvvn.....',
 '.....nvpsbspvn.....',
 '......nvsbsvp......',
 '.......pvbvp.......',
 '.......npvpn.......',
 '........pvp........',
 '........npn........',
 '.........p.........',
 '.........n.........')
const heart=map(
 '.......g.......',
 '......ogo......',
 '.....ogygo.....',
 '....ogywygo....',
 '...poywwygoa...',
 '..naoywwwyonk..',
 '..aoywwwwwyoa..',
 '.pogwwwwwwwgon.',
 'nooywwwwwwwyoon',
 '.pogywwwwwygop.',
 '..aogywwwygoa..',
 '..paogywygoan..',
 '...naogygoan...',
 '....naogoan....',
 '.....paogn.....',
 '......ngn......',
 '.......o.......')
const quietHeart=map(
 '......h......',
 '.....huh.....',
 '....huuuh....',
 '...fhuwuuh...',
 '..fhuwuuuuf..',
 '.fhuwuuhfhuf.',
 'fhuwuuhmfhhuf',
 '.fhuuhmdfhuf.',
 '..fhuhdfhuf..',
 '...fhuhuuf...',
 '....fhhuf....',
 '.....fhf.....',
 '......f......')
const eye=map(
 '.....................oy',
 '..............oooggggg.',
 '..........aogyyyyyyygo.',
 '........ogygaaaaaaoyo..',
 '......oyyaaooggggoago..',
 '....ogygaoggyyyyygoa...',
 '...oygaogyyyyyyyyyga...',
 '..ogyagywwyyywwyygo....',
 '..ygaogywwwwwwyygoa....',
 '.ogoagyyywwwwyygoo.....',
 '.ogaaogyyyyyyyggo......',
 '.gooaaooggggggoa.......',
 'ogaagooooooaaa.........',
 'ygoaagggggga...........',
 'oaaggggoa..............',
 'oga....................',
 'o......................')
const seed=map(
 '..n...',
 '.kkn..',
 '.kkn..',
 'nkkkn.',
 '.kkkn.',
 '.kkkn.',
 '..nkn.',
 '..nkn.',
 '...n..')
const tear=map(
 '..........g.',
 '.......ogyo.',
 '.....ogyyo..',
 '....gyaoao..',
 '...gyogygo..',
 '..gyoywygo..',
 '.oyogywyo...',
 '.ogaoyyoa...',
 '.goagoaa....',
 'oggaoa......',
 'oga.........',
 'a...........')
const tail=map(
 '..nsk..................',
 '.pjmv..................',
 '..jdfj.................',
 '..ndhmt................',
 '...tdhfm...............',
 '....mdhfdt.............',
 '....pmdhhft............',
 '.....ttdhhfm...........',
 '......tmdfffdj.........',
 '.......tmdfffdm........',
 '.......ntmfffffft......',
 '........ntdffdfhfdj....',
 '.........jtddttdffd....',
 '..........jdmtttdffd...',
 '..........ndmttttmfft..',
 '...........ddmttttdhd..',
 '...........mdmttttmfhj.',
 '...........tffmtttmfhm.',
 '...........tffddttdfhf.',
 '...........jdfhfdddffh.',
 '............tfhhfffffh.',
 '............nmdhhhhhff.',
 '.............jmdfffffm.',
 '..............jjmfffdt.',
 '...............ntdffmk.',
 '................jmfdt..',
 '.................tdmt..',
 '................jmdt...',
 '................mdj....',
 '...............mdt.....',
 '..............jdt......',
 '..............dt.......',
 '.............mt........',
 '............mt.........',
 '............t..........')
const fleck=map(
 '..ff...',
 '.fhhf..',
 'fhuhfd.',
 '.fhfd..',
 '..dd...')
const shard=map(
 '......fffm.',
 '....ffhhhf.',
 '..dfhhuuf..',
 '.mfhuuhf...',
 'dfhhffd....',
 'fdd........')
const pearl=map('.u.','uhu','.u.')
const tiny=map(
 'h...........f',
 '.uuh.....huf.',
 '..huh...huh..',
 '..fhuu.uuuf..',
 '...ufhwhhf...',
 '....hhwhh....',
 '...fhfufhf...',
 '...hh.f.hh...',
 '...h..f..h...',
 '...f.....f...')

// Each dark pane has its own hinge and cut edge. The long, smooth
// leading vein splits into a chain of broken lobes along the fringe.
function glass(q,seams){
  for(const [g,...path] of seams)q.fill(g,path)
}
function fan(q,design){
  glass(q,[
    ['k',[0,-4],[9,-6],[22,-14],[31,-22],[44,-29],[54,-33],[66,-35],[73,-35],[79,-33],[82,-30],
      [79,-29],[76,-25],[75,-19],[73,-19],[72,-13],[69,-12],[66,-6],[64,-5],[59,2],
      [55,1],[50,6],[44,6],[39,10],[31,8],[25,10],[10,4],[0,5]],
    ['p',[0,-3],[11,-7],[23,-15],[33,-23],[45,-30],[59,-34],[72,-34],[80,-31],[76,-29],
      [74,-23],[70,-23],[70,-17],[67,-12],[64,-8],[57,0],[46,4],[36,8],[20,6],[0,3]],
    ['j',[3,-2],[13,-7],[24,-15],[35,-23],[47,-29],[58,-32],[70,-33],[77,-31],[70,-27],
      [69,-20],[64,-17],[63,-11],[56,-3],[50,2],[36,2],[26,6],[17,4]],
    ['m',[6,-1],[20,-8],[43,-12],[58,-9],[66,-7],[60,-1],[54,-1],[48,4],[44,3],[39,8],[32,6],[28,8],[18,4]],
    ['d',[9,0],[25,-5],[46,-10],[57,-9],[63,-6],[58,-1],[54,-1],[46,3],[42,2],[38,6],[33,5],[29,7],[19,3]],
    ['f',[17,0],[30,-5],[49,-8],[56,-7],[60,-5],[56,-2],[52,-3],[47,0],[43,0],[37,4],[35,3],[29,5],[23,2]],
    ['h',[26,1],[39,-4],[52,-6],[47,-4],[34,2],[32,2]],
    ['t',[32,-20],[45,-27],[57,-30],[60,-29],[49,-24],[36,-19]],
    ['t',[12,-5],[24,-13],[32,-18],[23,-10],[22,-6]],
    ['m',[44,-20],[54,-24],[65,-25],[70,-22],[67,-19],[63,-19],[56,-16],[50,-16]],
    ['d',[49,-19],[58,-23],[64,-23],[66,-21],[62,-20],[54,-17]],
    ['t',[52,-15],[59,-17],[66,-16],[65,-12],[60,-10],[55,-11]],
    ['t',[55,-27],[62,-30],[70,-31],[75,-30],[72,-28],[63,-29]],
  ])
  // The forewing windows are glazed into a branching set of gold ribs.
  q.stroke('l',[[0,-4],[10,-7],[21,-14],[33,-24],[43,-29],[54,-33],[66,-35],[75,-34],[79,-32]])
  q.stroke('b',[[41,-28],[51,-32],[60,-34]])
  q.stroke('n',[[3,1],[17,-3],[33,-8],[51,-11],[65,-9],[68,-10]],2)
  q.stroke('g',[[1,0],[15,-4],[24,-7],[32,-9],[51,-12],[61,-11],[65,-9]])
  q.stroke('g',[[8,-2],[24,-12],[29,-18],[36,-22],[46,-25],[52,-29],[54,-33]])
  q.stroke('o',[[45,-23],[54,-26],[64,-27],[72,-24],[75,-20]])
  q.stroke('g',[[54,-26],[62,-29],[68,-33]])
  q.stroke('g',[[46,-13],[59,-17],[67,-17],[71,-14]])
  q.stroke('t',[[18,-3],[22,1],[23,5]])
  q.stroke('m',[[26,-5],[30,-3],[31,1],[29,6]])
  q.stroke('t',[[35,-7],[39,-4],[40,0],[37,7]])
  q.stroke('m',[[46,-9],[49,-6],[48,-1],[44,4]])
  q.stroke('t',[[54,-10],[56,-6],[53,0]])
  q.stroke('m',[[26,-11],[27,-14],[28,-15],[32,-14]])
  q.stroke('g',[[16,-5],[21,-8],[24,-13],[24,-16]])
  q.stroke('d',[[64,-8],[59,0],[55,0]])
  q.stroke('h',[[52,1],[49,3],[43,3]])
  q.stroke('f',[[42,4],[38,7],[33,6]])
  q.put(fleck,design===1?61:58,-25)
  q.put(shard,12,-13,true)
  q.put(peak,65,-32)
  q.put(pearl,26,-18)
  if(design===2)q.put(pearl,47,-29)
  q.put(pearl,59,-16)
}
const peak=map(
 '....mddfmm...',
 '..mddfffdfm..',
 '.dfffdmmdffd.',
 'mffdm...dffm.',
 'mdm......md..')

// In the upward stroke the polished panes turn away and the little
// milk-coloured windows behind the leading edge become visible.
function high(q,design){
  glass(q,[
    ['k',[0,3],[3,-9],[10,-24],[15,-35],[24,-45],[38,-54],[49,-57],[57,-57],
      [53,-52],[51,-44],[48,-42],[48,-38],[52,-36],[48,-34],[47,-26],[43,-22],[43,-15],
      [38,-11],[35,-4],[29,-6],[28,-2],[19,-2],[12,4]],
    ['p',[0,1],[4,-10],[12,-25],[16,-35],[24,-44],[38,-53],[48,-56],[54,-56],
      [51,-51],[50,-45],[46,-42],[46,-38],[48,-36],[43,-25],[40,-21],[41,-16],
      [36,-12],[34,-7],[29,-8],[23,-5],[12,2]],
    ['j',[0,-1],[5,-13],[17,-34],[26,-45],[38,-52],[52,-55],[48,-52],[45,-43],
      [42,-39],[45,-36],[41,-27],[34,-23],[25,-10],[11,-1]],
    ['t',[2,-1],[11,-17],[25,-33],[43,-44],[46,-38],[43,-32],[37,-32],[36,-26],[19,-8]],
    ['m',[4,-1],[11,-8],[19,-10],[28,-20],[32,-27],[42,-32],[46,-31],[44,-23],
      [39,-20],[39,-15],[33,-12],[30,-8],[20,-5],[16,0]],
    ['d',[8,-2],[23,-17],[31,-24],[44,-30],[39,-23],[36,-21],[36,-16],[29,-13],
      [27,-10],[19,-7]],
    ['f',[12,-4],[26,-17],[32,-22],[41,-27],[35,-21],[32,-15],[27,-15],[23,-10]],
    ['h',[15,-5],[22,-13],[32,-19],[27,-15],[24,-12]],
    ['m',[20,-36],[30,-46],[35,-48],[43,-49],[38,-45],[32,-42],[25,-37]],
    ['d',[30,-44],[36,-48],[41,-48],[36,-45]],
  ])
  q.stroke('l',[[1,-6],[10,-25],[15,-34],[24,-45],[38,-54],[47,-56],[55,-57]])
  q.stroke('u',[[11,-26],[16,-35],[22,-42]])
  q.stroke('n',[[5,-3],[15,-13],[27,-20],[32,-29],[41,-32],[48,-36]],2)
  q.stroke('g',[[6,-4],[15,-14],[28,-21],[32,-29],[42,-33],[48,-36]])
  q.stroke('o',[[4,-3],[12,-17],[14,-26],[21,-34],[25,-40],[25,-45]])
  q.stroke('g',[[14,-26],[14,-30],[17,-36]])
  q.stroke('g',[[22,-34],[30,-35],[38,-42],[44,-44],[49,-51]])
  q.stroke('g',[[32,-38],[32,-44],[38,-53]])
  q.stroke('g',[[36,-30],[44,-39],[46,-43]])
  q.stroke('m',[[33,-26],[32,-19],[33,-15],[37,-14]])
  q.stroke('t',[[23,-16],[23,-11],[28,-7]])
  q.stroke('v',[[15,-10],[16,-6],[19,-3]])
  q.stroke('h',[[28,-9],[30,-11],[34,-11],[36,-13]])
  q.stroke('f',[[40,-24],[42,-21],[40,-18]])
  q.put(shard,37,-54)
  q.put(fleck,36,-39)
  q.put(pearl,14,-24)
  if(design)q.put(pearl,43,-48)
}

// A flight close to the north lip shows the foreshortened inside of
// the glass. Two separate cels keep the dive narrower than the fan.
function crest(q){
  glass(q,[
    ['k',[0,0],[5,-13],[18,-23],[30,-28],[46,-30],[39,-21],[40,-17],[35,-14],[34,-9],[29,-4],[22,-5],[17,-2],[4,2]],
    ['p',[0,0],[6,-12],[18,-22],[30,-27],[44,-29],[37,-21],[38,-17],[32,-12],[33,-8],[27,-6],[22,-7],[13,-3]],
    ['t',[2,-2],[16,-19],[29,-25],[38,-26],[33,-21],[35,-17],[25,-9],[16,-6]],
    ['d',[8,-4],[29,-17],[34,-15],[28,-10],[20,-9],[16,-4]],
    ['f',[9,-4],[20,-11],[30,-14],[24,-10],[18,-9]],
  ])
  q.stroke('l',[[0,-3],[7,-15],[19,-24],[33,-29],[44,-30]])
  q.stroke('g',[[0,0],[9,-8],[21,-13],[32,-20],[39,-27]])
  q.stroke('g',[[12,-10],[10,-16],[10,-18]])
  q.stroke('o',[[23,-14],[32,-16],[39,-18]])
  q.put(hood,27,-26)
}
function spear(q){
  glass(q,[
    ['k',[0,3],[0,-6],[2,-22],[8,-33],[9,-26],[12,-22],[12,-18],[16,-16],[14,-13],[15,-9],[10,-6],[9,-1]],
    ['t',[0,0],[1,-7],[3,-21],[7,-31],[8,-25],[10,-22],[10,-17],[14,-16],[11,-8]],
    ['d',[4,-4],[5,-19],[7,-24],[8,-17],[12,-14],[10,-10]],
  ])
  q.stroke('u',[[0,-3],[2,-21],[8,-32]])
  q.stroke('g',[[3,-5],[6,-19],[7,-25]])
  q.stroke('f',[[8,-4],[11,-10],[14,-13]])
}
function narrow(q){
  glass(q,[
    ['k',[0,2],[0,-17],[3,-38],[8,-53],[17,-65],[17,-50],[20,-49],[19,-43],[22,-38],
      [21,-32],[19,-30],[21,-26],[19,-18],[16,-17],[15,-9],[10,-6],[9,-1]],
    ['p',[0,2],[1,-22],[4,-38],[8,-52],[16,-63],[15,-50],[18,-49],[17,-43],[20,-38],
      [18,-32],[16,-32],[20,-26],[17,-20],[15,-19],[13,-10],[9,-7],[8,-3]],
    ['j',[0,0],[2,-25],[6,-42],[13,-55],[14,-49],[16,-47],[14,-41],[17,-35],
      [13,-26],[13,-17],[6,-7]],
    ['m',[3,-6],[7,-17],[13,-25],[14,-32],[18,-38],[17,-30],[15,-28],[17,-25],
      [13,-20],[13,-15],[8,-9]],
    ['f',[4,-5],[7,-16],[12,-22],[13,-26],[16,-29],[14,-23],[10,-18],[9,-12]],
    ['h',[4,-7],[7,-17],[10,-20],[8,-15]],
    ['d',[5,-37],[7,-47],[13,-53],[11,-46],[9,-38]],
  ])
  q.stroke('u',[[0,-13],[2,-32],[5,-45],[10,-55],[16,-64]])
  q.stroke('y',[[1,-9],[4,-24],[6,-32],[10,-39],[10,-45],[16,-58]])
  q.stroke('g',[[2,-2],[8,-20],[14,-26],[13,-40],[16,-50]])
  q.stroke('o',[[6,-32],[4,-36],[4,-39]])
  q.stroke('f',[[10,-8],[14,-12],[15,-17]])
  q.put(pearl,12,-48)
  q.put(pearl,14,-32)
}

// Passing the horizon on the downstroke. Notice the second bright cell
// opening below the ocellus a beat before the outer edge straightens.
function glide(q,design){
  glass(q,[
    ['k',[0,-5],[16,-10],[30,-16],[43,-20],[53,-21],[65,-19],[76,-15],[81,-10],[75,-11],[71,-7],
      [70,-2],[62,1],[61,5],[56,6],[53,11],[50,10],[44,13],[40,12],[34,15],[25,11],[20,11],[12,5],[0,2]],
    ['p',[1,-4],[17,-9],[33,-16],[45,-19],[53,-20],[64,-18],[75,-14],[78,-11],[72,-11],
      [69,-7],[68,-3],[59,0],[60,4],[54,5],[52,9],[49,8],[44,11],[39,10],[34,13],[24,9],[15,8]],
    ['j',[0,-1],[21,-9],[38,-16],[54,-19],[67,-16],[73,-13],[66,-10],[63,-6],[53,-6],[48,1],[32,4],[18,4]],
    ['t',[13,-4],[24,-10],[33,-12],[28,-4],[19,-2]],
    ['m',[11,-1],[27,-1],[40,-3],[57,-3],[65,-2],[59,1],[56,4],[52,4],[50,8],[42,8],[38,11],[25,8],[14,4]],
    ['d',[14,0],[31,0],[43,-2],[58,-1],[55,2],[49,3],[44,6],[39,6],[35,9],[25,7],[21,5]],
    ['f',[16,0],[30,1],[41,0],[51,1],[44,4],[38,4],[35,7],[25,5]],
    ['h',[24,2],[34,2],[42,1],[36,4],[32,5]],
    ['m',[43,-12],[53,-15],[63,-13],[56,-10],[46,-9]],
  ])
  q.stroke('l',[[2,-6],[18,-11],[32,-17],[44,-20],[55,-21],[66,-19],[78,-13]])
  q.stroke('u',[[26,-14],[37,-18],[44,-19]])
  q.stroke('n',[[1,-1],[17,-2],[32,-3],[52,-4],[66,-2]],2)
  q.stroke('g',[[1,-2],[14,-3],[26,-5],[36,-3],[51,-5],[62,-4],[69,-2]])
  q.stroke('g',[[11,-4],[23,-10],[31,-13],[45,-15],[56,-20]])
  q.stroke('o',[[44,-14],[55,-16],[69,-12],[72,-9]])
  q.stroke('g',[[43,-7],[57,-9],[64,-8],[68,-6]])
  q.stroke('t',[[20,-2],[24,3],[22,8]])
  q.stroke('m',[[30,-1],[35,2],[35,7],[33,10]])
  q.stroke('t',[[42,-1],[43,3],[40,8]])
  q.stroke('t',[[52,-3],[53,0],[50,4]])
  q.stroke('f',[[48,8],[43,10],[38,9]])
  q.stroke('h',[[60,1],[55,3],[53,5]])
  q.put(fleck,54,-14)
  q.put(shard,62,-17)
  q.put(pearl,18,-9)
  if(design===1)q.put(pearl,42,-18)
}

function sweep(q,design){
  glass(q,[
    ['k',[0,-6],[17,-12],[30,-13],[41,-11],[53,-7],[67,1],[75,10],[70,8],[67,10],
      [65,16],[61,15],[55,18],[51,17],[49,21],[42,20],[39,23],[29,17],[23,17],[22,14],
      [10,10],[0,3]],
    ['p',[0,-5],[18,-11],[30,-12],[41,-10],[55,-5],[63,0],[71,7],[65,8],[63,14],
      [60,13],[55,16],[50,15],[48,19],[42,18],[39,21],[29,16],[22,13],[9,8],[0,2]],
    ['j',[1,-3],[19,-10],[33,-11],[55,-4],[66,5],[61,6],[59,10],[37,9],[19,4],[6,0]],
    ['m',[2,-1],[17,1],[33,5],[56,7],[61,10],[56,14],[50,12],[46,17],[40,16],[36,17],[27,13],[15,10]],
    ['d',[7,0],[36,6],[52,8],[57,12],[47,11],[45,15],[39,14],[32,15],[26,11],[18,10]],
    ['f',[11,1],[31,6],[47,9],[40,11],[35,12],[29,11],[21,8]],
    ['h',[16,3],[27,6],[35,9],[29,9],[20,6]],
    ['t',[34,-8],[48,-5],[63,2],[48,1],[39,-2]],
  ])
  q.stroke('l',[[3,-8],[14,-12],[29,-13],[41,-11],[54,-7],[67,1],[74,9]])
  q.stroke('u',[[17,-12],[25,-13],[32,-13]])
  q.stroke('n',[[2,0],[14,0],[21,2],[38,6],[51,6],[61,10],[66,14]],2)
  q.stroke('g',[[1,-1],[14,-1],[26,3],[38,5],[48,5],[55,6],[63,11]])
  q.stroke('o',[[9,-2],[32,-6],[45,-7],[56,-5]])
  q.stroke('g',[[28,-4],[23,-10],[23,-12]])
  q.stroke('o',[[41,4],[50,0],[60,1],[67,7]])
  q.stroke('t',[[31,6],[32,10],[29,13]])
  q.stroke('m',[[41,7],[41,11],[38,15]])
  q.stroke('f',[[40,16],[46,17],[51,13]])
  q.put(shard,47,-3)
  q.put(pearl,13,-8)
  if(design===1)q.put(pearl,54,2)
}

const halfShut=map(
 '................gggg.',
 '............gyyyyya..',
 '........gygggoaao....',
 '.....oyyaaaaa........',
 '..ogyga..............',
 '.oga.................',
 'ga...................')
const pulse=map(
 '......X......',
 '.....PX......',
 '....PXwXP....',
 '...PXwwXXP...',
 '..PXwwwwXXP..',
 '.PXwwwwwwXXP.',
 'XXwwwwwwwwwXX',
 '.PXwwwwwwXPP.',
 '..PPXwwwXPP..',
 '...PPXwXPP...',
 '....PPXPP....',
 '......P......')
const flutter=map(
 '...h.....h...',
 '..huh...huh..',
 '...huf.ufh...',
 '...fhuwhuf...',
 '....hfwhh....',
 '....fuwhf....',
 '...fhhuhhf...',
 '...hh.f.hh...',
 '..fh..f..hf..',
 '...f.....f...')
const foldEye=map(
 '........ag.',
 '......agoa.',
 '.....gygo..',
 '....yyaoga.',
 '...oyagyoa.',
 '...gaoywga.',
 '..oagywyga.',
 '..yagwyyoa.',
 '.ogywwygo..',
 '.gywwyyga..',
 '.gywyygo...',
 '.gyyygo....',
 '.oyyga.....',
 '.aggo......',
 '.ogo.......',
 'aa.........')
const hood=map(
 '...........h',
 '.........hhf',
 '......fhhuuf',
 '.....fhuhf..',
 '...dfhhf....',
 '..mhhf......',
 '.mff........',
 'fd..........')

function train(q){
  glass(q,[
    ['k',[2,-6],[16,-6],[42,-1],[53,3],[61,8],[65,14],[55,11],[52,14],[48,13],[48,18],
      [40,21],[40,26],[34,23],[28,27],[26,34],[23,31],[19,36],[17,40],[14,34],[10,36],[9,28],[3,21]],
    ['p',[5,-4],[34,-3],[52,4],[61,11],[52,10],[50,12],[45,11],[47,17],[38,19],[39,24],
      [32,21],[26,28],[25,31],[23,29],[19,33],[16,37],[14,32],[11,32],[9,25]],
    ['j',[3,-3],[29,-2],[48,5],[54,8],[48,8],[43,11],[45,14],[37,18],[35,20],[29,18],[21,24],[17,31],[12,26]],
    ['m',[7,3],[34,3],[45,8],[44,13],[38,16],[35,20],[27,21],[21,25],[15,31],[12,25]],
    ['d',[9,5],[32,8],[41,10],[42,13],[34,16],[31,18],[25,19],[22,22],[18,28],[14,27]],
    ['f',[12,8],[32,9],[35,12],[33,15],[25,16],[20,19],[18,24],[16,22]],
    ['h',[13,10],[23,11],[28,13],[22,14],[18,18]],
  ])
  q.stroke('n',[[1,3],[11,7],[24,12],[32,20],[34,26]],2)
  q.stroke('g',[[2,2],[15,7],[23,11],[30,17],[34,24]])
  q.stroke('g',[[9,6],[15,12],[20,22],[19,30]])
  q.stroke('j',[[19,6],[33,10],[38,13],[40,19]],2)
  q.stroke('g',[[35,7],[49,8],[58,9],[63,12]])
  q.stroke('t',[[18,6],[25,17],[24,21],[21,25]])
  q.stroke('d',[[13,12],[14,22],[13,31]])
  q.stroke('b',[[29,24],[25,29],[24,32]])
  q.stroke('d',[[44,17],[38,19],[39,22]])
  q.put(tear,21,10)
  q.put(pearl,47,6)
}
function ribbon(q,bend,twist,up){
  const path=up?[[45,14],[56,15],[61,10],[68,7],[75,8],[79+bend,5],[82+bend,-4],[80+bend,-9],
    [76+twist,-10],[75+twist,-7]]:
    [[45,14],[52,18],[56,24],[61,26],[69,27],[73+bend,31],[73+bend,37],[69+bend,41],
      [69+twist,45],[72+twist,46]]
  q.limb(path,[6,5,4,3,3,3,2,2,1,1],'b','v')
  q.stroke('w',path)
  q.stroke('g',up?[[47,13],[52,14],[58,11],[63,6],[68,6]]:[[47,13],[52,16],[58,23],[64,24],[67,27]])
  q.stroke('h',up?[[57,15],[62,11],[70,8]]:[[58,26],[65,26],[70,28]])
}

function hind(q,bend,twist,tuck,up,haunt,gleam,cause){
  if(tuck){
    q.limb([[3,1],[9,10],[13,15],[13+bend,28],[9+bend,33]],[9,18,13,7,1],'t','n')
    q.limb([[8,3],[10,12],[14,17],[14+bend,25]],[6,9,6,1],'f','m')
    q.stroke('b',[[7,6],[11,14],[10,23],[9,29],[10+bend,31]])
    q.put(tear,7,8)
    q.stroke('w',[[15,13],[19,20],[18,26],[15+twist,33],[14+twist,39]])
    return
  }
  ribbon(q,bend,twist,up)
  const shift=up?6:0
  if(cause==='flood'){
    q.limb([[12,14],[19,26],[18,32],[13,38],[10+bend,42],[12+bend,49],[18+twist,50]],
      [6,5,3,4,3,2,1],'f','t')
    q.stroke('h',[[15,19],[18,28],[16,33],[11,39],[9+bend,43],[12+bend,49],[18+twist,50]])
    q.put(pearl,17+twist,48)
  }
  // The shafts end in little false eyes. They turn after the fan opens.
  q.limb([[15,8],[18,18],[25+bend,27-shift],[32+bend,35-shift]],[5,9,7,5],'m','j')
  q.limb([[15,8],[18,18],[25+bend,27-shift],[32+bend,35-shift]],[3,4,4,2],'f','d')
  q.put(tail,18+bend,21-shift)
  q.put(tear,27+bend,34-shift)
  train(q)
  if(haunt){
    q.put(seed,24,12)
    q.put(seed,30+bend,35-shift)
    q.put(hood,29,11)
    q.dot('w',25,14)
    q.dot('w',31+bend,37-shift)
  }
  if(gleam)q.put(pulse,22,10)
}

function mothBody(k,x,y,look,tilt,hunch,haunt,open,warning,freed,bent,cause){
  k.put(abdomen,x-9,y+4)
  for(const d of [-1,1]){
    const q=joint(k,x,y,d)
    q.put(bent?bentComb:cause==='exodus'?crescent:comb,1,(bent?-22:-35)+tilt*d+hunch)
    q.put(ruff,0,-8,look===d)
    q.stroke('g',[[1,6],[8,15],[7,22],[3,26]])
    q.stroke('y',[[1,7],[6,14]])
    q.limb([[6,5],[11,12],[16,16],[16,23]],[4,3,2,1],'c','s')
    if(haunt){
      q.put(shard,4,-6)
      q.put(tear,6,-4)
    }
    if(open)q.put(ruff,-2,9)
  }
  k.put(look?profile:mask,x-8+look*2,y-15+hunch,look<0)
  const depth=warning?20:open?24:17
  if(freed||open)k.put(quietHeart,x-6,y+depth-6)
  else k.put(heart,x-7,y+depth-8)
  if(warning){
    k.put(pulse,x-6,y+depth-6)
    flare(k,x,y+depth)
  }
  return [x,y+depth]
}

function fore(k,x,y,d,pose,look,design,shut,glow,flash,haunt){
  const q=joint(k,x,y,d)
  const [paint,a,b]=pose
  paint(q,design)
  if(paint===narrow||paint===high||paint===spear||paint===crest){
    q.put(foldEye,a-5,b-8)
    q.put(seed,a-3,b-4)
  }else if(shut){
    q.put(halfShut,a-10,b-4)
  }else{
    q.put(eye,a-10,b-9)
    q.put(seed,a-3+look*d,b-4)
    q.dot('w',a-2+look*d,b-2)
  }
  if(haunt&&paint===fan){
    q.put(tear,54,-24)
    q.put(seed,57,-23)
  }
  if(glow)q.put(pulse,a-6,b-6)
  if(flash)flare(k,...q.at(a,b))
  return q.at(a,b)
}

// Each forewing is painted open, overhead, edge-on and on the downbeat.
// The paired feathers close like two hands, but never touch the face.
const openFan=[fan,37,-14],upFan=[high,24,-27],folded=[narrow,9,-33],downFan=[sweep,34,-1]
const flatFan=[glide,36,-8]
const halfFold=[spear,7,-18],halfFan=[crest,20,-17]
const cast={
  // Forewing, height of the thorax, turn of the abdomen.
  shards:[[openFan,-64],[upFan,-61],[upFan,-57],[upFan,-57],[openFan,-53]],
  flight:[[upFan,-58],[upFan,-53],[folded,-48],[folded,-47],[folded,-41]],
  wheel:[[downFan,-65],[flatFan,-70],[openFan,-72],[openFan,-72],[openFan,-65]],
  blossoms:[[flatFan,-65],[downFan,-61],[downFan,-59],[downFan,-59],[upFan,-50]]
}
const drift=[
  [openFan,-66,-1],[openFan,-65,1],[openFan,-64,3],[openFan,-62,5],
  [openFan,-61,4],[openFan,-60,2],[openFan,-61,0],[openFan,-62,-2],
  [openFan,-64,-3],[openFan,-65,-4],[openFan,-66,-3],[openFan,-66,-2],
]
const swarm=[
  [9,-9,2,0],[14,-3,1,2],[22,3,0,3],[26,13,3,0],[17,13,4,4],[7,18,5,2],
  [23,23,3,1],[32,28,4,3],[38,33,5,2]
]
function children(k,x,y,flight,beat){
  for(const d of [-1,1]){
    const q=joint(k,x,y,d)
    for(const [i,[a,b,lag,phase]] of swarm.entries()){
      if(lag>flight||i===6&&d>0)continue
      const t=flight-lag
      const fluttering=(beat+phase+(d===1?1:0))%4
      q.put(fluttering<2?tiny:flutter,a+t*(2+i%4)-5,b-t*(4+i%3)+d*3+fluttering)
    }
  }
}
const book=cels()
export function silk(m,z,tick){
  const {side,view,beat,state,dash}=z
  const look=view&&view!==4?side:0
  const design=(m.seed>>>7)%3,freed=!!m.redeemed
  const prep=windup(m)
  const hold=recovery(m,9)
  const id=prep||hold?m.move.id:''
  const link=m.move?.id==='flight'?sealBeat(m):0
  const impact=hold===1||hold===2
  const stun=state==='stunned'?m.time<6?1:m.time<12?2:3:0
  const change=transformation(m)
  const haunt=m.phase===2&&(!change||change>=4)
  const fall=z.fall?Math.min(3,1+Math.floor(m.dead/5)):0
  const loose=freed?Math.min(9,1+Math.floor((m.release??25)/5)):0
  const dive=dash?Math.floor(m.time/3)%6:-1
  const time=Math.floor((tick+(m.seed%31))/6)%12
  const space=Math.min(m.x??240,480-(m.x??240))
  const edge=space<58?3:space<75?2:space<104?1:0
  const shore=edge?m.x<240?-1:1:0
  const top=Math.max(-122,5-Math.round(m.y??138))
  return book([design,m.cause,look,view,beat,time,m.walk,prep,hold,id,link,stun,change,haunt,fall,loose,dive,shore,edge,top,z.blink],()=>{
    const glass=m.cause==='flood'?brine:m.cause==='exodus'?dawn:tide
    const k=painter(248,187,1,freed?seafoam:haunt?dusk:glass,158)
    let [pose,y,drop]=drift[time]
    if(m.walk&&!dash){
      if(time===1||time===2||time===5)pose=flatFan
      if(time===3||time===4)pose=downFan
    }
    if(prep)[pose,y]=cast[id][prep-1]
    if(dash){
      pose=[upFan,openFan,flatFan,downFan,flatFan,openFan][dive]
      y=[-42,-40,-40,-44,-46,-43][dive]
    }else if(hold||stun){
      pose=impact&&id!=='flight'?openFan:hold===5||hold===3?flatFan:downFan
      y=stun?[0,-43,-37,-40][stun]:[0,-47,-43,-42,-46,-56][hold]
    }else if(change){
      pose=[openFan,upFan,folded,folded,openFan,openFan,upFan,openFan][change]
      y=[0,-60,-52,-47,-74,-72,-61,-66][change]
    }else if(fall||loose){
      pose=fall===1?upFan:fall===2?flatFan:loose===2?halfFan:loose>=3?halfFold:downFan
      y=fall?[0,-59,-51,-44][fall]:-40
    }
    y=Math.max(y,top+41)
    const eyes=[]
    const flareUp=prep>=4
    const spread=id==='wheel'&&prep>=2||change===4
    const tuck=pose===folded||dash||stun||hold&&!impact&&hold!==5||fall||loose
    const x=look*(dash?9:3)-(edge===3?shore*5:0)
    const sway=[0,2,3,3,1,-2,-3,-2][beat]
    const tilt=look*(dash?6:3)+[1,1,0,0,0,-1,0,1][beat]
    const hunch=prep>=3&&id==='flight'||dash?6:stun?4:0
    for(const d of [-1,1]){
      const near=shore===d
      const rear=d===look
      let fanPose=pose
      if(near&&edge===3)fanPose=folded
      else if(near&&edge===2&&pose!==folded)fanPose=halfFan
      else if(near&&edge===1&&pose!==folded)fanPose=upFan
      if(fanPose===upFan&&top>-102)fanPose=halfFan
      if(fanPose===folded&&top>-106)fanPose=halfFold
      const bend=prep&&id==='flight'?0:sway+look*d*2
      const rail=d*tilt
      const foldedUp=fanPose===folded||fanPose===halfFold
      const mount=x+d*(foldedUp?1:near?2:spread?12:rear?4:6)
      const clearance=fanPose===folded?66:fanPose===upFan?58:36
      const wingY=Math.max(top+clearance,y+rail+(prep||dash||fall||loose?0:drop))
      const trainY=Math.min(-55,y+rail+(spread?8:3))
      const swept=tuck||near
      const q=joint(k,x+d*(swept?2:6),swept?y+rail:trainY,d)
      if(loose<5){
        if(loose<4)hind(q,bend,sway-1,swept,id==='blossoms'&&prep>=2||spread,haunt,flareUp&&id==='blossoms',m.cause)
        const shut=z.blink&&!prep||stun||loose||fall
        eyes.push(fore(k,mount,wingY,d,fanPose,look,design,shut,prep===3||flareUp,flareUp,haunt))
      }else eyes.push([x+d*16,y+2])
    }
    if(freed)children(k,x,y,loose,beat)
    const focus=loose>=6?[x,y]:mothBody(k,x,y,look,tilt,hunch,haunt,!!stun||hold>=2&&hold<5,flareUp,freed,
      pose===folded||pose===halfFold||!!stun,m.cause)
    seal(k,focus,link)
    return {p:k.p,focus,left:eyes[0],right:eyes[1]}
  })
}

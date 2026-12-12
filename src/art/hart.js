import {painter, map,baseInk} from './ink.js'

// Whole-pixel poses. A coat of night blue carries the porcelain head,
// mint guard hairs and river-gold markings. The living antlers change
// direction before the body does.
const hide={
 ...baseInk,k:0x15182e,n:0x242140,p:0x36305a,v:0x575081,l:0x847aae,
 t:0x124151,m:0x176573,f:0x2daba0,h:0x78ebc8,j:0x143147,d:0x14747a,i:0x4ec9ae,e:0xc2ffe0,
 a:0x7a3b46,o:0xc57637,g:0xffb532,y:0xffee86,s:0x947e8c,b:0xd1b1a6,c:0xffdfbb,w:0xffffe4,
 r:0x7d1d53,R:0xc52b72,P:0xff64a8,X:0xffc9c6,z:0xf3bd79,Z:0xfff4ce
}
const bloom={...hide,m:0x363868,d:0x514577,f:0x8058a2,h:0xb795d3,i:0xa480cd,e:0xe4def5,
  o:0xd66342,g:0xff943a,y:0xffdf60,r:0x8b1739,R:0xe4245e,P:0xff4778}
const glow={...hide,m:0x1a7272,d:0x1a9583,f:0x46d2ab,h:0x9ff9c4,i:0x87e2a0,e:0xeafdb2}
const heads=[
map(
'......cg..gc......',
'.....gcyggycg.....',
'....wcygyygycw....',
'...wwcgwwwwgccw...',
'...wwcwwccwwbcc...',
'..cwcwcwgwcwcwcc..',
'..cwkcwgcwgcwkwb..',
'..bckkcwwwcckkcb..',
'...wkPkwwcckPkb...',
'...bckkwccckkb....',
'....bcwcwwcbc.....',
'.....bwcwccb......',
'.....bwcwccb......',
'......cwwcb.......',
'......cwwcb.......',
'......swcbs.......',
'.......bbb........',
'.......knk........',
'........k.........'),
map(
'....gw.....y......',
'....cyg..gyg......',
'....wcygyyc.......',
'..wwccygycww......',
'.cwcccwwwwccb.....',
'.bwwcwccwcwwcb....',
'.bwbwwcwgccwwb....',
'.bckkbwwwwcbck....',
'..cwkPkcwwcckk....',
'..bwkkkkwwcckk....',
'...bccncbcwwcc....',
'....bccccwcwwcb...',
'.....bccccwcwcc...',
'......sbbccwwcb...',
'.........bcccbb...',
'..........bckkk...',
'...........nkk....'),
map(
'..y.....gw............',
'..cgg..yy.............',
'...cygygwc............',
'..wcwwggwwcc..........',
'.cwccwwwcccwc.........',
'bccwwccwwwwccc........',
'bwwcwbggcwwcbbb.......',
'bcbkkkbcwccccbb.......',
'bwckXPknkcccccccb.....',
'.cwckkkkkbccccwwccb...',
'.bwcbkncwwwwwccwccckk.',
'..bccccwccbwwccccbkkn.',
'...bsbccccbbccbbbkkk..',
'....sbbsbpnnnnnnn.....',
'.....pp...............'),
map(
'.....y......gg......',
'.....cygg..yc.......',
'...vwwcygyyc........',
'..vlvwwwwwccbc......',
'.llvpccwwcwwccb.....',
'.lvvpcwwbccwcccbb...',
'vlvmpnbbkkbccwcck...',
'vlmfpnpcnkPkkcckk...',
'ltmvppvppckkkbbn....',
'mpnvpnpvplbcbn......',
'npnppvllvnnbs.......',
'kpnptfvvnkn.........',
'.npmtvpnpn..........',
'..npnpppn...........',
'....nkn.............'),
map(
'...gw........wg...',
'....cyg....gyc....',
'....wcygyygycw....',
'...ccwwcgcwwccb...',
'..lpnbcwwwwcbnpl..',
'.lvvlbccwcwcblvvl.',
'.lvvppbvllvbppvvp.',
'vvvppvpnfipvvppvpp',
'pvppvplfhhlppvppvn',
'.npvpvpfhfppvvppn.',
'.nppvnfmhfmnpvppn.',
'..nppvnhihnpvppn..',
'...nptfmdmfptnn...',
'....npvtftppn.....',
'......npppn.......',
'........kn........')
]
const ear=map(
'..cc........',
'...wc.......',
'..cwwc......',
'...bwcc.....',
'....sbwcc...',
'....pvsbwc..',
'.....nplbcc.',
'......npvvb.',
'........nnk.')
const sweptEar=map(
'................',
'wwc.............',
'.ccwwcc.........',
'..sbbccwwcc.....',
'....pvsbbccwwcc.',
'.....npvvlllbcc.',
'.......nnvpppn..',
'..........nknk..')
const tuft=map(
'.....h....i.....',
'....eh..ei....h.',
'..heim.ehh..ifi.',
'.ihif.hifehifm..',
'.hifmhiffihfm..i',
'hifmhimfmifmihf.',
'imfifmfmifdihm..',
'iffmmfmidmfhm...',
'.mttfdmmitmm...m',
'ttmmtjmdfhtmtdm.',
'.ttjnnfimtmtmt..',
'.tjjntmtttjn....',
'jnnntjnnktnn....',
'...nnk..nk......')
const breast=map(
'..sbcl.....scbbc..',
'..wcbbcw..cwwcccb.',
'..bwccwcccwwbccbs.',
'.bbccwcccwwcccb..b',
'.ccwwwwwcwwccbw.b.',
'ccwcwwcccccwbcb.b.',
'cwccwccwwcwbcc.b..',
'b.cbccwcwwcbc.cb..',
'.ccbcwcwcwcb.cb...',
'.c.cwccwcwbcc.b...',
'..c.cwwccwbc.b....',
'..b.ccwcccb.b.....',
'..b.cbccwbcc......',
'.....ccwwb.b......',
'.....bcwc.........',
'......cwcb........',
'......ccc.........',
'.......cb.........',
'.......b..........')
const flank=map(
'.........................fffhhhhhhhff...',
'......ffhhhfff.....ffffhhiiihiffiihihf..',
'....fhhiifhiiihhhhhiiiiihhfffffffhhifif.',
'..fhhifffiffiihhffffiffiffmmffhhhfifffif',
'.fiifffmffmmffffffifffmfmttmmfffiifmmfff',
'fhiffmmddfffmmfmffffmmmtttmmmffmmfmmddff',
'fiffmmddmffmdttmmmffmttttmmmmdmmfdmmmdfm',
'ffffmmmdmffmtttttdmftttmmmmtmmdffmttmtfm',
'fffdmmmmtfdmttttmmftttttmmmmttmffmttmmtm',
'.fmmmtmtmddmttdmfmtttmmmmtttmmftmmtmmtm.',
'.fmmtttntmtttmmmtttmmmtttmmmftmmmttmttm.',
'.dmttttjttmmmmmmmmmttttmmmmmdtmmtttmtmt.',
'..mtjjjjttttmmdmmtttttjjttmtttmmtjjttt..',
'..ttjnkntttttttttttjnnnntttttjjtjnnttj..',
'...jnknntjjjjtjjjnknnknnkntnjttjnnntj...',
'...nkn..kknnknknkk......njknttnknnkn....',
'....kn..................nknnnnknnkn.....',
'..........................kkn..kk.......')
const rump=map(
'.....ffhhhifff.....',
'...fhiiffhihhif....',
'..hiiffmfmffhhif...',
'..ifffmmmdffifif...',
'.hffmmmdmmddfffff..',
'ifmfttmfttmdmffiff.',
'ffmmtthdttmdtmffif.',
'ffmmtmfmmttmttmffm.',
'fmdtmmfttmtmttmffm.',
'ffmmmtfttntmtmmffm.',
'fmfmmtdttknmtmffmm.',
'fmmmttmtjnnjttmmmt.',
'mfmmtjtnnkknjttmm..',
'.mddttnnk..knnntm..',
'..jmnjkn....kjtn...',
'...jkk.......kn....')
const flowerA=map(
'....X...PP..',
'..PXww.PXP..',
'.RPXwXPXgR..',
'.XgPRPRPPr.P',
'PPPrXwPP..PX',
'.RPPRgPrrRgP',
'..rrPPPr.RPR',
'...PPrR...r.',
'..XR........')
const flowerB=map(
'...XPP..',
'..XwwP.P',
'.PRXPRPP',
'XXPPgPRR',
'PRPrPRr.',
'.rRPPr..',
'...R....')
const plume=map(
'.....................hfff...',
'.................hhfhifhhhff.',
'............hiihhifiiifffmtt.',
'..........hhifffffffmmtmmmtt.',
'........hhifffffffmmmtmmttt..',
'.......ehfiiffmmtmtmtttjj....',
'.....ehfifmtmtmtjttjjnkk.....',
'....hiffmmtmttjjnjjkn........',
'...hiffmjtmtjjnjjk...........',
'..hiimfjttjjnknk.............',
'..hfmmtjtjjnpkk..............',
'.himfmmjtnpnkk...............',
'.hfmttnjtnppnk...............',
'.imtmnknjtnvppn..............',
'fftjtknnotjmpvpnp............',
'fmtjknpnkotmnlnpn............',
'ftjknvppnkotmtppnk...........',
'mtjnvpnpnkojjntpnn...........',
'mknvpnnpnk.ojjnnn............',
'knvppntnnp..ojjnk............',
'.nppnttmnp...ojk.............',
'.npntmfmntk...oko............',
'.npnmmfmntt....ok............',
'..npttfjnnmt....oo...........',
'..n.pjifnknmt.....o..........',
'..n..tthmknnmt...............',
'..n..jtfhmkntmt..............',
'...n..jtifmknttt.............',
'.......jmhtkk..nt............',
'........jmhmk...n............',
'..........mhtk...............',
'...........tt................')
const filigree=map(
'...gygg......o..y...g....',
'.oyog.yyyg..oggygy.gygo..',
'.go....ogygooygggyygaoo..',
'yg..g...oygggg..ogoo...g.',
'g..gyg...yo......go...yg.',
'g.oy..g..go..g.g....goy..',
'go.g.yy..og.og.goggyy....',
'.yggyo..gy...g..ogg......',
'..ogo..gg................',
'......oy.................')

// Two overlapping plates of long guard hairs. The short curls at their
// shoulder form the lower half of a second, much smaller broken sun.
const mane=map(
'...........h.....e..',
'........h.hf...eh...',
'.......ehif..ehfh...',
'.....hhihhifhihf..h.',
'...iemfiihhhiihfhi..',
'..hiiififihffiififh.',
'.hfmifhffiifmififff.',
'iifmfhffmffmmffmffh.',
'.hmifmfmmmfmmtmfffm.',
'hfmfmmtmmmtmtmmfmf..',
'.fmmmmtttmtttmmfmmt.',
'fmfmttttttttmffmtm..',
'.mmtjjjjjttmmftmtm..',
'fftjtjnjjmtmfmmtmt..',
'fmtjjnjjtmfftmtmtj..',
'.mtjnjttmfmtmftjt...',
'mmtjnttmfmtmmttj....',
'mtjnttmfmtmtttj.....',
'.tjntmfmmtttjt......',
'.jjttmmtjttjt.......',
'j.tjmttjt.tj........',
'..jtjtjt..j.........',
'..ttjt..............',
'..jt................',
'..j.................')
const crest=map(
'....hh.......hi.....',
'...hhhiih.ehiii..h..',
'.hiifhiffiiffffhh...',
'iffiififhfffiifif...',
'.ffmffmhfiffifmffm..',
'.fmfiffmffmffmfmmtt.',
'iffoyyygggggfmmttm..',
'.mgygtttjtmgogmtmt..',
'.mgtttfooggtmgottm..',
'ogttmngyygggotgttt..',
'.gttjgyttmttgtgtjt..',
'.gttngtmtjtngtgtjj..',
'.ommtnggffggtjgjn...',
'..gnttjyyygmtotn....',
'..togmjttttjgotj....',
'...nogttttogjjk.....',
'....ntgogggjn.......',
'.....ntjjokn........',
'......njggkn........',
'.......nygnk........',
'........ogn.........',
'........ny..........',
'........nk..........')
const bridle=map(
  '....ow....yo....',
  '...oyg....gyo...',
  '..owg......gyo..',
  '.oyg...g....gyo.',
  '.og...gwo....go.',
  'og....oyg.....go',
  'og.....g......go',
  'og.....g......go',
  'oyg..........gyo',
  '.oyg........gyo.',
  '..ogy......ygo..',
  '...ogyggggygo...',
  '.....ooggo......')

const hoof=map('..ccg','..cgo','.gogg','byggg','kkkkk')
// [upper stem, lower fork, climbing twig, tip]. The high shoulder of the
// two branches is deliberately different. Tufts mark joints, not every point.
const branches=[
  [[4,1],[10,-9],[18,-11],[27,-17],[38,-18],[48,-24],[58,-21],[64,-26]],
  [[12,-10],[12,-16],[7,-22],[9,-27]],
  [[18,-11],[28,-9],[33,-12],[42,-10],[47,-12]],
  [[25,-16],[26,-23],[20,-25],[17,-30]],
  [[36,-18],[42,-25],[39,-31],[44,-34]],
  [[48,-24],[53,-29],[55,-34]],
  [[58,-21],[58,-17],[64,-14]]
]
function crown(k,x,y,d,v,bend,sway,flash){
  const {put,limb,stroke,rect,dot}=k
  const forward=d>0
  const compress=(v===2?(forward?.57:1.1):v===0||v===4?.97:forward?.81:1.09)*(bend===2?1.15:1)
  const lift=forward?1:0
  const pos=([a,b])=>[
    x+d*Math.round(a*compress + (d===1&&a>30?1:0))+(v===2?-Math.round(-b*.46):0),
    y+b+Math.round(a*(bend===2?.04:bend?-.03:0)+(d===1?1:-1)*(a>32?3:1))+lift
  ]
  const inks=flash?['g','R']:['a','k']
  for(const [j,branch] of branches.entries()){
    const p=branch.map(pos)
    limb(p,j===0?[7,6,5,5,4,4,3,2]:[4,3,2,1].concat([1]),...inks)
    if(j===0)stroke('o',p,3)
    stroke(flash?'w':'y',p.slice(0,j===0?4:2).map(([u,b])=>[u,b-1]))
  }
  // Old cloth and votive beads are the same colors as the broken gate.
  for(const [i,n] of [2,4,6].entries()){
    const [u,b]=pos(branches[0][n])
    const l=i===1?27:12
    const lean=sway-1+i+(bend?2:0)
    const line=[[u,b],[u,b+4],[u+d*lean,b+9],[u+d*(lean-1),b+l]]
    stroke('a',line,2)
    stroke('g',line)
    if(i===1){
      const U=u+d*lean
      limb([[u,b+5],[u+d*2,b+10],[U,b+17],[U-d*2,b+23+sway]],[4,5,3,1],'g','a')
      stroke('y',[[u,b+5],[u+d,b+11],[U,b+16],[U-d,b+l]])
      dot('R',U,b+l+1)
    }else{
      const end=line[3][0]
      rect('o',end-1,b+l-2,3,4)
      rect('y',end,b+l-2,1,3)
      dot('c',end,b+l+2)
    }
  }
  const knots=[[8,-25],[20,-27],[30,-15],[41,-30],[50,-25],[63,-23],[63,-15],[43,-12],[56,-32],[31,-21],[38,-21],[18,-14],[49,-18],[21,-26]]
  for(let i=0;i<knots.length;i++){
    if(v===2&&forward&&i%2||i===7&&d===1||i===12&&d<0||i===11)continue
    const [u,b]=pos(knots[i])
    if([0,2,3,5,6].includes(i))put(flowerB,u+(d===1?-8:1),b+(i%2===1?-8:0),d>0,true)
    const shape=i%3?flowerB:flowerA
    put(shape,u-(shape.width>>1),b-5+(d===1?i%3:0),d===-1)
    if(i%2===0){
      rect('P',u+d*6,b-3,2,2);dot('X',u+d*6,b-4)
    }
  }
}
// Four separate contacts on a trot. Hip, knee and ankle make one
// silhouette, alternating fore and hind legs move to opposite beats.
const gait=[
  [10,0,-9,0,-1],[7,0,-8,4,1],[2,0,-5,8,2],[-4,0,3,5,0],
  [-9,0,10,0,-1],[-6,6,6,0,0],[2,9,1,0,2],[11,4,-4,0,0]
]
const cache=new Map()
export function hart(m,z,tick){
  const {round}=Math
  const {side,stage,dash,fall,tired,impact,beat}=z
  // A trapped animal swings its muzzle back toward the struck shoulder.
  const v=(tired||fall)&&z.view>=3?2:z.view
  const gallop=dash?Math.floor(m.time/2)%6:0
  const run=m.walk&&!dash, step=run?z.gait:0
  const antler=m.move?.id==='charge'||m.move?.id==='rake'
  const charged=m.move?.id==='charge'&&m.state==='tell'
  const paw=charged&&m.time<13
  const focused=charged&&m.time>=m.move.tell-m.move.lock
  const bow=antler&&stage>0&&!paw||dash
  const tall=m.state==='change'||stage>0&&!antler||paw
  const flash=m.phase===2||stage===2
  const phase=fall?Math.min(3,Math.floor(m.dead/5)):0
  const halfway=charged&&m.time>=18&&!focused
  const key=[m.redeemed,side,v,z.pose,step,gallop,+halfway,beat,+flash,+bow,+tall,+focused,+paw,phase].join(':')
  if(cache.has(key))return cache.get(key)
  const base=m.state==='change'?glow:m.phase===2?bloom:hide
  const pal=m.redeemed?{...glow,r:0x8e5a36,R:0xfb9e44,P:0xffc651,X:0xffee9d}:stage===2?{...base,y:0xffdfa7,g:0xff8b38,c:0xffb4a3,b:0xcb505e,r:0xa21847,P:0xff4772}:base
  const k=painter(220,167,side,pal,149)
  const {p,put,limb,stroke,dot,rect,fill}=k
  const headAngle=v===0?.08:v===4?.21:v===2?1:.78
  const rear=v>=3
  const profile=v===2
  const breathing=[0,0,0,1,1,2,1,0][beat]
  const sway=[0,1,1,2,2,1,1,0][beat]
  const sink=fall?5+phase*4:impact?8:dash?[-3,-5,-4,0,3,1][gallop]:bow?1:tall?-5:tired?5:run?gait[step][4]:breathing
  const haunchX=round(-21*headAngle)-(v===0?15:v===4?8:0),haunchY=(v===0?-47:v===4?-35:rear?-39:-40)+sink
  const chestX=round(15*headAngle)+(v===4?9:0),chestY=(v===0?-32:v===4?-47:rear?-44:-37)+sink+(paw?-7:0)
  const noseX=round((bow?41:tall?13:tired?32:24)*headAngle)
  const noseY=(profile?-67:v===0?-62:v===1?-64:-68)+sink+
    (dash?31:bow?stage===2?33:focused?23:halfway?14:6:tall?-6:tired?24:fall?21:0)
  const feet=[]
  const straightSpread=i=>i===0||i===4
  const leg=(front,near)=>{
    const east=front?1:-1, d=near?1:-1
    const bodyX=front?chestX:haunchX
    const x=bodyX+d*(profile?5:v===0||v===4?9:7)
    const y=(front?chestY:haunchY)+d*2+2
    const q=gait[(step+(near===front?0:4))%8]
    const stride=dash?east*[16,19,10,1,-7,5][gallop]+d*7:run?q[0]:d*(front?4:5)+(bow?east*4:0)
    const lifted=tall&&front?near?18:10:stage&&near&&front&&!focused?9:run?q[1]:dash?[5,8,2,0,7,12][(gallop+(near?2:0))%6]:0
    const u=x+round(stride*headAngle)+east*(front?0:1)+(straightSpread(v)?d*(bow?5:2):0)
    const v0=profile?(near?0:-3):east*(2-v)*2-3+(near?0:-2)+round(stride*(2-v)*.2)
    const b=fall?-4:Math.min(0,v0-lifted)
    feet.push({x:u*side,y:b+lifted,lifted})
    const elbow=x+(front?-3:2)+round(stride*.45),ankle=u+(front?-1:-5)
    const jY=fall?-11:y+(front?10:11)
    const toeY=b-4
    const kneeY=Math.min(toeY-4,jY+9)
    limb([[x,y-3],[elbow,jY],[ankle,kneeY]],[front?10:12,7,4],'t','n',!near)
    limb([[ankle,kneeY],[u-1,toeY],[u,b-1]],[4,3,2],'c','s',!near)
    stroke(near?'i':'o',[[x-2,y],[elbow-2,jY-2],[ankle-1,kneeY]],2)
    stroke(near?'y':'o',[[ankle-1,kneeY],[u-2,b-4]])
    rect('g',elbow-3,jY+1,6,1)
    put(hoof,u-3,b-4,!front,!near)
    if(!lifted)stroke(near?'k':'n',[[u-2,b],[u+2,b]])
    if(lifted>8)stroke('w',[[ankle-4,kneeY],[ankle+2,kneeY+1]])
  }
  // The tail has a split silk edge, a light side, and a few long dark strands.
  const tail=()=>{
    const x=haunchX-(v===4?2:3),y=haunchY+2
    if(!dash){
      put(plume,x-26,y-4)
      const slip=sway-1
      stroke('g',[[x-4,y-2],[x-19,y+3],[x-26,y+11],[x-27,y+19],[x-32-slip,y+23]])
      stroke('f',[[x-23,y+14],[x-21,y+22],[x-13+slip,y+27],[x-11+slip,y+26]],2)
      stroke('h',[[x-25,y+16],[x-23,y+21],[x-19+slip,y+24]])
      return
    }
    const curve=dash?[[x,y],[x-16,y-3],[x-26,y-8],[x-43,y-5],[x-51,y-8]]:
      [[x,y],[x-15,y-2],[x-24,y+6],[x-27-sway,y+17],[x-20-sway,y+24]]
    limb(curve,[6,12,11,6,1],'p','k')
    limb(curve.map(([u,b],i)=>[u-(i>2?3:1),b-3]),[4,7,5,4,1],'f','t')
    stroke('h',curve.slice(0,3).map(([u,b])=>[u-2,b-5]))
    stroke('v',curve.map(([u,b],i)=>[u+4,b+(i>2?-2:3)]),2)
    stroke('g',curve.map(([u,b],i)=>[u-7,b+(i>2?-2:1)]))
  }
  if(!rear)tail()
  leg(false,false);leg(true,false)
  const face=()=>{
    const x=noseX,y=noseY
    const E=bow||z.tired?sweptEar:ear
    put(E,x-E.width-1,y+2,false,false)
    if(v!==2)put(E,x+3,y+1,true,true)
    put(heads[v],x-9,y)
    if(stage===2&&!rear) {
      const u=x+(v===2?-4:1)
      rect('X',u-1,y+8,4,1);dot('w',u,y+8)
    }
  }
  const neck=()=>{
    const mid=round((chestX+noseX)*.5)
    const y=round((chestY+noseY+9)*.5)
    limb([[chestX,chestY],[mid,y],[noseX,noseY+9]],[18,16,9],'n','k')
    put(mane,mid-14,y-10)
    put(tuft,mid-9,y-8)
    put(tuft,chestX-11,chestY-6)
    if(!rear){
      put(breast,mid-9,y-4)
      put(breast,noseX-8,noseY+8)
    }
    const lean=stage===2||dash?2:bow?1:0
    if(!rear&&!tired&&!fall&&!m.redeemed)put(bridle,noseX-7,noseY-14)
    for(const d of [-1,1])crown(k,noseX,noseY+4,d,v,lean,sway,stage===2)
    face()
    if(focused&&!rear){
      for(let d of [-1,1]){
        const x=noseX+d*5,y=noseY+9
        stroke('R',[[x,y],[x+d*11,y-3],[x+d*23,y-4]],2)
        stroke(stage===2?'X':'P',[[x,y],[x+d*8,y-3],[x+d*18,y-4]])
        if(stage===2){
          rect('w',x,y-4,1,9);rect('w',x-3,y,7,1);dot('P',x,y)
        }
      }
    }
  }
  if(rear)neck()
  if(profile||headAngle){
    const x=haunchX-6,y=haunchY-9
    limb([[haunchX,haunchY+2],[chestX,chestY+1]],[17,20],'t','n')
    put(flank,x,y)
    // Painted gilt inlay follows the flank. It goes dark during the stagger.
    if(!tired&&!fall){
      stroke('g',[[x+3,y+5],[x+7,y+3],[x+15,y+4],[x+21,y+8],[x+30,y+7]])
      stroke('y',[[x+9,y+6],[x+6,y+9],[x+8,y+13],[x+12,y+13],[x+14,y+10],[x+12,y+8],[x+10,y+9]])
      rect('g',x+19,y+7,2,2)
    }
  }
  put(rump,haunchX-9,haunchY-6)
  leg(false,true)
  leg(true,true)
  if(!tired&&!fall&&v<3){
    const ox=haunchX-4
    if(headAngle)put(filigree,ox,haunchY-6)
    else stroke('g',[[ox+1,haunchY],[ox+3,haunchY-4],[ox+6,haunchY-3]])
  }
  put(crest,chestX-11,chestY-7)
  put(tuft,chestX-8,chestY-8)
  if(!rear)neck()
  else{
    if(v!==4)put(flank,-23,haunchY-9,false,true)
    put(rump,haunchX-9,haunchY-8)
    tail()
  }
  const b=p.cropped()
  b.feet=feet
  if(cache.size>=120)cache.delete(cache.keys().next().value)
  cache.set(key,b)
  return b
}

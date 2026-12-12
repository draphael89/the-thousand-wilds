import {map,painter,baseInk,hot} from './ink.js'

// A very long face and pointing ears read before the fire in its wake.
// Rows point south, southeast, east, northeast and north.
const masks=[
map(
'..p.........p..',
'..lv.......vl..',
'..llp.....pll..',
'..lvn..w..nvl..',
'..vpn.wwc.npv..',
'.wpnwwcwwccnpw.',
'.cwwcswwcscwwc.',
'.acwcwwcccwcba.',
'g.cnpwwccbbpc.g',
'o..kXkccbkXk..o',
'...cknccbnks...',
'....ccwccbb....',
'.....cwccb.....',
'.....bcwb......',
'......bkb......',
'.......k.......'
),
map(
'...........l....',
'..l.......lp....',
'..lv.....vlp....',
'...lv..w.vnp....',
'...lvwwclnp.....',
'...vwwwwcbb...w.',
'...ccwcwwcccwwc.',
'.wggccscwwcccb..',
'.ocwnkXccwccbk..',
'goccnkXnkccbkXk.',
'oo..bckpkwcbbk..',
'.a...bbccwccbb..',
'......sbcwcccb..',
'.........bcbkk..',
'...........kk...'
),
map(
'.....l.....l.....',
'....vl....vp.....',
'....lp...lvn.....',
'...lvp...vnp.....',
'...lvn..vnp...w..',
'..lvpnnvnp..wwc..',
'.lppnwwccwwwcc...',
'..vvwcwcscwwcc...',
'...gccnwwccwccb..',
'..goobnkkncccbb..',
'.go..cnkPXkcccb..',
'.og..cnknpkcwcccb',
'..o..bbscccccbbkk',
'...a.vpnssbbbnkk.',
'....nkk...skkk...'
),
map(
'........l......',
'...l...lp......',
'...lv.vnp.w....',
'...lpvnkwwcc...',
'..vlvnpccccb...',
'..lvvpwcbccbb..',
'.gplvknnbsbccc.',
'ogovvpvkksbbkk.',
'oo.ppvvppkk....',
'..vpnpvvvvn....',
'.pnnnpnppp.....',
'....k..p.......'
),
map(
'...v.......v...',
'...lv.....vl...',
'..lvn.....nvl..',
'..vvpbcccbpvv..',
'..vnppvllppnv..',
'.gvnvlvvvlvnvg.',
'ogppvvpnpvvppgo',
'oo.pvpnknpvp.oo',
'..vvppvvvppvv..',
'.ppnnvpnpvnnpp.',
'....npnknpn....',
'.......k.......'
)]
const bodies=[
map(
'.....lv....l....',
'....lvvp.vlp....',
'...lvllvlvplv...',
'..lvlvpnpvpvlp..',
'..pvvpnknnpvvp..',
'.vpvppnvpppvpp..',
'.pvpnnvvppnppnp.',
'.pnknvppnnpnnpp.',
'..nkpnknnpnkkpn.',
'...nkpppnnppkn..',
'....nkppnnnkn...',
'....vnknnnknp...',
'.......knk......'
),
map(
'.....lvvp...........',
'...lvvlvvp..l.......',
'..lvvppnppvvvp......',
'.pvpnpvvpplvvlvp....',
'.vpnnvppnlvpvvpn....',
'ppnknnnpvvppplpvp...',
'pnkkknppvpnpvpplpp..',
'.nnknvpnnnppppnvpn..',
'..nknppnkvppnnpppn..',
'...knnkkpnnppnknpnp.',
'.....nkkknpnknnnpn..',
'.........knknnknn...',
'..........p.nk..p...'
),
map(
'..................lv.....',
'...............vlvlvp.v..',
'...llvpppp..lvllvvplvlvp.',
'..lvppvvplvlvvpppvlvvppp.',
'.lvvnpvvvppvppvvlvppvppp.',
'.vvppppppppnnppvppnlvppv.',
'vvppnppnnnnnknpnnnppnppp.',
'ppnnnnnkkkkknknpppnppnn..',
'.pnnpkk....nknknnnnnkn...',
'..nkk.......kknnkknkk....',
'...............knk.......'
),
map(
'............lv...l..',
'..........vlvp.vlp..',
'.........vvvlpvvlp..',
'......vvvppvppppvp..',
'....vllvvnnpnnppnp..',
'...lvvvpvpnpnnpnpnn.',
'..lvppnppppnnnkpnn..',
'.lvvppppnnknpnnkk...',
'.vppnppnnknnnk......',
'ppnknnnpnkk.........',
'ppnkkpnnkn..........',
'.pnnknnkn...........',
'..nk..kk............'
),
map(
'..p...l..l...p..',
'.lv.vllvvlv.vl..',
'vlvppvvppvvppvl.',
'vpppvpnvvnpvppv.',
'.ppnvppnnppvnpp.',
'..pnppnvpnppnp..',
'..ppnpnvvnpnpp..',
'.lvvppnnnnppvvl.',
'.vppvppnnppvppv.',
'ppnnpppnnpppnnpp',
'pnkknppppppnkknp',
'.nk.knpvvpnk.kn.',
'.n...knppnk...n.',
'......nnnn......'
)]
const paw=map('.pn..','pnkk.','kkvkk')
const flameTips=[
map(
'..............P.P',
'...........PPPR..',
'...P..PRRPPP.....',
'..PRPPXPPrr...P..',
'RRRPPPr...RRP....',
'RRr......RP......',
'..rr..rRPP.......',
'....rRR..........'
),
map(
'..............P..',
'..P...PPP....RP..',
'..PRPPPRRPPPP....',
'.PRPXXPr..r......',
'RRPPRr......PRP..',
'Rr..rPP...PPr....',
'.....rRPPPR......',
'....Rr...........'
),
map(
'............RP...',
'....P.....PPR....',
'..rRPPrRPP.......',
'..RPPXXPPPR...PR.',
'.RPPPrr...RPPP...',
'RRr..............',
'..rr..RRPPR......',
'...rRR....RRP....'
)]
const feet=[
 [4,0,-4,0],[2,0,-3,1],[-1,0,0,3],[-4,0,3,1],[-4,0,4,0],[-2,1,3,0],[0,3,0,0],[3,2,-3,0]
]
const headPoints=[[0,-24],[6,-24],[12,-24],[7,-26],[0,-27]]
const rump=[[-7,-18],[-11,-16],[-12,-14],[-12,-10],[-5,-9]]
const cache=new Map()
export function prowler(m,z){
  const {view:v,side,beat,gait,stage,dash,pose,tired,fall}=z
  const wave=[0,0,1,1,1,2,2,0][beat], key=[v,side,wave,gait,pose].join('/')
  if(cache.has(key))return cache.get(key)
  const {p,put,stroke,limb}=painter(88,54,side,stage===2?{...baseInk,...hot}:baseInk)
  const low=fall?7:z.impact?4:tired?3:stage===2?3:stage?1:0
  const leap=dash?-4:0
  const lift=leap+low+(!m.walk?0:[0,1,1,0,0,-1,-1,0][gait])
  const [tailX,tailY]=rump[v]
  const [tx,ty]=[tailX-6+(v===4?-2:0),tailY+lift-(stage?10:dash?0:3)-wave]
  const tail=()=>{
    const root=v===0||v===4?-2:tailX+4
    limb([[root,tailY+lift+1],[tailX-3,tailY+lift+1],[tx-1,ty]],[4,4,2],'p','n')
    stroke('v',[[root,tailY+lift-1],[tailX-4,tailY+lift],[tx,ty-1]],1)
    put(flameTips[wave],tx-15,ty-4,true)
  }
  if(v<3)tail()
  const step=m.walk?feet[gait]:[0,0,0,0]
  const leg=(d,front)=>{
    const profile=v===2
    const near=d>0
    const sign=front?1:-1
    const run=step[near===front?0:2]
    const up=step[near===front?1:3]
    const x=profile?sign*8:v===0||v===4?d*5:sign*5+d*3
    const y=profile?d-1:Math.abs(2-v)===1?sign*(2-v)*2-3+d:sign*(2-v)*2-4
    const px=x+Math.round(run*[0,.6,1,.6,0][v])+(dash?sign*7:profile?d*3+1:front?d:-d)
    const py=Math.min(0,y+1+Math.round(run*(2-v)*.32))-up+leap
    const baseY=-12+lift+(front?1:0)
    const joint=front?-.6:1
    const knee=x+Math.round(joint*(profile?4:2)+run*.45)
    const kneeY=Math.min(py-3,baseY+5)
    limb([[x,baseY],[knee,kneeY],[px-1,py-2],[px,py-1]],[5,3,2,2],'p','k',!near)
    if(near)stroke('v',[[x-2,baseY],[knee-1,kneeY]])
    put(paw,px-1,py-2,false,!near)
  }
  if(!fall){leg(-1,false);leg(-1,true);leg(1,false);leg(1,true)}
  const body=bodies[v]
  put(body,-Math.floor(body.width/2),-18+lift)
  const [hx,hy]=headPoints[v]
  const shove=dash?3:stage===1?-2:0
  put(masks[v],hx-7+shove,hy+lift+(stage?2:0))
  if(v>=3)tail()
  const out=p.cropped()
  if(cache.size>=240)cache.delete(cache.keys().next().value)
  cache.set(key,out)
  return out
}

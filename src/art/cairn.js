import {map,painter,baseInk,hot} from './ink.js'

const stone={...baseInk, n:0x302841,p:0x554358,v:0x82676a,l:0xb1987c,b:0xffd08a,c:0xffef9b}
const crest=map(
'.....u.....u..........',
'...e.ei...e..i..e.....',
'....ieei.ie..e.ie..e..',
'..eiieeeieeieeiie.ie..',
'..diiiiiiiieeieeii....',
'..deiideiiiiiiieedi...',
'.iididdilleeiiiddii...',
'ied.didlvlvii.ddi.di..',
'.id.d.dvvvdi..dni..i..')
const masks=[
map(
'....llvlllbbbbllvvv...',
'..vlvvpppvvnllvvppnv..',
'.lvpnvlllvvnnnvvvpnnv.',
'lvppppvlvplllllllllpnn',
'lvpnnnppvvnnnnnnppnnnk',
'vpnnkknnnnkbcknnnnnnpk',
'ppnkknnnoogycgoonknnnn',
'.pknnnaogywkwygoanknk.',
'..vpkknnagykygaannknn.',
'...lvvppnngygnnnpppk..',
'....vppvvnnnnpppvnn...',
'.....vpplvvvvvppnk....',
'......kpnnpppnnkk.....',
'........nnkkknn.......'),
map(
'...llllllvlllllbbb....',
'.vlvvvvvpnvlvvvvvvlp..',
'lvppvvvlnpnnnvvvpvpvl.',
'vpgnnnpvpllllllllllvpn',
'vapngnpvvppppnnnnnnnpk',
'ppgpnppvnnnnnnbcknnpkk',
'nvaagnnvnkkkoogycgopnn',
'.nppnnnnknaogywkwygak.',
'..vppvpnkkknagykygnnk.',
'...vpnnvvnpnnnggnnpk..',
'....vppnnppllvpppvk...',
'.....knnnnnvvlvppk....',
'........knknpnnpk.....',
'............knnk......'),
map(
'...llvlllllvllbllv....',
'.vlvvppvvvpllllvvlv...',
'lvppvllvvvppvvvvvpvl..',
'lvlbvvvpvvvvvvpplllvv.',
'vvogppapnnpppppnvvnpn.',
'vpgoganvnnppppvknnkcg.',
'vpagnnvpkkppnnvnkogyw.',
'npnppgnppknnpnkkagwyk.',
'.nppnunnpnkknnkkkogyg.',
'..vpppnvppnvpppnnkono.',
'...nppnnnnppnvlvvpnk..',
'.....kpnnkknnppvvnk...',
'........nnknnnnppk....',
'............kknk......'),
map(
'...blllvlvlllvlvv.....',
'..lvvppvvnvlvvvvnlv...',
'.lvvpppvpnpplppvvlvp..',
'lvpppnbglnpnvppgvvpn..',
'vpgnnngbnkpnvgaogvnnk.',
'vplgppvpppppvggngpnnk.',
'vpggnpvppnnnpvbgapnnk.',
'npnppnvppnnnpvpgnnnnk.',
'.npvllvpnnknnppnpnnk..',
'..nppppnnknnpppnnnk...',
'...kpppppknpnnnnk.....',
'.....nknnpnpnkk.......',
'.......knkkk..........'),
map(
'....bllvlllllvvlv.....',
'..vlvvvlvpnvvvvvvlp...',
'.lvvppvllpnvvllvvvvp..',
'lvvppnvppbgvppnppvvpn.',
'vplppvvpgvagppvvnplpn.',
'vpgpnvpggnnggppvnnnpn.',
'vpgnpvpbgvagnvpvnapnn.',
'npnpnnnnpbgppnvnnnpnk.',
'.npppvvlvpnvvvvpppnk..',
'..vppppvvpnvppppppk...',
'...knnnnnknnnnnnnk....',
'.....kknnknnnkk.......',
'.......knkkk..........')
]
const fist=map(
'...llllllvv..',
'..lvvppnvvvp.',
'.lvpnngggppn.',
'.vnggnogagpn.',
'vvnggngaognn.',
'ppnnppgggnkn.',
'vvvpppnnnnkn.',
'vllvppppnnkn.',
'lvvpnlvppnkn.',
'vpnpnvppnnkn.',
'pnknnppknnkn.',
'vpkppnnknnk..',
'nnkkpppkkk...',
'..knnkkk.....')
const foot=map(
'...vvvpp...',
'..vppppn...',
'.vvpnvppn..',
'.pnnnppnk..',
'lvvlvppppk.',
'vpvppppnpk.',
'npnnnpnknk.',
'kkknnkkkk..')
const collar=map(
'..lllvvpppvvll...',
'.lvpvpnnpplvpll..',
'lvppppppvpppppvp.',
'vnnnvvplvvvnnnpp.',
'.pnpnnvllvpnnnp..',
'..nvvnpvvppvvk...',
'...nppnvvnppk....',
'....nknppnnk.....',
'....knnpnnpk.....',
'..vvpknnkkpvv....',
'..ppk....knpp....')
const heart=map('..lvvp..','.vbnllp.','ppnggnnk','ppoygank','.vnpppk.','..knnk..')
const cache=new Map()
export function cairn(m,z){
  const {view:v,side,stage,fall,impact,beat,tired,pose,gait}=z
  const bob=m.walk?[0,1,2,0,0,1,2,0][gait]:[0,0,1,1,1,0,-1,-1][beat]
  const height=fall?16:impact?7:tired?4:stage===2?-5:stage?-2:bob
  const swing=m.walk?[4,3,0,-3,-4,-2,0,2][gait]:0
  const key=[v,side,pose,gait,beat].join('/')
  if(cache.has(key))return cache.get(key)
  const {p,put,stroke,rect}=painter(74,72,side,stage===2?{...stone,...hot}:stone)
  const hand=(d,far=false)=>{
    const profile=v===2
    const delta=stage?d*2:beat>3?1:0
    const x=d*(profile?10:15)+swing*(far?-1:1)+(impact?6:0)
    const y=fall?-12:impact?-14:stage===2?-45+delta:stage?-35+delta:-23+height+(far?-3:0)+delta
    const X=x-6+(v===2?-3:0)
    put(fist,X,y,d===-1,far)
    rect('i',X+4,y,5,1)
    if(stage)stroke('P',[[X+3,y+4],[X+5,y+3],[X+8,y+5]],2)
  }
  hand(1,v===1||v===2)
  if(!fall){
    for(const d of [1,-1]){
      const x=7*d+Math.round(swing*d*.72)
      const lift=m.walk&&gait>=(d===1?1:5)&&gait<=(d===1?3:7)?3:0
      put(foot,x-5,-8-lift,d===-1,d>0)
    }
    put(collar,-8,-19+Math.round(height*.45))
    put(heart,-4,-15+Math.round(height*.6))
  }
  const y=-29+height
  put(masks[v],-11,y)
  put(crest,-12,y-6)
  for(const d of [-1,1]){
    const x=d*9
    stroke('d',[[x,y],[x+d,y+8],[x-d,y+11]])
    stroke('i',[[x-1,y-1],[x+d-1,y+5]])
  }
  hand(-1,v===3)
  const b=p.cropped()
  if(cache.size>200)cache.delete(cache.keys().next().value)
  cache.set(key,b)
  return b
}

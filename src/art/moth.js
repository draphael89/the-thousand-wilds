import {map,painter,baseInk,hot} from './ink.js'

// The upper wings open in three separately cut fans. The tails finish
// their downward turn a beat after the pearl has already risen.
const wide=map(
'.............lvvvl....',
'.........vlccwwwccl...',
'......vlcwbbllbbcwcl..',
'....vlwccclmffmclbwc..',
'...vlwlllbmhhfmvccccl.',
'..vcwlcbcnmffknccclwl.',
'..pcclcbcpnmnknllwcl..',
'.vcccllcccknkblccwl...',
'vllccwcbblllcccwcl....',
'lvbblllcclccwwcl......',
'pcccwcclbbcccl........',
'ppvlccccwclvp.........',
'npvplvllvp............',
'knnpvvnp..............',
'kkpnn.................')
const up=map(
'.............l...',
'...........vlc...',
'.........vlcwc...',
'........vcccwl...',
'.......lwcclcc...',
'.....vlwbbllll...',
'....vwwbclfmpl...',
'...vlwbbplhhmn...',
'...lcwclpffnmp...',
'..vclwcccpmnpl...',
'..vccbbblpnpcl...',
'..pwwcllcbbcl....',
'.pvcccccllclv....',
'.vllcccbccwp.....',
'.pvlllbbclv......',
'.ppvllllvp.......',
'..pvpvp..........')
const down=map(
'..pvvv.............',
'.plcwclvvv.........',
'vbbccwwcclvv.......',
'.vlbcclplcbclv.....',
'..vvllbmfmclbcl....',
'....vlmhfopccbc....',
'......lmnpvclwc....',
'.......vppvllbc....',
'..........vvcll....',
'.............vv....')
const lower=map(
'..plclp....',
'.vbcwwllp..',
'.vcccpfbcv.',
'..llccmhcp.',
'...vbccmlv.',
'.....vllbv.',
'.......pcl.',
'........ll.',
'.........v.')
const faceS=map(
'...c...c...',
'..w.c.c.w..',
'..clpplc...',
'...vcncv...',
'..vnkkknv..',
'.vnnpvpnnv.',
'.pnrRRRrnp.',
'..rRXPPRr..',
'.nrPXwPPrn.',
'.knrRPPrnk.',
'..knrrrnk..',
'...kpvpkn..',
'...knvnk...',
'....knk....',
'.....k.....')
const faceE=map(
'......c..c.',
'.....ww.c..',
'....vclc...',
'...nvblcw..',
'..npvpkcb..',
'..ppnnkkk..',
'.pnnrRPr...',
'.pnrPXPPr..',
'.pkrPXwPr..',
'..nkRPPrr..',
'.kkknrrk...',
'.kknnkk....',
'.pnnk......',
'..pk.......')
const faceSE=map(
'....c....w.',
'..w..v..c..',
'...clvccl..',
'...vcbpcv..',
'..pnpvkkp..',
'..nnnkpvnp.',
'.pnprRRPpn.',
'.nnrPXwPRr.',
'..nrPXwPRr.',
'.knnrRPPr..',
'..pnnrrnk..',
'...knvnk...',
'...knnk....',
'....kk.....')
const faceN=map(
'..c.....c..',
'..cc...cc..',
'...vllllv..',
'..lclvlcl..',
'.plpvppvlp.',
'.vppnpnppv.',
'ppnrRRRrnpp',
'vpnrPXRrnpv',
'.nnrPPRrnn.',
'..vnrRrnv..',
'..knvvvnk..',
'..pnnknnp..',
'...knnnk...',
'....knk....',
'.....k.....')
const faceNE=map(
'......c.w..',
'....clcc...',
'...vblclc..',
'..vcclvcb..',
'..vplpnpp..',
'..npnnnnn..',
'.vpprRRpn..',
'.pnrPXRnn..',
'.pnrPPrnp..',
'..nprRrnk..',
'..knpnnk...',
'.pkvnkk....',
'..pnnk.....',
'...kk......')
const face=[faceS,faceSE,faceE,faceNE,faceN]
const sliver=map(
'......l.',
'.....cl.',
'....lwc.',
'..vlcwl.',
'..vcclp.',
'.vlcbl..',
'.vlbvp..',
'.pvlp...',
'..vp....')
const normal=baseInk
const cache=new Map()
export function moth(m,z,tick){
  const {view:v,side,stage,impact,tired,fall}=z
  const beat=Math.floor((tick+m.seed%17)/4)%8
  const fan=stage===1?2:stage===2?0:fall||tired?3:[0,0,1,2,2,1,3,1][beat]
  const bob=[-3,-2,0,2,2,1,-1,-3][beat]
  const y=fall?-10:stage===2?-32:tired?-19:-26+bob
  const key=[v,side,fan,y,stage,beat,impact].join('/')
  if(cache.has(key))return cache.get(key)
  const {p,put,stroke}=painter(66,80,side,stage===2?{...normal,...hot}:normal)
  const wing=(d,far)=>{
    const dir=v===2&&d===1?-1:d
    const fold=far&&v!==0&&v!==4
    const a=fold?(fan===1||fan===2?sliver:up):[wide,up,sliver,down][fan]
    const root=dir*(fold?0:2)
    const dy=y+(fold?-3:0)
    const h=a===wide?13:a===down?3:a.height-3
    put(a,dir===1?root:root-a.width+1,dy-h,d===-1||dir<0,fold)
    const tail=dir*(fan===2?2:fold?3:5)
    stroke('p',[[0,y],[tail,dy+2]],3)
    put(lower,dir<0?tail-lower.width:tail,dy-1,dir<0,fold)
    const bend=[0,2,4,5,4,3,0,-2][beat]
    const x=tail+dir*7
    stroke('v',[[x,dy+6],[x+dir*2,dy+11],[x+dir*(5+bend),dy+15],[x+dir*(7+bend),dy+12]],2)
    stroke('h',[[x,dy+6],[x+dir*2,dy+11],[x+dir*(5+bend),dy+14],[x+dir*(7+bend),dy+12]])
  }
  if(v!==4)for(const d of [-1,1]){
    const x=d*3+(v===0?0:2)
    stroke('c',[[d,y-5],[x,y-10],[x+d*3,y-11]])
    stroke('w',[[x+d*2,y-12],[x+d*3,y-12]])
  }
  wing(1,true)
  wing(-1,false)
  put(face[v],-5,y-8)

  if(cache.size>=180)cache.delete(cache.keys().next().value)
  const result=p.cropped()
  cache.set(key,result)
  return result
}

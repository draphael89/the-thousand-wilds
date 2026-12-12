// Native and nearest-enlarged hand-authored poses. The same functions
// produce battle frames. No asset or sprite sheet is loaded by the game.
import {PNG} from 'pngjs'
import {resolve,join} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import {poses} from '../src/art/ink.js'
import {actors} from '../src/play/valley.js'
import {moves} from '../src/play/patterns.js'
const out=resolve(process.argv[2]||'dist/art')
mkdirSync(out,{recursive:true})
const table={fox:'prowler',moth:'moth',cairn:'cairn',hart:'hart',saint:'saint',silk:'silk',vesper:'vesper'}
const kind=process.argv[3]||'fox'
const keeper=kind==='keeper'
const draw=keeper?(await import('../src/traveller.js')).traveller:(await import('../src/art/'+table[kind]+'.js'))[table[kind]]
const action={fox:'pounce',moth:'spray',cairn:'crush',hart:'charge',saint:'fist',silk:'wheel',vesper:'torrent'}[kind]
const SIZE=keeper?12:actors[kind].size
const scale=process.argv[4]?Number(process.argv[4]):SIZE>16?3:5
const w=SIZE>24?228:SIZE>16?160:70,h=SIZE>24?160:SIZE>16?130:56
const bg=[0x334b43,0x9a7956,0x26233f,0xe2bc81,0x9fbbb6]
const frames=(anim,dir,n)=>{
  const a=dir*Math.PI/4
  if(keeper) {
    const [kind,index=0,t=0]=Array.isArray(anim)?anim:[]
    return draw({tick:n*8,dx:Math.sin(a),dy:Math.cos(a)*.78,moving:anim==='walk',stride:n*2.93,
      hunt:{phase:'duel',action:kind?{kind,index,t}:null}})
  }
  const m={kind,seed:0,hp:10,dx:Math.sin(a),dy:Math.cos(a)*.78,move:{...moves[action],id:action},
    plan:1,phase:1,state:anim,walk:anim==='walk'||anim==='rush',stride:n*2.71,
    time:anim==='tell'?(n===1?moves[action].tell-2:8):n,dead:anim==='fall'?n:0}
  const z=poses(m,n*8)
  return draw(m,z,n*8)
}
function sheet(data,cols,zoom,bottom,mode='color'){
  const image=new PNG({width:cols*w*zoom,height:Math.ceil(data.length/cols)*h*zoom})
  const col=(x,y,c)=>{
    const i=(y*image.width+x)*4
    for(let a=0;a<zoom;a++)for(let b=0;b<zoom;b++){
      const j=i+(b*image.width+a)*4
      image.data[j]=c>>16;image.data[j+1]=c>>8;image.data[j+2]=c;image.data[j+3]=255
    }
  }
  for(const [i,p] of data.entries()){
    const X=i%cols*w,Y=Math.floor(i/cols)*h
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const a=x-w/2+p.ax, b=y-h+bottom+p.ay
      const c=a>=0&&b>=0&&a<p.w&&b<p.h?p.color[b*p.w+a]:0
      let tone=bg[Math.floor(i/cols)%bg.length]
      if(c)tone=mode==='silhouette'?0x101520:((c&255)<<16)|(c&0xff00)|((c>>16)&255)
      col((X+x)*zoom,(Y+y)*zoom,tone)
    }
  }
  return image
}
const save=(id,png)=>writeFileSync(join(out,kind+'-'+id+'.png'),PNG.sync.write(png))
const still=Array.from({length:8},(_,i)=>frames('sleep',i,0))
const base=SIZE>16?16:10
save('idle',sheet(still,4,scale,base))
save('native',sheet(Array(4).fill(still).flat(),8,1,base))
save('silhouette',sheet(still,4,scale,base,'silhouette'))
const cycle=keeper?['sleep',['cut',0,1],['cut',0,4],['dash',0,7],['dash',0,11],['mirror',0,2],['flare',0,4],['answer',0,2]]:['sleep','walk','tell','tell','rush','rest','stunned','fall']
const line=[2,1,0].flatMap(i=>cycle.map((s,j)=>frames(s,i,[1,4,0,1,3,4,9,7][j])))
save('motion',sheet(line,8,Math.min(SIZE>16?1:3,scale),base))
console.log(kind,still.map(v=>v.w+'×'+v.h).join(' '))

if(keeper){
const steps=[2,1,0,4].flatMap(i=>Array.from({length:8},(_,n)=>frames('walk',i,n)))
save('run',sheet(steps,8,3,base))
}

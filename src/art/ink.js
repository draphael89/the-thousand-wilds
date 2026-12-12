// A small cel painter on the same unlit Brush as the scenery. Offsets in
// poses are relative to the feet. Each glyph is a solid cluster tone.
import {Brush} from '../brush.js'
export const baseInk={
  k:0x18152e,n:0x292046,p:0x443062,v:0x654589,l:0x9b79b9,
  s:0x8f6b77,b:0xcaa498,c:0xffe6b5,w:0xfffbdf,
  a:0x904337,o:0xe78732,g:0xffca52,y:0xffef8b,
  t:0x1d4150,m:0x2c7777,f:0x4fc5ae,h:0xa1ffde,
  r:0x851543,R:0xd82253,P:0xff5585,X:0xffb5c0,
  j:0x17262e,d:0x2f4845,i:0x608747,e:0xb1d647,u:0xfff487,
}
export const hot={p:0x6c2958,v:0x9a315d,l:0xf5849b,f:0xff5a67,h:0xffe8aa,P:0xff3871,X:0xffebaf}
export function map(...raw){
  const rows=typeof raw[0]==='string'?raw:raw[0]
  const width=Math.max(...rows.map(v=>v.length))
  const runs=[]
  for(let j=0;j<rows.length;j++){
    const row=rows[j].padEnd(width,'.')
    for(let x=0;x<width;){
      const glyph=row[x]
      let end=x+1
      while(end<width&&row[end]===glyph)end++
      if(glyph!=='.')runs.push([x,j,end-x,glyph])
      x=end
    }
  }
  return {width,height:rows.length,runs}
}

const dim={w:'c',c:'b',b:'s',s:'p',l:'v',v:'p',p:'n',n:'k',h:'f',f:'m',m:'t',y:'g',g:'o',o:'a',a:'n',
  X:'P',P:'R',R:'r',e:'i',i:'d',d:'j'}
export function painter(w,h,sign=1,colors=baseInk,anchor=h-12,material='beast') {
  const p=new Brush(w,h,Math.floor(w/2),anchor)
  const round=Math.round
  function pen(g){
    if(colors[g]===undefined)throw Error('Missing ink '+g)
    const hi='wyhXu'.includes(g),lo='knjtr'.includes(g)
    return p.ink(colors[g],material,hi?-.34:lo?.38:0,hi?-.67:lo?.2:-.22,1,hi?.4:'Pgf'.includes(g)?.14:0)
  }
  function put(m,x,y,mirror=false,far=false){
    for(const [u,v,len,t] of m.runs){
      const col=far?dim[t]??t:t
      const left=mirror?m.width-u-len:u
      pen(col).rect(sign*(round(x)+left)-(sign<0?len-1:0),round(y)+v,len,1)
    }
  }
  function stroke(g,points,width=1){
    pen(g)
    for(let i=1;i<points.length;i++)p.line(sign*points[i-1][0],points[i-1][1],sign*points[i][0],points[i][1],width)
  }
  function dot(g,x,y){pen(g).dot(sign*x,y)}
  function rect(g,x,y,w,h){pen(g).rect(sign*x-(sign<0?w-1:0),y,w,h)}
  function fill(g,points){pen(g).poly(points.map(([x,y])=>[x*sign,y]))}
  // Place the ridges along the segment, never interpolate between poses.
  function limb(points,widths,sun,shade,far=false) {
    const dark=far?(dim[shade]||shade):shade,lit=far?(dim[sun]||sun):sun
    for(let i=1;i<points.length;i++){
      const [x0,y0]=points[i-1],[x1,y1]=points[i]
      const steps=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1)
      const horizontal=Math.abs(x1-x0)>Math.abs(y1-y0)
      for(let j=0;j<=steps;j++){
        const t=j/steps
        const w=round(widths[i-1]*(1-t)+widths[i]*t)
        const x=round(x0+(x1-x0)*t), y=round(y0+(y1-y0)*t)
        const left=horizontal?x:x-(w>>1),top=horizontal?y-(w>>1):y
        rect(dark,left,top,horizontal?1:w,horizontal?w:1)
        if(w>1)rect(lit,left,top,horizontal?1:w-1,horizontal?w-1:1)
      }
    }
  }
  return {p,put,stroke,dot,rect,fill,limb,pen}
}
export function facing(m){
  const q=Math.round(Math.atan2(m.dx,m.dy/.78)*4/Math.PI)
  return [Math.abs(q),q<0&&q!==-4?-1:1]
}
export function poses(m,tick){
  const state=m.state
  const stage=state==='tell'?(m.time>=m.move.tell-9?2:1):0
  const dash=state==='rush'
  const fall=state==='fall'
  const rest=state==='rest'
  const braced=state==='stunned'
  const impact=rest&&m.time<8
  const tired=braced||rest&&!impact
  const beat=Math.floor((tick+(m.seed%41))/8)%8
  const gait=m.walk?Math.floor(m.stride/2.7)%8:0
  const blink=!stage&&!dash&&beat===7&&tick%83<8
  const [view,side]=facing(m)
  return {state,view,side,beat,gait,stage,dash,tired,impact,fall,blink,
    pose:fall?10+Math.min(2,Math.floor(m.dead/4)):stage?stage:dash?3:impact?4:tired?5:m.walk?6:state==='change'?7:0}
}

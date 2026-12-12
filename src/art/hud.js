import {letters,measure} from './letters.js'
import { maxHealth,capacity,stepTime,mendCost } from '../play/gifts.js'
import {map} from './ink.js'
import {halo} from './battle.js'

// Brass fixtures, a dark recess and facets large enough to count at 1×.
const copper=0xbe803e,sun=0xffd56a,milk=0xfff3bb,wood=0x392032,edge=0x161626,slate=0x203344,
  dull=0x5e5853,aqua=0x87eddb
const inlay={
  k:edge,p:wood,b:copper,g:sun,w:milk,s:slate,d:dull,v:0x483353,
  R:0xb6284a,r:0x722040,h:0xf44b45,c:0xff986a,x:0x89ffeb
}
const heart=map(
 '.kkk.kkk.',
 'kchhkhhRk',
 'kCwhhhhRk',
 'kchhhhRRk',
 '.kRhhRRk.',
 '..kRRrk..',
 '...krk...',
 '....k....'
)
inlay.C=0xffd9a1
const setting=map(
 '....kgk....',
 '...kgwgk...',
 '..kbgwgpk..',
 '.kkggggbkk.',
 'kgwggwggwgk',
 '.kkbgggbkk.',
 '..kpbgpbk..',
 '...kbgpk...',
 '....kbk....'
)
const drop=map('...k...','..kgk..','..kwk..','.kgwgk.','kgwwggk','kgwggbk','kgggbbk','.kbbbk.','..kkk..')
const chip=map('.kbk.','kbgbk','kgwgk','kbgbk','.kbk.')
function plate(p,m,x,y,colors){
  for(const [u,v,w,g] of m.runs)p.ink(colors[g]??edge,'magic').rect(x+u,y+v,w,1)
}
const unlit={k:edge,b:0x544248,g:0x473542,w:0x786456,h:0x482b42,c:0x584056,R:0x342239,r:wood,C:dull}
const raised={...inlay,w:0xffffff,g:0xfff7a2,b:0xf3ab36}
const prism={...inlay,g:0x76d3c0,b:0x287281,w:0xc6ffff}
function stripe(p,c,x,y,w,h=1){p.ink(c,'magic').rect(x,y,w,h)}
function pin(p,c,x,y){p.ink(c,'magic').dot(x,y)}

export function vitals(frame,c,reduce=false,keys=true){
  const n=maxHealth(c.run),limit=capacity(c.run)
  const p=frame,w=Math.max(n*10,limit*8)+7
  const t=reduce?0:c.clock
  const y=9+(c.flinch>6&&!reduce?1:0)
  // Bevel around the row. The lower rail tapers after the fourth cell.
  stripe(p,edge,17,y-3,w+11,14)
  stripe(p,edge,18,y-2,w+11,12)
  stripe(p,slate,17,y-2,w+10,12)
  stripe(p,copper,17,y-2,w+10)
  stripe(p,wood,17,y+9,w+10)
  stripe(p,copper,17,y+10,w+9)
  for(let i=0;i<n;i++){
    const x=29+i*10
    plate(p,heart,x,y,i<c.hp?inlay:unlit)
    if(i===c.hp&&t-c.lastHurt<13)plate(p,heart,x,y,raised)
    if(c.hp<=2&&i<c.hp&&t%52<16)pin(p,milk,x+5,y+2)
  }
  stripe(p,edge,22,y+11,limit*8+11,7)
  stripe(p,wood,21,y+11,limit*8+11,5)
  stripe(p,copper,21,y+16,limit*8+10)
  for(let i=0;i<limit;i++)plate(p,chip,30+i*8,y+11,i<c.light?i<4?raised:prism:unlit)
  stripe(p,sun,60,y+10,1,7)
  if(c.action?.kind==='mirror'&&c.action.stake&&c.action.t<=12)plate(p,chip,30+c.light*8,y+11,prism)
  if(keys&&(c.court||c.combat||c.light>=mendCost(c.run))&&c.phase!=='released'){
    const ty=y+21
    stripe(p,edge,7,ty-2,86,11)
    stripe(p,wood,9,ty-1,82,9)
    const glow=c.light>=4
    const heal=c.dew&&c.hp<n&&c.light>=mendCost(c.run)
    letters(p,11,ty,'F',glow?milk:0xb78b5b,1,false)
    letters(p,20,ty,'CAST',glow?sun:0xb7a399,1,false)
    stripe(p,copper,47,ty,1,7)
    letters(p,52,ty,'R',heal?milk:0x86a39c,1,false)
    letters(p,62,ty,'HEAL',heal?aqua:0xb7a399,1,false)
  }
  if(c.court){
    const u=32+limit*8
    stripe(p,edge,u-3,y+10,13,6)
    stripe(p,edge,u-2,y+16,10)
    plate(p,drop,u,y+9,c.dew?prism:unlit)
    if(c.dew&&c.light>=4&&c.hp<n)pin(p,milk,u+6,y+10)
  }
  // A broken sundial cradles the fourth light.
  const x=16,u=y+6
  p.ink(edge,'magic').oval(x,u,12,12)
  p.ink(copper,'magic').oval(x,u,11,11)
  p.ink(slate,'magic').oval(x,u,10,10)
  p.ink(edge,'magic').oval(x,u,8,8)
  halo(p,x,u,9,c.dash?aqua:sun,-2.96,2.75*(1-c.dash/stepTime(c.run)),1,1)
  halo(p,x,u,9,c.mirror?dull:aqua,.18,2.75*(1-c.mirror/40),1,1)
  plate(p,setting,x-5,u-4,c.light>=4?raised:c.light>0?inlay:unlit)
  if(c.light>=4){
    const a=t*.08
    pin(p,milk,x+Math.cos(a)*7,u+Math.sin(a)*7)
    pin(p,milk,x-Math.cos(a)*7,u-Math.sin(a)*7)
  }
  for(const d of [-1,1]){
    plate(p,chip,x-2,u+d*11-2,d===1?c.mirror?unlit:prism:c.dash?unlit:inlay)
  }
}

export function lifeBar(frame,c){
  const m=c.foes[0]
  const p=frame,t=c.clock
  const label=c.court.name.toUpperCase().replace(/^THE /,'')
  const width=measure(label,2),w=184, start=240-Math.floor((width+w+22)/2),x=start+width+22,y=277
  stripe(p,edge,start-8,y-5,width+19,14)
  stripe(p,wood,start-6,y-4,width+16,12)
  letters(p,start,y-2,label,m.phase===2?0xffe2ca:milk,2,false)
  stripe(p,copper,start-5,y-4,width+13)
  stripe(p,copper,start-5,y+7,width+13)
  for(const d of [-1,1])plate(p,chip,d<0?start-10:start+width+7,y-1,m.phase===2?raised:inlay)
  stripe(p,edge,x-4,y-3,w+8,10)
  stripe(p,copper,x-3,y-2,w+6,8)
  stripe(p,wood,x-2,y-1,w+4,6)
  const fill=Math.ceil(m.hp*w/m.max)
  stripe(p,m.hurt?0xffc7a4:m.phase===2?0xd83577:0xe44545,x,y,fill,3)
  stripe(p,m.hurt?milk:0xff8d6c,x,y,fill)
  stripe(p,0xb62453,x,y+3,fill)
  if(fill)stripe(p,milk,x+fill-1,y,1,3)
  for(let i=0;i<=4;i++){
    const dx=x+Math.round(w*i/4)
    if(i===0||i===4)plate(p,setting,dx-5,y-2,raised)
    else {pin(p,sun,dx,y-1);pin(p,copper,dx,y);pin(p,copper,dx,y+3)}
  }
}

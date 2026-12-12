import {TAU, PITCH, offset, distance, direction, clamp} from './space.js'
const d=Math.PI/180

// All warning geometry below doubles as collision geometry. Tells track for
// the early beats, then plant. Player feet never take damage from a sprite.
export const moves={
  pounce: {shape:'lane', tell:31, lock:16, range:86, radius:10, speed:6.25, rest:44, harm:1},
  spray: {shape:'fan', tell:38, lock:18, count:3, spread:21, speed:2.15, radius:4, rest:57, harm:1},
  crush: {shape:'disc', tell:48, lock:23, radius:36, range:26, rest:65, harm:2},
  charge:{shape:'lane', tell:52, lock:27, range:450, radius:17, speed:7.3, rest:48, harm:2},
  rake:{shape:'arc', tell:31, lock:18, radius:65, span:122, rest:39, harm:1},
  briars:{shape:'garden', tell:48,lock:29,count:5,radius:23,rest:49,harm:1},
  tremor:{shape:'ring',tell:49,lock:21,radius:18, speed:2.05, rest:47,harm:1},
  fist:{shape:'disc',tell:43,lock:30,range:117,radius:29,rest:35,harm:2},
  crushLine:{shape:'row',tell:51,lock:32,radius:23,count:5,rest:53,harm:2},
  shards:{shape:'fan',tell:35,lock:16,count:5,spread:16,speed:2.48,radius:5,rest:54,harm:1},
  flight:{shape:'lane',tell:41,lock:24,range:225,radius:14,speed:8,rest:40,harm:2},
  wheel:{shape:'fan',tell:44,lock:21,count:14,spread:360/14,speed:1.85,radius:5,rest:45,harm:1},
  blossoms:{shape:'garden',tell:51,lock:33,count:6,radius:24,rest:37,harm:1},
  comets:{shape:'fan',tell:45,lock:18,count:7,spread:15,speed:2.54,radius:5,rest:44,harm:1},
  torrent:{shape:'ray',tell:55,lock:34,count:3,spread:31,range:420,radius:12,rest:46,harm:2},
  talon:{shape:'arc',tell:34,lock:21,radius:79,span:178,rest:36,harm:2},
  skyfall:{shape:'garden',tell:48,lock:27,count:7,radius:24,rest:33,harm:1},
  eclipse:{shape:'ring',tell:43,lock:19,radius:23,speed:2.48,rest:43,harm:2},
}

const spring=['charge','rake','briars','charge','tremor']
const bloom=['briars','charge','rake','tremor','charge','briars','charge','rake']
const hands=['crushLine','shards','tremor']
const hours=['torrent','skyfall','comets']
const night=['eclipse','torrent','skyfall']

// The history establishes an opening variation. Subsequent decisions depend
// on where the player is standing, which traps remain, and the last cast.
// Called repeatedly during approach, so only startTell may commit a choice.
function variation(m) {
  const history=m.cause==='flood'?1:m.cause==='exodus'?2:0
  return ((m.seed>>>7)+history+(m.phase-1))%3
}

function closest(point,marks,min=0,max=Infinity){
  let best=null
  for(const mark of marks){
    if(mark.spent)continue
    const r=distance(mark,point)
    if(r>=min&&r<max){best=mark;max=r}
  }
  return best
}

export function nextMove(m,s,c){
  if(!m.boss)return {fox:'pounce',moth:'spray',cairn:'crush'}[m.kind]
  const range=s?distance(m,s):90, v=variation(m)
  const n=m.plan,last=m.previous,second=m.phase===2
  if(m.kind==='hart'){
    const seq=second?bloom:spring,attack=seq[n%seq.length]
    // A pinned Hart fights with its head. An unbroken rack sets down
    // roots under a close pursuer first. The opening charge is invariant.
    if(!second&&attack==='rake'&&!m.opened&&range<80)return 'briars'
    if(n&&attack==='briars'&&last==='briars')return range<66?'rake':'tremor'
    return attack
  }
  if(m.kind==='saint'){
    if(!n&&!second)return 'fist'
    if(range>111&&last!=='shards')return 'shards'
    if(s&&last!=='fist'&&closest(s,c?.court?.marks||[],0,25))return 'fist'
    const hand=hands[(v+Math.floor(n/2))%3]
    if((second?n%3===1:n%2===0)&&last!=='fist')return 'fist'
    if(hand===last)return range<70&&last!=='tremor'?'tremor':last==='crushLine'?'shards':'crushLine'
    return hand
  }
  if(m.kind==='silk'){
    if(last==='blossoms')return 'flight'
    // Once the second wings open, a pursuer under them gets a sudden
    // dive after the first volley. Retreat and she must weave at range.
    if(second&&n===1&&(last==='shards'||last==='wheel'))return range<69?'flight':'blossoms'
    if(range>118)return last==='shards'?'flight':'shards'
    if(last==='flight')return (n+v)%2?'wheel':'shards'
    if(range<69&&(!n&&v===2||last==='wheel'||last==='shards'))return 'blossoms'
    if(second&&!n)return v?'wheel':'flight'
    if(!n)return v?'shards':'blossoms'
    return (n+v)%2?'blossoms':'flight'
  }
  // The wyrm steals each guardian's lesson. A fire lane leaves a shadow,
  // a charge can strike a missing hour, and a spread has an open sector.
  if(!n){
    if(second)return night[v]===last?'wheel':night[v]
    return range<62&&v===0?'talon':hours[v]
  }
  if(last==='torrent')return 'charge'
  if(last==='charge')return second?(n%5===0?'skyfall':'eclipse'):range<61?'talon':'comets'
  if(last==='skyfall')return range<67?'talon':second?'wheel':'charge'
  if(last==='eclipse')return range<76?'wheel':'skyfall'
  if(last==='wheel')return 'torrent'
  if(last==='talon')return second||v!==2?'torrent':'comets'
  return range>112?'skyfall':'torrent'
}

export function startTell(m,run,s,c){
  const id=nextMove(m,s,c), move=moves[id]
  const slow=run.mode==='story'?1.23:1
  const speed=m.phase===2?.85:1
  const tempo=1/(1+Math.min(.18,run.cycle*.045))
  const tell=Math.max(25,Math.round(move.tell*slow*speed*tempo))
  const side=((m.seed>>>4)+m.plan+m.phase)%2?1:-1
  m.move={...move,id,tell,lock:Math.round(tell*move.lock/move.tell),zones:[],side,
    marks:c?.court?.marks||[]}
  m.previous=id
  m.state='tell'
  m.time=0
  m.plan++
}

function pathLength(start,ang,max,canWalk){
  for(let r=2;r<=max;r+=2) {
    const p=offset(start,ang,r)
    if(!canWalk(p.x,p.y))return r-2
  }
  return max
}

// Find the first intact plate that the swept line actually crosses. Use a
// projection on the ground, not screen pixels. The end of the drawn lane is
// also the physical stop, so a player can stand in its lee.
function meetMark(z,marks,cover=false){
  const dx=Math.cos(z.angle),dy=Math.sin(z.angle)
  let hit=null,limit=distance(z,z.end)
  for(const p of marks){
    if(p.spent)continue
    const x=p.x-z.x,y=(p.y-z.y)/PITCH
    const along=x*dx+y*dy
    if(along<36||along>limit||Math.abs(dy*x-dx*y)>p.r+6)continue
    hit=p;limit=along
  }
  if(hit)z.end=offset(z,z.angle,cover?limit-hit.r-z.r-5:limit)
  return hit
}

export function aimTell(m,target,canWalk) {
  const a=m.move, ang=direction(m,target),dist=distance(m,target)
  const {marks=[],side=1}=a
  const here={x:m.x,y:m.y}
  const strike=(p,r)=>({type:'disc',x:p.x,y:p.y,r})
  const lane=(theta,reach)=>({type:'lane',...here,angle:theta,r:a.radius,
    end:offset(m,theta,pathLength(m,theta,reach,canWalk))})
  const fan=(v)=>Array.from({length:a.count},(_,i)=>v(ang+d*a.spread*(i-(a.count-1)/2)))
  a.angle=ang;a.mark=null
  if(a.shape==='lane'){
    const l=m.kind==='hart'?a.range:m.boss?clamp(dist+72,96,a.range):clamp(dist+32,48,a.range)
    const path=lane(ang,l)
    if(a.id==='flight'||m.kind==='vesper')a.mark=meetMark(path,marks)
    a.zones=[path]
  }else if(a.shape==='ray'){
    a.zones=fan(t=>lane(t,a.range))
    for(const ray of a.zones){
      const hit=meetMark(ray,marks,true)
      if(hit)a.mark=hit
    }
  }else if(a.shape==='disc'){
    const spot=offset(here,ang,Math.min(dist,a.range))
    if(a.id==='fist')a.mark=closest(spot,marks,0,21)
    a.zones=[strike(a.mark||spot,a.radius)]
  }else if(a.shape==='ring'){
    a.zones=[strike(here,a.radius)]
  }else if(a.shape==='arc'){
    a.zones=[{type:'arc',...here,r:a.radius,span:a.span*d,angle:ang}]
  }else if(a.shape==='fan'){
    const bolt=t=>({type:'bolt',...here,r:a.radius,angle:t,end:offset(m,t,Math.min(65,dist))})
    if(a.id==='wheel'){
      // An incomplete wheel leaves two feathers of open space to one side.
      // The first projectile always points down the committed bearing.
      a.zones=[]
      for(let i=0;i<a.count;i++)if(i!==2&&i!==3)a.zones.push(bolt(ang+side*TAU*i/a.count))
    }else a.zones=fan(bolt)
  }else if(a.shape==='row'){
    const center=offset(here,ang,Math.min(155,dist))
    // Palms land at indices 1 and 3. The wider gap between one palm and
    // the centre is also the gap in the returning sweep.
    const slots=side===1?[-104,-52,0,84,136]:[-136,-84,0,52,104]
    a.zones=slots.map(r=>strike(offset(center,ang+Math.PI/2,r),a.radius))
  }else if(a.shape==='garden'){
    a.zones=[strike(target,a.radius)]
    const add=q=>{
      if(canWalk(q.x,q.y))a.zones.push(strike(q,a.radius))
    }
    if(a.id==='briars'){
      for(let i=1;i<a.count;i++)add(offset(target,ang+TAU*(i-1)/(a.count-1)+m.plan*.71,73+(i%2)*21))
      return
    }
    // Leave a path to the next usable pearl or shadow. Even at the
    // perimeter there is an inward escape once all plates are spent.
    a.mark=closest(target,marks,48)
    const gap=direction(target,a.mark||{x:240,y:m.kind==='vesper'?179:169})
    if(a.id==='blossoms'){
      for(const depth of [31,92]){
        const centre=offset(target,gap,depth)
        for(const dir of [-1,1])add(offset(centre,gap+Math.PI/2,dir*56))
      }
      add(offset(target,gap,-65))
    }else{
      for(let i=0;i<6;i++)add(offset(target,gap+TAU*(i+1.5)/8,79))
    }
  }
}

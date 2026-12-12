// Ground distances use the same oblique projection as movement in sim.js.
// Actor positions are projected world pixels. Directions and speeds are on
// the ground plane. Render and round only after stepping the simulation.
export const PITCH = 0.78
export const TAU = 2 * Math.PI
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi))
export const length = (x,y) => Math.hypot(x,y/PITCH)
export const distance = (a,b) => length(a.x-b.x,a.y-b.y)
export const direction = (a,b) => Math.atan2((b.y-a.y)/PITCH,b.x-a.x)
export const offset = (origin,angle,reach) => ({
  x:origin.x+Math.cos(angle)*reach,
  y:origin.y+Math.sin(angle)*reach*PITCH,
})
export const turn = (a,b) => Math.atan2(Math.sin(b-a),Math.cos(b-a))
export const angleOf = a => Math.atan2(a.dy/PITCH,a.dx)
export function face(a,ang){
  a.dx=Math.cos(ang);a.dy=Math.sin(ang)*PITCH
}
export function aimAt(a,b,limit=Math.PI) {
  const ang=angleOf(a)
  face(a,ang+clamp(turn(ang,direction(a,b)),-limit,limit))
}
export function slide(actor, canWalk, dx, dy, glide=true) {
  const {x,y}=actor
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/1.75))
  dx/=steps;dy/=steps
  for(let i=0;i<steps;i++){
    const u=actor.x+dx, v=actor.y+dy
    if(canWalk(u,v)){actor.x=u;actor.y=v}
    else if(glide&&dy&&dx&&canWalk(u,actor.y))actor.x=u
    else if(glide&&dy&&dx&&canWalk(actor.x,v))actor.y=v
    else break
  }
  return length(actor.x-x,actor.y-y)
}
export const go = (actor,canWalk,ang,speed,glide=true) =>
  slide(actor,canWalk,speed*Math.cos(ang),speed*Math.sin(ang)*PITCH,glide)
export function visible(from,to,canWalk,skip=0){
  const n=Math.ceil((distance(from,to)-skip)/4)
  for(let i=1;i<n;i++){
    const u=i/(n+skip/4)
    if(!canWalk(from.x+(to.x-from.x)*u,from.y+(to.y-from.y)*u))return false
  }
  return true
}
// Distance to the swept body. Point samples alone let a fast dash or a
// returning projectile pass straight through an actor.
export function segmentDistance(point,a,b){
  const x=b.x-a.x,y=(b.y-a.y)/PITCH
  const px=point.x-a.x,py=(point.y-a.y)/PITCH
  const f=clamp((px*x+py*y)/(x*x+y*y||1),0,1)
  return Math.hypot(px-f*x,py-f*y)
}

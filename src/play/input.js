// Latch a press separately from a hold so a tap between display frames
// cannot vanish. The battle simulation owns the longer cancel windows.
const attackKeys={j:'strike',z:'strike',k:'mirror',x:'mirror',' ':'dash',f:'flare',i:'flare',r:'mend'}
const padKeys=['dash','mirror','strike','flare','mend','mirror','strike','flare','guide','pause']
export function battleInput(canvas,getSim,view,live,manual,action){
  const press=new Set(), held=new Set(), pads=new Set()
  let pointer=null, aimPad, padX=0,padY=0, usePad=false
  function clear(){
    press.clear();held.clear();pointer=null
    padX=padY=0;aimPad=undefined
  }
  function down(id,key){
    if(!live())return
    manual()
    press.add(id)
    if(id==='strike')held.add(key)
  }
  addEventListener('keydown',e=>{
    const key=e.key.toLowerCase(),id=attackKeys[key]
    if(e.altKey||e.ctrlKey||e.metaKey||!id||!live())return
    e.preventDefault();usePad=false
    if(!e.repeat)down(id,key)
  })
  addEventListener('keyup',e=>held.delete(e.key.toLowerCase()))
  addEventListener('blur',clear)
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
  canvas.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch'||!live())return
    e.preventDefault(); usePad=false
    canvas.setPointerCapture(e.pointerId)
    pointer={x:e.clientX,y:e.clientY}
    down(['strike','flare','mirror'][e.button]||'strike','mouse')
  })
  canvas.addEventListener('pointermove',e=>{
    if(pointer&&e.pointerType!=='touch')pointer={x:e.clientX,y:e.clientY}
  })
  addEventListener('pointerup',e=>{
    if(e.pointerType==='touch')return
    if(e.button===0)held.delete('mouse')
  })
  canvas.addEventListener('lostpointercapture',()=>held.delete('mouse'))
  for(const button of document.querySelectorAll('[data-act]')){
    const id=button.dataset.act
    button.onpointerdown=e=>{
      if(!live())return
      e.preventDefault()
      button.setPointerCapture(e.pointerId);pointer=null
      down(id,id)
      button.classList.add('pressed')
    }
    button.onlostpointercapture=button.onpointercancel=button.onpointerup=()=>{
      button.classList.remove('pressed');held.delete(id)
    }
  }
  function poll(){
    const pad=navigator.getGamepads?.()?.find?.(p=>p?.connected)
    if(!pad){
      if(pads.size){pads.clear();held.delete('pad')}
      padX=padY=0;aimPad=undefined
      return
    }
    const [x=0,y=0,a=0,b=0]=pad.axes
    const l=Math.hypot(x,y)
    const force=Math.min(1,Math.max(0,(l-.2)/.68))
    padX=force?x*force/l:0;padY=force?y*force/l:0
    aimPad=Math.hypot(a,b)>.35?Math.atan2(b,a):undefined
    if(padX||padY||aimPad!=null)usePad=true
    let hold=false
    for(let i=0;i<padKeys.length;i++){
      const key=padKeys[i],on=!!pad.buttons[i]?.pressed
      if(on&&!pads.has(i)){
        pads.add(i);usePad=true
        if(key==='guide'||key==='pause')action(key)
        else down(key,'pad')
      }
      if(!on)pads.delete(i)
      if(on&&key==='strike')hold=true
    }
    if(!hold)held.delete('pad')
  }
  function commands(){
    const result={held:held.size>0}
    for(const id of press)result[id]=true
    press.clear()
    if(usePad&&aimPad!=null)result.aim=aimPad
    else if(pointer&&(held.has('mouse')||result.strike||result.mirror||result.flare)){
      const rect=canvas.getBoundingClientRect(),s=getSim()
      const x=(pointer.x-rect.left)*canvas.width/rect.width+view.camX-s.x
      const y=((pointer.y-rect.top)*canvas.height/rect.height+view.camY-s.y+12)/.78
      if(Math.hypot(x,y)>4)result.aim=Math.atan2(y,x)
      if(!held.has('mouse'))pointer=null
    }
    return result
  }
  return {clear,poll,commands,get x(){return padX},get y(){return padY},get aiming(){return usePad}}
}

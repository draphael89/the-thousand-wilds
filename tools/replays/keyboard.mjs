// Drive the shipping keyboard path and requestAnimationFrame loop together.
// Only the display clock is fixed. No simulation or input methods are called.
// Use a clean context: page.clock emulates timers too, which changes load order.
export async function controlFrame(page){
  await page.addInitScript(()=>{
    let f=0,id=0,queue=new Map()
    window.requestAnimationFrame=cb=>{queue.set(++id,cb);return id}
    window.cancelAnimationFrame=v=>queue.delete(v)
    window.advanceDisplay=()=>{
      const batch=queue
      queue=new Map()
      const t=(++f)*1000/60+.01
      for(const cb of batch.values())cb(t)
    }
  })
}
export function keyboard(page){
  let held=''
  const key=name=>name===' '?'Space':name==='+'?'Shift':name.toLowerCase()
  return async (next='',n=1)=>{
    for(const c of held)if(!next.includes(c))await page.keyboard.up(key(c))
    for(const c of next)if(!held.includes(c))await page.keyboard.down(key(c))
    held=next
    if(n)await page.evaluate(n=>{for(let i=0;i<n;i++)advanceDisplay()},n)
  }
}
export const at=(script,n)=>script.filter(([u,v])=>n>=u&&n<=v).map(v=>v[2]).join('')

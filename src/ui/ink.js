// An unlit page of the journal or a painted blessing is already in RGBA8.
export function showInk(canvas,p,solid=false){
  if(canvas.width!==p.w||canvas.height!==p.h){canvas.width=p.w;canvas.height=p.h}
  const ctx=canvas.getContext('2d')
  if(!canvas.page||canvas.page.width!==p.w||canvas.page.height!==p.h)canvas.page=ctx.createImageData(p.w,p.h)
  const data=new Uint32Array(canvas.page.data.buffer)
  for(let i=0;i<data.length;i++){
    const word=p.color[i]
    data[i]=word||solid?word|0xff000000:0
  }
  ctx.putImageData(canvas.page,0,0)
}

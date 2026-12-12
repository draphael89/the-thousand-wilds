import {gifts} from '../play/gifts.js'
import {aftermath,nextJourney} from '../play/chronicle.js'
import {keepsake} from '../art/keepsakes.js'
import {showInk} from './ink.js'
const $=s=>document.querySelector(s)
export function optionsOf(world,s){
  const c=s.hunt,run=c.run
  const watch=world.expeditions.find(e=>e.id===c.unlock)
  if(c.phase==='choice')return {
    eyebrow:watch?watch.name:c.court?.name+'　·　Released',
    title:watch?'The watchkeeper’s gift':'Where will the hour go?',
    text:watch?watch.account:'Keep one blessing, or return the light to the valley.',
    options:c.gifts.map(id=>({id,...gifts[id]}))
  }
  const heir=nextJourney(run)
  if(c.phase==='down'){
    const last=c.mode==='eclipse'
    const teaching=c.court?{
      grove:'When the antlers drop, lead the charge into a gold bud. Step sideways after the vines stop moving.',
      ridge:'Leave a brass plate under the falling fist. Violet cracks burn a second time.',
      grotto:'Draw the folded wings across a pearl. You can send the flying sparks back with a mirror.',
      citadel:'The dark eyes on the dial can catch a charge. Leave the scorch marks before they open.'
    }[c.court.key]:'Strike to gather light. Four lights mend two hearts. The keeper’s drop refills when you mirror or slip through a hit.'
    return {eyebrow:c.court?.name||world.journey.name,title:last?'The eclipse closes':'Your light went out',
      text:last?'This journey ends here. Its roads will return if you grow the same seed.':teaching,
      image:'down',options:last?[
        {name:'Another valley',action:'new'},{name:'Begin this one again',action:'fresh'}]:
        [{name:c.court?'Try again':'Return to safety',action:'retry'},...(c.court?[{name:'Back to the road',action:'retreat'}]:[])]}
  }
  const [title,text]=aftermath(run)
  return {
    eyebrow:world.seed+'　·　'+run.parries+' mirrors　·　'+run.falls+' falls',
    title,text,image:'ending',
    options:[
      {name:'See the sunrise',action:'continue'},
      {name:'Carry the flame',action:'heir',detail:(heir.inherit?'Keep '+gifts[heir.inherit].name+'. ':'')+'A stronger court awaits in '+heir.seed+'.'},
      {name:'New journey',action:'new',detail:'Another valley, with an empty hand.'}
    ]
  }
}
export function choicesView(onPick){
  const box=$('#decision'),list=$('#options')
  let rows=[],stamp=-1
  function paint(t,reduce){
    const now=reduce?0:Math.floor(t*.01)*6
    if(now===stamp||box.hidden)return
    stamp=now
    for(const canvas of box.querySelectorAll('canvas[data-seal]'))showInk(canvas,keepsake(canvas.dataset.seal,now))
  }
  function pick(i){
    if(!rows[i])return
    const r=rows[i];rows=[]
    onPick(r)
  }
  function show(world,s,reduce){
    const {eyebrow,title,text,options,image}=optionsOf(world,s)
    rows=options
    box.dataset.phase=s.hunt.phase
    $('#choice small').textContent=eyebrow
    $('#cueHeading').textContent=title
    $('#choice p').textContent=text
    const emblem=$('#insignia')
    emblem.hidden=!image
    if(image)emblem.dataset.seal=image
    else delete emblem.dataset.seal
    list.replaceChildren(...rows.map((r,i)=>{
      const button=document.createElement('button')
      if(r.id){
        const art=document.createElement('canvas')
        art.width=art.height=48;art.dataset.seal=r.id
        button.append(art);button.style.setProperty('--accent',r.color)
        if(r.return)button.classList.add('give')
      }
      const label=document.createElement('strong')
      label.textContent=r.name;button.append(label)
      if(r.detail){
        const more=document.createElement('span')
        more.textContent=r.detail;button.append(more)
      }
      const key=document.createElement('kbd')
      key.textContent=i+1;button.append(key)
      button.onclick=()=>pick(i)
      return button
    }))
    box.hidden=false;stamp=-1;paint(performance.now(),reduce)
    $('#options button').focus({preventScroll:true})
  }
  function key(e){
    if(e.repeat)return
    const k=e.key.toLowerCase()
    if(['1','2','3'].includes(k))pick(Number(k)-1)
    const step=['arrowright','arrowdown','d','s'].includes(k)?1:['arrowleft','arrowup','a','w'].includes(k)?-1:0
    if(step){
      e.preventDefault()
      const i=[...list.children].indexOf(document.activeElement)
      list.children[(i+step+rows.length)%rows.length].focus({preventScroll:true})
    }
  }
  return {show,paint,key,pick}
}

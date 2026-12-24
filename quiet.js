// The same chapter runs when WebGL 2 is unavailable. A room view uses a still
// from the 3D world and a single interaction carrying the real quest forward.
// A resume on a WebGL device should never restore the rack's room -1 as a walk.
import {rooms} from './estate.js'
import './quiet.css'

const stage={kettle:1,recipe:1,attic:2,wind:2,table:3,bench:3,ending:3}
export function quietStation(step){
  return {room:stage[step]??0}
}
const cues={
  kettle:'Brew a young beer to blend with the old oak.',
  attic:'The hot brew goes into a shallow copper pan. The night air will cool it.',
  table:'You have old beer and new. Can you find Lucie’s taste in one glass?'
}

export function quietRoom(root,step,goal){
  if(step!=='ending')root.querySelector('.where span').textContent=rooms[quietStation(step).room].name
  if(!goal)return
  const search=step==='search'
  const content=root.querySelector('.story-content')
  content.innerHTML=`<div class="trail-head"><h2>${goal.title}</h2><p aria-live="polite">${cues[step]||goal.cue}</p></div>
    <button class="quest-beacon${search?'':' ready gold'}" data-story="target" aria-label="${goal.target}">${search?'':goal.target}</button>`
}

export function quietSubject(content,item,heart,twins=false){
  const subject=document.createElement('div')
  subject.setAttribute('aria-hidden','true')
  if(typeof item==='number'){
    subject.className='quiet-wood'
    subject.style.backgroundPosition=(item-1)%3*50+'% '+(item>3?100:0)+'%'
    subject.textContent=twins?'05 · 06':(heart?'♡ ':'')+'0'+item
    if(twins)subject.style.fontSize='min(9vw,5dvh)'
  }else if(item.heirloom){
    subject.className='quiet-bottle'
  }else{
    subject.className='quiet-label'
    for(const line of ['Coolship',item.name,item.signature]){
      const name=document.createElement('span')
      name.textContent=line
      subject.append(name)
    }
  }
  content.insertBefore(subject,content.lastElementChild)
}

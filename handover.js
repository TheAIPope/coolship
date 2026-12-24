// The next three invitations belong to the new career. The player can
// leave them at any point. The ordinary cellar remains available afterwards.
import {spend,skills,who,points,level} from './house.js'
import {advance,overhead} from './sim.js'
import {portrait} from './medallion.js'
import {visitorPose} from './street.js'
import {explore,stopWalk} from './scene.js'
import './handover.css'

const firstSkills=[0,2,4]
export function handover({$,game,icon,esc,commit,play,close,money,date,toast}){
  const root=document.createElement('div')
  root.id='handover'
  root.hidden=true
  root.tabIndex=-1
  document.body.append(root)
  let picked=0
  function dismiss(){
    root.replaceChildren()
    root.hidden=true
    $('#game').inert=false
    document.body.classList.remove('learning')
  }
  function arrive(){
    const s=game()
    if(!s.guidance)return
    if(s.regular?.visits&&s.guidance==='guest')s.guidance='season'
    if(s.turn>8){finish();return}
    root.hidden=false
    document.body.classList.add('learning')
    $('#game').inert=false
    stopWalk()
    if(s.guidance==='skill'&&points(who(s))>0){
      picked=firstSkills[s.house.active]||0
      explore(true,3,[-.7,1.08,.21,-.079])
      showCraft()
    }else{
      explore(true,3,visitorPose)
      if(s.guidance==='season')time()
      else visitor()
    }
    root.focus({preventScroll:true})
  }
  function panel(html,skip='Go to free play'){
    root.innerHTML='<div class="learn-page">'+html+
      '<button class="learn-skip" data-a="learn-exit">'+skip+'</button></div>'
  }
  function showCraft(){
    const s=game(),p=who(s)
    panel(`<div class="learn-craft">
      <div class="learn-person">${portrait(s.house.active)}
        <small>${esc(p.name)} · Level ${level(p)}</small>
        <h2>Choose your first skill</h2>
        <p>You earned a craft point at the fair. You can learn the other skills as you play.</p>
      </div>
      <div class="learn-choices">
      ${firstSkills.map(i=>`<button data-a="learn-choice:${i}" aria-pressed="${picked===i}">
        ${icon(skills[i].icon)}<span><strong>${skills[i].name}</strong><small>${skills[i].help}</small></span></button>`).join('')}
      <button data-a="learn-apply" class="enter-story">Learn ${skills[picked].name}</button>
      </div></div>`)
  }
  function visitor(){
    const name=game().releases[0].name
    panel(`<div class="learn-guest"><small>After the winter fair</small>
      <h2>Your first regular</h2>
      <p>Adèle took the first tram from Brussels for a glass of “${esc(name)}”. Can you make it again?</p>
      <button data-a="ad-pour:0" class="come-meet">
        <span class="visitor-face" aria-hidden="true"></span>
        <span class="enter-story">Pour for Adèle</span>
      </button></div>`,'Maybe later')
  }
  function time(){
    const s=game()
    panel(`<div class="learn-calendar">${icon('spring')}<small>${date()}</small>
      <h2>Until spring</h2>
      <p>Adèle will be back in three months. The same barrels will taste a little different by then.</p>
      <p>Each season costs ${money(overhead)} to run the brewery. ${s.cash>=overhead?'You’ll have '+money(s.cash-overhead)+' left.':'A day of farm work helps cover it.'}</p>
      <button class="enter-story" data-a="learn-next">Advance to spring</button></div>`,'Stay in winter')
  }
  function finish(next=false){
    const s=game()
    if(!s.guidance)return
    if(next===true&&s.guidance==='season')advance(s)
    delete s.guidance
    dismiss()
    close()
    explore(false)
    commit()
    if(next)toast('Spring · Adèle is back. Tap a barrel or make her a glass.')
  }
  function sale(){
    const s=game()
    if(!root.hidden&&s.guidance==='guest'&&s.regular?.visits){
      s.guidance='season'
      commit()
      time()
    }
  }
  const actions={
    'learn-choice':i=>{
      if(root.hidden||game().guidance!=='skill'||!firstSkills.includes(i))return
      picked=i
      for(const button of root.querySelectorAll('[aria-pressed]'))button.setAttribute('aria-pressed',String(button.dataset.a==='learn-choice:'+i))
      root.querySelector('.enter-story').textContent='Learn '+skills[i].name
    },
    'learn-apply':()=>{
      if(root.hidden||game().guidance!=='skill')return
      spend(game(),picked)
      game().guidance='guest'
      commit()
      play('discovery')
      arrive()
    },
    'learn-exit':()=>finish(),
    'learn-next':()=>finish(true)
  }
  return {actions,arrive,sale,dismiss,get active(){return !root.hidden}}
}

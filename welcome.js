import {founders} from './house.js'
import {prologue} from './prologue.js'
import {focus,exhibit,frameSubject,explore,resetView,stopWalk} from './scene.js'
import './welcome.css'

const chapterKey='coolship-last-bottle-1'
const sessionKey='coolship-journey-1'
const lines=[
  'Lucie’s husband. He can tell how a young beer will age.',
  'Lucie’s son. He knows what selling a barrel can pay for.',
  'Lucie’s granddaughter. She spots barrels that belong together.'
]
const roles=['Brewer','Cellar master','Blender']
const chapter=()=>{
  try{
    const saved=JSON.parse(localStorage.getItem(chapterKey))
    return saved?.s&&saved?.step&&saved?.position?saved:null
  }catch{return null}
}
export function journeyState(){
  try{return JSON.parse(localStorage.getItem(sessionKey))||{}}catch{return {}}
}
export function remember(screen,hero){
  try{localStorage.setItem(sessionKey,JSON.stringify({screen,hero}))}catch{}
}

export function welcome({$,icon,svg,game,play,sound,toggleSound,close,hasFarm,story,enterFarm,esc,watch,openWatch}){
  const root=$('#welcome'),board=$('#game')
  let hero=0,phase='',stopFilm,windDown
  let music=true
  try{music=localStorage.getItem('coolship-opening-sound')!=='off'}catch{}
  const enable=mode=>{
    root.hidden=false
    board.inert=true
    document.body.classList.add('choosing')
    root.dataset.stage=phase=mode
    root.scrollTop=0
  }
  const clear=()=>{
    windDown?.()
    windDown=null
    stopFilm?.()
    stopFilm=null
    frameSubject()
    focus(0)
    board.inert=false
    root.hidden=true
    delete root.dataset.stage
    root.replaceChildren()
    document.body.classList.remove('choosing')
    phase=''
  }
  function button(id,content,cls=''){
    return '<button type="button" data-welcome="'+id+'" class="'+cls+'">'+content+'</button>'
  }
  function rememberMusic(on){
    music=on
    try{localStorage.setItem('coolship-opening-sound',music?'on':'off')}catch{}
  }
  function volume(){
    const soundBtn=root.querySelector('[data-welcome="volume"]')
    if(!soundBtn)return
    soundBtn.innerHTML=svg(music?'sound':'mute')
    soundBtn.setAttribute('aria-label',music?'Mute':'Turn sound on')
    soundBtn.setAttribute('aria-pressed',String(music))
  }
  const menu=()=>'<div class="opening-tools">'+
    button('games',icon('map')+'Game modes','wc-games')+
    button('watch',icon('moon')+'<span data-watch-label>'+watch.name()+'</span>','wc-watch')+
    button('volume','','wc-volume')+'</div>'
  function choose(index,heard=true){
    hero=index
    for(const [i,choice] of [...root.querySelectorAll('.role')].entries()){
      choice.setAttribute('aria-pressed',String(hero===i))
    }
    root.querySelector('.role-line').textContent=lines[hero]
    root.querySelector('.enter-name').textContent='Play as '+founders[hero].name
    if(heard)play('measure')
  }
  function picker(){
    clear()
    close()
    stopWalk()
    explore(false)
    resetView()
    enable('select')
    const saved=chapter(),has=hasFarm(),resume=!!saved
    const old=journeyState()
    if([0,1,2].includes(old.hero))hero=old.hero
    remember('select',hero)
    root.innerHTML=`
      <div class="yard-art" aria-hidden="true"></div>
      <canvas class="wc-snow" aria-hidden="true"></canvas>
      <div class="wc-main">
        <div class="wc-head">
          <div class="wc-brand">${icon('wheat')}Coolship</div>
          ${menu()}
        </div>
        <div class="wc-center">
          <div class="wc-intro">
            <div class="wc-era">Pajottenland, Belgium &nbsp;·&nbsp; Winter 1900</div>
            <h1 id="who-title">Choose your character</h1>
            <p>One bottle of Lucie’s beer remains. Can you bring it back for the winter fair?</p>
          </div>
          <div class="wc-cast" role="group" aria-labelledby="who-title">
            ${founders.map(({name},i)=>button('hero:'+i,
              '<span class="face-art" aria-hidden="true"></span><span class="frame-edge" aria-hidden="true"></span>'+
              '<span class="wc-picked" aria-hidden="true">'+svg('check')+'</span>'+
              '<span class="wc-id">'+icon(['brew','cellar','blend'][i])+
              '<strong>'+name+'</strong><span>'+roles[i]+'</span></span>', 'role')).join('')}
          </div>
          <div class="role-line" aria-live="polite"></div>
          ${button('start','<span class="enter-name"></span>','enter-story')}
          ${resume||has?`<div class="wc-resume">
            ${resume?button('resume','Resume '+(founders[saved.hero]?.name||'The Last Bottle')):''}
            ${has?button('farm','Continue brewery'):''}
          </div>`:''}
        </div>
      </div>`
    volume()
    choose(hero,false)
    windDown=snow(root.querySelector('canvas'))
    root.focus({preventScroll:true})
  }
  function begin(){
    if(chapter()){
      enable('replace')
      root.innerHTML=`<div class="yard-art"></div><div class="wc-confirm">
        <h1>Start a new chapter?</h1><p>This replaces your unfinished run of The Last Bottle. Your saved breweries stay as they are.</p>
        ${button('resume','Resume chapter','enter-story')}
        ${button('film','Start over as '+founders[hero].name)}
        ${button('back','Back')}</div>`
      windDown?.()
      windDown=null
      root.querySelector('button').focus({preventScroll:true})
    }else film()
  }
  function film(){
    windDown?.()
    windDown=null
    enable('film')
    root.replaceChildren()
    remember('clue',hero)
    if(music!==sound())toggleSound()
    stopFilm=prologue({hero,sound:sound(),toggleSound,done(){stopFilm=null;rememberMusic(sound());clue()}})
  }
  function clue(){
    enable('clue')
    const fallback=document.body.classList.contains('fallback')
    if(!fallback){
      exhibit({name:'Lucie’s Vigil',turn:-8,heirloom:true,sealed:true,style:'Gueuze',signature:'Lucie De Smet',sources:[]})
      focus(7)
      frameSubject(.335,.885)
    }
    root.innerHTML=`<div class="wc-clue">
      <div class="wc-place"><small>Winter 1900</small><span>De Smet cellar</span></div>
      ${button('back','Back','wc-back')}
      <div class="clue-title"><h1>Lucie’s last bottle</h1></div>
      ${fallback?'<div class="wc-still">'+icon('blend')+'</div>':''}
      <button type="button" class="quest-beacon wc-bottle" data-welcome="bottle" aria-label="Inspect Lucie’s last bottle">
        <span class="wc-tip">${matchMedia('(pointer:coarse)').matches?'Tap':'Click'} the bottle to look closer.</span>
      </button>
      </div>`
    play('discovery')
    root.querySelector('.wc-bottle').focus({preventScroll:true})
  }
  function startChapter(resume){
    clear()
    remember('story',hero)
    if(resume)story.start()
    else story.beginAs(hero)
  }
  function landing(){
    const saved=chapter(),old=journeyState()
    if([0,1,2].includes(old.hero))hero=old.hero
    if(old.screen==='story'&&saved){
      startChapter(true)
    }else if(old.screen==='clue'&&old.hero===hero){
      close()
      explore(false)
      clue()
    }else if(old.screen==='farm'&&hasFarm())enterFarm()
    else picker()
  }
  root.addEventListener('click',e=>{
    const btn=e.target.closest('[data-welcome]')
    if(!btn)return
    const [id,i]=btn.dataset.welcome.split(':')
    if(id==='volume'){rememberMusic(!music);if(sound()!==music)toggleSound();volume()}
    if(id==='games'){location.hash='games';return}
    if(id==='watch')openWatch()
    if(id==='hero')choose(Number(i))
    if(id==='resume')startChapter(true)
    if(id==='start')begin()
    if(id==='film')film()
    if(id==='bottle')startChapter(false)
    if(id==='back')picker()
    if(id==='farm'){
      clear()
      remember('farm')
      enterFarm()
    }
  })
  window.addEventListener('keydown',e=>{
    if(!phase||phase==='film'||e.ctrlKey||e.metaKey||e.altKey)return
    e.stopImmediatePropagation()
    if(e.key==='Escape'&&phase!=='select')picker()
    else if(phase==='select'&&['ArrowLeft','ArrowRight'].includes(e.key)){
      choose((hero+(e.key==='ArrowRight'?1:2))%3)
      root.querySelectorAll('.role')[hero].focus({preventScroll:true})
    }else if(e.key==='Enter'&&e.target.tagName!=='BUTTON'){
      if(phase==='select')begin()
      else if(phase==='clue')startChapter(false)
    }else return
    e.preventDefault()
  },true)
  return {picker,clear,landing,get active(){return !!phase}}
}

// Distant flakes drift more slowly and dimly than those nearest the eye.
function snow(el){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const c=el.getContext('2d')
  if(!c)return
  const flakes=Array.from({length:130},()=>({x:Math.random(),y:Math.random(),z:Math.random(),a:Math.random()*6}))
  let last=0,tick
  const paint=t=>{
    tick=requestAnimationFrame(paint)
    if(document.hidden||t-last<34)return
    const d=Math.min((t-last)/1000,.1)
    last=t
    const w=innerWidth,h=innerHeight
    if(el.width!==w||el.height!==h){el.width=w;el.height=h}
    c.clearRect(0,0,w,h)
    c.fillStyle='#ffeede'
    for(const f of flakes){
      f.y=(f.y+(9+f.z*42)*d/h)%1
      f.x=(f.x+1+(8+Math.sin(t/1540+f.a)*14)*d/w)%1
      c.globalAlpha=.08+f.z*.43
      c.beginPath()
      c.arc(w*f.x,h*f.y,.45+f.z**3*1.65,0,Math.PI*2)
      c.fill()
    }
  }
  tick=requestAnimationFrame(paint)
  return ()=>cancelAnimationFrame(tick)
}

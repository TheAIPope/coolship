import {icon} from './icons.js'
import {showFrame} from './scene.js'
import {duration,titles} from './cinema.js'
import {setSound} from './audio.js'

const seen='coolship-opening-1'
export function intro({sound}){
  const overlay=document.querySelector('#cinematic'), video=document.querySelector('#preview-film')
  const sheet=document.querySelector('#captions'), title=sheet.getContext('2d')
  const line=document.querySelector('#film-line'), pause=document.querySelector('#pause-film')
  const skip=document.querySelector('#skip'), audio=document.querySelector('#film-sound')
  const opening=document.createElement('div')
  opening.className='film-title'
  opening.innerHTML=icon('wheat')+'<strong>Coolship</strong><small>Pajottenland · 1900</small>'
  overlay.insertBefore(opening,overlay.querySelector('.film-tools'))
  const music=new Audio()
  music.preload='none'
  const local=!!window.CELLAR_ASSETS
  const capable=!document.body.classList.contains('fallback')
  // Some static hosts ignore HTTP Range. WebKit can seek the same movie
  // locally through a blob URL even if the host always returns a full 200.
  const localMovie=/Apple/.test(navigator.vendor)||/iPhone|iPad|iPod/.test(navigator.userAgent)
  let session, movieURL, loading=false
  function releaseFilm(){
    session?.abort()
    session=null
    loading=false
    if(movieURL)URL.revokeObjectURL(movieURL)
    movieURL=null
  }
  let running=false, paused=false, audible=false, filmed=false, elapsed=0, last=0, frame, timeout
  const stop=()=>{
    if(!running)return
    running=false
    document.body.classList.remove('watching','waiting-film')
    document.querySelector('#hud').inert=document.querySelector('#commands').inert=document.querySelector('#scene').inert=false
    overlay.hidden=true
    clearTimeout(timeout);cancelAnimationFrame(frame)
    video.pause();music.pause()
    releaseFilm()
    showFrame(null)
    if(sound())setSound(true)
    document.querySelector('[data-a="walk"]')?.focus({preventScroll:true,focusVisible:false})
  }
  function labels(){
    pause.textContent=paused?'Play':'Pause'
    audio.textContent=audible?'Mute':'Sound on'
    pause.setAttribute('aria-label',paused?'Play tour':'Pause tour')
    audio.setAttribute('aria-pressed',String(audible))
  }
  function draw(now){
    if(!running)return
    if(!paused){
      if(filmed)elapsed=loading?0:video.currentTime
      else if(last)elapsed+=Math.min(.145,(now-last)/1000)
      if(elapsed>=duration-.001){stop();return}
      if(elapsed>.1)opening.hidden=true
      if(!filmed){
        const d=Math.min(devicePixelRatio||1,2)
        const w=Math.round(innerWidth*d),h=Math.round(innerHeight*d)
        if(sheet.width!==w||sheet.height!==h){sheet.width=w;sheet.height=h}
        title.clearRect(0,0,w,h)
        titles(title,w,h,elapsed)
        showFrame(elapsed)
        if(audible&&Math.abs(music.currentTime-elapsed)>.48)music.currentTime=elapsed
      }
      line.style.transform='scaleX('+elapsed/duration+')'
    }
    last=now
    frame=requestAnimationFrame(draw)
  }
  function playMusic(){
    if(!music.src)music.src=window.CELLAR_ASSETS?.['tour.mp3']||'./tour.mp3'
    music.currentTime=elapsed
    music.play().catch(()=>{audible=false;labels()})
  }
  function fallback(){
    if(!running||!filmed)return
    clearTimeout(timeout)
    video.pause()
    releaseFilm()
    document.body.classList.remove('waiting-film')
    if(!capable){paused=true;labels();return}
    filmed=false
    last=0
    video.hidden=true;sheet.hidden=false
    if(audible&&!paused)playMusic()
  }
  async function resumeFilm(){
    const task=session
    try{await video.play()}catch{if(task===session&&!paused)fallback()}
  }
  async function launchFilm(){
    const task=session=new AbortController()
    loading=true
    try{
      let src='./Coolship.mp4'
      if(localMovie){
        const response=await fetch(src,{signal:task.signal})
        if(!response.ok)throw Error('Opening film unavailable')
        const file=await response.blob()
        if(task.signal.aborted)return
        src=movieURL=URL.createObjectURL(file)
      }
      loading=false
      video.src=src
      video.currentTime=0
      video.muted=!audible
      if(!paused)resumeFilm()
    }catch{
      if(!task.signal.aborted)fallback()
    }
  }
  function start(){
    if(running)return
    if(!capable&&local)return
    try{localStorage.setItem(seen,'1')}catch{}
    elapsed=last=0
    filmed=!local&&(!capable||innerWidth<innerHeight)
    running=true;paused=false;audible=sound()
    if(audible)setSound(false)
    document.querySelector('#hud').inert=document.querySelector('#commands').inert=document.querySelector('#scene').inert=true
    document.body.classList.add('watching')
    overlay.hidden=false
    opening.hidden=false
    document.body.classList.toggle('waiting-film',filmed)
    line.style.transform='scaleX(0)'
    video.hidden=!filmed;sheet.hidden=filmed
    labels()
    if(filmed){
      launchFilm()
      timeout=setTimeout(()=>{if(loading||(!video.currentTime&&!paused))fallback()},12500)
    }else if(audible)playMusic()
    frame=requestAnimationFrame(draw)
  }
  function toggle(){
    paused=!paused
    if(paused){video.pause();music.pause()}
    else if(filmed){if(!loading)resumeFilm()}
    else if(audible)playMusic()
    labels()
  }
  video.onplaying=()=>{
    clearTimeout(timeout)
    document.body.classList.remove('waiting-film')
  }
  video.onended=stop
  video.onerror=fallback
  skip.onclick=stop
  pause.onclick=toggle
  audio.onclick=()=>{
    audible=!audible
    if(filmed)video.muted=!audible
    else if(audible&&!paused)playMusic()
    else music.pause()
    labels()
  }
  window.addEventListener('keydown',e=>{
    if(!running)return
    if(e.code==='Escape'){e.preventDefault();stop()}
    if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();toggle()}
  })
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&running&&!paused)toggle()})
  function welcome(){
    if(!capable&&local)document.body.classList.add('no-film')
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
    try{if(localStorage.getItem(seen))return}catch{}
    start()
  }
  return {start,welcome}
}

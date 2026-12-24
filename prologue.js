import {showFrame} from './scene.js'
import {setSound} from './audio.js'
import './prologue.css'

// Each 4½-second scene has a single thought. The guest sees the same village
// through a different member of the family, even before entering the cellar.
const beat=4.5
const names=['Henri','Émile','Marie']
function lines(hero){
  const relation=['wife','mother','grandmother'][hero]
  return [
    ['Pajottenland, Belgium · Winter 1900','People walked for miles to taste my '+relation+' Lucie’s beer.'],
    ['The De Smet taproom',[
      'When Lucie died, I searched her ledger. No recipe.',
      'After she died, I checked every book in the house. No recipe.',
      'After she died, I found her ledger. The recipe wasn’t there.'
    ][hero]],
    ['The coolship',[
      'I can still brew the way we did. But no two casks age alike.',
      'I know every cask by heart. I don’t know which ones she blended.',
      'She taught me to taste each barrel. She never showed me her blend.'
    ][hero]],
    ['The winter fair · 1902','We have two winters to bring her beer back for the fair.'],
    ['One clue remains','Find Lucie’s last bottle.']
  ]
}
const glyph={
  pause:'M8 5v14M16 5v14',play:'M6 4l13 8-13 8z',
  sound:'M3 9h4l5-4v14l-5-4H3zM15 9q3 3 0 6M18 6q6 6 0 12',
  mute:'M3 9h4l5-4v14l-5-4H3zM16 10l5 5M16 15l5-5'
}
const icon=id=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+glyph[id]+'"/></svg>'

export function prologue({hero=0,sound=false,toggleSound,done}){
  const chapter=lines(hero),duration=chapter.length*beat
  const root=document.createElement('div')
  root.id='prologue'
  root.className='dawn-loading'
  root.setAttribute('role','dialog')
  root.setAttribute('aria-label','The Last Bottle · '+names[hero])
  root.setAttribute('aria-modal','true')
  root.innerHTML=`
    <video muted playsinline disablepictureinpicture preload="auto" aria-hidden="true"></video>
    <div class="dawn-shade"></div>
    <div class="dawn-text" aria-live="polite" aria-atomic="true"><span></span><p></p></div>
    <div class="dawn-nav">
      <button data-dawn="pause"></button><button data-dawn="sound"></button>
      <button data-dawn="skip">Skip film</button>
    </div>
    <div class="dawn-time"></div>`
  const video=root.querySelector('video'),copy=root.querySelector('.dawn-text')
  const pause=root.querySelector('[data-dawn=pause]'),audio=root.querySelector('[data-dawn=sound]')
  const progress=root.querySelector('.dawn-time'),skip=root.querySelector('[data-dawn=skip]')
  const game=document.querySelector('#game'),priorInert=game.inert
  const track=new Audio(window.CELLAR_ASSETS?.['tour.mp3']||'./tour.mp3')
  const session=new AbortController(),opts={signal:session.signal}
  const live=!document.body.classList.contains('fallback')
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches
  let elapsed=0,previous=0,cue=-1,paused=false,audible=sound,usingFilm=true
  let blob,frame,waiting=0
  game.inert=true
  document.body.classList.add('dawn-active','waiting-film')
  document.body.append(root)
  video.muted=true
  root.tabIndex=-1
  root.focus({preventScroll:true})
  if(sound)setSound(false)
  function controls(){
    audio.innerHTML=icon(audible?'sound':'mute')
    audio.setAttribute('aria-label',audible?'Mute':'Sound on')
    audio.setAttribute('aria-pressed',String(audible))
    pause.innerHTML=icon(paused?'play':'pause')
    pause.setAttribute('aria-label',paused?'Play':'Pause')
  }
  function music(){
    if(!audible||paused){track.pause();return}
    track.playbackRate=25/duration
    track.currentTime=elapsed*track.playbackRate
    track.play().catch(()=>{
      if(!paused&&!session.signal.aborted){audible=false;controls()}
    })
  }
  function tell(){
    const i=Math.min(chapter.length-1,Math.floor(elapsed/beat))
    const part=elapsed-i*beat,changed=i!==cue
    if(changed){
      cue=i
      root.dataset.shot=i
      copy.firstElementChild.textContent=chapter[i][0]
      copy.lastElementChild.textContent=chapter[i][1]
    }
    // Match the live tour's room cameras if playback isn't available.
    if(!usingFilm&&live&&(changed||!still)){
      const second=[0,20,10,15,0][i]+(still?2.5:part*5/beat)
      showFrame(Math.min(24.999,second))
    }
    const fade=still?1:Math.min(1,i?(part+.035)/.26:1,(beat-part+.035)/.23)
    copy.style.opacity=paused?1:fade
    progress.style.transform='scaleX('+elapsed/duration+')'
  }
  function fallback(){
    if(!usingFilm||session.signal.aborted)return
    usingFilm=false
    waiting=0
    video.pause()
    document.body.classList.remove('waiting-film')
    root.classList.remove('dawn-loading')
    root.classList.add(live?'dawn-live':'dawn-still')
    cue=-1
    tell()
    if(!paused&&audible&&track.paused)music()
  }
  function advance(now){
    if(session.signal.aborted)return
    const delta=previous?Math.min(.25,Math.max(0,(now-previous)/1000)):0
    previous=now
    if(!paused){
      if(usingFilm){
        if(video.currentTime>elapsed)waiting=0
        else waiting+=delta
        elapsed=video.currentTime
        if(waiting>4)fallback()
      }else elapsed+=delta
      if(elapsed>=duration){end();return}
      // On slow connections a muted video can start later than its score.
      if(audible&&track.readyState>=2){
        if(waiting>.3&&!track.paused)track.pause()
        if(!waiting&&track.paused&&!track.ended&&elapsed>0)music()
        else if(Math.abs(track.currentTime/track.playbackRate-elapsed)>.45)track.currentTime=elapsed*track.playbackRate
      }
      tell()
    }
    frame=requestAnimationFrame(advance)
  }
  function resume(){
    if(!usingFilm||paused||session.signal.aborted||!video.src)return
    video.play().catch(()=>{if(!paused)fallback()})
  }
  function toggle(){
    paused=!paused
    if(paused)video.pause()
    else resume()
    controls()
    music()
    tell()
  }
  function soundButton(){audible=!audible;music();controls()}
  function cleanup(){
    if(session.signal.aborted)return
    session.abort()
    cancelAnimationFrame(frame)
    track.pause()
    video.pause()
    video.removeAttribute('src')
    video.load()
    if(blob)URL.revokeObjectURL(blob)
    document.body.classList.remove('dawn-active','waiting-film')
    if(!usingFilm&&live)showFrame(null)
    game.inert=priorInert
    root.remove()
    if(audible!==sound)toggleSound()
    else if(sound)setSound(true)
  }
  function end(){
    if(session.signal.aborted)return
    cleanup()
    done()
  }
  async function launch(){
    // iOS needs a seekable source, even when a static host ignores Range.
    let url=window.CELLAR_ASSETS?.['Dawn.mp4']||'./Dawn.mp4'
    try{
      if(window.CELLAR_ASSETS&&!window.CELLAR_ASSETS['Dawn.mp4'])return fallback()
      if(!window.CELLAR_ASSETS&&(/Apple/.test(navigator.vendor)||/iP(?:ad|hone|od)/.test(navigator.userAgent))){
        const response=await fetch(url,opts)
        if(!response.ok)throw Error('Missing film')
        const file=await response.blob()
        if(session.signal.aborted||!usingFilm)return
        url=blob=URL.createObjectURL(file)
      }
      video.src=url
      resume()
    }catch{fallback()}
  }
  video.addEventListener('error',fallback,opts)
  video.addEventListener('playing',()=>root.classList.remove('dawn-loading'),opts)
  video.addEventListener('ended',()=>{if(usingFilm)end()},opts)
  skip.addEventListener('click',end,opts)
  pause.addEventListener('click',toggle,opts)
  audio.addEventListener('click',soundButton,opts)
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&!paused)toggle()},opts)
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return
    e.stopImmediatePropagation()
    if(e.key==='Tab'){
      const order=[pause,audio,skip],current=order.indexOf(document.activeElement)
      order[current<0?(e.shiftKey?2:0):(current+(e.shiftKey?2:1))%3].focus()
    }else if(e.key==='Escape')end()
    else if(e.code==='Space'&&e.target.tagName!=='BUTTON')toggle()
    else if(e.code==='KeyM')soundButton()
    else return
    e.preventDefault()
  },{...opts,capture:true})
  controls()
  tell()
  music()
  launch()
  frame=requestAnimationFrame(advance)
  return cleanup
}

import {turnInlet,setLouvers} from './scene.js'

// Only the slack in the crank responds to the finger. The regular transfer
// clock starts on release at the stop, exactly as if the player had tapped.
export function turnValve({destination,auto,hint,enabled,open,play,moving}){
  const cue='Drag the wheel or tap to start the pour.'
  const listeners=new AbortController()
  const {signal}=listeners
  let original,grip,blockClick=false,frame=0
  function refresh(){
    if(enabled()){
      if(!grip&&hint.textContent!==cue){
        original=hint.textContent
        hint.textContent=cue
      }
    }else{
      if(grip)release(false)
      if(hint.textContent===cue)hint.textContent=original
    }
  }
  // Waypoint switches the action from walking to turning once in reach.
  const observer=new MutationObserver(refresh)
  observer.observe(auto,{attributes:true,attributeFilter:['class'],childList:true})
  refresh()
  function down(e){
    if(grip||!e.isPrimary||e.button!==0)return
    blockClick=false
    if(!enabled())return
    cancelAnimationFrame(frame)
    frame=0
    turnInlet(0)
    grip={id:e.pointerId,x:e.clientX,y:e.clientY,width:auto.clientWidth,amount:0,drag:false}
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function move(e){
    if(grip?.id!==e.pointerId||!enabled())return
    const distance=Math.hypot(e.clientX-grip.x,e.clientY-grip.y)
    if(!grip.drag&&distance<8)return
    grip.drag=true
    const amount=Math.max(0,Math.min(1,(distance-7)/48))
    if(grip.amount===amount)return
    if(grip.amount===0&&amount>0)play('tap')
    grip.amount=amount
    turnInlet(amount)
    hint.textContent=amount===1?'Let go to start the pour.':'Keep turning…'
    auto.style.boxShadow='inset '+Math.round(grip.width*amount)+'px 0 #ad49094d'
  }
  function release(commit){
    const {drag,amount}=grip
    grip=null
    if(!drag)return
    blockClick=true
    auto.style.boxShadow=''
    if(commit&&amount===1){
      open()
      return
    }
    if(['Keep turning…','Let go to start the pour.'].includes(hint.textContent))
      hint.textContent=enabled()?cue:original
    const start=performance.now()
    function unwind(now){
      const t=moving()?Math.max(0,1-(now-start)/210):0
      turnInlet(amount*t*t)
      frame=t>0?requestAnimationFrame(unwind):0
    }
    unwind(start)
  }
  function end(e){
    if(grip?.id!==e.pointerId)return
    const up=e.type==='pointerup'
    if(up)move(e)
    release(up&&enabled())
  }
  function click(e){
    if(blockClick&&e.detail){
      e.preventDefault()
      e.stopImmediatePropagation()
      blockClick=false
    }
  }
  for(const button of [auto,destination]){
    button.style.touchAction='none'
    button.addEventListener('pointerdown',down,{signal})
    button.addEventListener('pointermove',move,{signal})
    for(const type of ['pointerup','pointercancel','lostpointercapture'])
      button.addEventListener(type,end,{signal})
    button.addEventListener('click',click,{signal,capture:true})
  }
  return ()=>{
    observer.disconnect()
    listeners.abort()
    cancelAnimationFrame(frame)
    if(grip||frame)turnInlet(0)
  }
}

let shutterFrame=0
export function openLouvers(moving){
  cancelAnimationFrame(shutterFrame)
  const start=performance.now()
  function lift(now){
    const t=moving?Math.min(1,Math.max(0,(now-start)/840)):1
    setLouvers(t*t*(3-2*t))
    if(t<1)shutterFrame=requestAnimationFrame(lift)
  }
  lift(start)
}

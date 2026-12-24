import {glass} from './glass.js'

// A short draw from the cask. The glass shares the blending bench's
// offscreen renderer, including its painted fallback when WebGL is absent.
export function pourSample(host,{profile=[],moving=true,flat=false}={}){
  const canvas=document.createElement('canvas')
  canvas.setAttribute('aria-hidden','true')
  canvas.style.cssText='display:block;width:100%;height:100%;object-fit:contain'
  const vessel=glass(canvas),ctx=canvas.getContext('2d')
  const sample={fruit:profile?.[2],oak:profile?.[3],liters:.1,moving:false}
  const animate=!flat&&(typeof moving==='function'?moving():moving)&&
    !matchMedia('(prefers-reduced-motion: reduce)').matches
  host.replaceChildren(canvas)

  let start=0
  let frame,previous=-Infinity
  function paint(now){
    const t=animate?Math.min(1.13,(now-start)/1000):1.13
    // The tapered glass needs progressively more beer per millimetre.
    const volume=Math.min(1,Math.max(0,(t-.17)/.665))
    const level=.55*(Math.sqrt(1+volume)-1)/(Math.SQRT2-1)
    vessel.update({...sample,fill:level})
    if(t>=1.13)return
    // Project the liquid plane through the same lens as the tasting glass.
    const h=.23+2.15*level-1.26
    const surface=134-747*h/(9.68-.295*h)
    stream(ctx,t,surface)
    if(volume>0)ripples(ctx,t,surface)
    previous=now
    frame=requestAnimationFrame(step)
  }
  function step(now){
    if(!host.isConnected||canvas.parentNode!==host)return
    if(now-previous<36)frame=requestAnimationFrame(step)
    else paint(now)
  }
  // Start the clock after the first paint. On a new device the shared
  // shader may take longer to compile than the first drop takes to fall.
  paint(0)
  start=performance.now()
  previous=start
  return ()=>{cancelAnimationFrame(frame);vessel.dispose();canvas.remove()}
}

// The jet accelerates and narrows as it falls. Track both ends so it
// touches the surface before it fills the glass and tails off on release.
function stream(ctx,t,surface){
  const head=Math.min(t,(Math.sqrt(400**2+20000*surface)-400)/10000)
  const tail=Math.max(0,t-.715)
  if(head<=tail)return
  ctx.save()
  ctx.lineCap='round'
  for(const [offset,width,color] of [[0,1,'#85390a'],[0,.82,'#efa029'],[-.22,.27,'#fff4bf']]){
    ctx.strokeStyle=color
    for(let i=0;i<=14;i++){
      const age=tail+(head-tail)*i/14
      const radius=16/Math.sqrt(1+age*14)
      const x=63+292*age+offset*radius+1.35*Math.sin((t-age)*52)
      const y=400*age+5000*age**2
      if(i){
        ctx.lineTo(x,y)
        ctx.lineWidth=radius*width
        ctx.stroke()
      }
      ctx.beginPath()
      ctx.moveTo(x,y)
    }
  }
  ctx.restore()
}

function ripples(ctx,t,y){
  ctx.save()
  ctx.fillStyle=ctx.strokeStyle='#fff2c4'
  const fade=Math.min(1,(1.13-t)/.3)
  for(let i=0;i<2;i++){
    const age=((t-.17)*3+i*.5)%1
    ctx.globalAlpha=(1-age)*fade*.86
    ctx.lineWidth=2
    ctx.beginPath()
    ctx.ellipse(108,y,age*58,age*15,0,0,2*Math.PI)
    ctx.stroke()
  }
  for(let i=0;i<11;i++){
    const age=(t*5+i*.618)%1
    const side=(i%2?1:-1)*(19+i*2.8)
    ctx.globalAlpha=fade*Math.sin(Math.PI*age)
    ctx.beginPath()
    ctx.arc(106+side*age,y-62*age*(1-age),1.5+i%3,0,2*Math.PI)
    ctx.fill()
  }
  ctx.restore()
}

// Camera rails in room coordinates. Both the opening sequence and the
// portable film use these paths, with different lenses for portrait and wide.
export const shots=[
  {room:0,from:[1.09,1.54,11.23],to:[.26,1.47,15.96],aim:[.68,1.02,23.22],end:[-.36,1.07,25.08],fov:[78,54],
    top:'Pajottenland   ·   Belgium   ·   1900', title:'Coolship', line:'Six barrels of your own. A lifetime to fill them.'},
  {room:1,from:[-1.72,1.76,5.63],to:[1.06,2.45,4.83],aim:[-.35,2.55,0],end:[-.4,2.36,.12],fov:[77,52],
    top:'The brewhouse', title:'Step inside',line:'Left stick to walk.|Right stick to turn and look around.'},
  {room:2,from:[-3.63,2.22,5.87],to:[-1.11,2.84,4.63],aim:[-.05,1.74,-.43],end:[.5,1.33,-.94],fov:[76,55],
    top:'The coolship attic', title:'One winter night',line:'Choose a brew. Fill two casks.|Give them time.'},
  {room:0,from:[-1.28,1.88,4.65],to:[-2.38,1.46,3.42],aim:[-1.84,1.16,1.01],end:[-1.98,1.1,1.01],fov:[71,45],
    top:'The cellar', title:'Two different stories',line:'Tap a barrel to taste it.|Come back next year.'},
  {room:3,from:[-.83,1.61,3.48],to:[.69,1.76,1.18],aim:[-.03,1.52,-1.6],end:[-.25,1.48,-1.64],fov:[73,51],
    top:'The taproom', title:'Make it yours',line:'Read a letter.|Blend a beer for a neighbour.'}
]
export const duration=shots.length*5
const mix=(a,b,f)=>a+(b-a)*f
export function cameraShot(camera,seconds) {
  const n=Math.min(shots.length-1,Math.floor(seconds/5)),shot=shots[n]
  const t=(seconds-n*5)/5
  const f=.72*t+.28*t*t*(3-2*t)
  const point=(a,b)=>a.map((v,i)=>mix(v,b[i],f))
  camera.position.set(...point(shot.from,shot.to))
  camera.lookAt(...point(shot.aim,shot.end))
  camera.fov=mix(...shot.fov,Math.max(0,Math.min(1,(camera.aspect-.56)/.97)))
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  return shot.room
}
export function titles(ctx,w,h,seconds) {
  const n=Math.min(shots.length-1,Math.floor(seconds/5))
  const shot=shots[n],t=seconds-5*n
  const progress=Math.min(1,Math.max(0,Math.min(t/.47,(5-t)/.39)))
  const scale=Math.min(h/735,w/430)
  const wide=w/h>1
  ctx.save()
  ctx.textAlign='center'
  const bg=ctx.createLinearGradient(0,0,0,h)
  bg.addColorStop(0,'#100a06b8')
  bg.addColorStop(.22,'#150b0500')
  bg.addColorStop(.49,'#140b0500')
  bg.addColorStop(.774,'#0c0704be')
  bg.addColorStop(1,'#090503f5')
  ctx.fillStyle=bg;ctx.fillRect(0,0,w,h)
  const a=Math.min(1,Math.max(0,Math.min(t/.3,(5-t)/.27)))
  ctx.fillStyle='rgba(9,6,3,'+(1-a)+')'
  ctx.fillRect(0,0,w,h)
  ctx.translate(w/2,h*(wide?.732:.735)+scale*(1-progress)*10)
  ctx.scale(scale,scale)
  ctx.globalAlpha=progress
  ctx.shadowBlur=scale*9;ctx.shadowColor='#120701'
  ctx.fillStyle='#efd09c'
  ctx.font='600 15px "Source Sans 3", sans-serif'
  ctx.letterSpacing='2.6px'
  ctx.fillText(shot.top.toUpperCase(),0,-51,390)
  ctx.letterSpacing='0px'
  ctx.fillStyle='#fff4dd'
  ctx.font='600 '+(n===0?80:wide?62:49)+'px "Cormorant Garamond", Georgia'
  ctx.fillText(shot.title,0,n===0?21:7,wide?680:390)
  const y=n===0?40:26
  const grad=ctx.createLinearGradient(-144,0,144,0)
  grad.addColorStop(0,'#ecd5aa00');grad.addColorStop(.5,'#eac690');grad.addColorStop(1,'#ecd5aa00')
  ctx.fillStyle=grad
  ctx.fillRect(-144,y,134,1);ctx.fillRect(10,y,134,1)
  ctx.save();ctx.translate(0,y+.5);ctx.rotate(Math.PI/4);ctx.fillRect(-3,-3,6,6);ctx.restore()
  ctx.font='400 '+(wide?26:22)+'px "EB Garamond", Georgia'
  ctx.fillStyle='#fff1d9'
  const lines=wide?[shot.line.replace('|',' ')]:shot.line.split('|')
  lines.forEach((l,i)=>ctx.fillText(l,0,y+33+i*25,wide?730:394))
  ctx.restore()
}

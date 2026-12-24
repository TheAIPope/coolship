// Quantised pencil paths, shared by the board and the actual cask texture.
// A fully scribbled cask costs at most ~8 KB of the local save.
const capacity=20, limit=48
const signs={
  pear:[
    [47,24,36,24,32,32,31,43,23,54,14,64,14,77,21,89,37,94,52,92,68,93,81,84,84,73,81,62,71,51,65,39,62,29,56,24,49,24],
    [49,28,48,18,42,8],[47,20,51,9,73,6,67,19,51,20],[27,68,32,58]
  ],
  wheat:[
    [23,94,39,65,57,39,76,14],[67,29,67,16,83,6,81,19,67,29],
    [55,44,47,33,53,16,61,31,55,44,74,31,87,36,76,45,55,44],
    [42,62,31,51,34,34,45,44,42,62,61,51,76,54,64,64,42,62],
    [32,78,19,70,15,53,29,62,32,78,48,71,64,75,53,82,32,78]
  ],
  oak:[
    [18,45,15,39,20,24,37,18,59,18,75,23,83,36,82,45,68,41,42,40,18,45],
    [24,46,22,64,32,82,46,87,50,94,54,87,70,78,78,61,76,45],
    [49,17,52,10,63,6],[32,32,38,27],[46,31,51,26],[61,32,65,28],[35,53,36,66]
  ]
}
function paths(mark){
  return Array.isArray(mark)?mark.slice(0,capacity).filter(p=>Array.isArray(p)&&p.length<=limit*2&&p.length>=2&&
    p.length%2===0&&p.every(n=>Number.isInteger(n)&&n>=0&&n<=100)):[]
}

// Rub a little of the chalk away in the grain. Reuse this small mask while
// drawing so the grain never swims under the player's finger.
function dust(ctx){
  const tile=document.createElement('canvas')
  tile.width=tile.height=96
  const c=tile.getContext('2d')
  c.fillStyle='#0006'
  for(let i=0;i<850;i++)c.fillRect(Math.random()*96,Math.random()*96,1+Math.random(),1+Math.random()*3)
  return ctx.createPattern(tile,'repeat')
}

function draw(ctx,lines,scale){
  ctx.save()
  ctx.scale(scale,scale)
  ctx.lineJoin='round'
  ctx.lineCap='round'
  ctx.strokeStyle='#fff3d3'
  ctx.lineWidth=6.3
  for(const line of lines){
    ctx.beginPath()
    ctx.moveTo(line[0],line[1])
    for(let i=2;i<line.length-2;i+=2)
      ctx.quadraticCurveTo(line[i],line[i+1],(line[i]+line[i+2])/2,(line[i+1]+line[i+3])/2)
    ctx.lineTo(line.at(-2)+.001,line.at(-1))
    ctx.stroke()
  }
  ctx.restore()
}
export function paintSign(ctx,mark){
  const lines=paths(mark)
  if(!lines.length)return
  ctx.save()
  // The wooden head is a disk of radius 262 px on the 512 px label.
  // Keep clear of the edge of the hoop and the reminder star below.
  ctx.translate(350,60)
  ctx.shadowBlur=6
  ctx.shadowColor='#1b0d07'
  draw(ctx,lines,.74)
  ctx.restore()
}

// Retain tight corners and both endpoints, even if a slow hand generates
// hundreds of events. Removing every other point tends to erase old loops.
export function tracePoint(line,x,y){
  if(line.length&&Math.hypot(x-line.at(-2),y-line.at(-1))<1.5)return
  line.push(x,y)
  if(line.length<=2*limit)return
  let least=Infinity,index
  for(let i=2;i<line.length-2;i+=2){
    const dx=line[i]-line[i-2],dy=line[i+1]-line[i-1]
    const u=line[i+2]-line[i],v=line[i+3]-line[i+1]
    const area=Math.abs(dx*v-dy*u)
    // A reversal has zero triangle area, but may be the tip of an initial.
    const score=area+Math.max(0,-dx*u-dy*v)
    if(score<least){least=score;index=i}
  }
  line.splice(index,2)
}

// Stamps and erasing are both undoable. Old saves without chalk start blank.
// Each edit replaces the path array and keeps the earlier strokes immutable.
export function chalkDraft(mark){
  let lines=paths(mark)
  const history=[]
  function edit(next){
    history.push(lines)
    if(history.length>32)history.shift()
    lines=next
  }
  return {
    get lines(){return lines},
    get undoable(){return history.length>0},
    get full(){return lines.length>=capacity},
    stroke(line){
      if(lines.length>=capacity||!paths([line]).length)return
      edit([...lines,line.slice()])
    },
    stamp(key){if(Object.hasOwn(signs,key))edit(signs[key])},
    wipe(){if(lines.length)edit([])},
    undo(){if(history.length)lines=history.pop()},
    apply(barrel){
      if(lines.length)barrel.chalk=lines.map(p=>p.slice())
      else delete barrel.chalk
    }
  }
}

export function signBarrel({barrel,save,play}){
  if(document.querySelector('#chalk-board'))return
  // Use a separate top-layer dialog. A cask detail sheet can remain open
  // underneath, and dismissing this sketch leaves its scroll position alone.
  const pad=document.createElement('dialog')
  pad.id='chalk-board'
  pad.setAttribute('aria-labelledby','chalk-title')
  const draft=chalkDraft(barrel.chalk)
  const btn=(id,text,style='')=>'<button type="button" data-chalk="'+id+'" class="'+style+'">'+text+'</button>'
  pad.innerHTML=`
    <div class="chalk-wood"><canvas width="420" height="420" data-chalk-pad role="img" aria-label="Finger drawing on oak"></canvas>
      <span aria-hidden="true">Draw here</span></div>
    <div class="chalk-head">
      <span>Barrel ${String(Number(barrel.id)).padStart(2,'0')}</span>
      <h2 id="chalk-title">Your chalk mark</h2>
      <div role="status"></div>
    </div>
    <div class="chalk-tools">
      <div class="chalk-signs">${['pear','wheat','oak'].map(id=>btn(id,'<canvas width="100" height="100" aria-hidden="true"></canvas>'+id[0].toUpperCase()+id.slice(1))).join('')}</div>
      <div>${btn('undo','Undo')}${btn('wipe','Wipe clean')}</div>
      <div>${btn('cancel','Cancel')}${btn('save','Mark cask','gold')}</div>
    </div>`
  const pick=id=>pad.querySelector('[data-chalk="'+id+'"]')
  const board=pad.querySelector('[data-chalk-pad]')
  const ctx=board.getContext('2d'),grain=dust(ctx)
  for(const key of Object.keys(signs))draw(pick(key).querySelector('canvas').getContext('2d'),signs[key],1)
  let pointer=null,line,box,frame
  function paint(){
    frame=null
    ctx.clearRect(0,0,420,420)
    ctx.save()
    ctx.translate(13,13)
    draw(ctx,line?[...draft.lines,line]:draft.lines,3.94)
    ctx.globalCompositeOperation='destination-out'
    ctx.fillStyle=grain
    ctx.fillRect(-13,-13,420,420)
    ctx.restore()
  }
  function update(){
    pad.querySelector('.chalk-wood span').hidden=!!draft.lines.length
    pad.querySelector('[role=status]').textContent=draft.full?'Undo a stroke to draw more.':'Draw on the oak or choose a symbol.'
    pick('undo').disabled=!draft.undoable
    pick('wipe').disabled=!draft.lines.length
    pick('save').disabled=!draft.lines.length&&!barrel.chalk
    pick('save').textContent=draft.lines.length||!barrel.chalk?'Mark cask':'Remove mark'
    paint()
  }
  function move(e){
    if(pointer!==e.pointerId)return
    const unit=p=>Math.max(0,Math.min(100,Math.round((p*420-13)/3.94)))
    const x=unit((e.clientX-box.left)/box.width), y=unit((e.clientY-box.top)/box.height)
    tracePoint(line,x,y)
    if(!frame)frame=requestAnimationFrame(paint)
  }
  function finish(e){
    if(pointer!==e.pointerId)return
    if(e.type==='pointerup')move(e)
    draft.stroke(line)
    pointer=null
    line=null
    cancelAnimationFrame(frame)
    update()
  }
  board.onpointerdown=e=>{
    if(e.button!==0||pointer!==null||draft.full)return
    e.preventDefault()
    pointer=e.pointerId
    box=board.getBoundingClientRect()
    board.setPointerCapture(pointer)
    line=[]
    pad.querySelector('.chalk-wood span').hidden=true
    move(e)
    play('tap')
  }
  board.onpointermove=move
  board.onpointerup=board.onlostpointercapture=board.onpointercancel=finish
  function close(){
    cancelAnimationFrame(frame)
    window.removeEventListener('hashchange',close)
    window.removeEventListener('pagehide',close)
    pad.close()
    pad.remove()
  }
  pad.onkeydown=e=>e.stopPropagation()
  pad.oncancel=e=>{e.preventDefault();close()}
  pad.onclick=e=>{
    const b=e.target.closest('button[data-chalk]')
    if(!b||pointer!==null||b.disabled)return
    const key=b.dataset.chalk
    if(key==='cancel')return close()
    if(key==='save'){
      draft.apply(barrel)
      close()
      play('open')
      save()
      return
    }
    if(key==='undo')draft.undo()
    else if(key==='wipe')draft.wipe()
    else draft.stamp(key)
    play('tap')
    update()
  }
  window.addEventListener('hashchange',close)
  window.addEventListener('pagehide',close)
  update()
  document.body.appendChild(pad)
  pad.showModal()
  return close
}

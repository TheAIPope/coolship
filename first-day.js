import {Vector3} from 'three'
import * as sim from './sim.js'
import {brewCost, switchTo, who} from './house.js'
import {portrait} from './medallion.js'
import {rooms} from './estate.js'
import {firstBottle} from './taproom.js'
import {transfer} from './transfer.js'
import {showLevel,explore,station,resumeAt,guideWalk,facePoint,exhibit,locationIndex} from './scene.js'
import {route,approach,pours,compareTwins} from './first-route.js'

// The guided game owns a fresh simulation. It only borrows the renderer and
// controls. The live game and its save manager never receive this object.
export function firstDay({$,game,renderWorld,show,close,act,foot,row,icon,esc,money,play,sound,toggleSound,toast,foundAce,moving}){
  const guide=$('#day-guide'), nav=$('#day-nav'), target=$('#day-target')
  const at=new Vector3(), screen=new Vector3()
  let celebration=false
  const ace={room:3,key:'find',near:[-3.24,3.21],reach:2.18,art:'ace',label:'The ace of hearts',action:'Turn the card over',title:'Find the ace of hearts'}
  function afterParty(){
    if(document.body.classList.contains('fallback')||practice)return
    home=station()
    // Borrow the guide, never the saved simulation. Only finding the ace
    // writes to the running career, after leaving the guided view.
    practice=JSON.parse(JSON.stringify(game()))
    celebration=true
    document.body.classList.add('first-day')
    enter(5)
  }
  let home, practice, step, recipe=0, older, name, ready, inReach, audio, direction, shortcut, arrow
  function start(){
    if(document.body.classList.contains('fallback'))return
    if(!practice)home=station()
    celebration=false
    practice=sim.newGame()
    recipe=0
    older=0
    name=''
    document.body.classList.add('first-day')
    enter(0)
  }
  function leave(){
    showLevel(1)
    close()
    guideWalk(null)
    guide.replaceChildren()
    nav.replaceChildren()
    target.hidden=true
    celebration=false
    practice=null
    document.body.classList.remove('first-day')
    renderWorld(game())
    resumeAt({room:home.room,station:home})
    if(location.hash==='#first-day'){
      try{window.history.replaceState(window.history.state,'',location.pathname+location.search)}catch{}
    }
    play('door')
  }
  function controls(){
    return matchMedia('(pointer:coarse)').matches?'Left stick to walk. Drag to look around.':'Walk with WASD or the arrow keys. Drag to look around.'
  }
  function enter(i){
    close()
    const next=celebration&&i===7?ace:route[i]
    const change=i===0||celebration&&i===5||next.room!==locationIndex()
    step=next
    showLevel(i===2?0:1)
    const tips=[
      controls()+' This practice run keeps your save.',
      'The kettle is full of '+sim.brews[recipe].name+'. Turn toward the stairs or tap the arrow to face them.',
      'Clear frost over the farm. A good night to let the winter air in.',
      'At dawn, your brew went into 05 and 06. Taste an older beer with the family.',
      'Marie has set out two glasses. Find her table beside the rack.',
      'Look for “'+(practice.releases[0]?.name||'')+'” on the counter. It’s the first bottle on the left.',
      'One winter later. Same brew, different oak. Taste what time has done.'
    ]
    if(celebration){
      tips[5]=controls()+' Look for “'+practice.releases[0].name+'” on the left.'
      tips[7]='Mieke left you a clue. Turn around and look for a framed playing card above the sideboard.'
    }
    const bonus=i===route.length-1
    guide.innerHTML=`<div class="day-head"><div aria-live="polite">
      <small>${celebration?'After the fair':bonus?'Winter 1901':'First Day · '+(i+1)+' / '+(route.length-1)} · ${rooms[step.room].name}</small>
      <h2>${step.title}</h2></div>
      <button data-a="day-audio" class="tour-tool" aria-label="Sound"></button>
      <button data-a="day-leave" class="floor-plan">Leave</button></div>
      <p>${esc(tips[i])}</p>`
    audio=guide.querySelector('.tour-tool')
    soundLabel()
    target.hidden=true
    target.innerHTML=icon(step.art)+'<span></span>'
    arrow=document.createElement('button')
    arrow.dataset.a='day-face'
    arrow.className='day-arrow'
    arrow.hidden=true
    guide.append(arrow)
    nav.innerHTML='<button data-a="day-face"></button><button data-a="day-near" disabled>Go closer</button>'
    direction=nav.firstElementChild
    shortcut=nav.lastElementChild
    ready=false
    inReach=null
    renderWorld(practice)
    guideWalk(place)
    if(change)explore(true,step.room)
  }
  function soundLabel(){
    audio.innerHTML=icon(sound()?'music':'silent')
    audio.setAttribute('aria-pressed',String(sound()))
  }
  function place(camera,points,barrels){
    if(locationIndex()!==step.room){
      if(step===route[1]&&locationIndex()===2)return enter(2)
      target.hidden=arrow.hidden=direction.hidden=true
      inReach=null
      ready=false
      shortcut.disabled=false
      shortcut.textContent='Back to '+rooms[step.room].name
      return
    }
    direction.hidden=false
    if(!ready){
      if(step.barrel)at.copy(barrels[step.barrel-1].position)
      else if(step.bottle)at.fromArray(firstBottle)
      else at.fromArray(points.find(p=>p.key===step.key).at)
      ready=true
      shortcut.disabled=false
    }
    const w=innerWidth,h=innerHeight
    const d=Math.hypot(camera.position.x-at.x,camera.position.z-at.z)
    const near=d<=step.reach
    if(inReach!==near){
      inReach=near
      target.classList.toggle('reachable',near)
      target.lastElementChild.textContent=near?step.action:step.label
      shortcut.textContent=near?'Recenter':'Go closer'
    }
    screen.copy(at).applyMatrix4(camera.matrixWorldInverse)
    const behind=screen.z>=0
    const side=screen.x<0?'left':'right'
    screen.applyMatrix4(camera.projectionMatrix)
    const x=w*(1+screen.x)/2,y=h*(1-screen.y)/2
    const off=behind||x<0||x>w
    const top=h<510?125:Math.max(194,h*.25)
    const bottom=h-(h<510?95:158)
    target.hidden=off
    arrow.hidden=!off
    if(off){
      if(arrow.dataset.side!==side){
        arrow.dataset.side=side
        arrow.textContent=side==='left'?'← '+step.label:step.label+' →'
        arrow.setAttribute('aria-label','Turn '+side+' to face '+step.label)
      }
    }else{
      const edge=target.offsetWidth/2+8
      target.style.left=Math.round(Math.max(edge,Math.min(w-edge,x)))+'px'
      target.style.top=Math.round(Math.max(top,Math.min(bottom,y)))+'px'
    }
    const hint=off?(side==='left'?'← Turn left':'Turn right →'):
      near?'In reach':d.toFixed(1)+' m ahead'
    if(direction.textContent!==hint){
      direction.textContent=hint
      direction.setAttribute('aria-label','Face '+step.label+' · '+hint)
    }
  }
  function kettle(){
    show('The first winter',`
      <small>Maison De Smet · Winter 1900 · Practice</small>
      <blockquote>“Four barrels came with the keys. The two empty ones are ours to fill.”<br>— Henri</blockquote>
      <p>Choose a brew for both casks. You have ${money(practice.cash)} for the whole farm.</p>
      ${sim.houseBrews(practice).map((brew,i)=>row('day-recipe:'+i,brew.name,brew.description,money(brewCost(practice,brew.cost,2)))).join('')}
      `,{art:'brew'})
  }
  function attic(){
    const brew=sim.brews[recipe]
    show('Coolship night',`
      <small>Winter 1900 · Clear frost</small>
      <h2>${brew.name}</h2>
      <p>The wort cools overnight under the open shutters. At dawn our family gets two casks. The rest goes to our neighbours.</p>
      <div class="stats"><span>05<small>American oak</small></span><span>06<small>Limousin oak</small></span></div>
      <p>They start with the same beer. Give them a year and they may taste quite different.</p>
      ${foot(act('day-fill','Fill both at dawn · '+money(brewCost(practice,brew.cost,2)),'gold'))}`,{art:'moon'})
  }
  function sip(i){
    switchTo(practice,i)
    sim.sample(practice,2)
    const t=sim.perspective(practice,practice.barrels[1])
    play('pour')
    show('Barrel 02',`
      <small>Stone Lane · Two years in Slavonian oak</small>
      <p>Pass the glass. Who else should taste it?</p>
      <div class="day-family">${practice.house.people.map((p,n)=>`<button data-a="day-sip:${n}" aria-pressed="${i===n}">${portrait(n)}${p.name}</button>`).join('')}</div>
      <blockquote>“${t.sip} ${t.finish}”</blockquote>
      <p><b>${who(practice).name}</b> · ${t.text}</p>
      ${foot(act('day-bench','Follow Marie to the bench','gold'))}`,{art:'cellar',inspect:2})
  }
  function bench(){
    show('The first blend',`
      <p>Try Marie’s idea. Trade some of the two-year-old beer for three-year-old Old Chapel. Can you reach 95 points?</p>
      <div class="day-pours"><div class="split"><span>02 · Stone Lane<b></b></span><span>03 · Old Chapel<b></b></span></div>
        <input type="range" aria-label="Litres from Barrel 03" id="day-pour" min="0" max="120" step="10" value="${older}"></div>
      <div id="day-preview" aria-live="polite"></div>
      <label>Your label<input id="day-name" maxlength="28" placeholder="First Frost" value="${esc(name)}" autocomplete="off"></label>
      ${foot(act('day-bottle','Bottle & release · 160 bottles','gold'))}`,{art:'blend'})
    updatePreview()
  }
  function updatePreview(){
    const p=sim.preview(practice,pours(older))
    const counts=document.querySelectorAll('.day-pours b')
    counts[0].textContent=(120-older)+' L'
    counts[1].textContent=older+' L'
    $('#day-preview').innerHTML=`<div class="split"><h3>${p.style}</h3><b>${p.score} / 100</b></div>
      <p>${p.notes}</p><small>${money(p.price)} · ${p.score>=95?'Marie would put her name on this.':older<50?'Try a little more Old Chapel.':'Try bringing Stone Lane back in.'}</small>`
  }
  function input(el){
    if(el.id==='day-pour'){older=Number(el.value);updatePreview()}
    if(el.id==='day-name')name=el.value
  }
  const finish=()=>foot(act('day-again','Walk again'),act('day-leave','Back to my brewery','gold'))
  function bottle(){
    const r=practice.releases[0]
    play('release')
    exhibit(r)
    if(celebration){
      const first=practice.releases.find(b=>b.turn===0&&b.commission)
      show('A message from Mieke',`
        <h2>${esc(r.name)}</h2>
        <blockquote>“I saved the last bottle of ${esc(first?.name||'your first batch')} for our card game. I think I know where your grandmother hid her recipe. Look behind the ace of hearts.”</blockquote>
        ${foot(act('day-leave','Brewery'),act('day-ace','Find the ace','gold'))}`,{art:'mail',inspect:7})
      return
    }
    show('Your first label',`
      <h2>${esc(r.name)}</h2>
      <small>${r.style} · ${r.score} / 100 · By ${r.maker}</small>
      <p>${r.bottles} bottles sold for ${money(r.price)}. ${r.rep?'The house gained '+r.rep+' reputation.':''}</p>
      <p>Your brewery is as you left it. Curious how tonight’s brew turns out?</p>
      ${row('day-winter','One winter later','Revisit 05 and 06 · '+sim.brews[recipe].name,icon('time'))}
      ${finish()}`,{art:'star',inspect:7})
  }
  function twins(){
    const {common,glasses}=compareTwins(...practice.barrels.slice(4))
    play('discovery')
    show('One winter later',`
      <small>${sim.brews[recipe].name} · Winter 1901</small>
      <h2>One night, two barrels</h2>
      ${common?'<p><b>In both glasses</b> · '+common+'</p>':''}
      ${glasses.map(c=>`<article class="day-oak"><div class="split"><b>0${c.id} · ${c.wood}</b>
        ${c.trait?'<small>'+c.trait+' '+c.value+'</small>':''}</div>
        ${c.trait?'<div class="day-trait"><i style="width:'+c.value+'%"></i></div>':''}
        <p>${c.detail}</p></article>`).join('')}
      <p>Back in your own cellar, set a tasting reminder on a barrel to see how it changes.</p>
      ${finish()}`,{art:'time'})
  }
  function touch(){
    if(!ready)return
    if(!inReach){
      facePoint(at.toArray())
      return toast('Walk closer or tap Go closer.')
    }
    if(celebration&&step===ace){
      const pose=station()
      leave()
      resumeAt({room:pose.room,station:pose})
      foundAce()
      return
    }
    switch(step){
      case route[0]:return kettle()
      case route[1]:play('door');return enter(2)
      case route[2]:return transfer({moving,play,sound,toggleSound,night:{name:sim.brews[recipe].name,start:Date.now()}},attic)
      case route[3]:return sip(practice.house.active)
      case route[4]:return bench()
      case route[5]:return bottle()
      case route[6]:return twins()
    }
  }
  function handle(action,id){
    switch(action){
      case 'close':return close()
      case 'day-leave':return leave()
      case 'day-ace':if(celebration)enter(7);return
      case 'day-again':return start()
      case 'day-audio':toggleSound();return soundLabel()
      case 'day-face':if(ready)facePoint(at.toArray());return
      case 'day-near':if(locationIndex()!==step.room)return explore(true,step.room);if(ready)explore(true,step.room,approach(step,at.toArray()));return
      case 'day-touch':return touch()
      case 'day-recipe':recipe=id;play('open');return enter(1)
      case 'day-fill':sim.brew(practice,[5,6],recipe);play('brew');return enter(3)
      case 'day-sip':return sip(id)
      case 'day-bench':switchTo(practice,2);return enter(4)
      case 'day-bottle':
        sim.release(practice,pours(older),name.trim()||'First Frost')
        play('door')
        return enter(5)
      case 'day-winter':
        for(let i=0;i<4;i++)sim.advance(practice)
        play('advance')
        return enter(6)
    }
  }
  return {start,afterParty,leave,handle,input,get active(){return !!practice},get seekingAce(){return celebration&&step===ace}}
}

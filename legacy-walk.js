import {Vector3} from 'three'
import {graphicsPicker} from './graphics.js'
import {waypoint} from './waypoints.js'
import {rooms} from './estate.js'
import {brews,perspective,preview,tasting} from './sim.js'
import {founders} from './house.js'
import {portrait} from './medallion.js'
import {breeze} from './breeze.js'
import {turnValve,openLouvers} from './valve-turn.js'
import {tribute} from './tribute.js'
import * as chapter from './promise.js'
import {visit,inCellar} from './vintage.js'
import {lesson} from './vintage-view.js'
import {pourSample} from './sip.js'
import {transfer,pan,valvePose} from './transfer.js'
import {showLevel,pourFirst,station,locationIndex,explore,focus,exhibit,guideWalk,frameSubject,resumeAt,stopWalk,facePoint,followTo,following} from './scene.js'
import './legacy-walk.css'
import {tapTable} from './tap-table.js'
import {signBarrel} from './chalk-sign.js'
import {quietRoom,quietStation,quietSubject} from './quiet.js'

const key='coolship-last-bottle-1'
const rehearsal='coolship-tasting-rehearsal'
const original={name:'Lucie’s Vigil',turn:-8,heirloom:true,style:'Gueuze',signature:'Lucie De Smet',sources:[]}
const goals={
  search:{room:0,near:[-1.65,3.02],at:[-2,1.31,1.04],radius:6.3,title:'Find Lucie’s mark',target:'Inspect 04',cue:'Pear, wild hay, toasted oak. Tap the barrel with the same heart as her bottle.'},
  kettle:{room:1,near:[-.3,3.27],at:[-.24,2.38,1.32],radius:2.82,title:'Brew a young beer',target:'Choose a brew',cue:'Find the copper kettle in the brewhouse.'},
  attic:{room:2,near:valvePose.slice(0,2),at:pan,radius:3.43,title:'Fill the coolship',target:'Turn the valve',cue:'The coolship is the shallow copper pan. Find the valve on its rim.'},
  table:{room:3,near:[-.14,.47],at:[.26,1.57,-1.43],radius:2.88,title:'Bring her beer back',target:'Blend a glass',cue:'Meet the family at the bar in the taproom.'}
}
const kin=[
  ['You','Your son','Your granddaughter'],
  ['Your father','You','Your daughter'],
  ['Your grandfather','Your father','You']
]
const button=(id,label,kind='gold',off=false)=>`<button class="story-btn ${kind}" data-story="${id}" ${off?'disabled':''}>${label}</button>`
const pair=(a,b)=>'<div class="story-pair">'+a+b+'</div>'

export function legacyWalk({$,game,play,moving,sound,toggleSound,esc,icon,close,toast,renderWorld,hasFarm,full,adopt,money,date,onPauseExit,watch}){
  const root=$('#heir'),trail=$('#heir-trail')
  const flat=document.body.classList.contains('fallback')
  let run,home,dispose,near,watched,lastPlace,saveError,paused=false
  const voice=(id,text)=>`<div class="voice">${portrait(id)}<span><b>${founders[id].name} · ${kin[run.hero??0][id]}</b>“${text}”</span></div>`
  const panel=()=>root.querySelector('.story-content')
  const save=()=>{
    if(!run)return
    run.position=flat?quietStation(run.step):station()
    try{if(run.practice)sessionStorage.setItem(rehearsal,JSON.stringify(run));else localStorage.setItem(key,JSON.stringify(run))}
    catch{if(!saveError)toast('This browser is not saving your progress.');saveError=true}
  }
  window.addEventListener('pagehide',save)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)save()})
  function start(again=false,hero=run?.hero,practice=false){
    if(!run){
      home=station()
      close()
      document.body.classList.add('legacy')
      root.hidden=false
    }
    let old
    try{old=JSON.parse(practice?sessionStorage.getItem(rehearsal):localStorage.getItem(key))}catch{}
    run=!again&&old?.s?old:chapter.lastBottle(undefined,hero)
    if(practice&&(!old?.s||again)){
      run.practice=true
      run.step='search'
      chapter.tasteCask(run,4)
      run.tapTable=true
    }
    lastPlace=null
    const {room,pose}=run.position
    renderWorld(run.s)
    explore(true,room,pose)
    render()
  }
  function beginAs(hero){
    if(![0,1,2].includes(hero))throw Error('Choose a member of the family.')
    start(true,hero)
  }
  function clear(){
    dispose?.()
    dispose=null
    stopWalk()
    guideWalk(null)
    frameSubject()
    focus()
    trail.hidden=true
    trail.replaceChildren()
    document.body.classList.remove('story-card')
  }
  function leave(keep=false){
    if(!run)return
    const finished=!run.practice&&run.step==='ending'&&(run.hero==null||keep)
    save()
    clear()
    showLevel(1)
    const {s,hero}=run
    run=null
    paused=false
    delete root.dataset.hero
    document.body.classList.remove('legacy')
    root.hidden=true
    root.replaceChildren()
    if(finished){
      try{localStorage.removeItem(key)}catch{}
      if(keep&&!full()){
        adopt(s)
        explore(true,3,[-.7,1.08,.21,-.079])
        if(hero==null)toast('You’re Marie now. Adèle came from Brussels for your beer.')
      }else if(!hasFarm())adopt(s)
    }
    renderWorld(game())
    if(!finished||!keep)resumeAt({room:home.room,station:home})
    if(location.hash==='#last-bottle'){
      try{history.replaceState(null,'',location.pathname+location.search)}catch{}
    }
  }
  function pause(){
    if(!run)return
    if(run.hero==null)return leave()
    if(paused)return render()
    save()
    clear()
    paused=true
    document.body.classList.add('story-card')
    root.dataset.phase='pause'
    root.innerHTML=`<div class="story-content"><div class="story-years">
      <small>${founders[run.hero].name} · ${date(run.s.turn)}</small>
      <h2>Paused</h2>
      <p>${run.practice?'Practice in this tab. Your main story and breweries stay separate.':saveError?'This browser can’t save your progress.':'Your place in the story is saved on this device.'}</p>
      ${graphicsPicker()}
      ${button('resume','Resume')}
      ${button('watch','<span data-watch-label>'+watch.name()+'</span>','outline')}
      ${run.practice?button('again','Restart at barrel 04','outline'):''}
      ${button('leave',run.practice?'Leave practice':'Character selection','quiet')}
    </div></div>`
    root.querySelector('[data-story="resume"]').focus({preventScroll:true})
  }
  function next(step,cue='open'){
    run.step=step
    play(cue)
    render()
  }
  function head(){
    return `<div class="story-top">
      <div class="where"><b>${run.practice?'Practice · ':''}${date(run.s.turn)}</b><span>${run.step==='ending'?'Winter fair':rooms[locationIndex()]?.name||'Pajottenland'}</span></div>
      ${watch.started&&run.hero!=null?'<button class="story-watch" data-story="watch">'+icon('moon')+'<span data-watch-label>'+watch.name()+'</span></button>':''}
      <button data-story="sound"  class="tour-tool" aria-label="${sound()?'Mute':'Sound on'}">${icon(sound()?'music':'silent')}</button>
      ${run.hero==null?`<button class="story-leave" data-story="leave">${hasFarm()?'My brewery':'Free play'}</button>`:'<button class="story-leave" data-story="pause">Pause</button>'}
    </div>`
  }
  function render(){
    clear()
    paused=false
    const {s,step,hero}=run
    // Including saved v14 winter tastings that still have an attic pose.
    if(!flat && !run.night && inCellar(step) && locationIndex()!==0)explore(true,0,[0,3.02,0,-.33])
    if(flat&&run.night){
      if(step==='wind')run.poured=true
      delete run.night
    }
    root.scrollTop=0
    const partner=hero===2?0:2
    if(hero==null)delete root.dataset.hero
    else root.dataset.hero=hero
    showLevel(step==='attic'||step==='wind'&&run.caught==null&&!run.poured?0:1)
    save()
    renderWorld(s)
    near=false
    root.dataset.phase=step
    root.innerHTML=head()+'<div class="story-content"></div>'
    if(flat){
      quietRoom(root,step,goals[step])
      if(goals[step]){near=true;return}
    }
    if(!flat&&run.night){
      const night=run.night
      dispose=transfer({moving,play,night,sound,toggleSound,story:run,save},()=>{
        delete run.night
        if(step==='wind')run.poured=true
        next(run.step,'pour')
      })
      return
    }
    if(goals[step])return guide(goals[step])
    document.body.classList.add('story-card')
    const content=panel()
    if(step==='bottle'){
      if(hero!=null){
        const plea=[
          'Grandad, she never wrote it down. Can we make her beer again for the fair, just from the taste?',
          'Papa, Grandmother kept the recipe in her head. Can we taste it together and make it again for the fair?',
          'Marie, I never knew which barrels your grandmother mixed. Will you help me bring her beer back for the fair?'
        ][hero]
        return display({...original,sealed:true},`<div class="story-title"><small>Two years to the winter fair</small><h1>Lucie’s last bottle</h1></div>`,
          `<div class="story-letter">${voice(partner,plea)}
            ${button('uncork','Uncork the bottle')}</div>`)
      }
      return display(original,`<div class="story-title"><small>${icon('wheat')} Coolship · Belgium</small><h1>The Last Bottle</h1></div>`,
        `<div class="story-letter">
          <p>You’re Henri De Smet, a farmhouse brewer. Your wife Lucie died without writing down her finest blend. One bottle remains.</p>
          ${voice(2,'Grandad, can we make it together? For the winter fair in two years?')}
          ${button('uncork','Open it with Marie '+icon('blend'))}</div>`)
    }
    if(step==='decision'){
      if(run.tapTable&&!run.trial?.ready){
        dispose=tapTable(content,run,{play,moving,flat,save,done:()=>next('decision','discovery')})
        return
      }
      if(run.trial?.ready){
        const tea=run.trial.partner===1?'pear':'wild hay'
        const finding=run.trial.tasted.length===2?'Pear in one glass and wild hay in the other.':'I can taste the '+tea+' now.'
        const pupil=hero===2?'you':'Marie'
        return display(4,'<div class="story-title"><small>Your glass · 04 + 0'+run.trial.partner+'</small><h1>Would you keep 04?</h1></div>',
          `<div class="story-letter">${voice(partner,finding+' What if we gave 04 two more winters?')}
          <p>The vinegar maker offers Fr 300. Selling frees this barrel for ${pupil} to brew in next winter.</p>
          <div class="tap-scratch">${button('retryGlass','Taste again','quiet')}${button('chalk',s.barrels[3].chalk?'Change my mark':'Chalk the barrel','quiet')}</div>
          ${!watch.started?button('watch','Set a sample aside for tomorrow','quiet'):''}
          ${pair(button('keep','Let it age'),button('sell','Sell for Fr 300','outline'))}</div>`)
      }
      if(hero!=null){
        const reading=perspective(s,s.barrels[3])
        const match=Object.keys(reading.amounts||{}).find(id=>id!=='4')
        const clue=[
          reading.text,
          'The vinegar maker will give us Fr 300. That buys us a whole extra brew.',
          match?'Only a trace of fruit. I’d try it with barrel 0'+match+' before giving up.':reading.sip
        ][hero]
        return display(4,'<div class="story-title"><small>Barrel 04 · Six months old</small><h1>Sour as a green apple</h1></div>',
          `<div class="story-letter">${voice(hero,clue)}
          <p>Give Lucie’s beer two winters to soften, or sell it and let ${hero===2?'your own brew':'Marie’s first brew'} take its place.</p>
          ${pair(button('keep','Let it age','outline'),button('sell','Sell for Fr 300','outline'))}</div>`)
      }
      return display(4,'<div class="story-title"><small>Lucie’s last cask · Six months old</small><h1>Last Leaves</h1></div>',
        `<div class="story-letter">${voice(2,'Sour as a green apple! She only marked the ones worth waiting for. But I could make my first brew in this barrel.')}
        <p>Our Fr 600 buys two brews. Give 04 two winters to come around, or sell the beer for Fr 300 and let Marie refill it.</p>
        ${pair(button('keep','Keep Lucie’s','outline'),button('sell','Sell for Marie','outline'))}</div>`)
    }
    if(inCellar(step)){
      const page=lesson(run,{button,voice,icon,money})
      display(page.id,page.heading,page.body,!!page.profile2)
      if(page.profile){
        const stop=pourSample(content.querySelector('.v-glass'),{profile:page.profile,moving,flat})
        const stop2=page.profile2?pourSample(content.querySelector('.v-glass-2'),{profile:page.profile2,moving,flat}):null
        const previous=dispose
        dispose=()=>{previous?.();stop();stop2?.()}
      }
      return
    }
    if(step==='recipe'){
      const budget=chapter.funds(s)
      content.innerHTML=`<div class="story-sheet">
        <small>Brewhouse · Winter 1900</small>
        <h2>Which flavour comes first?</h2>
        ${voice(partner,'We’ve got old beer in the cellar. We need a young one to mix with it. I remember pear first, then hay.')}
        <div class="story-money">Choose a brew <span>${money(budget)} after bills</span></div>
        ${brews.slice(0,3).map(({cost,name},i)=>button('brew'+i,`<span>${name}<small>${['Soft pear · Fruity and gentle','Dry hay · Earthy and toasty','Wild and unpredictable'][i]}</small></span><b>Fr ${cost}</b>`,'brew-row',cost>budget)).join('')}
        </div>`
      return
    }
    if(step==='wind'){
      if(!flat&&run.caught==null&&!run.poured){
        run.night={start:Date.now(),name:brews[run.recipe].name}
        return render()
      }
      if(run.caught==null){
        content.innerHTML=`<div class="story-wind">${voice(hero===1?0:1,'The night air cools our brew and brings in wild yeast. Open the shutters when the needle hits gold.')}</div><div class="vane-host"></div>`
        dispose=breeze(content.querySelector('.vane-host'),{moving,play,prize:'Save Fr 120 in night wages',reward:'Caught the wind! +Fr 120',onCatch:won=>{
          if(!flat&&won)openLouvers(moving())
          run.caught=won
          if(won){s.cash+=120;s.log.unshift('Winter 1900 · An early breeze saved Fr 120 in wages.')}
          render()
        }})
        return
      }
      const cost=brews[run.recipe].cost
      content.innerHTML=`<div class="story-sheet">
        <small>At dawn · ${brews[run.recipe].name}</small><h2>Where should it go?</h2>
        ${voice(partner,run.woodPick?'You marked '+run.woodPick+' for fruit. Test that hunch with a twin brew, or save 06 for younger beer next winter.':'Fill both and see what two kinds of wood do to the same brew. Save 06 for next winter and we’ll have a younger beer to blend at the fair.')}
        <p>${money(chapter.funds(s))} left for brewing${run.caught?' with the wages we saved':''}.</p>
        ${button('split','Fill only 05 · '+money(cost))}
        ${button('twins','Fill both · '+money(cost*2),'outline',cost*2>chapter.funds(s))}
      </div>`
      return
    }
    if(step==='ready'){
      const b=s.barrels[run.keep||run.marie!=null?3:4]
      const changed=run.opened
      const memory=run.keep?(s.firstGlass?tasting(b)+' And that’s 04 all by itself.':'That sour bite is gone. Now I can taste the pear. She was right about this barrel.'):
        run.marie!=null?tasting(b)+(hero===2?' You made that, Marie. Let’s see if it belongs in her blend.':' I made that! Do you think there’s a place for it in her beer?'):
        preview(s,{5:60}).notes+' We’ll find her flavour even without 04.'
      return display(b.id,`<div class="story-title"><small>Winter 1902 · Day of the fair</small><h1>${changed?(run.keep?'The heart was right.':run.marie!=null?(hero===2?'Your barrel':'Marie’s first'):'Your first vintage'):'Fair morning'}</h1></div>`,
        `<div class="story-letter">${changed?
          voice(partner,memory)+
          button('walkTable','Take the samples to the taproom'):
          voice(partner,run.keep?'I’ve been waiting two years for this. Go on. You first.':'I’ve kept a glass for you. Let’s see what our first night gave us.')+
          button('taste','Draw a glass from 0'+b.id+' '+icon('flight'))}</div>`)
    }
    if(step==='bench'){
      content.innerHTML='<div class="tribute-host"></div>'
      dispose=tribute(content.firstChild,{game:s,play,moving:moving(),icon,esc,draft:run.glass??={},onChange:save,onFinish:()=>{
        chapter.finish(run)
        next(run.step,'release')
      }})
      return
    }
    if(step==='ending'){
      const {match,secret,restored}=run.outcome
      const r=s.releases[0]
      const carry=hero!=null?'Continue as '+founders[hero].name:hasFarm()?'Keep second brewery · Play as Marie':'Take over as Marie'
      const goBack=hero==null?'Return to my brewery':'Character selection'
      display(r,`<div class="story-title"><small>Winter fair · ${match}% match · ${esc(r.style)}</small><h1>${secret?'Lucie’s gueuze':restored?'A taste remembered':'A new tradition'}</h1></div>`,
        `<div class="story-letter">${voice(partner,secret?'Three ages, just like hers. That’s it. I’m writing it down this time.':restored?'There. That taste at the very end. It’s her. Can we put both our names on it?':'I’d know hers anywhere. This one tastes like us. May I choose the next brew?')}
        <p class="sale-summary">“${esc(r.name)}” · ${r.bottles} sold · +${money(r.price)}</p>
        ${run.practice?button('leave','Return to my game'):button(full()?'leave':'carry',full()?goBack:carry)}
        ${button('again','Try a different vintage','quiet')}</div>`)
    }
  }
  function display(item,title,body,twins=false){
    const content=panel()
    content.innerHTML=title+body
    if(flat)return quietSubject(content,item,typeof item==='number'&&run.s.barrels[item-1].heart,twins)
    const fig=content.firstElementChild,box=content.lastElementChild
    function align(){
      const heading=fig.getBoundingClientRect(),card=box.getBoundingClientRect()
      if(twins&&card.left>heading.right){
        frameSubject(.18,.94,true,heading.right/innerWidth,card.left/innerWidth)
      }else if(card.top<heading.bottom)frameSubject(.18,.94,twins)
      else frameSubject(heading.bottom/innerHeight,card.top/innerHeight,twins)
    }
    const bottle=typeof item==='object'
    if(bottle)exhibit(item)
    focus(bottle?7:item)
    align()
    const size=new ResizeObserver(align)
    for(const el of [root,fig,box])size.observe(el)
    if(bottle)document.fonts.ready.then(()=>{if(fig.isConnected&&!root.classList.contains('first-pour'))exhibit(item)})
    dispose=()=>size.disconnect()
  }
  function directions(g,room){
    if(room===g.room)return g.cue
    if(room===0)return 'Walk up the stone stairs through Brasserie.'
    if(room===3)return 'Go through Brasserie, opposite the bar.'
    if(room===2)return 'Go through the door by the end of the copper pan.'
    if(g.room===0)return 'Descend the stone stairs through Cave.'
    return g.room===2?'Go up the iron steps and turn right at the top.':'Walk through Estaminet to the taproom.'
  }
  function guide(g){
    trail.hidden=false
    const controls=matchMedia('(pointer:coarse)').matches?'Left stick to move · Drag to look':'WASD to move · Drag to look'
    panel().innerHTML=`<div class="trail-head"><h2>${g.title}</h2><p></p></div>
      <button class="mark" data-story="target" hidden>${icon('spark')}<span></span></button>`
    trail.innerHTML=`<span class="trail-tip">${controls}</span>
      <button data-story="follow"></button><button data-story="face"></button>`
    const destination=panel().querySelector('.mark'),direction=trail.lastElementChild,auto=direction.previousElementSibling
    destination.classList.toggle('wheel',g.room===2)
    const place=root.querySelector('.where span'),hint=panel().querySelector('p')
    const at=new Vector3(),point=new Vector3()
    let current=-1,outdoors=false
    const mark=waypoint({destination,auto,direction,hint,g})
    if(g.room===2)dispose=turnValve({destination,auto,hint,enabled:()=>near&&!following()&&locationIndex()===2,open:()=>interact('target'),play,moving})
    function update(camera,points){
      const room=locationIndex(),there=g.room===room
      const street=room===3&&camera.position.x>5.03
      if(room!==current||street!==outdoors){
        current=room
        outdoors=street
        place.textContent=street?'Market lane':rooms[room].name
        hint.textContent=street?'Head back through the green door of the Estaminet.':directions(g,room)
        if(street)at.set(5.03,1.4,-1.02)
        else if(there)at.fromArray(g.at)
        else if(room===1&&g.room===2)at.set(4.99,1.38,2.31)
        else at.fromArray(points.find(p=>p.key===(room===1?g.room===0?'down':'taproom':room===0?'up':room===2?'down':'hall')).at)
        lastPlace=null
      }
      const eye=camera.position
      if(room===1&&g.room===2){
        if(eye.x<4.5||eye.z>3.45)at.set(4.98,1.38,2.64)
        else if(eye.z> -2.26)at.set(5,4.19,-2.74)
        else at.set(7.92,4.34,-2.735)
      }else if(room===1&&eye.x>=4.5&&eye.z<2.27){
        at.set(5,1.5,2.64)
      }else if(room===1&&g.room!==1){
        at.fromArray(points.find(p=>p.key===(g.room===0?'down':'taproom')).at)
      }else if(room===1)at.fromArray(g.at)
      const d=Math.hypot(eye.x-at.x,eye.z-at.z)
      near=there&&d<=g.radius&&!(room===3&&eye.x>5.03)&&!(room===1&&eye.x>=4.5&&eye.z<2.27)
      const tracking=following()
      const aim=there&&g.room===2&&near?point.fromArray(points.find(p=>p.key==='valve')?.at||g.at):point.copy(at)
      watched=mark({camera,aim,there,near,tracking,room})
      if(!lastPlace||lastPlace.room!==room||Math.hypot(eye.x-lastPlace.pose[0],eye.z-lastPlace.pose[1])>1.5){
        lastPlace=station()
        save()
      }
    }
    guideWalk(update)
  }
  function interact(id){
    const g=goals[run.step]
    if(id==='pause'||id==='resume')return pause()
    if(id==='leave'){
      if(run.practice){
        leave()
        try{sessionStorage.removeItem(rehearsal)}catch{}
        window.history.replaceState(null,'',location.pathname+location.search)
        onPauseExit?.()
        return
      }
      const back=run.hero!=null
      leave()
      if(back)onPauseExit?.()
      return
    }
    if(id==='sound'){
      toggleSound()
      const b=root.querySelector('[data-story="sound"]')
      b.innerHTML=icon(sound()?'music':'silent')
      b.setAttribute('aria-label',sound()?'Mute':'Sound on')
      return
    }
    if(id==='watch'){
      save()
      return watch.open(run.s,run.step==='decision'?4:undefined,{onClose:()=>{if(run&&!paused&&!goals[run.step])render()}})
    }
    if(id==='again')return start(true,run.hero,run.practice)
    if(id==='retryGlass'&&run.step==='decision'&&run.trial?.ready){
      run.trial.ready=false
      return next('decision','clink')
    }
    if(id==='chalk'&&run.step==='decision')return signBarrel({barrel:run.s.barrels[3],save:render,play})
    if(id==='carry')return leave(true)
    if(id==='face'&&watched)return facePoint(watched.toArray())
    if(g&&(id==='follow'||id==='target')){
      if(following()){stopWalk();return}
      if(!near){
        if(!followTo(g.room,g.near,g.at))toast('Take a step into the aisle and try again.')
        return
      }
      if(run.step==='search'){
        chapter.tasteCask(run,4)
        run.tapTable=true
        next(run.step,'open')
      }else next({kettle:'recipe',attic:'wind',table:'bench'}[run.step],'open')
      return
    }
    if(id==='uncork'){
      if(flat||run.hero==null||!moving())return next('search','clink')
      if(root.classList.contains('first-pour'))return
      const prior=dispose
      root.classList.add('first-pour')
      panel().querySelector('.story-letter').innerHTML='<p>Remember that first sip. Pear, hay and toasted oak.</p>'+button('skip-pour','Skip','quiet')
      play('uncork')
      const stream=setTimeout(()=>play('pour'),880)
      const stop=pourFirst(()=>next('search','clink'))
      dispose=()=>{
        stop()
        clearTimeout(stream)
        root.classList.remove('first-pour')
        prior?.()
      }
      return
    }
    if(id==='skip-pour')return next('search','clink')
    if(id==='keep'||id==='sell'){
      chapter.resolve(run,id==='keep')
      next(run.step,id==='keep'?'discovery':'release')
    }else if(run.step==='recipe'&&/^brew[012]$/.test(id)){
      chapter.choose(run,Number(id.slice(-1)))
      next(run.step,'brew')
    }else if(id==='split'||id==='twins'){
      chapter.fill(run,id==='twins')
      if(run.both&&run.woodPick)run.winterGuess=run.woodPick
      next(run.step,'pour')
    }else if(inCellar(run.step)){
      const returnToLoft=id==='confirm'&&(run.step==='plan'||run.both)
      const sound=visit(run,id)
      if(!sound)return
      if(returnToLoft&&!flat){
        // The batch is committed only once. Reloading restores the timed
        // night and the last walking pose without placing a new order.
        const b=run.s.barrels[run.both?3:5]
        run.night={start:Date.now(),id:b.id,name:brews[b.recipe].name}
        explore(true,2,valvePose)
        return render()
      }
      if(run.step==='ready'){
        const heart=run.keep||run.marie!=null
        explore(true,0,heart?[-1.65,3.02,.175,-.33]:[0,3.02,0,-.33])
      }
      next(run.step,sound)
    }else if(id==='taste'){
      run.opened=true
      next('ready','discovery')
    }else if(id==='walkTable')next('table')
  }
  // Let the player read the actual chalk and explore any of the casks.
  // The rack's normal hit areas follow the 3D camera, including when turning.
  $('#casks').addEventListener('click',e=>{
    if(run?.step!=='search'||(!flat&&locationIndex()!==0))return
    const id=Number(e.target.closest('.cask')?.dataset.id)
    if(!id)return
    const b=run.s.barrels[id-1]
    if(!b.liters)return toast('Empty. We’ll need this one for our own brew.')
    chapter.tasteCask(run,id)
    if(id===4){run.tapTable=true;return next('decision','open')}
    play('pour')
    panel().querySelector('p').textContent='0'+id+' · '+tasting(b)+' Look for Lucie’s heart on the lower row.'
    save()
  })
  function click(e){
    const el=e.target.closest('[data-story]')
    if(!run||!el||el.disabled)return
    interact(el.dataset.story)
  }
  for(const el of [root,trail])el.addEventListener('click',click)
  return {start,beginAs,practice:()=>start(false,0,true),leave,escape:pause,get active(){return !!run}}
}

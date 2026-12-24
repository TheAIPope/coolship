// The same paper, camera and seasonal changes serve a player's cellar
// and the short rehearsal. The latter owns its farm and never calls save.
import {focus,explore,resumeAt,station,sampleView,samplePoints} from './scene.js'
import {glass} from './glass.js'
import {stain} from './night-still.js'
import {drawTag} from './barrel-tag.js'
import {bookFruit,orchardStatus,tasteFruit,takeFruit} from './orchard-promise.js'
import {cellarTag} from './cellar-tag.js'
import {remembered,compareMix} from './bottle-trial.js'
import {demoBottle} from './pair-table.js'
import {newGame,release,brew,advance,harvest,tasting} from './sim.js'
import './red-thread.css'

const two=n=>String(n).padStart(2,'0')
const flat=()=>document.body.classList.contains('fallback')

export function redThread({show,close,act,row,esc,date,icon,play,toast,$,game,moving,renderWorld,liveTag,visit,done}){
  let farm,home,last
  const guide=document.createElement('aside')
  guide.id='thread-guide'
  guide.hidden=true
  $('#game').appendChild(guide)
  const practiceTag=()=>cellarTag(farm)
  const phase=()=>practiceTag().phase
  function approach(t,near=true){
    close()
    if(flat())return
    const x=(t.id-1)%3*2-2
    const high=t.id<4
    // Leave a second oak in view on a phone. A closer look frames the
    // cord and the chalk together and also recovers from a wrong turn.
    const z=near?3.05:4.67
    explore(true,0,[x+(near?.56:.98),z,near?.09:.07,high?(near?.41:.16):(near?-.42:-.20)])
  }
  const legend=t=>({
    waiting:'Fruit due in '+date(t.due),ready:'Harvest day',resting:'Taste in '+date(t.tasteDue),
    taste:'Ready to taste',memory:'Your orchard tasting',night:'Your overnight sample',dawn:'Morning in the cellar'
  })[t.phase]
  function route(id){
    const t=liveTag()
    if(!t||id&&id!==t.id)return ''
    return row(id||flat()?'oak-tag':'find-thread',id||flat()?'Read Léa’s tag':'Find Léa’s tag',esc(t.name)+' · '+legend(t),icon(id||flat()?'cherry':'walk'))
  }
  function paper(t,heading,words,actions,extra=''){
    show(heading,'<div class="paper-note"><canvas aria-hidden="true" width="300" height="420"></canvas><div><small>'+
      (farm?'Rehearsal · '+date(farm.turn):legend(t))+'</small><h2>'+two(t.id)+' · '+esc(t.name)+'</h2><p>'+words+'</p></div></div>'+
      extra+'<div class="paper-actions">'+actions+'</div>',{inspect:t.id})
    $('#panel').classList.add('paper-view')
    drawTag($('#panel canvas').getContext('2d'),t)
    play('open')
  }
  function read(){
    const t=liveTag()
    if(!t)return toast('This tag has left the rack.')
    const p=orchardStatus(game())
    const fruit=esc(t.fruit.toLowerCase()),label='“'+esc(t.label)+'”'
    const lines={
      waiting:['Léa’s promise','I’ll keep the '+fruit+' for '+label+'. You can still choose a different barrel.','Check the harvest plan'],
      ready:['Two hands, one basket','Your '+fruit+' are here. Shall we put them in this beer?','See the harvest'],
      resting:['A stain on the paper','The '+fruit+' went in during '+date(t.due)+'. Give them a game season in oak.','Plan the next season'],
      taste:['A seal from Léa','The '+fruit+' have rested in oak. Do you remember the taste of '+label+'?','Meet Léa for a taste'],
      memory:['An opened seal','We tasted this beer with '+fruit+'. I kept your notes beside '+label+'.','Read our tasting'],
      night:['Under the moon','Your glass rests until 5 a.m. local time. Come back to this tag then or any time after.','Check my night cask'],
      dawn:['First light',!t.nightDue?'Pick up where you left off with this glass.':'Your sample of this beer is waiting. Take as long as you like.','Visit my night cask']
    }
    const [heading,words,action]=lines[t.phase]
    const blocked=p?.id===t.id&&p.reason&&(t.phase==='waiting'||t.phase==='ready')
    paper(t,blocked?'A note from Léa':heading,blocked?esc(p.reason):words,act('visit-thread',action,'gold'))
  }
  function update(near=false){
    const t=practiceTag()
    renderWorld(farm,t)
    const hints={
      waiting:'Léa tied a tag to The Sparrow'+(flat()?', barrel 04':'')+'. Tap it to read her note.',
      ready:'The blossom has turned to fruit. Tap the tag to pick a basket.',
      resting:'A fresh stain on the tag. Tap it to see when to taste.',
      taste:'The seal is still warm. Tap the tag to try your beer.',
      memory:'Tap the tag on The Sparrow to revisit your glass.'
    }
    guide.hidden=false
    guide.innerHTML='<div class="thread-letter"><small>Rehearsal · '+date(farm.turn)+'</small><p aria-live="polite">'+hints[t.phase]+'</p></div>'+
      act('thread-exit','Leave')+act(flat()?'oak-tag':'thread-near',flat()?'Read tag':'Face my barrel','thread-near')
    approach(t,near)
  }
  function spring(){
    // A refill of Wild Moon here gives the two baskets different merits.
    farm=newGame(14885)
    release(farm,{4:240},'The last of Last Leaves')
    brew(farm,[4],2)
    for(let t=1;t<=5;t++){
      advance(farm)
      if(t===2)harvest(farm,2)
    }
    const b=farm.barrels[3]
    b.name='The Sparrow'
    b.heart=true
    bookFruit(farm,remembered(demoBottle()),4)
  }
  function start(){
    home=station()
    last=null
    document.body.classList.add('thread-play')
    spring()
    update()
  }
  function leave(restore=true){
    stopTap()
    close()
    guide.hidden=true
    guide.replaceChildren()
    document.body.classList.remove('thread-play')
    farm=null
    renderWorld(game())
    resumeAt({room:home.room,station:home})
    if(restore)done()
  }
  function examine(){
    const t=practiceTag(),p=orchardStatus(farm)
    const gold=(id,label)=>act('thread-'+id,label,'gold')
    if(t.phase==='waiting')return paper(t,'A spring blossom',
      '“Can we bring back Cherry Sunday, our old family beer? I saved sour cherries. Meet me here at harvest.” <i>— Léa</i>',
      gold('summer','Return in summer'))
    if(t.phase==='ready'){
      const option=(id,name,detail)=>act('thread-'+id,name+' <small>'+detail+'</small>')
      return paper(t,'One barrel, two baskets',
        'The plain beer is a '+compareMix(farm,p.target,{[t.id]:10}).fit+'% match for Cherry Sunday. Keep the familiar tartness or try something wilder?',
        option('saved',p.fruit,'Léa’s basket')+option('market',farm.offer.name,'Market stall'),
        last?'<small>Last glass · '+last.pickedFruit+' · '+last.after.fit+'% match</small>':'')
    }
    if(t.phase==='resting')return paper(t,'Fruit in oak',
      'The '+t.fruit.toLowerCase()+' are in. Give them a season. I’ll seal the tag when it’s time to taste.',
      gold('autumn','Return in autumn'))
    if(t.phase==='taste')return atTap(farm.barrels[t.id-1])
    const m=farm.orchardMemory,a=m.after
    const original=m.pickedFruit===m.fruit
    const comparison=last&&last.pickedFruit!==m.pickedFruit
    const detail=(original?'Tart cherries, lemon peel and wild hay.':'Bright raspberry, wild hay and a honeyed finish.')+
      ' '+(original?'“That’s the one I remember.”':'“I’d give this one a name of its own.”')
    const line=(name,sip)=>'<div><span>'+name+'</span><b>'+sip.fit+'%</b><span>'+sip.quality+'/100</span></div>'
    const ledger='<div class="thread-ledger"><div><span>Cherry Sunday</span><span>Match</span><span>Quality</span></div>'+
      (comparison?line(last.pickedFruit,last.after):line('Before fruit',m.before))+line(m.pickedFruit,a)+'</div>'
    paper(t,original?'A familiar glass':'A new favourite?',detail,
      comparison?gold('exit','Finish rehearsal')+act('thread-retry','Try again'):
        gold('retry','Try the other basket')+act('thread-exit','Leave'),ledger)
  }
  // Reuse 04's working brass cock, glass and optics. Only the pour
  // itself ticks. Closing or switching chapters retires the private glass.
  let stopTap=()=>{},startPour,poured=false
  function atTap(b){
    const tap=document.createElement('dialog')
    tap.id='thread-tap'
    tap.setAttribute('aria-label','Pour from The Sparrow')
    tap.innerHTML='<div class="tap-label"><small>04 · The Sparrow · '+esc(b.fruit)+'</small><p>Break the seal</p></div>'+
      act('thread-back','×','thread-back')+
      (flat()?'<canvas></canvas>':'')+
      '<button class="thread-touch" data-a="thread-pour" aria-label="Open brass tap"></button>'+
      '<div class="thread-tools">'+act('thread-pour','Draw a glass','gold')+'<small>'+(flat()?'Pour a taste of the harvest':'Or tap the brass handle')+'</small></div>'
    document.body.appendChild(tap)
    tap.querySelector('.thread-back').setAttribute('aria-label','Return to the rack')
    focus(4)
    tap.showModal()
    const point=tap.querySelector('.thread-touch'),tools=tap.querySelector('.thread-tools')
    const state={fruit:b.profile[2],oak:b.profile[3],level:0,flow:0}
    const still=flat()?glass(tap.querySelector('canvas')):null
    const paint=()=>{
      if(still)return still.update({...state,liters:1,fill:state.level,red:b.fruit==='Sour cherries'?1:.83,moving:false})
      stain(sampleView(state),b.fruit,b.profile)
    }
    function layout(){
      state.top=Math.min(.31,(tap.querySelector('.tap-label').getBoundingClientRect().bottom+6)/innerHeight)
      state.bottom=Math.max(.68,(tools.getBoundingClientRect().top-6)/innerHeight)
      paint()
      const [x,y]=still?[.5,.5]:samplePoints()[poured?'glass':'tap']
      point.style.left=x*100+'%';point.style.top=y*100+'%'
    }
    let frame
    poured=false
    startPour=()=>{
      startPour=null
      point.disabled=true
      tools.querySelector('button').disabled=true
      tap.querySelector('p').textContent='A first pour'
      play('pour')
      const animate=moving()&&!matchMedia('(prefers-reduced-motion: reduce)').matches
      const start=performance.now()
      function fill(now){
        const t=animate?Math.min(1,(now-start)/1660):1
        state.flow=Math.max(0,Math.min(1,t*14,(.92-t)*9))
        state.level=.8*Math.min(1,Math.max(0,(t-.055)/.86))
        paint()
        if(t<1){frame=requestAnimationFrame(fill);return}
        poured=true
        point.disabled=false
        point.dataset.a='thread-sip'
        point.setAttribute('aria-label','Taste the beer')
        tap.querySelector('p').textContent='Do you taste Cherry Sunday?'
        tools.innerHTML=act('thread-sip','Taste the beer','gold')+'<small>Or tap the glass</small>'
        layout()
        play('clink')
      }
      fill(start)
    }
    stopTap=()=>{
      cancelAnimationFrame(frame)
      window.removeEventListener('resize',layout)
      still?.dispose()
      tap.close();tap.remove()
      focus()
      startPour=null
      poured=false
      stopTap=()=>{}
    }
    tap.oncancel=e=>{e.preventDefault();stopTap()}
    window.addEventListener('resize',layout)
    layout()
    play('uncork')
  }
  function handle(a,id){
    if(a==='thread-exit')return leave()
    if(a==='close')return close()
    if(a==='thread-near')return approach(practiceTag())
    if(a==='cask'&&id!==4){
      const b=farm.barrels[id-1]
      return toast(two(id)+' · '+(b.liters?tasting(b).split('.')[0]+'.':'Empty.')+' Look for the tag on 04.')
    }
    if(a==='oak-tag'||a==='cask')return examine()
    if(a==='thread-retry'&&phase()==='memory'){
      last=farm.orchardMemory
      spring()
      advance(farm)
      update(true)
      return examine()
    }
    if(a==='thread-summer'&&phase()==='waiting'||a==='thread-autumn'&&phase()==='resting'){
      advance(farm);play('advance')
      return update(true)
    }
    if((a==='thread-saved'||a==='thread-market')&&phase()==='ready'){
      takeFruit(farm,a==='thread-market')
      play('pour')
      update(true)
      return examine()
    }
    if(a==='thread-pour')return startPour?.()
    if(a==='thread-back')return stopTap()
    if(a==='thread-sip'&&phase()==='taste'&&poured){
      stopTap()
      tasteFruit(farm)
      play('pour')
      update(true)
      return examine()
    }
  }
  return {start,leave,handle,read,route,
    find(){const t=liveTag();if(t)approach(t)},
    visit(){const t=liveTag();close();if(t)visit(t)},
    get active(){return !!farm}}
}

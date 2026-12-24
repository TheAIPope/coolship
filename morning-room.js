import {morningState,morningDemo} from './morning.js'
import {morningArt} from './morning-art.js'
import {drawMorningPage} from './morning-page.js'
import './morning.css'

// Only one still life is mounted at a time. Each stop owns its own close
// handler and transaction, including the decision to leave a glass untouched.
export function morningRoom({state,visit,play,stopWalk,icon,esc,row,fresh,refresh,myCask,nightName}){
  const room=document.createElement('dialog')
  room.id='morning'
  room.setAttribute('aria-labelledby','morning-heading')
  document.body.append(room)
  let demo,art,exit,shown,session=0
  const snapshot=()=>demo?morningState(demo.farm,demo.sample,demo.now):state()
  const button=(id,text,cls='')=>'<button type="button" class="'+cls+'" data-morning="'+id+'">'+text+'</button>'
  const label=(v)=>'<span><b>'+esc(v.label)+'</b><small>'+esc(v.cue)+'</small></span>'
  function link(){
    const {visits,rows}=state()
    if(!visits.length&&!rows.length)return ''
    return row('morning','Morning rounds',visits.length?esc(visits.map(v=>v.label).join(' · ')):'See today’s journal page',icon('summer'),'supper-call')
  }
  function unmount(){
    art?.dispose()
    art=null
    room.close()
    room.replaceChildren()
    document.body.classList.remove('tending-night')
  }
  function leave(notify=true){
    session++
    const back=exit
    exit=demo=shown=null
    if(room.open)unmount()
    if(notify)back?.()
  }
  function open(rehearse,onClose,showPage=false){
    stopWalk()
    session++
    demo=rehearse?morningDemo():null
    exit=onClose
    show(showPage)
  }
  function page(canvas,s){
    const draw=()=>{if(canvas.isConnected)drawMorningPage(canvas,s)}
    canvas.setAttribute('aria-label',s.date+'. '+s.rows.map(r=>r.title+'. '+r.note).join(' '))
    draw()
    Promise.all(['500 32px Caveat','500 24px "EB Garamond"','600 40px "Cormorant Garamond"'].map(f=>document.fonts.load(f))).then(draw).catch(()=>{})
  }
  function show(showPage=false){
    const s=shown=snapshot()
    const {visits,rows,resume}=s
    if(!visits.length&&!rows.length)return leave()
    const paper=rows.length&&(showPage||!visits.length)
    const primary=visits[0]
    const head=paper?(visits.length?'In the book':'Today’s page'):'Morning rounds'
    const next=button('back','Back to the table','gold')
    const later=button('later',demo?'Finish rehearsal':'Leave the table','mr-link')
    const entry=button('page',icon('journal')+' See the page · '+rows.length,'mr-link')
    const visitsHtml=visits.map(v=>button(v.id,icon(v.icon)+label(v),'mr-stop'+(v===primary?' gold':''))).join('')
    const message=paper?'':rows.length?
      '<p class="mr-recap">'+icon('journal')+esc(rows.map(r=>r.title).join(' · '))+' in the book</p>':
      '<p>'+(visits.length>1?'Where will you start?':primary.id==='case'?'Louise left something for you.':'A glass is waiting for you.')+'</p>'
    const own=nightName()
    const onward=demo?
      button('own',own?'Visit my night cask':'Start my night cask','gold')+
      '<small class="mr-hint">'+(own?'Leave rehearsal for '+esc(own)+'.':'Leave rehearsal to set up a real 5 a.m. tasting.')+'</small>':
      resume?button('resume',esc(resume),'gold'):''
    const controls=paper?
      (visits.length?next:onward)+button('save',icon('journal')+' Save image','mr-link')+
      (!visits.length&&demo?button('again','Replay morning','mr-link'):later):
      message+visitsHtml+'<div class="mr-foot">'+(rows.length?entry:'<small>'+(demo?'Your own cask stays safe.':'Every visit can wait.')+'</small>')+
      button('later',demo?'Leave':'Later','mr-link')+'</div>'
    art?.dispose()
    art=null
    document.body.classList.add('tending-night')
    room.dataset.mode=paper?'page':'table'
    delete room.dataset.zoom
    room.innerHTML='<div class="mr-frame"><header>'+icon('wheat')+'<div><small>'+
      (demo?'Rehearsal':'De Smet · '+esc(s.date.replace(/ \d{4}$/, '')))+'</small><h1 id="morning-heading" tabindex="-1">'+head+
      '</h1></div><button aria-label="Close morning rounds" data-morning="close">×</button></header>'+
      '<div class="mr-stage"><canvas role="img" aria-label="The cellar table. The same choices are below."></canvas>'+
      (paper?'<button data-morning="zoom" aria-label="Enlarge journal page" aria-pressed="false">+</button>':'')+'</div>'+
      '<section>'+controls+'<div role="alert"></div></section></div>'
    if(!room.open)room.showModal()
    const canvas=room.querySelector('canvas')
    if(paper)page(canvas,demo?{...s,date:'23 December · Rehearsal'}:s)
    else{
      art=morningArt(canvas,act)
      art.show({...s.art,available:visits.map(v=>v.id),selected:primary.id})
    }
    room.scrollTop=0
    room.querySelector('h1').focus({preventScroll:true})
  }
  function act(id){
    if(!room.open)return
    if(id==='close'||id==='later'){play('close');leave();return}
    if(id==='page'||id==='back'){play('open');show(id==='page');return}
    if(id==='zoom'){
      const zoomed=room.dataset.zoom!=='yes'
      room.dataset.zoom=zoomed?'yes':'no'
      const toggle=room.querySelector('[data-morning=zoom]')
      toggle.textContent=zoomed?'−':'+'
      toggle.setAttribute('aria-pressed',String(zoomed))
      toggle.setAttribute('aria-label',zoomed?'Return to journal':'Enlarge journal page')
      room.scrollTop=0
      return
    }
    if(id==='save'){
      const canvas=room.querySelector('canvas')
      const a=document.createElement('a')
      a.download='Coolship-'+shown.date.replaceAll(' ','-')+'.png'
      a.href=canvas.toDataURL('image/png')
      a.click()
      return
    }
    if(id==='again'&&demo){demo=morningDemo();play('open');show();return}
    if(id==='own'&&demo){
      const back=exit||refresh
      leave(false)
      myCask(back)
      return
    }
    if(!demo&&!fresh()){
      room.querySelector('[role=alert]').textContent='Your brewery changed in another tab. Reload to see the latest page.'
      return
    }
    const current=snapshot()
    if(id==='resume'&&current.resume&&!demo){
      const back=exit||refresh
      leave(false)
      visit('resume',{back})
      return
    }
    if(!current.visits.some(v=>v.id===id)||!shown.visits.some(v=>v.id===id))return show()
    const token=session
    play(id==='case'?'door':'open')
    unmount()
    visit(id,{demo,back(){
      if(token!==session)return
      if(!demo)refresh()
      show()
    }})
  }
  function wake(){
    if(!room.open||demo||document.hidden)return
    const current=state()
    if(JSON.stringify(current)!==JSON.stringify(shown))show(room.dataset.mode==='page')
  }
  room.addEventListener('click',e=>{
    const button=e.target.closest('[data-morning]')
    if(button)act(button.dataset.morning)
    else if(room.dataset.mode==='page'&&e.target.tagName==='CANVAS')act('zoom')
  })
  room.addEventListener('cancel',e=>{e.preventDefault();if(room.dataset.zoom==='yes')act('zoom');else leave()})
  document.addEventListener('visibilitychange',wake)
  return {open,leave,link,wake,get active(){return room.open}}
}

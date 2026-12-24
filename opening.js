import {glass} from './glass.js'
import {serveable,flavour as describe} from './service.js'
import {match} from './letters.js'
import {breeze} from './breeze.js'
import {shuffle} from './shuffle.js'
import {portrait} from './medallion.js'
import {focus,exhibit,explore,station,resumeAt,frameSubject} from './scene.js'
import {preview,brews} from './sim.js'
import * as arc from './winters.js'
import './opening.css'

const num=id=>String(id).padStart(2,'0')
const progressKey='coolship-three-winters'
const bestKey='coolship-fair-record'
const guest=(id,label,words)=>`<div class="inn-guest">
  ${id<3?`<i class="inn-portrait guest-${id}"></i>`:portrait(id-3)}
  <div><strong>${label}</strong><div class="inn-quote">“${words}”</div></div></div>`
const action=(id,label,kind='gold')=>`<button data-inn="${id}" class="inn-btn ${kind}">${label}</button>`
const get=key=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
const store=(key,data)=>{try{localStorage.setItem(key,JSON.stringify(data));return true}catch{return false}}

export function opening({$,play,icon,esc,game,close,renderWorld,toggleSound,moving,sound,money,date,toast,hasFarm,full,adopt,follow,review}){
  const root=$('#inn'), farm=$('#game')
  let s,ticket,home,dispose,stepAction,muted
  const q=sel=>root.querySelector(sel)
  function save(){
    if(ticket)return
    if(!store(progressKey,s)&&!muted){
      muted=true
      toast('This browser can’t save your progress.')
    }
  }
  function serve(){
    const t=serveable(game())
    if(!t)return
    ticket={...t,stage:'fair',taps:[],tries:0}
    start()
  }
  function start(again=false){
    if(!s){
      home=station()
      close()
      root.hidden=false
      farm.inert=true
      document.body.classList.add('at-inn')
    }
    const state=!again&&get(progressKey)
    s=ticket?game():state?.winters?state:arc.begin()
    render()
  }
  function leave(take=false,walk=false){
    if(!s)return
    dispose?.()
    dispose=stepAction=undefined
    focus()
    document.body.classList.remove('at-inn')
    frameSubject()
    farm.inert=false
    root.hidden=true
    root.replaceChildren()
    const finished=!ticket&&s.winters.stage==='finale'
    const keep=!ticket&&((take&&!full())||!hasFarm())
    if(keep){
      const summary=finished?{medals:s.winters.marks,fair:s.winters.glasses}:null
      delete s.winters
      if(summary)s.firstWinters=summary
      adopt(s)
    }
    if(finished)store(progressKey,null)
    s=ticket=null
    renderWorld(game())
    resumeAt({room:home.room,station:home})
    if(walk)follow()
    if(location.hash==='#opening-night'){
      try{window.history.replaceState(null,'',location.pathname+location.search)}catch{}
    }
  }
  const header=()=>`<div class="inn-top">
    <div class="logo">${icon('wheat')}<span>Coolship<small>${date(s.turn)}</small></span></div>
    <button data-inn="audio" aria-label="${sound()?'Mute':'Enable sound'}" class="tool">${icon(sound()?'music':'silent')}</button>
    <button class="inn-exit" data-inn="exit">${icon('door')}${hasFarm()?'My brewery':'Brewery'}</button>
  </div>`
  function stage(title,body,room=3){
    if(room===7){exhibit(s.releases[0]);focus(7)}
    else if(room===4||room===5)focus(room)
    else explore(true,room,room===3?[.22,1.49,.04,-.074]:undefined)
    q('.inn-content').innerHTML=title+body
    if(room>=4){
      const guest=q('.inn-guest'),box=q('.inn-box')
      const frame=()=>{
        const gapTop=guest.getBoundingClientRect().bottom,gapEnd=box.getBoundingClientRect().top
        if(gapEnd<gapTop)frameSubject(.18,.94)
        else frameSubject(gapTop/innerHeight,gapEnd/innerHeight)
      }
      if(document.body.classList.contains('fallback')){
        const r=s.releases[0]
        const el=document.createElement('div')
        el.className='inn-flat'
        el.innerHTML=room===7?'<div class="inn-bottle"><b>Coolship</b><span>'+esc(r.name)+'</span></div>':
          '<div class="inn-wood" style="--x:'+(room-4)*50+'%;--y:100%">'+(s.barrels[room-1].heart?'♡ ':'')+num(room)+'</div>'
        box.before(el)
      }
      frame()
      const observer=new ResizeObserver(frame)
      for(const el of [box,guest,root])observer.observe(el)
      dispose=()=>{observer.disconnect();frameSubject()}
    }
  }
  function advance(change,cue='open'){
    change(s)
    play(cue)
    render()
  }
  function render(){
    dispose?.()
    stepAction=dispose=undefined
    focus()
    renderWorld(s)
    save()
    const w=ticket??s.winters,step=w.stage
    root.classList.toggle('tasted',step==='reveal'&&!!w.tasted)
    const balance='<span class="inn-purse">'+icon('coins')+money(s.cash)+'</span>'
    root.classList.remove('matched','submitted')
    root.dataset.stage=step
    root.classList.toggle('still',!moving())
    root.innerHTML=header()+'<div class="inn-content"></div>'
    root.scrollTop=0
    if(step==='inn'||step==='fair')return counter(step==='fair')
    if(step==='sold'||step==='cooper'||step==='finale')return receipt()
    if(step==='wager'){
      stage(guest(1,'Jules · The cooper','Follow Old Chapel through Clara’s shuffle. Get it right and I’ll sweep her shop for a week.'),'<div class="inn-shuffle"></div>')
      dispose=shuffle(q('.inn-shuffle'),{moving,play,missed:w.tries>0,onMiss:()=>{w.tries++;save()},onPick:({firstTry})=>advance(g=>arc.wager(g,firstTry),'release')})
      return
    }
    if(step==='fork'){
      stage(guest(5,'Marie · Your granddaughter','It tastes like sucking a penny. But give it two winters, Grandad. Please.'),
        `<div class="inn-box"><span class="inn-kicker">Barrel 04 · 7 / 100</span><h2>Sell for vinegar?</h2>${balance}
        <div class="inn-pair">${action('keep','Trust Marie')}${action('sell','Sell · Fr 300','plain')}</div></div>`,4)
    }else if(step==='roof'&&w.recipe!=null){
      stage(guest(4,'Émile · '+brews[w.recipe].name,'Lift the shutters when the needle hits gold. Catch a good breeze and I’ll help you at the fair.'),
        '<div class="inn-breeze"></div>',2)
      dispose=breeze(q('.inn-breeze'),{moving,play,onCatch:won=>advance(g=>{
        w.breeze=won
        arc.winter(g,w.recipe)
      },'brew')})
    }else if(step==='roof'){
      stage(guest(4,'Émile · Your son',w.kept?'Marie’s chalked a big heart on 04. Let’s get one more barrel filled before the frost lifts.':'Three hundred francs for a barrel we’d have poured away. Let’s put it to work.'),
        `<div class="inn-box"><span class="inn-kicker">Coolship night · Barrel 05</span><h2>Brew for next winter</h2>${balance}
        <div class="inn-pair">${[0,2].map(id=>action('brew'+id,brews[id].name+'<small>'+(id?'Wild':'Fruity')+' · Fr '+brews[id].cost+'</small>','plain')).join('')}</div></div>`,2)
    }else if(step==='orchard'){
      const berries=s.offer.name==='Wild raspberries'
      stage(guest(2,'Léa · The orchard',`Take my ${berries?'raspberries':'cherries'} now, or gamble on a cheaper autumn crop. Make us a beer for the winter fair?`),
        `<div class="inn-box"><span class="inn-kicker">Barrel 01 · First Light</span><h2>Which harvest?</h2>${balance}
        <div class="inn-pair">${action('pick',s.offer.name+'<small>Now · '+money(s.offer.cost)+'</small>','plain')}
        ${action('late','Wait for autumn<small>Plums or pears</small>','plain')}</div></div>`,1)
    }else if(step==='reveal'&&!w.tasted){
      const id=w.kept?4:5
      stage(guest(5,'Marie · Winter 1902',w.kept?'There’s still a heart on the chalk mark. Shall we see if I was right?':'I’ve brought a glass. Let’s see what became of that '+brews[s.barrels[4].recipe].name+'.'),
        `<div class="inn-box"><span class="inn-kicker">Two winters later</span>
        <h2>${w.kept?'Last Leaves':brews[s.barrels[4].recipe].name}</h2>
        ${action('discover',icon('flight')+'Taste barrel '+num(id))}</div>`,id)
    }else if(step==='reveal'){
      const b=s.barrels[w.kept?3:4]
      const score=preview(s,{[b.id]:60}).score
      const news=preview(s,{5:60}).score
      stage(guest(5,'Marie · The cellar',w.kept?
        'Grandad, taste it! That awful bite is gone. It’s all pear and hay. And you nearly sold it for vinegar.':
        score>=80?'That new brew’s a beauty. We can take this to the fair.':'I still wish we’d kept 04. But taste 05 with a little fruit. It might surprise you.'),
        `<div class="inn-box"><span class="inn-kicker">Barrel ${num(b.id)} · ${esc(b.batch.split(' · ')[0])}</span>
        <h2>${w.kept?'From 7 to '+score+' points':score>=80?'A fine vintage':'Worth a gamble'}</h2>
        ${w.kept?'<div class="inn-news">05 · '+brews[w.recipe].name+(news>80?' is a beauty too.':news>60?' has mellowed nicely.':' still needs a good partner.')+'</div>':''}
        ${action('fair','Enter the village fair '+icon('star'))}</div>`,b.id)
    }
  }
  function receipt(){
    const w=s.winters,r=s.releases[0],i=w.marks.length-1,perfect=w.marks[i]
    const title=[
      guest(0,'Mieke · De Zwaan','Eighty bottles, please. And you’d better come play cards on Sunday. I saved you a seat.'),
      guest(1,'Jules · The cooper',perfect?'You got it in one! Clara’s already handed me the broom. I’ll take the whole batch.':'A week of sweeping. Clara’s delighted. I’ll take eighty bottles for the guild.'),
      guest(2,'Léa · The village fair',w.kept?'People are asking for the beer made with the barrel nobody wanted. You should see Marie’s face.':'Mieke’s got a queue right round the inn. Someone came all the way from Brussels for a glass.')
    ][i]
    const won=w.marks.filter(Boolean).length
    const best=get(bestKey)||0
    if(i===2&&won>best)store(bestKey,won)
    const end=i===2
    const canWalk=!document.body.classList.contains('fallback')&&!full()
    const payout=r.price+r.commission.bonus+r.winterPrize
    const badge=perfect?['First glass','First try','Fair champion'][i]:['House favourite','Old Chapel found','Jury’s choice'][i]
    stage(title,`<div class="inn-box receipt">
      <span class="inn-kicker">${icon(perfect?'star':'wheat')}${badge}${perfect?' · +'+money(r.winterPrize):''}</span>
      <h2>${esc(r.name)}</h2>
      <div class="inn-payment">${r.bottles} sold · +${money(payout)} total</div>
      ${end?`<div class="inn-record">${w.marks.map((mark,j)=>'<span class="'+(mark?'won':'')+'">'+icon('star')+['First glass','The wager','The fair'][j]+'</span>').join('')}</div>
        ${canWalk?action('walk',icon('walk')+(hasFarm()?'Keep & explore second brewery':'Find my bottles in 3D')):action('continue',full()?'Back to my brewery':hasFarm()?'Keep as second brewery':'Run my brewery')}
        <div class="inn-links">${action('again','Play again · Best '+Math.max(won,best)+'/3','quiet')}${full()?'':action('exit',hasFarm()?'My brewery':'Run my brewery','quiet')}</div>`:
        i===0?action('fork','Someone wants barrel 04 '+icon('cellar')):action('summer','A call from the orchard '+icon('cherry'))}
    </div>`,7)
  }
  function counter(final){
    const w=ticket??s.winters, size=ticket?.goal.length??(final?5:3), ids=ticket?.ids??(final?arc.choices(s):[1,3])
    const unit=ticket?.unit??20
    const fruit=({'Wild raspberries':'Raspberry','Golden plums':'Plum','Orchard pears':'Pear'})[s.barrels[0].fruit]||'Cherry'
    const flavors={1:final?fruit:'Pear',2:'Dry oak',3:'Oak',4:fruit==='Pear'?'Hay':'Pear',5:s.barrels[4].recipe===2?'Wild Moon':'Meadow'}
    const shade={1:final?'#d45453':'#ffcf67',2:'#ca7956',3:'#da7942',4:'#ffbe4a',5:'#b3d19b'}
    if(ticket){
      for(const [i,id] of ids.entries()){
        const c=s.barrels[id-1]
        flavors[id]=describe(c)
        shade[id]=['#f3ab5d','#c86c49','#b6c987'][i]
      }
      const names=ids.map(id=>flavors[id])
      for(const id of ids)if(names.filter(n=>n===flavors[id]).length>1)flavors[id]+=' '+num(id)
    }
    const limit=w.breeze?4:3
    const lead=final&&ids.filter(id=>w.goal.includes(id)).sort((a,b)=>arc.amounts(w.goal)[b]-arc.amounts(w.goal)[a])[0]
    const flavour=final?(lead===5?flavors[lead]:flavors[lead].toLowerCase()):''
    const prompt=ticket?guest(ticket.offer.patron,ticket.offer.signed+' · '+ticket.offer.title,
      'I’d start with barrel '+num(lead)+'. Can you fill my order in '+size+' pours?'):final?guest(2,'Léa · The village fair',`Let ${flavour} lead. Win over three judges in ${limit} tastes for gold.`):
      guest(0,'Mieke · Innkeeper','I’ll buy your first batch if you can give me lots of pear and just a little oak.')
    stage(prompt,`<div class="inn-table">
      <div class="inn-glass"><canvas aria-label="Tasting glass" role="img"></canvas><i></i></div>
      <div class="inn-feedback" role="status"></div>
      <div class="inn-pours"></div>
      <div class="inn-taps">${ids.map(id=>`<button data-inn="tap-${id}" style="--drink:${shade[id]};--x:${(id-1)%3*50}%;--y:${id>3?100:0}%">
          <span class="inn-wood">${s.barrels[id-1].heart?'<i>♡</i>':''}${num(id)}</span><b>${flavors[id]}</b></button>`).join('')}</div>
      <div class="inn-foot"></div></div>`)
    const vessel=glass(q('canvas'))
    dispose=()=>vessel.dispose()
    const stream=q('.inn-glass i'), feedback=q('.inn-feedback'), foot=q('.inn-foot')
    const taps=w.taps
    function update(poured){
      const len=taps.length,full=len===size
      const same=w.last&&arc.identical(taps,w.last)
      const mix=arc.amounts(taps,unit)
      const p=preview(s,mix)
      const success=!!(full&&(ticket?same&&match(s,mix,p).ok:final?same&&arc.identical(taps,w.goal):arc.accepts(s,taps)))
      const oak=taps.filter(x=>x===3).length
      const fill=.9*len/size
      const share=types=>taps.filter(id=>types.includes(s.barrels[id-1].fruit)).length/(len||1)
      vessel.update({fill,liters:len,fruit:p?.profile[2],oak:final?p?.profile[3]:len?100*oak/len:0,
        red:share(['Wild raspberries','Sour cherries']),plum:share(['Golden plums']),moving:moving()})
      if(poured&&moving()){
        stream.style.setProperty('--drink',shade[poured])
        stream.style.bottom=14+fill*72+'%'
        stream.getAnimations().forEach(a=>a.cancel())
        stream.animate([{clipPath:'inset(0 0 100% 0)'},{clipPath:'inset(0)',offset:.24,opacity:1},
          {clipPath:'inset(0)',offset:.58,opacity:1},{clipPath:'inset(100% 0 0)',opacity:0}],{duration:415})
        const c=q('[data-inn="tap-'+poured+'"] .inn-wood')
        c.animate([{transform:'scale(.9)'},{transform:'scale(1.035)'},{transform:'none'}],{duration:255})
      }
      const tapToPour=ticket?'Tap a barrel to pour':final?'Make a '+fruit.toLowerCase()+' beer':'Tap a barrel to pour'
      const line=!len?tapToPour:full?(success?'“That’s the one!”':oak>1?'“Too woody. Trade an oak for pear.”':'“Just a drop of oak, please.”'):
        len===1?(oak?'“Now, where’s that pear?”':'“Lovely. I can smell the orchard.”'):
        oak===2?'“That oak’s taking over.”':oak===1?'“A little more pear…”':'“Now for a hint of oak.”'
      feedback.innerHTML=final&&w.last&&!success?
        `<div class="inn-votes"><small>Last taste · Tap a pour to remove it</small>${arc.vote(ids,w.last,w.goal).map((v,i)=>`<span class="${v===0?'yes':''}">${ticket?num(ids[i]):['Léa','Jules','Mieke'][i]}<b>${v===0?'✓ Just right':(v>0?'↑ More':'↓ Less')+' '+flavors[ids[i]]}</b></span>`).join('')}</div>`:
        final&&!success?(!len?tapToPour:full?ticket?'Ready for a taste?':'Ready for the judges?':'Tap a barrel to pour'):line
      q('.inn-pours').innerHTML=Array.from({length:size},(_,i)=>taps[i]?
        `<button data-inn="remove-${i}" aria-label="Remove ${flavors[taps[i]]} pour" style="--drink:${shade[taps[i]]}">${num(taps[i])}</button>`:
        `<span>${i+1}</span>`).join('')
      root.classList.toggle('matched',success)
      root.classList.toggle('submitted',!!w.last&&!success)
      q('.inn-taps').hidden=!!success
      q('.inn-taps').querySelectorAll('button').forEach((b,i)=>{
        const id=ids[i]
        b.disabled=full||(mix[id]||0)+unit>s.barrels[id-1].liters
      })
      if(success){
        foot.innerHTML=`<label class="inn-name">Name your beer<input maxlength="30" autocomplete="off" enterkeyhint="done" value="${esc(w.name??ticket?.offer.title??(final?(w.kept?'Second Chances':'The Vinegar Bet'):'Sunday Pear'))}"></label>
          ${action('bottle',(ticket?'Review order · ':'Bottle & sell · ')+p.bottles+' bottles')} `
        q('input').addEventListener('focus',e=>e.target.select(),{once:true})
      }else if(final&&full&&!same){
        foot.innerHTML=action('judge',ticket?'Offer a taste to '+ticket.offer.signed:'Let them taste · '+(w.tries>=limit?'Encore':(w.tries+1)+' of '+limit))
      }else{
        foot.innerHTML=full?action('fix',final?'Remove one '+flavors[ids[arc.vote(ids,taps,w.goal).indexOf(-1)]]:'Remove one '+(oak>1?'oak':'pear'),'plain'):
          len?action('undo','↶  Undo a pour','quiet'):'<span class="inn-note">'+(ticket?'Fill the glass in '+size+' pours':final?'Fill the glass in five pours':'Three pours · First try wins Fr 50')+'</span>'
      }
      q('.inn-glass canvas').setAttribute('aria-label',len+' of '+size+' pours')
      save()
    }
    stepAction=a=>{
      if(a.startsWith('tap-')&&taps.length<size){
        const id=Number(a.slice(4))
        if(!ids.includes(id)||(taps.filter(n=>n===id).length+1)*unit>s.barrels[id-1].liters)return
        taps.push(id)
        play('measure')
        if(!final&&taps.length===size){
          if(!arc.accepts(s,taps))w.tries++
          else play('clink')
        }
        update(id)
      }else if(a==='judge'){
        if(ticket){
          w.last=taps.slice()
          const mix=arc.amounts(taps,unit)
          play(match(s,mix,preview(s,mix)).ok?'discovery':'clink')
        }else play(arc.taste(s)?'discovery':'clink')
        update()
      }else if(a==='fix'||a==='undo'||a.startsWith('remove-')){
        if(a==='fix'){
          if(final){
            const votes=arc.vote(ids,taps,w.goal)
            taps.splice(taps.indexOf(ids[votes.indexOf(-1)]),1)
          }else taps.splice(taps.indexOf(taps.filter(x=>x===3).length>1?3:1),1)
        }else if(a==='undo')taps.pop()
        else taps.splice(Number(a.slice(7)),1)
        play('tap')
        update()
      }else if(a==='bottle'){
        const name=q('input').value
        if(ticket){
          leave()
          review(arc.amounts(taps,unit),name)
          return
        }
        if((final?arc.prize:arc.firstBottle)(s,name)){
          delete w.name
          play('release')
          render()
        }
      }
    }
    update()
  }

  root.addEventListener('input',e=>{if(e.target.tagName==='INPUT'){(ticket??s.winters).name=e.target.value;save()}})
  root.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT')q('[data-inn="bottle"]').click()})
  root.addEventListener('click',e=>{
    const b=e.target.closest('[data-inn]')
    if(!b||b.disabled||!s)return
    const a=b.dataset.inn
    const transitions={
      fork:[arc.cellar,'pour'], keep:[g=>arc.decide(g,true)], sell:[g=>arc.decide(g,false)],
      brew0:[g=>{g.winters.recipe=0}],brew2:[g=>{g.winters.recipe=2}],
      summer:[arc.harvestDay,'advance'],pick:[arc.picking,'advance'],late:[g=>arc.picking(g,true),'advance'],
      discover:[g=>{g.winters.tasted=true},'discovery'],fair:[arc.fair]
    }
    if(a==='audio'){
      toggleSound()
      b.innerHTML=icon(sound()?'music':'silent')
      b.setAttribute('aria-label',sound()?'Mute':'Enable sound')
    }else if(a==='exit')leave()
    else if(a==='walk')leave(true,true)
    else if(a==='again'){
      // The first career survives an immediate replay. Existing players
      // always retain the save they had before starting Three Winters.
      if(!hasFarm())leave(true)
      start(true)
    }
    else if(a==='continue')leave(true)
    else if(transitions[a])advance(...transitions[a])
    else stepAction?.(a)
  })
  return {start,leave,serve,get active(){return !!s}}
}

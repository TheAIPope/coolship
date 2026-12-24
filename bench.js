import * as sim from './sim.js'
import {current,match,fulfill} from './letters.js'
import {who,premium} from './house.js'
import {glass} from './glass.js'
import {compareMix} from './bottle-trial.js'

export function blending({game, moving, $, show, esc, line, act, foot, icon, money, sign, date, fmtId, ageLabel, profile, commit, celebrate, racks, toast, warning, hasBottles=()=>false, trialFresh=()=>true}) {
  let amounts={}, draftName='', tastingGlass, pinned, inspiration=null
  const dispose=()=>{tastingGlass?.dispose();tastingGlass=null}
  const controls=()=>document.querySelectorAll('.range input')
  const order=()=>{
    const letter=current(game())
    return !letter.done && letter
  }
  const short=name=>name.split(' ')[0]
  const left=(b,n)=>b.liters===n?'<span class="warning">Empties '+fmtId(b.id)+'</span>':(b.liters-n)+' L left'
  function comparison(mix){
    const label=esc(inspiration.label)
    if(!mix)return line('Matching “'+label+'”','Choose beer from unreserved barrels.')
    const fruit=game().barrels.filter(b=>mix.amounts[b.id]&&b.fruit)
      .map(b=>mix.amounts[b.id]+' L · '+esc(b.fruit.toLowerCase())).join(' + ')
    return line(mix.fit+'% flavour match · “'+label+'”',(fruit?fruit+'. ':'')+mix.difference+
      (mix.missingFruit?' Missing '+esc(mix.missingFruit.toLowerCase())+'.':''))
  }
  // A sale can empty the last fruit barrel. Record the match while we can
  // still taste its contents, then attach it only to the new batch.
  function attribution(s){
    if(!inspiration)return null
    if(!trialFresh())throw new Error('The cellar changed in another tab. Reload before bottling.')
    const mix=compareMix(s,inspiration,amounts)
    if(!mix)throw new Error('Check the available barrels before bottling.')
    return {label:inspiration.label,fit:mix.fit,notes:inspiration.notes}
  }
  // A jointly signed recipe keeps its credit at any scale. A different
  // recipe can still carry an inspiration, including its original authors.
  function signatures(){
    const pours=inspiration?.measures
    if(!pours||!inspiration?.pair)return []
    const total=m=>Object.values(m).reduce((n,v)=>n+v,0)
    const liters=total(amounts),sample=total(pours)
    return liters>0&&Object.keys(pours).every(id=>amounts[id]*sample===pours[id]*liters)?inspiration.pair:[]
  }
  function credit(release,source){
    if(!source)return
    release.inspiration=source
    const pair=signatures()
    if(pair.length){
      const letters=release.letters?.flatMap(l=>[l.author,l.recipient])||[]
      release.signature=[...new Set([...pair,...letters])].join(' & ')
    }
  }
  function bench(id=0,resume=false){
    const s=game(), stock=s.barrels.filter(b=>b.liters)
    if(!resume){
      const initial=id||(stock.find(b=>!b.promise)??stock[0])?.id
      amounts=Object.fromEntries(stock.map(b=>[b.id,b.id===initial?Math.min(60,b.liters):0]))
      draftName=''
      pinned=null
      inspiration=null
    }
    if(!stock.length)return show('Blending bench','<p>There’s nothing to draw yet. Fill a barrel on a coolship night.</p>'+foot(act('brew','Visit coolship','gold')),{art:'blend'})
    const o=order()
    show('Blending bench',`
      <div class="bench">
        <div class="draws">
        ${hasBottles()?act('match-bottle',inspiration?'Change shelf bottle':'Match a shelf bottle','plain'):act('fair-blend','Six pours · Practice','plain')}
        ${inspiration?'<div id="shelf-fit" aria-live="polite"></div>':''}
        <div class="pour-caption">${esc(who(s).name)} · No stock is drawn until bottling.</div>
        ${stock.map(b=>`<div class="draw">
          <div class="split"><b>${fmtId(b.id)} · ${esc(b.name||b.batch.split(' · ')[0])}${b.fruit?' · '+b.fruit:''}</b><small>${b.promise?'Reserved':ageLabel(b)}<span id="left${b.id}"></span></small></div>
          <div class="range">
            <button class="square" data-a="minus:${b.id}" aria-label="Remove 10 L from barrel ${b.id}">−</button>
            <input type="range" min="0" max="${b.liters}" step="10" value="${amounts[b.id]}" data-id="${b.id}" aria-label="Barrel ${b.id} liters">
            <button class="square" data-a="plus:${b.id}" aria-label="Add 10 L from barrel ${b.id}">+</button>
            <output id="output${b.id}"></output>
          </div></div>`).join('')}
          <div class="links">${act('clear','Clear')}${act('equal','Equal pours')}${act('pin','Pin trial')}</div>
          <div id="held"></div><div id="rescue"></div>
        </div>
        <div class="sample-side">
          <div class="glass-wrap">
            <canvas id="goblet" aria-hidden="true"></canvas>
            <div id="blend-result"></div>
          </div>
          ${o&&inspiration?`<details class="details"><summary>${short(o.person)}’s request · +${money(o.bonus)}</summary>
          <div id="checklist"></div><p>${esc(o.tip)}</p></details>`:o?`<div class="patron-order"><div class="split"><h3>${short(o.person)}’s request</h3><b>+${money(o.bonus)}</b></div>
          <div id="checklist"></div>
          <details><summary>Cellar hint</summary><p>${esc(o.tip)}</p></details></div>`:''}
          <details class="details"><summary>Tasting notes</summary><div id="palate"></div></details>
        </div>
      </div>
      <div class="split summary"><span id="price" aria-live="polite"></span>${act('bottle','Review release','gold')}</div>`,{wide:true,art:'blend'})
    tastingGlass=glass($('#goblet'))
    evaluate()
  }
  function evaluate(){
    const s=game(), o=order()
    let liters=0,red=0,plum=0
    controls().forEach(input=>{
      const id=Number(input.dataset.id)
      const amount=amounts[id]
      liters+=amount
      const b=s.barrels[id-1],fruit=b.fruit
      $('#left'+id).innerHTML=amount&&!b.promise?' · '+left(b,amount):''
      if(fruit==='Sour cherries'||fruit==='Wild raspberries')red+=amount
      if(fruit==='Golden plums')plum+=amount
      input.value=amount
      input.previousElementSibling.disabled=amount===0
      input.nextElementSibling.disabled=amount===Number(input.max)
      $('#output'+id).textContent=amount+' L'
      input.style.setProperty('--fill',100*amount/input.max+'%')
    })
    const mix=inspiration&&compareMix(s,inspiration,amounts)
    if(inspiration)$('#shelf-fit').innerHTML=comparison(mix)
    const r=mix?.preview??sim.preview(s,amounts)
    tastingGlass?.update({liters,fruit:r?.profile[2]||0,oak:r?.profile[3]||0,red:red/(liters||1),plum:plum/(liters||1),moving:moving()})
    $('#blend-result').innerHTML=r?`
      <h2>${r.style}</h2><b class="score">${inspiration?'<small>Quality </small>':''}${r.score}<small>/100</small></b>
      ${pinned?`<span class="difference">${sign(r.score-pinned.score)} vs pin</span>`:''}
      <p>${r.hint}</p>`:'<p>Slide a measure to start pouring.</p>'
    $('#palate').innerHTML=r?`<p>${r.notes}</p>${profile(r.profile,pinned?.profile)}`:'No beer selected.'
    $('#held').innerHTML=pinned?`<button class="restore-trial" data-a="swap">${line('Pinned · '+pinned.score+'/100',Object.entries(pinned.amounts).filter(([,v])=>v).map(([k,v])=>fmtId(k)+' '+v+' L').join(' / '))}<b>Swap</b></button>`:''
    let ready=false
    if(o){
      const m=match(s,amounts,r)
      ready=m.ok
      $('#checklist').innerHTML=m.goals.map(g=>`<div class="goal ${g.met?'met':''}"><i>${g.met?'✓':'○'}</i><span>${g.label}</span><b>${g.detail}</b></div>`).join('')
    }
    $('#price').innerHTML=r?`<b>${mix?mix.fit+'% match':r.score+'/100'} · ${r.bottles} bottles</b><small>${money(r.price)}${ready?' + '+money(o.bonus)+' for '+short(o.person):' · '+sign(r.rep)+' reputation'}</small>`:'No beer selected'
    const trial=warning(s,amounts)
    if(trial)$('#price').insertAdjacentHTML('beforeend',trial)
    const next=round(s),alt=r&&(!r.price||r.rep<0||trial)?sim.preview(s,next):null
    const amountsInRound=Object.values(next).filter(Boolean)
    const volume=amountsInRound.reduce((v,t)=>v+t,0)
    const suggestion=new Set(amountsInRound).size===1?'Try equal pours':'Try a house mix'
    $('#rescue').innerHTML=alt&&(alt.score>r.score||trial)?
      `<button data-a="retry" class="restore-trial">${line(suggestion+' · '+alt.score+'/100',volume+' L · '+money(alt.price)+' · Pin this trial and compare')}</button>`:''
    $('[data-a=bottle]').disabled=!r||!!trial
    $('[data-a=pin]').disabled=!r
    $('[data-a=pin]').textContent=pinned?'Replace pin':'Pin trial'
  }
  function round(s,even=false){
    const stock=s.barrels.filter(b=>b.liters)
    const n=even?Math.min(60,...stock.filter(b=>!b.promise).map(b=>b.liters)):60
    return Object.fromEntries(stock.map(b=>[b.id,b.promise?0:Math.min(n,b.liters)]))
  }
  function partners(id){
    const s=game(),b=s.barrels[id-1]
    const pair=sim.perspective(s,b,2).amounts
    if(!pair)return bench(id)
    amounts=Object.fromEntries(s.barrels.filter(b=>b.liters).map(b=>[b.id,pair[b.id]||0]))
    pinned=null
    inspiration=null
    draftName=''
    bench(0,true)
    $('.pour-caption').textContent='Marie’s trial · No stock is drawn until bottling.'
  }
  function snapshot(){
    const r=sim.preview(game(),amounts)
    return r?{...r,amounts:{...amounts}}:null
  }
  function bottle(){
    const s=game(), mix=inspiration&&compareMix(s,inspiration,amounts)
    if(inspiration&&!mix)throw new Error('Check the available barrels before bottling.')
    const r=mix?.preview??sim.preview(s,amounts), o=order(), fits=o&&match(s,amounts,r).ok
    const hold=sim.offerToKeep(s,r)
    const bonus=premium(s,r.score,Object.values(amounts).filter(Boolean).length>1)
    show('Bottle & release',`
      <div class="ticket">${icon('blend')}${line(r.style+' · '+r.score+'/100',r.notes)}</div>
      ${mix?'<article class="family-memory">'+comparison(mix)+'</article>':''}
      <small>By ${esc(signatures().join(' & ')||who(s).name)}${bonus?' · Includes '+bonus+'% craft bonus':''}</small>
      ${s.barrels.flatMap(b=>amounts[b.id]?b.dedications||[]:[]).map(l=>'<p>Signed label · '+esc(l.author)+' &amp; '+esc(l.recipient)+'</p>').join('')}
      <label>Release name<input id="name" maxlength="42" placeholder="${r.style}" value="${esc(draftName)}"></label>
      ${Object.entries(amounts).filter(([,n])=>n).map(([id,n])=>`<div class="split deduction"><span>${fmtId(id)} · ${esc(s.barrels[id-1].name||s.barrels[id-1].batch)}</span><b>${n} L<small>${left(s.barrels[id-1],n)}</small></b></div>`).join('')}
      <div class="split"><h3>${r.bottles} bottles</h3>${act('adjust','Adjust blend','plain')}</div>
      ${fits?`<button class="sale-option gold" data-a="deliver">${icon('mail')}${line('Send to '+short(o.person)+' · '+money(r.price+o.bonus),'Includes '+money(o.bonus)+' extra · '+sign(Math.min(100-s.rep,r.rep+o.rep))+' reputation')}</button>`:''}
      <button class="sale-option ${fits?'':'gold'}" data-a="release">${icon('market')}${line('Sell now · '+money(r.price),r.price?'The merchant takes the stock · '+sign(r.rep)+' reputation':'No buyers. Give these bottles away.')}</button>
      <button class="sale-option" data-a="keep" ${hold.reason?'disabled':''}>${icon('time')}${line('Lay down · '+money(hold.cost),hold.reason||'Keep for a house release in '+date(hold.due)+'. Higher potential, with a risk of fading.')}</button>
      <small>House releases use one rack for a year. Glass and corks are paid for now.</small>`,{art:'journal'})
  }
  function send(deliver){
    const s=game(), source=attribution(s), o=order()
    if(deliver&&(!o||!match(s,amounts,sim.preview(s,amounts)).ok))throw new Error('Check the request before selling.')
    const msg=sim.release(s,amounts,$('#name').value)
    credit(s.releases[0],source)
    if(deliver)fulfill(s,o)
    commit()
    celebrate(s.releases[0],msg)
  }
  function keep(){
    const s=game(), source=attribution(s)
    const msg=sim.layDown(s,amounts,$('#name').value)
    credit(s.lots.at(-1),source)
    commit();racks();toast(msg)
  }
  function recall(index){
    const s=game(), r=s.releases[index]
    const stock=s.barrels.filter(b=>b.liters)
    if(!stock.length)return bench()
    amounts=Object.fromEntries(stock.map(b=>[b.id,Math.min(b.liters,r.amounts[b.id]||0)]))
    pinned=null
    inspiration=null
    draftName=r.name
    bench(0,true)
    const shortPour=r.sources.some(b=>b.liters!==amounts[b.id])
    $('.pour-caption').textContent=shortPour?'Some casks ran short. Check the measures.':'Same measures, today’s barrels. Taste the difference.'
  }
  const actions={
    blend:bench,bottle,recall,partners,adjust:()=>{draftName=$('#name').value;bench(0,true)},
    plus:id=>{amounts[id]+=10;evaluate()},minus:id=>{amounts[id]-=10;evaluate()},
    clear:()=>{for(const k in amounts)amounts[k]=0;evaluate()},
    equal:()=>{amounts=round(game(),true);evaluate()},
    retry:()=>{pinned=snapshot();amounts=round(game());evaluate()},
    pin:()=>{pinned=snapshot();evaluate()},
    swap:()=>{const next=snapshot();amounts={...pinned.amounts};pinned=next;evaluate()},
    release:()=>send(false),deliver:()=>send(true),keep
  }
  function review(mix,name,target=null){
    inspiration=target
    amounts=Object.fromEntries(game().barrels.filter(b=>b.liters).map(b=>[b.id,mix[b.id]||0]))
    draftName=name
    pinned=null
    bottle()
  }
  return {actions,dispose,review,pour:(id,value)=>{amounts[id]=value;evaluate()}}
}

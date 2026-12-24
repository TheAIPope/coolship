import './tribute.css'
import {glass} from './glass.js'
import {portrait} from './medallion.js'
import {bench,measures,rank,releaseOffer,sign,restoration,caskNote,onMark} from './tribute-rules.js'
import {firstPours,markerPosition} from './first-pours.js'

const number=id=>String(id).padStart(2,'0')
const francs=value=>'Fr '+value.toLocaleString('en-US')
const axes=[
  ['Pear','Faint','Ripe','Lush'],
  ['Hay','Faint','Wild','Earthy'],
  ['Oak','Faint','Toast','Heavy'],
  ['Finish','Sweet','Soft','Sharp']
]
const hints=[
  ['I miss that first bite of pear.','That’s a whole orchard. A little less pear.'],
  ['Where’s the hay from the loft?','I smell the stable more than the hay.'],
  ['I miss that little curl of toast.','The wood’s hiding the fruit.'],
  ['A shade too sweet on the tongue.','It needs her softness at the end.']
]
const shifts=[
  ['The pear will come through.','That should tame the fruit.'],
  ['A little more wild hay.','Less stable, more hay.'],
  ['It needs that toasted edge.','A little less wood.'],
  ['It’ll finish drier.','It’ll land a little softer.']
]

function explain(current,next){
  if(current.beer.style!=='Gueuze'&&next.beer.style==='Gueuze')return 'We’ll have all three ages.'
  const gain=current.offset.map((value,i)=>Math.abs(value)-Math.abs(next.offset[i]))
  const i=gain.indexOf(Math.max(...gain))
  if(gain[i]<=0)return 'Then we’ll see what’s missing.'
  return shifts[i][Number(current.offset[i]>0)]
}

function response(taps,t,canFindGueuze,game,pair){
  if(!t&&game.originHero===2&&pair)return 'You always spot a good pair, Marie. Try '+pair.map(number).join(' and ')+'. Can you get the white marks into the gold?'
  if(!t&&game.originHero!=null)return 'Try a free glass first. Aim for the gold on each line. We can change any pour.'
  if(!t)return 'Pear, wild hay, a little toast. Bring the marks into the gold to find her taste.'
  if(taps.length===1){
    const b=game.barrels[taps[0]-1]
    if(game.originHero===2&&pair?.includes(b.id))return 'Try a pour of '+number(pair.find(id=>id!==b.id))+' with it. Watch what happens to the flavour.'
    if(b.brewer==='Marie'&&game.originHero!==2)return 'My very first barrel. Can we work it into her blend?'
    if(b.fills){
      const from=['pear','hay','wild notes'][b.recipe]
      return 'We brewed 0'+b.id+' for '+from+'. After '+b.age/4+(b.age===4?' year':' years')+' in oak I get '+caskNote(b).toLowerCase()+' first.'
    }
  }
  if(t.secret)return 'A yearling, a two-year and old oak. That’s her gueuze!'
  if(t.restored){
    if(taps.every(id=>!game.barrels[id-1].fills))return 'That’s her taste. Could we keep it with one pour of our own brew? We can always go back.'
    if(canFindGueuze&&t.beer.style!=='Gueuze')return 'That’s her taste. For gueuze, use all three ages. One year, two, and three or older.'
    if(canFindGueuze)return 'It’s nearly her gueuze. Can we get just a little closer?'
    return 'It’s her. I can almost hear her singing in the loft.'
  }
  if(taps.length===measures&&!t.ready)return 'All from one barrel! Give it a partner to make a blend.'
  if(taps.length===1&&taps[0]===4&&game.barrels[3].heart)return 'You kept her barrel! I never thought it could smell so much like pear.'
  const index=t.offset.map(Math.abs).indexOf(Math.max(...t.offset.map(Math.abs)))
  if(onMark(t.offset[index])&&taps.length<measures)return 'There, all the flavours together. Can we keep them as we fill the glass?'
  return hints[index][Number(t.offset[index]>0)]
}

export function tribute(host,{game,play,moving,onFinish,icon,draft={},onChange=()=>{}}){
  const fair=bench(game)
  const {trial,ids,swap,canFindGueuze,pair}=fair
  let lesson=firstPours(game,draft,fair)
  const guide=game.originHero===2?0:2
  const root=document.createElement('div')
  root.className='tribute'
  const board=axes.map(([title])=>`<div class="tr-note"><span>${title}</span><i><b></b></i><em>—</em></div>`).join('')
  const barrels=game.barrels.map(b=>{
    const ready=ids.includes(b.id)
    return `<button data-tribute="pour-${b.id}" ${ready?'':'disabled'} style="--x:${(b.id-1)%3*50}%;--y:${b.id>3?100:0}%">
      <span class="tr-oak">${number(b.id)}${b.heart?'<i>♡</i>':''}</span>
      <span ${ready&&caskNote(b)==='Pear & hay'?'class="tr-duo"':''}>${ready?caskNote(b):'Sold'}<small>${ready?b.age/4+' yr':'Empty'}</small></span>
      <span class="tr-pour-label" hidden>Pour from ${number(b.id)}<small>${b.age/4===1?'1 year':b.age/4+' years'} in oak</small></span>
      <span class="tr-direction" hidden></span>
    </button>`
  }).join('')
  root.innerHTML=`
    <div class="tr-wrap">
      <div class="tr-voice">${portrait(guide)}
        <div><strong>${guide===0?'Henri':'Marie'} · <em>The last bottle</em><button data-tribute="hint" hidden>Ask for a hint</button></strong><span role="status"></span></div>
      </div>
      <div class="tr-taste">
        <div class="tr-tumbler"><canvas aria-label="Trial glass" role="img"></canvas><i></i></div>
        <div class="tr-notes"><div class="tr-tally"></div>${board}</div>
      </div>
      <div class="tr-tray">
        <div class="tr-pours"></div>
        <div class="tr-cue"></div>
        <div class="tr-casks">${barrels}</div>
        <button data-tribute="all" hidden>All barrels</button>
        <div class="tr-actions">
          <button data-tribute="best" disabled></button>
          <button data-tribute="bottle" class="gold" disabled>To the fair</button>
        </div>
      </div>
      <div class="tr-checkout" hidden></div>
    </div>`
  host.append(root)
  const q=sel=>root.querySelector(sel)
  const item=id=>q('[data-tribute="'+id+'"]')
  const vessel=glass(q('canvas'))
  const stream=q('.tr-tumbler i')
  const bars=Array.from(root.querySelectorAll('.tr-note'))
  const tray=q('.tr-tray'),paper=q('.tr-checkout')
  const valid=values=>Array.isArray(values)&&values.length<=measures&&values.every(id=>ids.includes(id))
  let taps=valid(draft.taps)?draft.taps.slice():[]
  let best,last,replace=-1,large=!!draft.large,done=false,suggestion
  if(valid(draft.best)){
    const t=trial(draft.best)
    if(t?.ready)best={taps:draft.best.slice(),trial:t}
  }

  // Save only the player's choices. Re-taste against the current barrels on
  // resume, so a partly filled glass is never mistaken for a paid release.
  function remember(){
    draft.taps=taps.slice()
    if(game.originHero!=null)draft.guided=!!lesson
    draft.best=best?.taps
    draft.large=large
    draft.review=!paper.hidden
    onChange()
  }

  // Keep the same glass and marks. The first experiment at 04 earns a
  // choice of two pours at a time, with a new flavour to notice each time.
  function teach(){
    if(!lesson&&!root.dataset.lesson)return
    const pouring=!!lesson
    const choice=lesson?.choice
    // Keep reading order and touch order identical. Restore the full
    // rack in numerical order if a player switches to free blending.
    const rack=q('.tr-casks')
    if(choice||root.dataset.lesson==='pair'){
      const order=choice?.options||game.barrels
      const active=document.activeElement
      rack.prepend(...order.map(({id})=>item('pour-'+id)))
      if(rack.contains(active)&&order.some(({id})=>item('pour-'+id)===active))active.focus({preventScroll:true})
    }
    if(pouring)root.dataset.lesson=choice?'pair':taps.length?'second':'first'
    else delete root.dataset.lesson
    const next=taps.length?lesson?.id:lesson?.start
    for(const b of game.barrels){
      const button=item('pour-'+b.id)
      const option=choice?.options.find(o=>o.id===b.id)
      button.hidden=choice?!option:pouring&&b.id!==next
      button.children[1].hidden=pouring
      button.children[2].hidden=!pouring||!!choice
      button.children[3].hidden=!option
      if(option)button.children[3].textContent=option.label
    }
    item('all').hidden=!pouring
    q('.tr-actions').hidden=pouring
    q('.tr-notes').hidden=pouring&&!taps.length
    bars.forEach((bar,i)=>{
      bar.hidden=choice?!choice.visible.includes(i):pouring&&lesson.axis!==i
      bar.classList.toggle('tr-watch',choice?.axis===i)
    })
    if(!pouring)return
    q('.tr-voice em').textContent='Winter fair'
    q('.tr-voice [role=status]').textContent=choice?choice.clue:taps.length?lesson.clue:
      lesson.memory||'Start with 05. You brewed it two winters ago. We can try as many glasses as we like for free.'
    q('.tr-tally').textContent='Lucie’s taste'
    q('.tr-cue').textContent=choice?'Pick a pour · Tap a number to rewind':
      taps.length?'Second pour · A different barrel':'Five free pours fill a glass'
  }

  function update(poured=false){
    const t=trial(taps)
    const full=taps.length===measures
    suggestion=full?swap(taps):null
    replace=full?(suggestion?taps.indexOf(suggestion.out):0):-1
    if(t?.ready&&(!best||rank(t)>rank(best.trial))){
      best={taps:taps.slice(),trial:t}
    }
    if(poured){
      play('measure')
      if(t.secret&&!last?.secret)play('discovery')
      else if(t.restored&&!last?.restored)play('clink')
    }
    const [,,fruit,oak]=t?.beer.profile||[0,0,0,0]
    const fill=.9*taps.length/measures
    vessel.update({fill,liters:taps.length,fruit,oak,moving})
    if(moving&&poured){
      stream.style.bottom=14+fill*72+'%'
      stream.getAnimations().forEach(a=>a.cancel())
      stream.animate([{clipPath:'inset(0 0 100% 0)'},{clipPath:'inset(0)',offset:.32},{clipPath:'inset(100% 0 0)'}],{duration:340})
      item('pour-'+poured).querySelector('.tr-oak').animate([{transform:'scale(.9)'},{transform:'none'}],{duration:220})
    }
    item('hint').hidden=!suggestion||t.secret
    q('.tr-voice em').textContent='The last bottle'
    q('.tr-voice em').hidden=!item('hint').hidden
    q('.tr-voice [role=status]').textContent=response(taps,t,canFindGueuze,game,pair)
    q('.tr-tally').innerHTML=!t?'Lucie’s taste':!t.ready?'Trial · '+t.match+'%':t.secret?icon('star')+' Lucie’s gueuze':
      t.restored?'♡ '+t.match+'% match':t.match+'% match'
    q('.tr-tally').classList.toggle('tr-won',!!t?.restored)
    bars.forEach((row,i)=>{
      const n=t?.offset[i]
      const close=onMark(n)
      row.classList.toggle('tr-lit',close)
      const mark=row.querySelector('b')
      mark.hidden=!t
      if(t){
        const left=markerPosition(n)
        if(moving&&last)mark.style.transition='left .34s ease-out'
        mark.style.left=left+'%'
      }
      row.querySelector('em').textContent=t?axes[i][close?2:n>0?3:1]:'—'
    })
    q('.tr-pours').innerHTML=Array.from({length:measures},(_,i)=>{
      const id=taps[i]
      if(!id)return '<i></i>'
      const hue=game.barrels[id-1].profile[3]
      const label=lesson?.memory&&!full?'Rewind to before pour '+(i+1)+' from ':'Remove pour from '
      return `<button data-tribute="remove-${i}" aria-label="${label}${number(id)}" style="--hue:${Math.round(51-hue*.41)}" class="${replace===i?'tr-select':''}">${number(id)}</button>`
    }).join('')
    q('canvas').setAttribute('aria-label',taps.length+' of '+measures+' pours')
    q('.tr-cue').textContent=!t?'Tap 5 pours from two or more barrels':
      full?'Tap a barrel to replace '+number(taps[replace])+' · Tap a pour to undo':
      'Tap a barrel · '+(measures-taps.length)+(taps.length===4?' pour':' pours')+' left'
    const reserve=item('best')
    reserve.disabled=!best||best.taps.join()===taps.join()
    reserve.textContent=reserve.disabled&&!t?.restored?'Aim for '+restoration+'%':
      (!reserve.disabled?'Recall ':best.trial.secret?'★ ':'Best · ')+best.trial.match+'%'
    item('bottle').disabled=!t?.ready
    item('bottle').textContent=t?.restored?'Bring it back':t?.ready?'Make it ours':'To the fair'
    if(lesson&&poured&&taps.length>1){
      if(!lesson.memory)q('.tr-voice [role=status]').textContent=lesson.result+' The last three pours are yours. You can use a barrel again.'
      lesson=firstPours(game,{guided:true,taps},fair)
    }
    teach()
    last=t
  }

  function checkout(){
    tray.hidden=true
    item('hint').hidden=true
    q('.tr-voice em').hidden=false
    q('.tr-voice [role=status]').textContent=last.restored?'Can we call it Lucie’s Vigil? I’ll write the labels.':'It tastes like our two winters together. What shall we call it?'
    paper.hidden=false
    const suggested=last.restored?'Lucie’s Vigil':['Henri & Marie','Émile & Marie','Marie & Henri'][game.originHero??0]
    paper.innerHTML=`
      <div class="tr-label">
        <label>Your label<input aria-label="Your label" name="tribute" maxlength="32" autocomplete="off"></label>
        <button data-tribute="seal" aria-pressed="${!!draft.sealed}" aria-label="Stamp Lucie’s heart in wax">
          <i aria-hidden="true">♡</i><span>${draft.sealed?'Sealed':'Stamp'}</span>
        </button>
      </div>
      <div class="tr-runs">${[false,true].map(big=>{
        const offer=releaseOffer(game,taps,big)
        return `<button data-tribute="${big?'large':'small'}">${big?'Whole village':'Family table'}
          <small>${offer.bottles} bottles · ${francs(offer.price)}</small></button>`
      }).join('')}</div>
      <div class="tr-used"></div>
      <div class="tr-actions"><button data-tribute="edit">Back to glass</button>
        <button data-tribute="release" class="gold">Bottle & sell</button></div>`
    const input=q('input')
    input.value=typeof draft.label==='string'?draft.label.slice(0,32):suggested
    input.addEventListener('focus',e=>e.target.select(),{once:true})
    input.addEventListener('input',()=>{
      draft.label=input.value
      remember()
    })
    choose(large)
  }
  function choose(big){
    large=big
    const {mix,price}=releaseOffer(game,taps,big)
    const id=mix[4]?4:Object.keys(mix).sort((a,b)=>mix[b]-mix[a])[0]
    const left=game.barrels[id-1].liters-mix[id]
    q('.tr-used').textContent=(big?'200 L':'50 L')+' for the fair · '+left+' L left in '+(id===4?'♡ ':'')+number(id)
    item('small').setAttribute('aria-pressed',!big)
    item('large').setAttribute('aria-pressed',big)
    item('release').textContent=price?'Bottle & sell':'Give away'
  }
  function click(e){
    const button=e.target.closest('button[data-tribute]')
    if(done||!button||button.disabled||button.hidden)return
    const [action,id]=button.dataset.tribute.split('-')
    if(action==='all'){
      lesson=null
      update()
      play('tap')
    }else if(action==='pour'){
      if(replace<0)taps.push(Number(id))
      else{
        const index=taps[replace]===Number(id)?taps.findIndex(x=>x!==Number(id)):replace
        if(index>=0)taps[index]=Number(id)
      }
      update(Number(id))
    }else if(action==='hint'&&suggestion){
      const {out,into}=suggestion
      const next=taps.slice()
      next[replace]=into
      q('.tr-voice [role=status]').textContent='Try '+number(into)+' in place of '+number(out)+'. '+explain(last,trial(next))
      play('tap')
    }else if(action==='remove'){
      // Revisit a decision in the same sequence. Removing the first pour
      // alone would accidentally push a beginner into free blending.
      if(lesson?.memory)taps.splice(Number(id))
      else taps.splice(Number(id),1)
      if(lesson)lesson=firstPours(game,{guided:true,taps},fair)
      play('tap')
      update()
    }else if(action==='best'){
      taps=best.taps.slice()
      play('open')
      update()
    }else if(action==='bottle'){
      play('open')
      checkout()
    }else if(action==='small'||action==='large'){
      play('tap')
      choose(action==='large')
    }else if(action==='seal'){
      draft.sealed=!draft.sealed
      button.setAttribute('aria-pressed',draft.sealed)
      button.querySelector('span').textContent=draft.sealed?'Sealed':'Stamp'
      if(moving&&draft.sealed)button.querySelector('i').animate([
        {transform:'scale(.78) rotate(-15deg)'},{transform:'scale(1.08) rotate(3deg)'},{transform:'none'}
      ],{duration:320,easing:'ease-out'})
      play(draft.sealed?'shutter':'tap')
    }else if(action==='edit'){
      paper.hidden=true
      tray.hidden=false
      update()
      play('close')
    }else if(action==='release'){
      const outcome=sign(game,taps,q('input').value.trim()||last.beer.style,large)
      if(draft.sealed){
        game.releases[0].familySeal=true
        game.log.unshift('Winter 1902 · We pressed Lucie’s chalk heart into red wax on the first bottle of “'+game.releases[0].name+'”.')
      }
      done=true
      onFinish(outcome)
      return
    }
    remember()
  }
  update()
  if(draft.review&&last?.ready)checkout()
  root.addEventListener('click',click)
  return ()=>{
    done=true
    vessel.dispose()
    root.removeEventListener('click',click)
    root.remove()
  }
}

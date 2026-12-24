import {calling,order,deliver,asks,descriptions,favourite} from './regular.js'
import {glass} from './glass.js'
import {flavour} from './service.js'
import {activePass,pendingPass,passContext} from './pass-legacy.js'

const ID=n=>String(n).padStart(2,'0')
const title='Adèle’s glass'
const portrait='<div class="adele-photo" role="img" aria-label="Adèle with her folding camera"></div>'
export function guest({game,$,show,esc,act,foot,row,money,date,play,moving,commit,icon,ageLabel,trialFresh=()=>true}){
  let draft,vessel
  function dispose(){vessel?.dispose();vessel=null}
  function lessonNote(s){
    if(!s.house?.passLessons?.length)return ''
    const active=activePass(s),taught=passContext(s).taught
    const l=active||pendingPass(s)||(taught?.heir===-1&&taught.to===s.family.heir&&taught)
    if(!l)return ''
    const how=active?'Next sale':l.heir===-1&&l.generation===s.family.generation?'After '+esc(l.to)+' takes the keys':'Switch to '+esc(l.to)
    return '<p class="adele-sub"><b>'+esc(l.name)+'</b> · '+how+' · +'+money(l.bonus)+' once.'+
      (l.kept?' Adèle will try a wider range of flavours.':'')+'</p>'
  }
  function visit(){
    const s=game(),r=s.regular,label=favourite(s), count=r?.visits||0
    const here=calling(s)
    const phrase=!here?'I’ll come back in '+date(r.due)+'. Keep a little of that one for me.':
      !count?(label.first?'They tell me your pear beer finishes dry. Will you make a glass for me? I’ve a camera to lend you.':
      'I caught the first tram from Brussels for “'+label.name+'”. Can you still make it taste like that?'):
      count===1?'My sister stole the last bottle of “'+r.last+'”. I’ve brought her this time. What would go with her pear tart?':
      !r.brussels?'The café by the station saw my photographs. They’ll take twice my usual order if you have the beer.':
      'They asked for “'+r.last+'” again. The café is saving the good glasses for you.'
    show(here?(count?'A familiar face':'The photographer'):'Adèle’s next visit',`
      <div class="ad-pages"><div class="adele-note">
        ${portrait}
        <div class="adele-ink"><small>Adèle Maes  ·  Bruxelles</small>
          <p>“${esc(phrase)}”</p></div>
      </div>
      <div>${count?`<div class="adele-stamp">${count} ${count===1?"visit":"visits"} · ${r.total} bottles${r.brussels?' · Brussels supplier':''}</div>`:''}
      ${lessonNote(s)}
      ${here?`
        <h3>${count?'Which glass will you make?':'A trial costs nothing.'}</h3>
        ${count?`<p class="adele-sub">Her favourite · ${esc(label.name)} · ${date(label.turn)}</p>`:
          '<p>Choose two barrels and slide the brass knob until she likes the balance. Only a confirmed order uses beer.</p>'}
        ${count?asks.slice(0,count+1).map((j,i)=>row('ad-pour:'+i,j.name,['Her first favourite','More fruit · up to Fr 40 extra','Drier finish · up to Fr 60 extra'][i],icon('blend'))).join(''):
        foot(act('ad-pour:0','Pour a sample','gold'))}`:
        foot(act('album','Photo album','world-only'),act('advance','Next season','gold'))}
    </div></div>`,{art:'bell'})
  }
  function begin(index){
    const s=game()
    if(!calling(s))return visit()
    const d=order(s,index)
    if(!d.best)return show('Keep two casks free',`
      ${portrait}<p>Adèle needs 60 L shared between two barrels, at least 10 L from each. Promised barrels stay sealed. She’ll wait.</p>${lessonNote(s)}
      ${foot(act('cellar','Check the cellar'),act('brew','Brew','gold'))}`,{back:'adele'})
    if(!draft||draft.s!==s||draft.turn!==s.turn||draft.index!==index||draft.version!==s.releases.length||draft.key!==fingerprint(s)){
      // Give each new player a reason to try the slider. An initial near miss
      // has a one-move solution. Later orders can require a new partner.
      const opts=d.options.filter(x=>x.distance>Math.max(8,d.best.distance+1))
      const start=(d.visits?opts.find(o=>o.n===3):opts.find(o=>o.a===d.best.a&&o.b===d.best.b))||opts[0]||d.best
      draft={s,turn:s.turn,key:fingerprint(s),version:s.releases.length,index,d,a:start.a,b:start.b,n:start.n,side:0,scale:1}
    }
    draw()
  }
  function fingerprint(s){
    return JSON.stringify([s.turn,s.house.active,activePass(s),s.barrels.map(b=>[b.liters,b.profile,!!b.promise])])
  }
  const trial=(scale=1)=>draft.d.sample(draft.a,draft.b,draft.n,scale)
  function draw(){
    const {d}=draft
    show(title,`
      <div class="ad-table">
        <div class="ad-side">
          <div class="ad-line"><i></i><div><small>${esc(d.job.name)} · Adèle${d.lesson?' · '+esc(d.lesson.name)+' +'+money(d.lesson.bonus):''}</small><span id="ad-response" aria-live="polite"></span></div></div>
          <div class="ad-sample">
            <canvas aria-label="Trial glass"></canvas>
            <div class="ad-notes"></div>
          </div>
        </div>
        <div class="ad-working">
          <div class="ad-pair"></div>
          <input id="ad-slide" type="range" min="1" max="5" step="1" aria-label="Balance between the barrels">
          <div class="ad-label">Tap another cask to change the selected side</div>
          <div class="ad-choices">${d.casks.map(b=>`<button data-a="ad-cask:${b.id}" title="${b.liters} L · ${ageLabel(b)}"><b>${ID(b.id)}</b> ${flavour(b)}</button>`).join('')}</div>
          <div class="ad-next">${foot(act('ad-help','Ask Adèle'),act('ad-check','Try a pour','gold',true))}</div>
        </div>
      </div>`,{art:'flight',back:'adele'})
    vessel=glass($('.ad-sample canvas'))
    $('#ad-slide').oninput=e=>{
      draft.n=Number(e.target.value)
      play('measure')
      paint()
    }
    paint()
  }
  function paint(message){
    const {a,b,n,side,d}=draft
    const o=trial(),range=$('#ad-slide')
    range.value=n
    range.setAttribute('aria-valuetext',(6-n)+' parts of '+ID(a)+' and '+n+' of '+ID(b))
    $('.ad-pair').innerHTML=[a,b].map((id,i)=>`<button data-a="ad-side:${i}" aria-pressed="${side===i}"><b>${ID(id)}</b> · ${i?n:6-n} ${(i?n:6-n)===1?"part":"parts"}</button>`).join('')
    const axis=[2,5,o&&![2,5].includes(o.axis)?o.axis:0]
    $('.ad-notes').innerHTML=o?axis.map(i=>`<div>${descriptions[i]}<div class="ad-rail" style="--at:${o.taste.profile[i]}%;--target:${d.target[i]}%"><i></i></div></div>`).join('')+'<small>Gold band · her taste</small>':'Choose a smaller share from the almost empty cask.'
    for(const el of document.querySelectorAll('.ad-choices button')){
      const id=Number(el.dataset.a.split(':')[1]),pos=[a,b].indexOf(id)
      el.classList.toggle('ad-in',pos!==-1)
      el.setAttribute('aria-pressed',pos===side)
    }
    const prompt=[
      ['I miss that lemon bite.', 'That’s a little too sharp.'],
      ['I want more of that wild hay.', 'Too earthy for me.'],
      ['Where’s that orchard fruit?', 'The fruit is taking over.'],
      ['I miss the toasted oak.', 'All I taste is wood.'],
      ['A touch more honey, please.', 'Too sweet for me.'],
      ['I remember a drier finish.', 'It finishes too dry.']
    ]
    const note=o?.discovery?'I came for the old one. But this is yours, and I’d like a case.':
      o?.close?(o.faithful?'That’s the one! How much could you spare?':'It’s changed. I like it. Could I buy a few cases?'):
      o?prompt[o.axis][Number(o.gap[o.axis]>0)]+' Try a different balance.':'One cask would run dry.'
    $('#ad-response').textContent=message||'“'+note+'”'
    const check=$('[data-a=ad-check]')
    check.disabled=!o?.close
    check.textContent=o?.close?'Review · '+money(o.taste.price+o.bonus):'Adjust the glass'
    const hint=$('[data-a=ad-help]')
    hint.textContent=o?.close?'Start over':'Ask Adèle'
    vessel.update({liters:o?60:0,fill:o ? .77 : 0,fruit:o?.taste.profile[2]||0,oak:o?.taste.profile[3]||0,
      red:o&&[a,b].some(id=>draft.s.barrels[id-1].fruit==='Sour cherries') ? .7 : 0,moving:moving()})
    if(o?.close&&!draft.close)play('clink')
    draft.close=!!o?.close
  }
  function help(){
    if(trial()?.close){const i=draft.index;draft=null;return begin(i)}
    const {a,b,n,d}=draft,h=d.help(a,b,n)
    if(h.change)draft.side=Number(h.replace===b)
    paint(h.change?'“Swap '+ID(h.replace)+' for '+ID(h.id)+'. Try it with me.”':'“Move the knob one step toward '+ID(h.id)+'. Then let me taste.”')
  }
  function pick(id){
    const slot=[draft.a,draft.b].indexOf(id)
    if(slot!==-1)draft.side=slot
    else {
      if(draft.side===0)draft.a=id
      else draft.b=id
      const legal=[1,2,3,4,5].sort((a,b)=>Math.abs(a-draft.n)-Math.abs(b-draft.n)).find(n=>draft.d.sample(draft.a,draft.b,n))
      if(legal)draft.n=legal
    }
    paint()
  }
  function check(scale=1){
    const {d,a,b,index}=draft
    if($('#ad-name'))draft.name=$('#ad-name').value
    const o=trial(scale)
    if(!o?.close)return draw()
    draft.scale=scale
    const size=d.visits>=2
    const caption=scale===1?'Local order · back in '+(d.visits?'six months':'three months'):'Brussels café · back in one year'
    const suggested=index===0&&o.faithful?d.label.name:index===2?'Last Tram':index===1?'Pear Tree':'New Light'
    show('Sign the case',`
      <div class="ad-pages"><div><p class="adele-stamp">${caption}</p>
      ${size?`<div class="tabs">${act('ad-size:1','Local · 80',scale===1?'chosen':'')}${act('ad-size:2','Brussels · 160',scale===2?'chosen':'',!trial(2))}</div>
      ${!trial(2)?'<small>This blend would empty a barrel before we reached 160 bottles.</small>':''}`:''}
      <label>Release name<input id="ad-name" maxlength="40" value="${esc(draft.name??suggested)}"></label>
      </div><div><div class="stats"><span>${o.taste.bottles}<small>Bottles</small></span><span>${money(o.taste.price+o.bonus)}<small>Sale incl. ${money(o.bonus)} extra</small></span></div>
      ${d.lesson?'<p>This sale uses '+esc(d.lesson.name)+' once. The extra includes '+money(d.lesson.bonus)+' from '+esc(d.lesson.from)+'’s lesson.</p>':''}
      <p>Draw ${o.mix[a]} L from ${ID(a)} and ${o.mix[b]} L from ${ID(b)}. Reputation ${o.taste.rep+o.tip>=0?'+':''}${o.taste.rep+o.tip}.</p>
      ${o.taste.rep+o.tip<0?'<p class="warning">She likes it, but other drinkers may think less of the house.</p>':''}
      ${foot(act('ad-return','Adjust'),act('ad-send','Bottle & sell','gold'))}</div></div>`,{art:'blend',back:'ad-return'})
  }
  function send(){
    const s=game(),d=draft
    if(!trialFresh())throw Error('The brewery changed in another tab. Reload before selling.')
    if(!d||d.s!==s||!$('#ad-name')||d.version!==s.releases.length||d.key!==fingerprint(s))return visit()
    const r=deliver(s,{...d,name:$('#ad-name').value})
    draft=null
    commit()
    play('release')
    const first=s.regular.visits===1
    const unlock=first?'I’ve a spare camera. Here, keep it. I want to see this place through your eyes.':
      s.regular.visits===2?'I’ll bring a café owner next time. Keep 120 litres in mind if you want the Brussels order.':
      r.adel.brussels?'I’ll hang your sign by the station. Put up that enamel plaque outside so they know they’ve found you.':
      'A smaller order means I can come back sooner. Save a glass for me.'
    show(first?'A camera for the house':'The last tram home',`
      <div class="ad-pages"><div class="adele-note">${portrait}<div class="adele-ink"><small>Adèle · Back in ${date(s.regular.due)}</small><p>“${unlock}”</p></div></div>
      <div><h3>${esc(r.name)} · +${money(r.price)}</h3>
      ${r.adel.lesson?'<p>'+esc(r.adel.lesson.name)+' · '+money(r.adel.lesson.bonus)+' included. Lesson used.</p>':''}
      <p>${r.bottles} bottles sold. ${first?'Photograph seven places to fill the family album. The camera is now in Walk.':'Her visit is recorded in the barrel histories.'}<small class="ad-earned" role="status"></small></p>
      ${foot(s.guidance==='guest'?act('close','Next lesson'):act('archive:0','The label'),act(first?'camera':r.adel.brussels?'plaque':'street',first?'Take a photo':r.adel.brussels?'See the plaque':'Market lane','gold world-only'))}</div></div>`,{art:'camera'})
  }
  return {dispose,actions:{adele:visit,'spot-visitor':visit,'ad-pour':begin,'ad-side':side=>{draft.side=side;paint()},'ad-cask':pick,'ad-help':help,'ad-check':()=>check(),'ad-size':check,'ad-return':()=>{draft.name=$('#ad-name').value;draw()},'ad-send':send}}
}

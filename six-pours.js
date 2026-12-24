// The two glasses share one Three.js canvas. Taps change the trial in
// memory. Only the brewery's existing release review can spend real stock.
import {available,blendTrial,remembered,suggest,suggestPour} from './bottle-trial.js'
import {counterPour,fairCellar,savedTrial,saveTrial} from './trial-recipe.js'
import {portrait} from './medallion.js'
import {release,tasting} from './sim.js'
import './six-pours.css'

const num=id=>String(id).padStart(2,'0')
const sum=ids=>ids.length*10
const red=b=>b.fruit==='Sour cherries'||b.fruit==='Wild raspberries'
const clip=x=>Math.max(0,Math.min(1,x))
const button=(key,text,style='',disabled=false)=>'<button type="button" data-little="mix:'+key+'" class="'+style+'"'+(disabled?' disabled':'')+'>'+text+'</button>'
const primary=(key,text,disabled=false)=>button(key,text,'little-go gold',disabled)
const quiet=(key,text,disabled=false)=>button(key,text,'little-text',disabled)

function taste(b){
  if(b.fruit)return b.fruit
  const [acid,funk,fruit,oak,sweet,dry]=b.profile
  return acid>=76?'Sharp bite':sweet>50?'Honeyed':funk>65?'Earthy':fruit>=60?'Ripe pear':
    dry>=78?'Lemon & hay':oak>45?'Toasted oak':tasting(b).split(' and ')[0].split('.')[0].slice(0,18)
}

export function sixPours({dialog,db,esc,play,moving,icon,money,ageLabel,atBench,leave,close}){
  const get=selector=>dialog.querySelector(selector)
  let s,bottle,target,still,ids,stock,step,swap,held,slot,practice,fair,message,tip,frame=0,level=0
  const left=(b,m)=>b.liters-(m?.amounts[b.id]||0)
  const barrel=id=>s.barrels.find(b=>b.id===id)
  const current=()=>blendTrial(s,target,ids)
  const full=()=>ids.length===6
  const title=text=>'<h2 id="little-title" tabindex="-1">'+text+'</h2>'
  const intro=text=>'<p class="mix-line" aria-live="polite">'+text+'</p>'
  const query=(key,copy,sub)=>button(key,'<span>'+copy+'</span><small>'+sub+'</small>','mix-option')
  const panel=()=>get('.little-content')
  function start(opts){
    bottle=opts.bottle;target=remembered(bottle)
    practice=opts.practice;fair=opts.fair;slot=opts.slot;still=opts.still
    s=practice?fairCellar():opts.state
    stock=available(s)
    ids=[];step='pour';level=0;swap=null;tip=null;message=''
    held=savedTrial(db,slot,s,bottle,target)
    if(held?.short){
      const {id,need,left}=held.short
      message='Your recipe needs '+need+' L from '+num(id)+'. Only '+left+' L left.'
    }else if(held?.unavailable)message='A barrel in your saved mix changed or is reserved. Choose fresh pours.'
    get('canvas').setAttribute('aria-label','Your reference on the left and today’s blend on the right. Drag to turn the cask.')
    get('.little-top').innerHTML='<b>'+icon('blend')+(practice?'Rehearsal':slot?'Blending bench':'Story trial')+'</b>'+
      (fair?'':quiet('back',opts.selecting?'Back to shelf':'Back to bottle'))+
      button('close','<span aria-hidden="true">×</span><span class="little-sr">Leave bench</span>','little-close')
    render(true);paint(false)
  }
  function stop(){
    cancelAnimationFrame(frame);frame=0;still=null
    delete dialog.dataset.mix
  }
  // A second tap during a pour starts from the current visible level.
  function paint(flow){
    cancelAnimationFrame(frame)
    const b=barrel(ids.at(-1))??stock[0]??s.barrels[0]
    const mix=current()
    const trial={ids:ids.slice(),red:ids.filter(id=>red(barrel(id))).length/(ids.length||1)}
    const end=.87*ids.length/6,initial=level,t0=performance.now()
    const run=flow&&moving()&&!matchMedia('(prefers-reduced-motion: reduce)').matches
    function tick(t){
      const u=run?clip((t-t0)/440):1
      level=initial+(end-initial)*clip((u-.09)/.81)
      still.update({twin:target,trial,wager:null,stage:0,bottle:false,daylight:true,
        id:b.id,mark:b.chalk,profile:mix?.preview.profile??b.profile,fruit:'',label:'',
        fill:level,pouring:run&&u<.9})
      if(u<1)frame=requestAnimationFrame(tick)
    }
    tick(t0)
  }
  function caption(){
    const badge=fair?'Winter fair · 80 bottles':target.voted?'Your favourite · '+(target.old?'Original':'New pour'):'From the family shelf'
    get('.little-caption').innerHTML='<small>'+badge+'</small><strong>'+esc(target.label)+'</strong><span>'+esc(target.notes)+'</span>'
  }
  function tile(b,m){
    const n=left(b,m),dry=n<10
    return button('add-'+b.id,'<em>'+num(b.id)+'</em><span>'+esc(taste(b))+'<small>'+
      (dry?'Last pour used':n<60?n+' L left':ageLabel(b))+'</small></span>',
      'mix-cask'+(tip===b.id?' advised':'')+(dry?' drawn':''),dry||full())
  }
  function note(m){
    if(message)return esc(message)
    if(tip)return 'Marie would try '+num(tip)+' next. '+esc(taste(barrel(tip)))+'.'
    if(!m)return fair?'Match the left glass. Save Marie 10 L of cherries for winter.':
      slot?'Tap to try 10 L from your own barrels. Save the mix to taste again as they age.':'Tap a barrel to try 10 L. This trial uses no stock.'
    if(m.missingFruit)return esc(m.missingFruit)+' '+(stock.some(b=>b.fruit===target.fruit)?'missing from your glass.':'unavailable. Try a different fruit note.')
    return esc(m.difference)
  }
  function mixing(m){
    if(!stock.length)return title('Nothing free to pour')+intro('All your casks are empty or reserved. Your shelf bottle will keep.')+primary('back','Back to the bottle')
    const summary=m?m.fit+'% match · '+m.level:fair?'Bring back Cherry Sunday':'Match the left glass'
    const filled=ids.length
    const canPour=!full()&&stock.some(b=>left(b,m)>=10)
    const canReview=!!m&&(!fair||full())
    const action=canReview?'Compare · '+m.preview.bottles+' bottles':
      fair?(filled?(6-filled)+' more '+(filled===5?'pour':'pours')+' for the fair':'Tap a barrel to start'):'Choose a first pour'
    const heldButton=held?.ids?quiet('recall','Recall '+held.fit+'%'):
      held?.half?quiet('half','Try half batch'):''
    const sideBySide=filled?filled+' of 6 · '+sum(ids)+' L':fair?'6 pours · 10 L each':'Up to 6 pours · 10 L each'
    return title(summary)+intro(note(m))+
      '<div class="mix-count"><span>'+sideBySide+'</span><span>'+(fair?'Aim for 90% + 10 L saved':practice?'Practice only':slot?'No stock drawn':'Story only')+'</span></div>'+
      '<div class="mix-grid'+(stock.length>4?' many':'')+'">'+stock.map(b=>tile(b,m)).join('')+'</div>'+
      '<div class="little-links">'+quiet('undo','Undo',!filled)+quiet('clear','Clear',!filled)+
      quiet('tip','Ask Marie',!canPour)+heldButton+'</div>'+
      primary('compare',action,!canReview)
  }
  function comparison(m){
    const r=m.preview
    const changed=ids.filter((id,i)=>ids.indexOf(id)===i)
    const end=changed.filter(id=>!left(barrel(id),m))
    const problem=end.length?'Last of '+end.map(id=>'#'+num(id)).join(' & '):
      fair?left(barrel(4),m)+' L of cherries saved':m.total+' L from your cellar'
    const after=changed.map(id=>{
      const b=barrel(id)
      return '<div><b>'+num(id)+' · '+esc(b.name||b.batch)+'</b><span>'+m.amounts[id]+' L</span><small>'+
        (left(b,m)?left(b,m)+' L left':'Empty')+'</small></div>'
    }).join('')
    const alt=swap??counterPour(s,target,ids)
    const last=alt&&!swap&&left(barrel(alt.to),alt.mix)===0
    const trade=swap?'Go back to my mix':alt?'Swap '+num(alt.from)+' for '+num(alt.to)+
      (alt.saves?' · Save 10 L':last?' · Empty '+num(alt.to):''):''
    const offer=alt?query('swap',trade,
      alt.mix.fit+'% match · '+money(alt.mix.preview.price)+' · '+alt.mix.preview.bottles+' bottles'):''
    const next=fair?primary('fair','Serve at the fair'):slot?primary('review','Review release'):''
    const stow=slot?quiet('save','Save recipe'):''
    return title(esc(problem))+intro(m.fit+'% match · '+r.bottles+' bottles · '+money(r.price))+
      '<div class="mix-draws">'+after+'</div>'+offer+
      '<small class="little-saved" role="status">'+esc(message||(fair?(m.fit>=90&&!end.length?'Both goals met. Marie kept the last cherries.':
        end.length?'No cherries left for winter. Try a swap.':'Aim for 90% and keep some cherries.'):slot?
        'Projected sale. Nothing is drawn until you confirm.':practice?'Rehearsal only. Stock stays in the barrels.':'Finish the family story to release a real batch.'))+'</small>'+
      next+'<div class="little-links">'+quiet('edit','Adjust pours')+stow+(!next?quiet('clear','Start over'):'')+'</div>'
  }
  function finish(m){
    // Settle the fair against a private copy so a retry starts with the
    // identical vintage. No saved farm, night sample or calendar is touched.
    const draft=structuredClone(s)
    release(draft,m.amounts,target.label)
    const reserve=draft.barrels[3].liters
    const close=m.fit>=90,win=close&&reserve>0
    const line=win?'There it is. A little cherry on the rim, and enough left for winter.':
      close?'It tastes like Sunday again. I wish we’d saved a glass of 04 for the frost.':
      m.missingFruit?'I liked it. But where did the cherries go?':
      ids.includes(3)?'The old oak buries the cherries. Try leaving 03 out this time.':'I’d know our bottle blind. '+m.difference+' Shall we try again?'
    return title(win?'A toast to winter':close?'The last cherry':'A different vintage')+
      intro(m.fit+'% match · '+money(draft.cash-s.cash)+' at the fair')+
      '<div class="little-voice">'+portrait(2)+'<div><small>Marie</small>“'+esc(line)+'”</div></div>'+
      '<small class="little-saved">Barrel 04 · '+reserve+' L left · Rehearsal only</small>'+
      (win?primary('close','Leave the fair'):primary('edit','Adjust this mix'))+
      '<div class="little-links">'+quiet('clear','Start over')+(win?quiet('edit','Adjust pours'):quiet('close','Leave the fair'))+'</div>'
  }
  function render(reset=false){
    const m=current()
    dialog.dataset.mix=step
    caption()
    const focus=document.activeElement?.dataset?.little
    panel().innerHTML=step==='offer'?comparison(m):step==='fair'?finish(m):mixing(m)
    if(reset){dialog.scrollTop=0;get('.little-panel').scrollTop=0}
    const previous=reset?null:Array.from(dialog.querySelectorAll('[data-little]')).find(b=>b.dataset.little===focus&&!b.disabled)
    ;(previous??get('h2'))?.focus({preventScroll:true})
  }
  function act(action){
    if(!still)return
    if(action==='close')return close()
    if(action==='back')return leave()
    const m=current()
    message='';tip=null
    if(step==='pour'&&action.startsWith('add-')){
      const next=[...ids,Number(action.slice(4))]
      if(!blendTrial(s,target,next))return
      ids=next;swap=null
      play('pour');render();paint(true)
      return
    }
    if(action==='tip'&&step==='pour'){
      tip=(fair?suggestPour:suggest)(s,target,ids)
      if(!tip)message='Marie would stop here. No single pour gets closer.'
      play('open');render();return
    }
    if(action==='compare'&&m&&(!fair||full())){
      step='offer';play('open')
    }else if(action==='edit'){
      step='pour'
    }else if(action==='undo'){
      ids.pop();swap=null;play('measure')
    }else if(action==='clear'){
      ids=[];swap=null;step='pour';play('close')
    }else if(action==='swap'&&step==='offer'&&m){
      const next=swap??counterPour(s,target,ids)
      if(!next)return
      swap=swap?null:{ids,mix:m}
      ids=next.ids;play('measure')
    }else if(action==='save'&&slot&&m&&step==='offer'){
      if(saveTrial(db,slot,s,bottle,target,ids)){
        held=savedTrial(db,slot,s,bottle,target)
        message='Recipe saved. Taste it next season as the barrels age.'
        play('discovery')
      }else message='Couldn’t save the recipe in this browser.'
    }else if(action==='half'&&slot&&held?.half){
      const fresh=savedTrial(db,slot,s,bottle,target)
      if(fresh?.half){
        ids=fresh.half.slice();swap=null
        message='Half batch · Same proportions. The full recipe is still saved.'
        play('pour')
      }else{held=null;message='These barrels can no longer make a half batch.'}
    }else if(action==='recall'&&slot&&held?.ids){
      const fresh=savedTrial(db,slot,s,bottle,target)
      if(fresh?.ids){
        ids=fresh.ids.slice();swap=null
        const delta=current().fit-fresh.fit
        message='Saved at '+fresh.fit+'% · '+(fresh.turn===s.turn?'Same season':delta===0?'Unchanged after ageing':
          Math.abs(delta)+' points '+(delta>0?'closer':'further away')+' as the barrels aged')
      }else{held=null;message='Those pours are no longer available.'}
    }else if(action==='fair'&&fair&&step==='offer'&&m&&full()){
      step='fair';play(m.fit>=90?'release':'open')
    }else if(action==='review'&&slot&&step==='offer'&&m){
      if(atBench(s,m.amounts,target))return
      message='This cellar changed. Reload before choosing a release.'
    }else return
    render(true);paint(false)
  }
  return {start,stop,act}
}

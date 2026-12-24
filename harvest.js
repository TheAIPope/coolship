import {current as letter} from './letters.js'
import {harvest,seasons,tasting,preview} from './sim.js'
import {fruitCost} from './house.js'
import {drawFruit} from './harvest-view.js'

// The numbers stay with the fruit when a column falls. The first eight
// are ripe. Empty cells are null. Only horizontal and vertical edges meet.
const ripe=id=>id!=null&&id<8
const names=['Sour cherries','Golden plums','Wild raspberries','Orchard pears']
const notes=[
  ['dark red cherries','cherry','A tart cherry lifts the fruit and sharpens the bite.'],
  ['golden plums','plum','A little plum can round off a sharp edge.'],
  ['ruby raspberries','raspberry','Wild berries bring a great rush of fruit.'],
  ['yellow pears','pear','Pears are delicate. Their sweetness softens the wood.']
]
export function group(board,at){
  if(!Number.isInteger(at)||!ripe(board[at]))return []
  const cells=[at]
  for(const n of cells){
    for(const x of [n-4,n+4,n%4===0?-1:n-1,n%4===3?-1:n+1]){
      if(ripe(board[x])&&!cells.includes(x))cells.push(x)
    }
  }
  return cells
}
function remove(board,cells){
  const next=Array(16).fill(null)
  for(let x=0;x<4;x++){
    let p=x+12
    for(let i=p;i>=0;i-=4)if(board[i]!=null&&!cells.includes(i)){
      next[p]=board[i]
      p-=4
    }
  }
  return next
}
export function bestPick(board,moves){
  const seen=new Set()
  let at=-1,count=0
  if(moves)for(let i=0;i<16;i++){
    if(seen.has(i)||!ripe(board[i]))continue
    const cells=group(board,i)
    for(const cell of cells)seen.add(cell)
    const total=cells.length+bestPick(remove(board,cells),moves-1).count
    if(total>count){count=total;at=i}
  }
  return {at,count}
}

// Each new offer has one solvable layout. At least one opening move makes
// a perfect basket impossible without undoing it. No timer or reroll.
export function tray(seed,turn){
  let k=seed^Math.imul(turn+17,0x7acb613)
  for(let n=0;n<64;n++){
    const board=Array.from({length:16},(_,i)=>i)
    for(let i=15;i>0;i--){
      k=(Math.imul(k,1664525)+1013904223)>>>0
      const j=Math.floor((k/4294967296)*(i+1))
      ;[board[i],board[j]]=[board[j],board[i]]
    }
    if(bestPick(board,2).count===8||bestPick(board,3).count!==8)continue
    for(let i=0;i<16;i++){
      const cells=group(board,i)
      if(cells.length&&bestPick(remove(board,cells),2).count+cells.length<8)return board
    }
  }
  // Stable fallback for an unusually unlucky run of random layouts.
  return [7,1,15,13,4,14,8,0,10,11,12,2,6,9,5,3]
}
export function basket(seed,turn,picks){
  if(!Array.isArray(picks)||picks.length>3)throw Error('Choose up to three picks.')
  let board=tray(seed,turn),count=0
  for(const at of picks){
    const cells=group(board,at)
    if(!cells.length)throw Error('Pick the ripe fruit with leaves.')
    count+=cells.length
    board=remove(board,cells)
  }
  return {board,count,discount:count*3+(count===8?6:0),finished:picks.length===3||count===8}
}
// Leave a positive purchase price even if a family member with the
// orchard skill takes over before checkout.
const savings=(s,amount)=>Math.max(0,Math.min(amount,s.offer.cost-26))
export function weigh(s,turn,picks){
  if(!s.offer||turn!==s.turn)throw Error('There’s no fruit left from that harvest.')
  if(s.offer.picking)throw Error('Léa already weighed your basket.')
  const {count,discount,finished}=basket(s.seed,s.turn,picks)
  if(!finished)throw Error('You can pick more fruit.')
  // The discount follows the offer through the original market, including
  // family changes. The farm receives nothing until it buys this lot.
  const saving=savings(s,discount)
  s.offer.cost-=saving
  s.offer.picking={count,saving,finished:true}
  s.log.unshift(seasons[s.turn%4]+' '+(1900+Math.floor(s.turn/4))+' · Sorted '+s.offer.name.toLowerCase()+' for Léa. Saved Fr '+saving+' on this season’s price.')
  return saving
}

export function orchard({game,show,$,commit,act,foot,row,esc,money,date,fmtId,ageLabel,icon,play,moving,harvestWarning=()=>''}){
  let run
  const current=()=>{
    const s=game()
    return !!run&&run.save===s&&run.turn===s.turn&&run.offer===s.offer
  }
  function visit(){
    const s=game()
    if(!current())run={save:s,turn:s.turn,offer:s.offer,picks:[],practice:0}
    if(s.offer?.picking)return choose()
    const active=!!s.offer
    const kind=active?names.indexOf(s.offer.name):run.practice
    run.seed=active?s.seed:s.seed^Math.imul(kind,0x2ce2ba)
    const title=active?s.offer.name:names[kind]
    const [colour]=notes[kind]
    const max=active?savings(s,30):0
    const when=s.turn%4<2?'Fruit arrives in summer.':s.turn%4===2?'Come back in autumn.':'Come back next summer.'
    show('Léa’s tray',`
      <div class="picking">
        <div class="pick-side">
          <div class="pick-intro">
            <div class="pick-stamp">${date()} · ${active?'Harvest':'Practice'}</div>
            <h2>${title}</h2>
            <p>Pick <b>8 ${colour}</b> in 3 taps. Look for leaves.</p>
            <small>Ripe neighbours come together, except diagonals. The rest drop down.</small>
          </div>
          <div class="pick-count"></div>
          <div class="pick-reply" role="status"></div>
          <div class="pick-actions"></div>
          <small class="pick-price">${active?'':'Practice is free. '+when}</small>
        </div>
        <div class="pick-tray" aria-label="Sorting tray"></div>
      </div>`,{art:'cherry',back:'market'})
    function render(previous,response,highlight=-1){
      const {picks}=run
      const {board,count,discount,finished}=basket(run.seed,s.turn,picks)
      const tray=$('.pick-tray')
      const from=[]
      if(previous&&moving())previous.forEach((id,i)=>{
        if(id!=null&&!board.includes(id))from.push(tray.children[i].getBoundingClientRect())
      })
      tray.innerHTML=board.map((id,i)=>{
        if(id==null)return '<span></span>'
        const good=ripe(id)
        const drop=previous?(i-previous.indexOf(id))/4:0
        return `<button data-a="pick-fruit:${i}" class="${i===highlight?'pick-hint':''}" ${finished?'disabled':''} aria-label="${good?'Ripe':'Green'} ${notes[kind][1]}, row ${1+(i>>2)}, column ${1+i%4}">
          <canvas width="160" height="160" ${drop&&moving()?'class="pick-fall" style="--fall:'+(-drop*100)+'%"':''}></canvas></button>`
      }).join('')
      for(const b of tray.querySelectorAll('button')){
        const i=Number(b.dataset.a.split(':')[1]),id=board[i]
        drawFruit(b.firstElementChild,kind,id,ripe(id))
      }
      $('.pick-count').innerHTML=`<span>${count} / 8</span>
        <span class="pick-basket" aria-hidden="true">${Array.from({length:8},(_,i)=>i<count?'<canvas width="160" height="160"></canvas>':'<i></i>').join('')}</span>
        <span>${3-picks.length} ${picks.length===2?'tap':'taps'} left</span>`
      $('.pick-basket').querySelectorAll('canvas').forEach((canvas,i)=>{
        drawFruit(canvas,kind,i,true)
        const start=from[i-count+from.length]
        if(!start||!canvas.animate)return
        const end=canvas.getBoundingClientRect()
        const dx=start.left-end.left+(start.width-end.width)*.5
        const dy=start.top-end.top+(start.height-end.height)*.5
        canvas.animate([{transform:'translate('+dx+'px,'+dy+'px) scale('+(start.width/end.width)+')'},{transform:'none'}],
          {duration:365+i*24,easing:'cubic-bezier(.18,.47,.1,1)'})
      })
      const hint=count===8?'“All eight! Just look at that basket.”':finished?'“A fine start. Try undoing a pick to reach all eight.”':response||'“Watch how they fall when you pick.”'
      $('.pick-reply').textContent=hint
      $('.pick-actions').innerHTML=`
        <div>${act('pick-undo','Undo','',!picks.length)}${finished?act('pick-reset',!active&&count===8?'Next fruit':'Try again'):act('pick-hint','Hint')}</div>
        ${active?act(finished?'pick-weigh':'pick-skip',finished?'Take Fr '+savings(s,discount)+' off · Choose barrel':'Skip picking · '+money(fruitCost(s)),finished?'gold':''):
          act('advance','Next season '+icon('time'),'gold')}`
      const info=$('.pick-price')
      if(active&&!finished)info.textContent=(discount?money(savings(s,discount))+' off so far. ':'Fr 3 off per fruit. ')+'Full basket saves '+money(max)+'.'
      if(active&&finished)info.textContent='Your price would be '+money(fruitCost(s)-savings(s,discount))+'. No purchase yet.'
    }
    run.render=render
    render()
  }
  function tap(at){
    if(!current()||!$('.pick-tray'))return visit()
    const {seed,turn,picks,render}=run
    const {board,finished}=basket(seed,turn,picks)
    if(finished)return
    const cells=group(board,at)
    if(!cells.length){
      $('.pick-reply').textContent='“Still green. Look for the little leaves.”'
      return
    }
    picks.push(at)
    const {count}=basket(seed,turn,picks)
    play(count===8?'discovery':'measure')
    render(board,cells.length>1?'“'+cells.length+' together! Can you bring another bunch down?”':'“See how they fall? Join the next two.”')
  }
  function hint(){
    if(!current())return visit()
    const {seed,turn,picks,render}=run
    const {board,count}=basket(seed,turn,picks)
    const best=bestPick(board,3-picks.length)
    render(null,best.count+count===8?'“Try the one in the gold ring.”':'“Undo a pick for all eight, or take the gold ring.”',best.at)
    if(best.at>=0) $('.pick-hint')?.focus({preventScroll:true})
  }
  function choose(){
    const s=game(),o=s.offer
    if(!current()||!o)return visit()
    const cost=fruitCost(s),earned=o.picking?.saving
    const choices=s.barrels.filter(b=>b.liters&&!b.fruit&&!b.promise)
    show('Léa’s harvest',`
      <div class="split"><h2>${o.name}</h2><b>${money(cost)}</b></div>
      <p>${earned?'Léa took '+money(earned)+' off for sorting. ':''}${notes[names.indexOf(o.name)][2]}</p>
      <small>${money(s.cash)} on hand · Offer ends this season</small>
      <h3>Which barrel?</h3>
      ${choices.length?choices.map(b=>row('pick-review:'+b.id,fmtId(b.id)+' · '+esc(b.name||b.batch),b.liters+' L · '+ageLabel(b)+' · '+b.wood,icon('cellar'))).join(''):'<p>You need a filled barrel without fruit or a sealed letter.</p>'}
      ${foot(act('market','Village market'),act('cellar','Cellar'))}`,{art:'cherry',back:earned?'market':'orchard'})
  }
  function review(id){
    const s=game()
    if(!current()||!s.offer)return visit()
    const b=s.barrels[id-1]
    const cost=fruitCost(s)
    show(s.offer.name,`
      <h2>${fmtId(id)} · ${esc(b.name||b.batch)}</h2>
      <p>${tasting(b)}</p>
      <p>Use the whole lot of ${s.offer.name.toLowerCase()} in all ${b.liters} L? You can taste it now and again next season.</p>
      <small>${money(s.cash)} on hand · ${s.cash>=cost?money(s.cash-cost)+' left after purchase':money(cost-s.cash)+' short'}</small>
      ${harvestWarning(id)}
      ${foot(act('pick-skip','Change barrel'),act('pick-buy:'+id,'Buy fruit · '+money(cost),'gold',s.cash<cost))}
      ${s.cash<cost?row('market','Visit the market','Check for farm work',icon('coins')):''}`,{art:'cherry',back:'pick-skip'})
  }
  function buy(id){
    const s=game()
    if(!current()||!s.offer)return visit()
    const name=s.offer.name, cost=fruitCost(s)
    harvest(s,id)
    commit()
    play('pour')
    const b=s.barrels[id-1],order=letter(s)
    const style=preview(s,{[id]:b.liters}).style
    show(name,`<h2>${fmtId(id)} · ${esc(b.name||b.batch)}</h2>
      <p>Léa’s fruit is in the barrel. ${money(cost)} paid.</p>
      <blockquote>${tasting(b)}</blockquote>
      <p>On its own this could become a ${style}. Taste it again in ${date(s.turn+1)} to see how the sweetness changes.</p>
      ${!b.remind?row('revisit:'+(id*10+1),'Remind me to taste it',date(s.turn+1),icon('time')):''}
      ${order.patron===2&&!order.done?row('letter',order.title,'Léa is looking for a fruit beer by '+date(order.due),icon('mail')):''}
      ${foot(act('close','Go back'),act('cask:'+id,'Visit '+fmtId(id),'gold'))}`,{art:'cherry'})
  }
  return {actions:{orchard:visit,'spot-orchard':visit,
    'pick-fruit':tap,'pick-hint':hint,
    'pick-undo':()=>{if(!current())return visit();run.picks.pop();run.render()},
    'pick-reset':()=>{
      if(!current())return visit()
      if(!run.offer&&basket(run.seed,run.turn,run.picks).count===8)run.practice=(run.practice+1)%names.length
      run.picks=[]
      visit()
    },
    'pick-weigh':()=>{if(!current())return visit();weigh(game(),run.turn,run.picks);commit();play('discovery');choose()},
    'pick-skip':choose,'pick-review':review,'pick-buy':buy},
    cleanup(){}}
}

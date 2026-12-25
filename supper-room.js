import {readRun,runKey,readLetter,letterKey,summary,newRun} from './crossing.js'
import {cherryKey,readCherry} from './cherry-call.js'
import {tableKey,toastKey,nextTable,orderable,ordered,readTable,stepTable,wish,stock,menu,ready,cellar,
  total,tally,judgeTable,readToast,sealToast,samples,lesson,dominant,changeOne,original,vote,bottleName} from './supper.js'
import './supper-room.css'

const raw=k=>{try{return localStorage.getItem(k)}catch{return null}}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const sm=s=>'<small>'+s+'</small>'
const row=(...items)=>'<div class="fe-row">'+items.join('')+'</div>'
const btn=(id,t,cls='',off=false)=>'<button type="button" data-frost="'+id+'" class="'+cls+'"'+(off?' disabled':'')+'>'+t+'</button>'
const gold=(id,t,off)=>btn(id,t,'fe-gold',off)
const head=(t,s)=>'<div><h2>'+t+'</h2>'+(s?'<p>'+s+'</p>':'')+'</div>'
const flavors=['House','Cherry','Dry']
const glassTitle=c=>c.map((n,i)=>n?n+' '+flavors[i]:'').filter(Boolean).join(' · ')||'Empty'
const bead=i=>'<i class="su-drop su-'+i+'"></i>'
const pip=c=>'<span class="su-pips" aria-label="'+glassTitle(c)+'">'+
  c.map((n,i)=>bead(i).repeat(n)).join('')+bead(3).repeat(3-total(c))+'</span>'
const even=c=>c[0]===1&&c[1]===1&&c[2]===1
function flavor(c,k){
  if(even(c))return 'A little of all three'
  const j=dominant(c),tip=c.findIndex((v,i)=>v&&i!==j)
  return (c[j]===3?'Pure ':'')+k.aromas[j]+(tip>=0?' · '+k.aromas[tip]:'')
}
export function shipment(){
  const letter=readLetter(raw(letterKey))
  if(letter?.trip?.phase==='arrive'&&summary(letter.trip).full)return letter.game
  return readRun(raw(runKey))||newRun(readCherry(raw(cherryKey)))
}
const canSwap=g=>g.cups[0].some((n,i)=>n!==g.cups[1][i])
const fits=(cup,recipe)=>recipe&&cup.every((n,i)=>n<=recipe[i])
export function supperRoom({d,play,round,sound,toggleSound,repaint,back}){
  const $=q=>d.querySelector(q)
  let g,s,saved,posted,board,overlay,seat,change,error,label,redraw,drag,anim,active=false,shift=0,swaps=0
  const due=()=>s&&Date.now()>=s.due
  const current=()=>raw(tableKey)===saved&&raw(toastKey)===posted
  function load(){
    active=true
    saved=raw(tableKey);posted=raw(toastKey)
    s=readToast(posted)
    g=readTable(saved)||nextTable(shipment(),0,s)
    overlay=label=error='';seat=change=-1;drag=null;shift++
    d.dataset.campaign='supper'
    d.setAttribute('aria-label','A seat at supper')
    $('canvas').setAttribute('aria-label','Two glasses on the candlelit supper table')
    if(!board){
      board=d.ownerDocument.createElement('div')
      board.className='su-table'
      $('.fe-view').appendChild(board)
    }
    return 'room'
  }
  function close(){
    if(!active)return
    active=false;board.remove();board=drag=redraw=null
    delete d.dataset.campaign
    $('canvas')?.setAttribute('aria-label','Look around the barn and tap the casks')
  }
  function save(next,mail=false){
    const str=JSON.stringify(next)
    try{
      localStorage.setItem(mail?toastKey:tableKey,str)
      if(mail){s=next;posted=str}else{g=next;saved=str}
      error=''
      return true
    }catch{error='Not saved · Check browser storage';return false}
  }
  function tableTop(game,cups,mode){
    const people=wish(game),picking=mode==='pour',blind=mode==='morning',reveal=mode==='voted'
    const last=game.results.at(-1),served=mode==='served'||mode==='finish'
    const tag=(i,guest)=>{
      if(mode==='keep')return '<div><strong>'+(i?'Trial':'Original')+'</strong>'+sm(glassTitle(cups[i]))+'</div>'
      const title=blind?'Glass '+(i?'B':'A'):reveal?i===original(s)?'Original':'Changed':guest.who
      const special=game.special?.seat===i&&ordered(game)
      const order=blind?'Taste blind':reveal?i===s.choice?'Your pick':'':served?['Try again','Happy','Loved it'][last.scores[i]]:
        special?'House special':
        game.round===0?i?'Only house beer':'A splash of cherry':glassTitle(guest.ideal)
      const focus=picking&&game.active===i&&!ready(game)
      const gift=picking&&game.round===1?sm('Offers '+flavors[dominant(guest.ideal)]):''
      return '<div'+(focus?' class="su-turn"':'')+'><strong>'+title+'</strong>'+sm(order)+gift+'</div>'
    }
    board.innerHTML='<div class="su-names">'+people.map((p,i)=>tag(i,p)).join('')+'</div>'+
      (picking?cups.map((c,i)=>'<button data-frost="cup'+i+'" class="su-cup" aria-pressed="'+(game.active===i)+'" aria-label="'+people[i].who+', '+glassTitle(c)+'"></button>').join(''):'')+
      '<div class="su-bases">'+cups.map((c,i)=>'<span class="'+(picking&&!ready(game)&&game.active===i?'lit':'')+'">'+
      (blind?['A','B'][i]:picking&&game.round===0?glassTitle(c):pip(c))+'</span>').join('')+'</div>'
  }
  function pouring(k){
    const full=ready(g),pair=wish(g),{other,need,scarce}=menu(g)
    const stockNow=stock(g),able=canSwap(g),match=judgeTable(g)
    const flip=full&&able&&judgeTable({...g,cups:[...g.cups].reverse()}).scores.every(Boolean)&&match.scores.includes(0)
    if(!g.round){
      const done=match.scores.every(Boolean)
      const name=k.who+' remembers '+k.name+' №'+k.number+'.'
      return full?head(done?'Ready for a toast':'The glasses are crossed',done?'One plain, one with cherry. Serve them together.':
        'Slide the red glass over to '+k.who+' or tap Swap glasses.')+
        row(btn('swap','Swap glasses',done?'':'fe-gold'),gold('serve','Serve both',!done)):
        head('One last splash',name+(total(g.cups[0])===3?' Finish the short pour, then slide it over.':' Finish the short pour with cherry beer.'))+
        gold('pour1','Pour cherry'+sm(k.aromas[1]+' · №'+k.second))+
        sm('Three courses · Win over both families')
    }
    const w=pair[g.active]

    const giver=g.round===2?wish({...g,round:1})[g.results[1].scores.indexOf(2)]:null
    let title=g.round===1?'Who gets the last '+flavors[scarce].toLowerCase()+'?':'The last toast'
    let tip=g.round===1?'Match a favourite to earn their jug. Dessert needs extra '+flavors[need]+'.':
      g.lesson>=0?'Jo saved you a pour of '+flavors[g.lesson]+' from the blind tasting.':
      !giver?'No extra jug tonight. Make all six pours count.':giver.who+' brought extra '+flavors[g.results[1].gift]+'. Can you get both favourites?'
    if(g.round===1&&!stockNow[scarce])title='The last '+flavors[scarce].toLowerCase()+' is poured'
    if(full){
      title=flip?'Try switching seats':match.scores.includes(0)?'A taste is off':'Ready to serve'
      tip=flip?'Slide one glass across the other.':match.scores.includes(0)?'Undo a pour or serve what you have. You can replay this course.':
        g.round===1&&match.gift>=0?pair[Number(match.gift===other)].who+' will bring '+flavors[match.gift]+(match.gift===need?' for dessert. Just enough!':'. We need '+flavors[need]+'.'):
        pair[0].who+' and '+pair[1].who+' raise their glasses.'
    }
    const cup=g.cups[g.active],canMake=r=>fits(cup,r)&&cup.every((n,i)=>n+stockNow[i]>=r[i])
    let helper=w.who+' · '+(w.alt?'Also likes '+glassTitle(w.alt):'Wants '+glassTitle(w.ideal))
    if(total(cup)===3)helper='Tap the other glass to pour.'
    else if(!canMake(w.ideal)&&!canMake(w.alt))helper=w.who+' · “Try undoing a pour.”'
    else if(!canMake(w.ideal))helper=w.who+' · “I’d take '+glassTitle(w.alt)+' too.”'
    else if(total(cup)===2){
      const missing=w.ideal.findIndex((n,i)=>n>cup[i])
      helper=w.who+' · “A little '+k.aromas[missing]+' to finish?”'
    }
    let intro=head(title,tip)
    if(orderable(g)){
      const {name,cup,seat}=g.special
      intro=btn('special','Pour “'+esc(name)+'”'+sm(pair[seat].who+'’s usual · '+glassTitle(cup)),'su-special')
    }else if(ordered(g)&&!full){
      const friend=pair[1-g.special.seat]
      const canShare=friend.ideal.every((n,i)=>n<=stockNow[i]+g.cups[1-g.special.seat][i])
      intro=head('“'+esc(g.special.name)+'”',canShare?pair[g.special.seat].who+' remembers your blend. Can you serve both favourites?':
        friend.who+' · “Let’s share. I’ll take '+glassTitle(friend.alt)+'.”')
    }
    const bottles=flavors.map((name,i)=>btn('pour'+i,bead(i)+name+sm(stockNow[i]+' left'),'su-bottle',!stockNow[i]||full))
    return intro+(full?sm(g.cups.map(glassTitle).join('  /  ')):sm(helper))+
      (full?gold('serve','Serve both'):row(...bottles))+
      row(btn('undo','Undo','',!g.undo.length),btn('swap','Swap',flip?'fe-gold':'',!able),btn('reset','Reset','',!g.undo.length))
  }
  function result(k){
    const {round:r}=g,people=wish(g),last=g.results.at(-1),miss=last.scores.indexOf(0)
    const replay=btn('retry','Try again')
    if(r===0)return head('They pull up two more chairs',k.who+' · “There it is. That '+k.aromas[0]+' I remember from №'+k.number+'.”')+
      sm('Next, tap a beer to pour into the lit glass. Both guests want the last pour. Either will take a second choice.')+gold('next','Bring out the next course')
    if(r===1){
      const {need}=menu(g),giver=people[last.scores.indexOf(2)]
      const story=giver?giver.who+' · “I’ll fetch a jug of '+flavors[last.gift]+' for dessert.”':'Nobody brought another jug.'
      const recap=miss>=0?people[miss].who+' wanted '+glassTitle(people[miss].ideal)+'.':
        last.gift===need?'That’s the extra pour you’ll need.':'You’ll need '+flavors[need]+'. Try a different finish at dessert.'
      return head(miss>=0?'A glass comes back':'A toast to the neighbours',story)+sm(recap)+
        row(replay,gold('next','Dessert'))
    }
    const t=tally(g)
    const message=s&&s.choice===null?wish(s.game)[s.seat].who+' set aside two glasses for your next visit.':
      ordered(g)&&t.win?people[g.special.seat].who+' asks for “'+esc(g.special.name)+'” on the café menu.':
      t.perfect?'Two families want your blend on the menu. Keep a glass to make it yours.':
      t.win?'Both families order again. Could a different gift win one more heart?':
      miss>=0?people[miss].who+' wanted '+glassTitle(people[miss].ideal)+'. Give the last course another go.':
      'Someone missed out earlier. Change who gets the last pour.'
    const leave=s&&s.choice===null?(due()?gold('morning','Taste '+esc(s.name)):sm(esc(s.name)+' · Blind tasting at 5 am')):
      sm('Name a blend for a blind tasting')+row(...people.map((p,i)=>btn('keep'+i,'Keep '+p.who+'’s','fe-gold')))
    return head(t.perfect?'A full house':t.win?'Both families stay':'A chair sits empty',message)+
      sm(t.pleased+' of 6 enjoyed · '+t.love+' favourites')+leave+
      row(btn('retry','Retry dessert'),btn('rewind','Change gift'),btn('again','New table'))
  }
  function keep(){
    const c=g.cups[seat],from=dominant(c),changed=changeOne(c,change),k=cellar(g)
    if(!changed)return head('Change one pour',wish(g)[seat].who+'’s glass · '+glassTitle(c))+
      sm('Swap one '+flavors[from]+' for…')+
      row(...flavors.map((f,i)=>i===from?'':gold('change'+i,f+sm(k.aromas[i]))))+btn('later','Back')
    return head('Name your bottle',bottleName(g,c)+' · '+flavors[from]+' → '+flavors[change]+' · Taste at 5 am')+
      '<input type="text" maxlength="24" id="supper-name" aria-label="Bottle name" placeholder="Name this blend" autocomplete="off" value="'+esc(label)+'">'+
      row(btn('keep'+seat,'Change pour'),gold('seal','Save both'))
  }
  function taste(){
    const k=cellar(s.game),pair=samples(s),who=wish(s.game)[s.seat].who
    if(s.choice===null)return head(esc(s.name),who+' mixed up the glasses. Which would you keep?')+
      row(...pair.map((c,i)=>gold('vote'+i,'Glass '+(i?'B':'A')+sm(flavor(c,k)))))+btn('later','Taste later')
    const i=s.choice
    return head((i===original(s)?'Original':'Changed')+' · '+esc(s.name),who+' · “Can I order that again at dessert?”')+
      sm(glassTitle(pair[i])+' · Jo will bring extra '+flavors[lesson(s)]+' to your next dessert.')+
      gold(g.phase==='finish'?'again':'later',g.phase==='finish'?'Start with Jo’s extra pour':'Back to supper')
  }
  function paint(draw){
    if(!current())overlay='stale'
    if(overlay==='morning'&&!due())overlay=''
    const mode=d.dataset.mode=overlay||g.phase,trial=mode==='morning'||mode==='voted'
    const game=trial?s.game:g,k=cellar(game)
    const cellarDoor=(mode==='finish'||mode==='voted'||mode==='pour'&&raw('coolship-open-cellar-1'))?btn('toWeekend','Cellar','su-mail'):''
    const extra=!trial&&due()&&!overlay&&!(g.phase==='finish'&&s.choice===null)?btn('morning',s.choice===null?'Taste':'Bottle','su-mail'):''
    $('header').innerHTML='<div>'+sm(trial?'The next morning':'Maine · Course '+(g.round+1)+' of 3')+
      '<h1>A seat at supper</h1></div>'+cellarDoor+(extra||!cellarDoor&&round('audio',sound()?'sound':'mute','Toggle sound')||'')+
      round(overlay&&mode!=='stale'?'later':'pier','close',overlay&&mode!=='stale'?'Back to supper':'Back to the pier')
    $('.fe-tags').innerHTML=''
    const panel=$('.fr-panel'),typed=$('#supper-name')
    const focused=!!typed&&d.ownerDocument.activeElement===typed
    if(typed)label=typed.value
    panel.innerHTML=(error?sm(error):'')+(mode==='stale'?head('A newer supper','This table changed in another tab.')+gold('catchUp','Catch up'):
      mode==='keep'?keep():trial?taste():mode==='pour'?pouring(k):result(k))
    if(focused)$('#supper-name')?.focus({preventScroll:true})
    const cups=trial?samples(s):mode==='keep'?[g.cups[seat],changeOne(g.cups[seat],change)||g.cups[seat]]:g.cups
    tableTop(game,cups,mode)
    const served=mode==='served'||mode==='finish',won=served&&tally(g).perfect
    anim={cups,active:mode==='pour'&&!ready(g)?g.active:mode==='voted'?s.choice:-1,
      served:[served,served],number:k.number,ruby:k.ruby,round:game.round,blind:mode==='morning',
      shift,swap:swaps,drag:null,win:won}
    redraw=()=>draw({...anim})
    redraw()
    d.scrollTop=0
  }
  function action(id){
    if(id==='pier')return back()
    if(id==='audio'){toggleSound();return repaint()}
    if(id==='catchUp'){load();return repaint()}
    if(!current()||overlay==='stale')return repaint()
    if(id==='later'){overlay='';return repaint()}
    if(id==='morning'&&due()){overlay=s.choice===null?'morning':'voted';return repaint()}
    if(overlay==='morning'&&/^vote[01]$/.test(id)){
      const h=vote(s,+id.at(-1),Date.now())
      if(h!==s&&save(h,true)){overlay='voted';play('clink')}
      return repaint()
    }
    if(id==='again'&&g.phase==='finish'){
      if(save(nextTable(shipment(),(g.seed+1)%6,s))){overlay='';shift++}
      return repaint()
    }
    if(g.phase==='finish'&&(!s||s.choice!==null)){
      if(/^keep[01]$/.test(id)){seat=+id.at(-1);change=-1;label='';overlay='keep';return repaint()}
      if(overlay==='keep'){
        if(/^change[012]$/.test(id)){change=+id.at(-1);return repaint()}
        if(id==='seal'){
          const h=sealToast(g,seat,change,$('#supper-name')?.value,Date.now())
          if(h&&save(h,true)){overlay='';play('inn-bell')}
          return repaint()
        }
      }
    }
    if(overlay)return
    let h=g
    if(!g.round&&g.phase==='pour'){
      if(id==='serve'&&!judgeTable(g).scores.every(Boolean))return
      if(id==='pour1')h=stepTable(h,'cup'+Number(total(g.cups[0])===3))
    }
    if(id.startsWith('pour')&&total(h.cups[h.active])===3&&!ready(h))h=stepTable(h,'cup'+(1-h.active))
    h=stepTable(h,id)
    if(h!==g&&save(h)){
      if(id==='swap')swaps++
      if(['next','retry','rewind','reset'].includes(id))shift++
      if(id==='serve')play('inn-bell')
      else if(id.startsWith('pour')||id==='swap'||id==='special')play('clink')
    }
    repaint()
  }
  function cancel(){if(overlay&&overlay!=='stale')action('later');else back()}
  d.addEventListener('keydown',e=>{
    if(active&&e.target.id==='supper-name'&&e.key==='Enter'){e.preventDefault();action('seal')}
  })
  d.addEventListener('pointerdown',e=>{
    if(!active||!e.isPrimary||e.button!==0||overlay||g.phase!=='pour')return
    const target=e.target.closest('.su-cup,.su-bottle')
    if(!target||target.disabled)return
    e.preventDefault();e.stopImmediatePropagation()
    drag={id:target.dataset.frost,pointer:e.pointerId,x:e.clientX,y:e.clientY,slide:false}
    d.setPointerCapture(e.pointerId)
  },true)
  function follow(e){
    if(!active||!drag||e.pointerId!==drag.pointer)return
    const r=board.getBoundingClientRect()
    const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>9)drag.slide=true
    if(drag.slide){
      if(drag.id.startsWith('cup'))anim.drag={i:+drag.id.at(-1),x,y}
      else anim.active=x<.5?0:1
      redraw()
    }
    return {x,y}
  }
  const release=()=>{
    if(!drag)return
    drag=anim.drag=null;anim.active=ready(g)?-1:g.active;redraw()
  }
  d.addEventListener('pointermove',follow,true)
  d.addEventListener('pointercancel',release,true)
  d.addEventListener('lostpointercapture',release,true)
  d.addEventListener('pointerup',e=>{
    if(!drag||drag.pointer!==e.pointerId)return
    e.preventDefault();e.stopImmediatePropagation()
    const {x,y}=follow(e),{id,slide}=drag
    release()
    if(!current())return repaint()
    if(!slide)return action(id)
    if(x<0||x>1||y<0||y>1)return
    const a=Number(x>=.5)
    if(id.startsWith('cup')){if(a!==+id.at(-1))action('swap');return}
    if(total(g.cups[a])===3)return
    const h=stepTable(stepTable(g,'cup'+a),id)
    if(save(h))play('clink')
    repaint()
  },true)
  return {load,close,paint,action,cancel,get active(){return active},get due(){return s?.due||0}}
}

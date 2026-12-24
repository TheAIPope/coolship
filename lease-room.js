import {farmStage} from './farm-stage.js'
import {fresh,play as take,leaseKey,readLease,offer,leaseTurns,size,available,reserved,options,tag,contract,judges,tasting,scout,deposit,payment,millLots,sundayGlass,canShare,returnTip} from './lease.js'
import {overhead,preview,seasons} from './sim.js'
import './lease.css'

const btn=(id,label,cls='',disabled=false,attrs='')=>'<button type="button" class="'+cls+'" data-lease="'+id+'" '+(disabled?'disabled':'')+' '+attrs+'>'+label+'</button>'
const big=(id,label,disabled=false)=>btn(id,label,'lf-main gold',disabled)
const note=text=>'<small>'+text+'</small>'
const num=id=>String(id).padStart(2,'0')
const money=n=>'Fr '+n.toLocaleString('en-US')
const delta=n=>(n<0?'−':'+')+money(Math.abs(n))
const buyText=b=>b.name==='Empty'?'Empty':b.name
const read=()=>{try{return localStorage.getItem(leaseKey)}catch{return null}}
const seed=()=>Math.floor(Math.random()*4294967296)
const person=n=>'<i class="lf-person" style="--face:'+['Mieke','Jules','Léa'].indexOf(n)+'"></i>'
const stepName=t=>seasons[t%4]+' '+(1900+Math.floor(t/4))
const final=s=>s.turn===leaseTurns
const count=(arr,id)=>arr.filter(x=>x===id).length
export function leaseRoom({icon,svg,sound,toggleSound,play,stopWalk}){
  const d=document.createElement('dialog')
  d.id='lease'
  d.setAttribute('aria-label','Save the Farm')
  document.body.append(d)
  let shareId,mill
  let s,draft,raw,back,stage,issue='',list,quote,selection,comparison,damaged
  const find=q=>d.querySelector(q)
  const has=id=>list.some(x=>x.action===id)
  function save(){
    if(raw!==read()){
      issue='A newer game was saved in another tab. Reopen to continue it.'
      return false
    }
    const value=JSON.stringify({seed:s.seed,actions:s.actions,draft,comparison})
    try{localStorage.setItem(leaseKey,value);raw=value}
    catch{issue='This browser could not save the game.'}
    return true
  }
  function leave(notify=true){
    if(!d.open)return
    stage.dispose()
    stage=null
    d.close()
    d.replaceChildren()
    document.body.classList.remove('tending-night')
    const done=back
    back=null
    if(notify)done?.()
  }
  function open(done){
    if(d.open)return
    stopWalk()
    raw=read()
    const loaded=readLease(raw)
    s=loaded?.s||fresh(seed())
    draft=loaded?.draft||[]
    comparison=loaded?JSON.parse(raw).comparison:null
    if(!Number.isInteger(comparison?.cash)||comparison.cash<0||comparison.cash>100000||!['keep','sell'].includes(comparison.choice))comparison=null
    damaged=!!raw&&!loaded
    issue=damaged?'Could not read this campaign. Choose an offer to start again.':''
    selection=0
    back=done
    d.innerHTML='<div class="lf-book"><div class="lf-heading"></div><div class="lf-side"><div class="lf-scene"><div class="lf-stage"><canvas aria-label="Four oak casks"></canvas></div><div class="lf-rack"></div></div><div class="lf-log"></div></div><div class="lf-page"></div></div>'
    document.body.classList.add('tending-night')
    d.showModal()
    stage=farmStage(find('canvas'),id=>pick(id))
    show()
  }
  function header(title,sub,bar=true){
    const progress=Math.min(100,s.cash*100/s.goal)
    find('.lf-heading').innerHTML='<div class="lf-head"><div>'+note(sub)+'<h1 tabindex="-1">'+title+'</h1></div>'+
      (d.dataset.screen==='season'&&s.turn>0&&s.turn<11?btn('plan','Plan','lf-plan'):'')+
      btn('sound',svg(sound()?'sound':'mute'),'lf-round',false,'aria-label="Toggle sound"')+
      btn('quit',svg('close'),'lf-round',false,'aria-label="Save and leave"')+'</div>'+
      (bar?'<div class="lf-purse"><b>'+money(s.cash)+'</b><span><i style="width:'+progress+'%"></i></span>'+money(s.goal)+'</div>':'')+
      (issue?'<aside role="alert">'+issue+'</aside>':'')
  }
  function paint(){
    const barrels=s.barrels.slice(0,4).map(b=>({id:b.id,left:b.liters/40,max:6,name:b.name,ready:!!available(s,b),fruit:!!b.fruit,reserved:reserved(b)}))
    stage.paint({barrels,season:s.turn%4,selected:d.dataset.screen==='sunday'?shareId:selection||draft.at(-1)||0,shake:!!draft.length&&!!selection})
  }
  function rack(active){
    const done=draft.length===size(s)
    const sharing=d.dataset.screen==='sunday'
    find('.lf-rack').innerHTML=s.barrels.slice(0,4).map(b=>{
      const n=available(s,b)-(sharing?0:count(draft,b.id))
      const text=reserved(b)&&!final(s)?'Sealed':!b.liters?'Empty':b.age<4?'In '+(4-b.age)+' season'+(b.age===3?'':'s'):
        tag(b)+' · '+(final(s)?Math.min(n,4):n)
      const title=b.liters?buyText(b):'Oak '+num(b.id)
      const label='<b>'+title+'</b>'+note(text)
      if(!active)return '<span>'+label+'</span>'
      return btn('c'+b.id,label,'lf-cask'+(b.id===(sharing?shareId:selection)?' lf-picked':''),n<=0||(!sharing&&(done||!list.some(o=>o.recipe?.length))),'aria-label="'+num(b.id)+' '+title+', '+text+'"')
    }).join('')
  }
  function receipt(){
    const move=s.history.at(-1)
    if(s.actions.at(-1)?.startsWith('share:')){
      const v=s.sunday
      return (v.open?'The inn keeps lambic on Sundays! ':'One Sunday at the inn. ')+v.name+' + '+v.served+'.'
    }
    if(!move)return s.choice==='sell'?'Old Chapel sold. Two casks are free for a winter brew.':'Old Chapel is sealed. Mieke needs a lambic for her café.'
    if(move.due)return move.delivery?'Promise kept · Deposit returned · '+delta(move.income):'Missed your promise · Fr 120 deposit lost · '+delta(move.income)
    if(move.recipe)return (move.win?move.client.buyer+(move.client.regular?' returned':' ordered'):'Market sale')+' · '+move.score+' / '+move.client.target+' · '+delta(move.income)
    if(move.ids)return (move.ids.length===2?'Twin fills':'Meadow Gold')+' · Ready '+stepName(s.turn+3)+' · '+delta(move.income)
    if(move.action==='trade')return 'Mill Gold is in '+num(move.id)+'. Try it with another cask.'
    if(move.id)return num(move.id)+' now holds fruit · '+delta(move.income)
    if(move.action==='train')return 'Marie joined you. +3 taste and better contracts.'
    return 'A day on the next farm · '+delta(move.income)
  }
  function side(active,msg){
    rack(active)
    find('.lf-log').innerHTML=msg
    paint()
  }
  function intro(){
    header('Save the Farm','The De Smet family · Winter 1900',false)
    selection=3
    side(false,'03 · Old Chapel · Lucie’s last 40 litres')
    find('.lf-page').innerHTML='<div class="lf-prologue">'+
      '<h2>Three winters to keep the farm.</h2>'+
      '<p>We have '+money(s.cash)+'. The lease costs '+money(s.goal)+'. Can we earn it selling lambic to the village?</p></div>'+
      '<div class="lf-deal">'+person('Mieke')+'<div>'+note('Mieke · Café owner')+'<q>I’ll pay '+money(offer)+' for all of Old Chapel. Today.</q></div></div>'+
      btn('sell','Sell Old Chapel <b>+'+money(offer)+'</b>'+note('Free up 03 and brew two casks tonight.'),'lf-choice')+
      btn('keep','Keep it for the fair'+note('A blend with 03 can earn up to Fr 1,970.'),'lf-choice')+
      note('12 seasons · A separate game · No real waiting')
  }
  function hint(){
    const stock=s.barrels.reduce((n,b)=>n+available(s,b),0)
    if(final(s)){
      if(has('pass'))return 'No mature beer remains. The lease depends on your cash.'
      if(s.barrels.filter(b=>available(s,b)).length<2)return 'One cask left. A solo entry can earn Fr 290.'
      if(s.sunday)return 'Victor kept his word. Try 05 with your own beer.'
      return 'Four pours, two casks. Win over two fairgoers.'
    }
    if(stock<3){
      if(s.turn===11&&s.sunday)return 'Victor brings '+s.sunday.kept+' for the fair next season.'
      if(s.turn===11&&has('trade')&&reserved(s.barrels[2]))return 'Old Chapel needs a partner. Buy Mill Gold before the fair.'
      if(has('brew'))return 'Short on beer. Brew now for '+stepName(s.turn+4)+'.'
      if(has('trade'))return 'Buy Mill Gold for next season or take a paid job.'
      return 'The casks need time. Take a workday to earn cash.'
    }
    if(!s.turn)return 'Tap 01, then 02 twice. Or use this winter to brew.'
    if(s.booking?.turn===s.turn)return 'Match the request and reach the target to keep your promise.'
    if(contract(s).regular)return contract(s).buyer+' came back after Sunday. Your bonus includes Fr '+returnTip+' extra.'
    if(s.turn===1&&!s.booking)return 'Tap three pours to sell or open Plan to book ahead.'
    if(s.turn===11)return 'Last order. Save two casks for the winter fair.'
    const twins=s.barrels.filter(b=>b.age===4&&b.fills>0)
    if(twins.length===2)return 'Same brew, different oak. '+twins.map(b=>num(b.id)+' scores '+preview(s,{[b.id]:40}).score).join(' · ')
    if(has('brew')&&stock<=6)return 'Running low. Brew this winter for next year.'
    if(s.offer&&s.turn===2&&list.some(o=>o.action.startsWith('fruit:')))return 'Léa has cherries. Add fruit today for the autumn order.'
    if(s.turn===8&&has('brew'))return 'Last brew day. This fill will be ready for the fair.'
    return 'Tap three pours. A match adds 13 to your taste score.'
  }
  function glass(id,i){
    const b=s.barrels[id-1]
    const tone=!b?'':b.fruit?'ruby':reserved(b)||tag(b)==='Deep'?'dark':tag(b)==='Bright'?'golden':'amber'
    const label='<i class="lf-beer '+tone+'">'+(id?num(id):'')+'</i>'
    return id?btn('remove'+i,label,'lf-sample',false,'aria-label="Remove pour from '+num(id)+'"'):'<span class="lf-sample">'+label+'</span>'
  }
  function visitLink(){
    if(final(s)){
      if(!s.sunday)return ''
      const left=4-count(draft,5)
      return btn('c5','05 · Victor’s '+s.sunday.kept+' <b>'+left+(left===1?' pour':' pours')+'</b>','lf-invite lf-loan'+(selection===5?' lf-picked':''),!left||draft.length>=4)
    }
    if(!s.sunday)return canShare(s)?btn('sunday','Blend with Victor <b>Sunday at the inn ›</b>','lf-invite'):''
    return btn('sunday',s.sunday.friends.length+(s.sunday.friends.length===1?' regular':' regulars')+' <b>'+s.sunday.kept+' for the fair ›</b>','lf-invite')
  }
  function sunday(){
    const past=s.sunday
    header('Sunday at the inn','Victor · Village blender',false)
    const visit=past||sundayGlass(s,shareId,mill)
    side(!past,past?visit.name+' + '+visit.served+' · '+stepName(visit.turn):
      visit?'“'+visit.notes+'”':'“I’ve two casks. Let’s share one today and save the other for the fair.”')
    const lots=millLots(s)
    const buttons=lots.map((b,i)=>btn('mill'+i,b.name+note(i?'Dry · Toasted oak':'Bright · Pear'),
      'lf-choice'+(mill===i?' lf-chosen':''),false,'aria-pressed="'+(mill===i)+'"')).join('')
    const company=(visit?.guests||['Mieke','Jules','Léa'].map((name,i)=>({name,wants:['Fruit','Dryness','Balance'][i]}))).map(g=>
      '<div class="'+(g.likes?'lf-yes':'')+'">'+person(g.name)+'<div>'+g.name+note((g.likes?'✓ ':'')+g.wants)+'</div></div>').join('')
    const message=!visit?(shareId?'Now choose one of Victor’s casks.':mill!==null?'Now tap a barrel from your rack.':'Tap one of your barrels and one of Victor’s.'):
      past?visit.open?'The inn now serves our lambic every Sunday.':'We poured together for one Sunday.':
      visit.open?visit.friends.length+' would return. '+visit.kept+' waits for the fair.':
      (visit.friends[0]?'Only '+visit.friends[0]+' would return. ':'No one would return. ')+visit.kept+' waits for the fair.'
    const page=find('.lf-page')
    const reset=visit&&draft.length&&count(draft,shareId)>=available(s,s.barrels[shareId-1])
    page.innerHTML=(past?'<p>'+visit.notes+'</p>':'<p>Bring two guests back and the inn will serve lambic every Sunday.</p>'+
      '<div class="lf-mill">'+buttons+'</div>')+
      '<div class="lf-company">'+company+'</div>'+
      '<div class="lf-tip" aria-live="polite">'+message+'</div>'+
      (past?note('Victor is keeping '+visit.kept+' for the fair. Regulars pay Fr '+returnTip+' extra per order.'):
        note(reset?'Sharing the last pour clears your trial glass.':'No workday spent · Regulars pay Fr '+returnTip+' extra per order.'))+
      '<div class="lf-buttons">'+(past?'':big('share',visit?'Share 40 L of '+visit.name:'Share 40 L',!visit))+
        btn('back',past?'Back to my glass':'Later','lf-more')+'</div>'
  }
  function desk(){
    const end=final(s),c=contract(s)
    const complete=draft.length===size(s)
    quote=tasting(s,draft)
    const shortage=!end&&!list.some(x=>x.recipe)
    const main=shortage&&has('brew')?'brew':shortage&&has('trade')?'trade':shortage?'work':''
    const solo=end&&s.barrels.filter(b=>available(s,b)).length<2
    const due=s.booking?.turn===s.turn
    const cards=(quote?.votes||judges(s)).map(v=>'<span class="'+(v.win?'lf-pass':'')+'">'+note(v.name+' · '+(v.wants==='Fresh fruit'?'Fruit':v.wants))+'<b>'+(v.score??'–')+'</b> / '+v.target+'</span>').join('')
    let response=hint(),action=end?'Enter the fair':'Sell this blend'
    if(quote&&end){
      response=solo?'Solo entry · One happy guest earns Fr 290.':quote.single?'Mix in another cask for the full prize.':
        quote.won>=2?quote.won+' guests would order'+(quote.kept?' · Fr 490 reserve bonus':'')+'.':'Try another mix. You need two orders.'
      if(complete){
        response=(quote.single?'Solo entry · ':quote.won+(quote.won===1?' order · ':' orders · '))+(quote.kept&&quote.win?'With 03 · '+money(s.cash+quote.prize):'Total '+money(s.cash+quote.prize))
        action='Enter for '+money(quote.prize)
      }
    }else if(quote){
      response=quote.score+' / '+c.target+(quote.match?' · +13 match':'')+(s.trained?' · +3 Marie':'')+' · '+(quote.win?'Order ready':'Market price')
      if(due)response=quote.score+' / '+c.target+' · '+(quote.delivery?'Meets promise · +Fr 350':'Misses your promise')
      if(complete)action=(quote.win?'Fill order ':'Market sale ')+delta(quote.income)
    }
    const demand=end?'<div class="lf-judges">'+cards+'</div>':
      '<div class="lf-target">'+person(c.buyer)+'<div>'+note(c.buyer+(c.regular?' ↺':'')+' · '+(due?'Promise due':money(c.bonus+(s.trained?25:0))+' bonus'))+'<h2>'+c.ask+'</h2></div><div>'+note('Target')+'<b>'+c.target+'</b></div></div>'
    const see=btn('other',icon(has('brew')?'brew':'journal')+(has('brew')?'Brew & work':s.offer&&list.some(x=>x.action.startsWith('fruit:'))?'Fruit & work':'Other work'),'lf-more')
    const workLabel=main==='work'?'Day job +Fr 60':main==='trade'?'Buy Mill Gold −Fr 370':'Brew for next year −Fr 350'
    const control=has('pass')?big('pass','Settle the lease'):
      main&&shortage?big('quick',workLabel):big('commit',action,!complete)
    const bottom=end?(has('pass')?'No entry · Fr 0 prize':solo?'One barrel · Up to Fr 290':
        'Two guests · Two casks · Up to '+money(reserved(s.barrels[2])?1970:1480)):
        s.booking?.delivered===null?(due?(quote?.delivery?'Deposit included in the price':'Deposit at risk · Fr 110 upkeep included'):'Booked · '+stepName(s.booking.turn)+' · '+s.booking.ask):
        'One action per season · Fr '+overhead+' upkeep included'
    find('.lf-page').innerHTML=(end?visitLink():'')+demand+
      '<div class="lf-trial">'+(!shortage&&!has('pass')?Array.from({length:size(s)},(_,i)=>glass(draft[i],i)).join('')+btn('undo','Undo','lf-undo',!draft.length):icon('time')+'<span>'+(end?'No beer to enter':'Fewer than three pours left')+'</span>')+'</div>'+
      '<div class="lf-tip" aria-live="polite">'+response+'</div>'+
      '<div class="lf-buttons">'+control+(!end?see:'')+'</div>'+note(bottom)+(end?'':visitLink())
    const quick=find('[data-lease=quick]')
    if(quick)quick.dataset.move=main
  }
  function season(){
    header(final(s)?'Winter fair':stepName(s.turn),final(s)?'Save the Farm · Final blend':(leaseTurns-s.turn)+(s.turn===11?' season left':' seasons left')+' · '+s.wins+' filled')
    const progress=s.cash>=s.goal?'Lease covered':money(s.goal-s.cash)+' short'
    side(true,final(s)?progress+(has('pass')?' · No prize available':s.cash>=s.goal?' · Can we bring everyone back?':' · Win a prize to close the gap.'):receipt())
    desk()
  }
  function plan(){
    header('Upcoming orders',stepName(s.turn)+' · Plan ahead')
    const future=scout(s)
    const info=s.booking?(s.booking.delivered===null?'Booked · '+stepName(s.booking.turn)+' · '+s.booking.ask:s.booking.delivered?'Booking complete. You earned Fr 230 extra.':'The buyer kept your deposit.'):
      'Match the request and reach the target for Fr '+payment+' back.'
    side(false,info)
    const cards=future.map(o=>{
      const flag=o.canBook?'Reserve':s.booking?.turn===o.turn?'Booked':s.booking?o.buyer:'Walk-in only'
      const label=stepName(o.turn)+' <b>'+flag+'</b>'+note(o.ask+' · Target '+o.target)
      return o.canBook?btn(o.action,label,'lf-choice'):'<div class="lf-choice lf-closed">'+label+'</div>'
    }).join('')
    find('.lf-page').innerHTML=(s.booking?'':'<p>'+(s.cash>=deposit?future.some(o=>o.canBook)?'Tap Reserve to put down Fr '+deposit+'.':'No safe booking yet. Try next season.':'You need Fr '+deposit+' to book.')+'</p>')+
       cards+btn('back','Back to my glass','lf-more')+note('Booking takes no time. Miss it and the deposit is lost.')
  }
  function describe(o){
    if(o.action==='trade')return ['Buy Mill Gold','120 L ready next season in '+num(o.id)+'.']
    if(o.action==='train')return ['Train Marie','+3 taste. Win Fr 25 more per order.']
    if(o.action==='work')return ['Take a day job','Keep your beer and earn a wage.']
    if(o.ids)return [o.ids.length===2?'Split a brew':'Brew Meadow Gold',o.ids.map(num).join(' & ')+' · '+240*o.ids.length+' L ready '+stepName(s.turn+4)]
    return ['Fruit '+num(o.id)+' · '+buyText(s.barrels[o.id-1]),s.offer.name+' · The whole cask changes.']
  }
  function other(){
    header('One day to spend',stepName(s.turn)+' · '+s.weather)
    side(false,s.booking?.turn===s.turn?'Taking a job forfeits your Fr 120 deposit.':s.turn===11&&has('trade')?'Mill Gold arrives in time for the fair. Prices include upkeep.':'Any job ends the season. Prices include Fr 110 upkeep.')
    const jobs=list.filter(x=>!x.recipe).sort((a,b)=>(b.ids?.length||0)-(a.ids?.length||0))
    const entries=jobs.map(o=>{
      const [name,info]=describe(o)
      return btn(o.action,name+' <b>'+delta(o.income)+'</b>'+note(info),'lf-choice')
    }).join('')
    find('.lf-page').innerHTML=entries+btn('back','Back to my glass','lf-more')
  }
  function result(){
    const r=s.result
    const finalMix=[...new Set(r.names)].join(' + ')
    header(r.win?'We keep the farm!':'The lease slips away','Winter 1903 · '+s.wins+(s.wins===1?' order filled':' orders filled'))
    selection=r.kept?3:0
    side(false,finalMix||'No beer entered in the fair')
    const gap=Math.abs(s.cash-s.goal)
    const phrase=r.win?money(gap)+' to spare':money(gap)+' short'
    const old=r.kept&&r.fair?'Old Chapel earned Fr 490 extra.':s.choice==='sell'?'Selling Old Chapel gave you Fr 690.':r.single?'Old Chapel needed a partner for the big prize.':'You kept Old Chapel. It missed the bonus.'
    const prev=comparison?'<p class="lf-compare">'+(comparison.choice==='sell'?'Sold':'Kept')+' 03 last time · '+money(comparison.cash)+' · '+delta(s.cash-comparison.cash)+' this run</p>':''
    const tip=s.sunday?(s.sunday.open?(r.win?'Every Sunday, Mieke chalks both our names beside “lambic”.':'Even after our doors close, Victor keeps lambic on the Sunday table.'):'The inn gave us one Sunday. Can your next blend bring two people back?'):
      r.win?'Can you keep the farm and get lambic on the Sunday table too?':r.single||!r.recipe.length?'Blend with Victor. He’ll save a cask for the fair.':
      !s.trained?'Train Marie to help with sales and the final blend.':'Try another vintage or change when you brew.'
    find('.lf-page').innerHTML='<div class="lf-result">'+icon(r.win?'key':'time')+'<h2>'+phrase+'</h2>'+
       note(r.won+' of 3 guests · '+money(r.prize)+' prize')+'</div><p>'+old+' '+tip+'</p>'+prev+
       big('retry','Retry this vintage')+btn('fresh','Play a different vintage','lf-more')
  }
  function show(screen){
    const view=screen||(s.result?'result':!s.choice?'offer':final(s)?'fair':'season')
    d.dataset.turn=s.turn
    d.dataset.screen=view
    list=options(s)
    if(view==='offer')intro()
    else if(view==='plan')plan()
    else if(view==='sunday')sunday()
    else if(view==='other')other()
    else if(view==='result')result()
    else season()
    d.scrollTop=0
    find('h1')?.focus({preventScroll:true})
  }
  function redraw(){
    save()
    if(issue){show();return}
    rack(true);paint();desk()
  }
  function pick(id){
    if(d.dataset.screen==='sunday'&&!s.sunday){
      const b=s.barrels[id-1]
      if(!available(s,b)){
        find('.lf-log').textContent=reserved(b)?'Old Chapel is sealed for the fair.':b.liters?'That cask needs more time.':'That cask is empty.'
        return
      }
      shareId=id
      play('measure');sunday()
      return
    }
    selection=id
    if(!['season','fair'].includes(d.dataset.screen)){
      const b=s.barrels[id-1]
      find('.lf-log').textContent=num(id)+' · '+(b.liters?b.name+' · '+b.liters+' L · '+tag(b):'Empty · '+b.wood)
      paint()
      return
    }
    if(!list.some(o=>o.recipe?.length)){
      find('.lf-tip').textContent=hint()
      paint()
      return
    }
    if(!tasting(s,[...draft,id])){
      const b=s.barrels[id-1]
      find('.lf-tip').textContent=draft.length>=size(s)?'Remove a pour to change the mix.':reserved(b)?'Old Chapel is sealed until the fair.':
        !b.liters?'Empty oak. Refill it on a cold night.':b.age<4?'Ready '+stepName(s.turn+4-b.age)+'.':'Every available measure is in your glass.'
      paint()
      return
    }
    draft.push(id)
    play('measure')
    redraw()
  }
  function choose(id,el){
    if(id==='quit')return leave()
    if(id==='sound'){toggleSound();el.innerHTML=svg(sound()?'sound':'mute');return}
    if(raw!==read()){
      issue='Another tab advanced this farm. Reopen for the latest season.'
      show()
      return
    }
    if(id==='retry'||id==='fresh'){
      comparison=id==='retry'?{cash:s.cash,choice:s.choice}:null
      s=fresh(id==='retry'?s.seed:(s.seed+1+Math.floor(Math.random()*0xffffff))>>>0)
      draft=[];selection=0
      save();show()
      return
    }
    if(/^c[1-5]$/.test(id))return pick(+id[1])
    if(id==='sunday'){
      shareId=s.sunday?.id||0
      mill=null
      play('open');show('sunday');return
    }
    if(id==='mill0'||id==='mill1'){
      mill=Number(id.at(-1))
      play('measure');sunday();return
    }
    if(id==='share'){
      if(!take(s,'share:'+shareId+mill))return
      if(!tasting(s,draft))draft=[]
      selection=0
      play(s.sunday.open?'bell':'clink');save();show();return
    }
    if(id==='plan'){play('open');show('plan');return}
    if(id.startsWith('pledge:')){
      if(take(s,id)){play('bell');save();show()}
      return
    }
    if(id==='other'||id==='back'){play('open');show(id==='other'?'other':undefined);return}
    if(id==='undo'||id.startsWith('remove')){
      draft.splice(id==='undo'?-1:Number(id.slice(6)),1)
      selection=0
      play('close');redraw()
      return
    }
    const action=id==='quick'?el.dataset.move:id==='commit'?'pour:'+draft.join(''):id
    if(!take(s,action))return
    play(s.result?(s.result.win?'release':'close'):action==='sell'?'uncork':action==='keep'?'bell':action.startsWith('pour:')?'clink':action==='train'?'discovery':'advance')
    draft=[];selection=0
    if(damaged){issue='';damaged=false}
    save();show()
  }
  d.addEventListener('click',e=>{
    const el=e.target.closest('[data-lease]')
    if(el&&!el.disabled)choose(el.dataset.lease,el)
  })
  d.addEventListener('cancel',e=>{e.preventDefault();if(['other','plan','sunday'].includes(d.dataset.screen))show();else leave()})
  return {open,leave,get active(){return d.open}}
}

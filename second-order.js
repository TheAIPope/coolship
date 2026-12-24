import {preview,release,seasons,tasting} from './sim.js'
import {pending} from './bequests.js'
import {identity} from './cooper.js'
import {glassKey} from './house.js'

// One shared table. The previous guests' favourite is always a real release.
// The dish changes with the available beer, so even a retired barrel can be
// remembered without requiring another bottle from it.
const courses=[
  [2,1,'Pear tart','more fruit','Window Seat','The pears are from our own tree.','Adèle photographed the empty plates. Nobody waited for the picture.'],
  [5,1,'Chicory in cream','a drier finish','The Long Table','I’ve been a little generous with the cream.','We opened the windows and passed the dish back for thirds.'],
  [1,1,'Wild mushrooms','more wild hay','After Rain','The chanterelles smell like the woods after rain.','The forager asked if you knew his corner of the woods.'],
  [0,-1,'Waterzooi','a gentler bite','Sunday China','I’m making Mother’s chicken stew.','Mother hid a bottle in the pantry for Sunday.'],
  [3,1,'Smoked eel','more toasted oak','At the Lock','The eel came up on this morning’s barge.','The bargeman stayed so late we gave him a bed.'],
  [4,1,'Warm waffles','a little more sweetness','The Waffle Iron','The jam has turned out rather tart.','Even the cook came out to ask for a glass.'],
  [0,1,'Brown shrimp croquettes','a sharper bite','Across the Dunes','I’m serving them hot from the pan.','The fishmonger kept your cork in his apron pocket.'],
  [3,-1,'Fresh curd cheese','less oak','Milk Cart','There’s nothing in the curds but salt and chives.','Our dairyman brought a second round of curds on the house.'],
  [4,-1,'Beef with gingerbread','less sweetness','Slow Fire','The gingerbread has melted right into the gravy.','For once nobody asked me for mustard.'],
  [1,-1,'Steamed mussels','less wild hay','Low Tide','We’re steaming them with celery.','My nephew filled a mussel shell with beer and made us all toast.'],
  [2,-1,'Onion soup','less fruit','The Night Stove','The onions have been on the stove since dawn.','The night watch came in for soup and stayed to sing.'],
  [5,-1,'Rye bread and butter','a softer finish','First Loaf','We’re cutting into the first loaf of the day.','By the time I sat down only the heels were left.']
].map(([axis,sign,dish,ask,label,line,reply],index)=>({axis,sign,dish,ask,label,line,reply,index}))
const changes=[['Gentler','Sharper'],['Less hay','More hay'],['Less fruit','More fruit'],
  ['Less oak','More oak'],['Less sweet','Sweeter'],['Softer','Drier']]
const number=id=>String(id).padStart(2,'0')
const when=t=>seasons[t%4]+' '+(1900+Math.floor(t/4))
const usable=r=>r?.name&&r.profile?.length===7&&r.profile.every(Number.isFinite)&&Number.isInteger(r.turn)
const cooked=s=>new Set(s.releases.filter(r=>r.supper).map(r=>r.supper.dish))

export function invitation(s){
  if(s.guidance||!s.releases.length)return
  const last=s.releases.find(r=>r.supper&&usable(r))
  // Take the first family release even if a more recent sale was just made.
  const source=last||s.releases.find(r=>r.tribute&&usable(r))||s.releases.slice().reverse().find(usable)
  if(!source)return
  const count=last?.supper.visit??0,due=last?.supper.due??source.turn+1
  return {source,count,due,ready:s.turn>=due}
}

function recipe(s,first,other){
  if(first.liters<20)return
  const amounts={[first.id]:20,[other.id]:10}
  return {amounts,extra:first.id,beer:preview(s,amounts)}
}

// Two small samples with a choice of which to repeat. First prefer a real
// contrast where changing only the final pour can answer the invitation.
export function supperMenu(s){
  const invite=invitation(s)
  if(!invite?.ready)return
  const {source,count}=invite
  const sealed=new Set(pending(s))
  // No fresh wort goes to supper. Louise waits if all her candidates
  // would cost the farm its reputation, even if she likes their flavour.
  const stock=s.barrels.filter(b=>b.liters>=10&&b.age>=4&&!sealed.has(b))
  const pairs=[]
  for(const a of stock)for(const b of stock)if(a.id<b.id){
    const trials=[recipe(s,a,b),recipe(s,b,a)].filter(Boolean)
    if(trials.length)pairs.push({a,b,trials})
  }
  if(!pairs.length)return {...invite,partners:[]}
  const sound=t=>t.beer.score>=61
  const viable=pairs.flatMap(p=>p.trials.filter(sound))
  if(!viable.length)return {...invite,partners:[],unbalanced:true}
  const ranks=[],tried=cooked(s)
  for(const course of courses){
    const {axis,sign,index}=course
    const distance=t=>sign*(t.beer.profile[axis]-source.profile[axis])
    const peak=Math.max(...viable.map(distance))
    if(peak<1)continue
    const target=Math.min(peak,4)
    const wins=t=>sound(t)&&distance(t)>=target
    const split=pairs.filter(p=>p.trials.some(wins)&&p.trials.some(t=>distance(t)<target))
    const repeat=source.supper?.dish===course.dish
    // Break ties in table order. Avoid serving the same dish twice in a row.
    const rank=(split.length?80:0)+Math.min(peak,9)-(repeat?120:0)-(tried.has(course.dish)?10:0)
    ranks.push({course,wins,split,rank,offset:(index-count+courses.length)%courses.length})
  }
  const selected=ranks.sort((a,b)=>b.rank-a.rank||a.offset-b.offset)[0]
  // Rounding may make every combination identical to the last bottle.
  const course=selected?.course??courses[count%courses.length]
  const wins=selected?.wins??sound
  const original=b=>source.sources?.some(c=>(c.oakId??c.id)===identity(b))
  const priority=b=>Number(original(b))*4+Number(b.liters>=20)*2+Number(b.id===4)
  const shortlist=selected?.split.length?selected.split:pairs.filter(p=>p.trials.some(wins))
  const base=shortlist.flatMap(p=>[p.a,p.b]).sort((a,b)=>priority(b)-priority(a))[0]
  const choices=pairs.filter(p=>p.a===base||p.b===base).map(p=>{
    const b=p.a===base?p.b:p.a
    const good=p.trials.filter(wins)
    const contrast=good.length>0&&good.length<p.trials.length
    return {b,trials:p.trials,good:good.length,contrast}
  })
  choices.sort((a,b)=>Number(b.contrast)-Number(a.contrast)||Number(!!b.good)-Number(!!a.good))
  const lead=choices[0]
  const second=choices.slice(1).sort((a,b)=>Number(b.contrast)-Number(a.contrast)||
    Math.abs(b.b.profile[course.axis]-lead.b.profile[course.axis])-Math.abs(a.b.profile[course.axis]-lead.b.profile[course.axis]))[0]
  const partners=[lead,second].filter(Boolean).sort((a,b)=>a.b.id-b.b.id)
  if((s.seed+count)%2)partners.reverse()
  const ask=selected?course.ask:'a glass like the last one'
  return {...invite,base,partners,course,ask,wins}
}

function taste(s,menu,partner,extra){
  const path=menu?.partners.find(p=>p.b.id===partner)
  const t=path?.trials.find(t=>t.extra===extra)
  if(!t)return
  const {source,base,course,count,wins}=menu
  const accepted=wins(t)
  const bonus=accepted?40+10*Math.min(count,4):0
  const tip=accepted&&t.beer.score>=60?1:0
  const price=t.beer.price+bonus
  const rep=Math.min(100-s.rep,t.beer.rep+tip)
  // A change of fill, stock, vintage, brewer or offer invalidates an open
  // confirmation, even when the replacement happens to taste the same.
  const stamp=JSON.stringify([s.seed,s.turn,s.house.active,s.releases.length,count,course.index,
    source.name,source.profile,base.id,partner,extra,price,rep,
    ...[base,path.b].map(b=>[glassKey(b),b.liters,b.profile])])
  return {...t,accepted,bonus,tip,price,rep,ticket:{stamp,partner,extra}}
}

export function trialSupper(s,partner,extra){
  return taste(s,supperMenu(s),partner,extra)
}

export function serveSupper(s,ticket,label){
  const menu=supperMenu(s)
  const t=taste(s,menu,ticket?.partner,ticket?.extra)
  if(!t?.accepted||ticket.stamp!==t.ticket.stamp)throw Error('Taste this pair again before sending it to Louise.')
  const {course,source,ask,count}=menu
  const name=String(label??'').trim().slice(0,36)||course.label
  release(s,t.amounts,name,{bonus:t.bonus,tip:t.tip})
  const sale=s.releases[0]
  const due=s.turn+(count%2?2:1)
  sale.supper={visit:count+1,due,original:source.name,ask,dish:course.dish,reply:course.reply,bonus:t.bonus}
  const note=when(s.turn)+' · Louise took “'+sale.name+'” for '+course.dish.toLowerCase()+'. She’ll be back in '+when(due)+'.'
  s.log.unshift(note)
  for(const b of s.barrels)if(t.amounts[b.id])b.history.unshift(note)
  return sale
}

export function secondOrder({game,$,show,esc,row,icon,foot,act,date,money,sign,play,commit}){
  let draft
  const ready=()=>!!invitation(game())?.ready
  function link(){
    const invite=invitation(game())
    if(!invite)return ''
    const title=invite.ready?'Louise’s table':'Louise’s next supper'
    return row('supper',title,(invite.ready?'A twist on “':'Back in '+date(invite.due)+' · “')+esc(invite.source.name)+'”',icon('mail'),invite.ready?'supper-call':'')
  }
  const page=(body,back='market')=>show('Louise’s table','<div class="supper">'+body+'</div>',{art:'mail',back})
  const letter=(stamp,text)=>'<div class="bequest-paper supper-note"><small>'+stamp+'</small><p>“'+esc(text)+'”</p></div>'
  const bookLink=()=>row('supper-book','Her recipe book',cooked(game()).size+' of '+courses.length+' dishes',icon('journal'))
  function book(){
    const s=game(),count=cooked(s).size
    const heading=count===courses.length?'My whole kitchen, in your bottles':count+' of '+courses.length+' dishes'
    const pages=s.releases.map((r,i)=>{
      const order=r.supper
      if(!order)return ''
      const text=order.due>s.turn?'I’ll tell you how it went in '+date(order.due)+'.':order.reply
      return '<article>'+letter(esc(order.dish)+' · '+date(r.turn),text)+
        row('archive:'+i,esc(r.name),esc(r.maker)+' · '+esc(r.notes?.split('.')[0]||r.style),icon('blend'))+'</article>'
    })
    page('<h3>'+heading+'</h3>'+pages.join(''),'supper')
  }
  function open(){
    draft=undefined
    const s=game(),i=invitation(s)
    if(!i)return
    const {source,count}=i
    if(!i.ready){
      const last=source.supper
      return page(letter('Louise Maes · '+date(source.turn),last?
        'I’m taking “'+source.name+'” home for '+last.dish.toLowerCase()+'. I’ll tell you how it went in '+date(i.due)+'.':
        'I tucked a bottle of “'+source.name+'” in my basket. See you in '+date(i.due)+'!')+
        (count?'<small>'+count+' '+(count===1?'supper':'suppers')+' together · '+count*40+' bottles</small>'+bookLink():'')+
        foot(act('close','Back to the cellar'),act('advance','Next season','gold')))
    }
    const m=supperMenu(s)
    const birthday=s.lastCase
    const recall=birthday?.settled&&!s.releases.slice(0,s.releases.length-birthday.sale).some(r=>r.supper)
    const greeting=recall?(birthday.hold?'Adèle kept the cork from “'+birthday.label+'”.':'I remember “'+birthday.label+'” went to the merchant. I came early this time.'):count?'Remember “'+source.name+'”? '+source.supper.reply:'I’m Adèle’s sister. We shared “'+source.name+'” at my table.'
    if(!m.partners.length)return page(letter('Louise Maes',greeting+' I can wait until the beer is ready.')+
      (m.unbalanced?'<p>None of these pairs is ready for a supper release. Let another brew mature and try again.</p>':
        '<p>She needs 20 L from one barrel and 10 L from another, each at least a year old. Promised barrels stay sealed.</p>')+
      (count?bookLink():'')+foot(act('cellar','See barrels'),act('brew','Brew','gold')))
    const {base,course,ask}=m
    const prompt=greeting+' '+course.line+' Could we try '+ask+' this time?'
    const aromas=m.partners.map(({b})=>tasting(b).split('.')[0].split(' and '))
    const sameNose=aromas.length===2&&aromas[0][0]===aromas[1][0]
    const sample=m.partners.map(({b},i)=>{
      const d=b.profile[course.axis]-base.profile[course.axis]
      const hint=d?changes[course.axis][Number(d>0)]+' than '+number(base.id):'Similar to '+number(base.id)
      const nose=aromas[i][sameNose?1:0]||aromas[i][0]
      return row('supper-pair:'+b.id,number(b.id)+' · '+esc(b.name||b.batch.split(' · ')[0]),hint+(nose.length<23?' · '+esc(nose):''),icon('blend'))
    }).join('')
    const bottle=esc(source.maker||'The family')+' · '+date(source.turn)
    page('<div class="supper-invite">'+letter('Louise Maes · '+course.dish,prompt)+
      '<small>'+bottle+' · '+esc(source.notes?.split('.')[0]||source.style)+'</small></div>'+
      '<div class="supper-choice"><h3>Pick a partner for '+number(base.id)+'</h3><small>Free samples · She’ll buy 40 bottles</small>'+sample+(count?bookLink():'')+'</div>')
  }
  function pour(id,extra){
    const s=game(),m=supperMenu(s)
    const path=m?.partners.find(p=>p.b.id===id)
    if(!path)return open()
    const {base,course,ask}=m,b=path.b,t=taste(s,m,id,extra)
    const actions=[base,b].map((barrel,i)=>{
      const d=barrel.profile[course.axis]-(i?base:b).profile[course.axis]
      const fits=path.trials.some(x=>x.extra===barrel.id)
      const hint=fits?d?changes[course.axis][Number(d>0)]:'Similar':'Under 20 L'
      return act('supper-pour:'+(10*id+barrel.id),'<strong>'+number(barrel.id)+'</strong>'+hint,extra===barrel.id?'chosen':'',!fits)
    }).join('')
    const tray=[base.id,b.id,t?.extra].map((n,i)=>'<span class="'+(n?'filled':'')+'" style="--delay:'+i*.07+'s;--x:'+(((n||1)-1)%3*50)+'%;--y:'+(n>3?100:0)+'%">'+(n?number(n):'?')+'</span>').join('')
    const tasteNote=t?t.beer.notes:preview(s,{[base.id]:10,[id]:10}).notes
    let hint='Which cask gets the last pour?'
    if(t)hint=t.accepted?'That’s the one. Can I take it home?':
      (t.beer.score<61?'A little rough. ':'Almost. ')+(path.good?'Try the last pour from '+number(path.trials.find(m.wins).extra)+'.':
        'Try '+number(m.partners.find(p=>p.good).b.id)+' as the partner instead.')
    draft=t?.accepted?{s,t}:null
    play(t?.accepted?'discovery':'pour')
    page('<div class="supper-glass"><small>'+course.dish+' · Louise wants '+ask+'</small>'+
      '<div class="supper-tray" aria-label="Trial glass">'+tray+'</div>'+
      '<p>'+tasteNote+'</p></div><div class="supper-choice"><h3 role="status">“'+hint+'”</h3>'+
      '<div class="supper-pours">'+actions+'</div><small>Samples are free. Change either choice.</small>'+
      foot(act('supper','Change pair'),act('supper-check','Review order','gold',!t?.accepted))+'</div>','supper')
  }
  function check(){
    if(!draft||draft.s!==game())return open()
    const {s,t}=draft,m=supperMenu(s)
    if(!m?.course)return open()
    const amounts=Object.entries(t.amounts).map(([id,n])=>n+' L from '+number(id)).join(' + ')
    const rep=t.rep?' · '+sign(t.rep)+' reputation':''
    page('<small>'+m.course.dish+' · '+t.beer.bottles+' bottles</small>'+
      '<h3>'+amounts+'</h3><p>'+t.beer.notes+'</p>'+
      '<label>Write her label<input id="supper-label" maxlength="36" value="'+m.course.label+'"></label>'+
      '<p>'+money(t.price)+' including a '+money(t.bonus)+' tip'+rep+'</p>'+
      foot(act('supper-review','Taste again'),act('supper-send','Sell to Louise','gold')),'supper-review')
  }
  function review(){
    if(!draft||draft.s!==game())return open()
    const {partner,extra}=draft.t.ticket
    pour(partner,extra)
  }
  function send(){
    const input=$('#supper-label'),s=game()
    if(!input||!draft||draft.s!==s)return
    const sale=serveSupper(s,draft.t.ticket,input.value)
    draft=undefined
    commit();play('release')
    page(letter('Louise Maes · Supper '+sale.supper.visit,'I’ll save the label from “'+sale.name+'” in my recipe book. Come find me in '+date(sale.supper.due)+' to hear how it went.')+
      '<div><h3>40 bottles sold · +'+money(sale.price)+'</h3><small class="ad-earned" role="status"></small></div>'+bookLink()+foot(act('archive:0','See bottle'),act('close','Back to the cellar','gold')))
  }
  return {ready,link,actions:{supper:open,'supper-pair':id=>pour(id),'supper-pour':code=>pour(Math.floor(code/10),code%10),
    'supper-check':check,'supper-review':review,'supper-send':send,'supper-book':book}}
}

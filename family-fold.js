// The paper lives on a hook at rack 04. The beer it describes may move,
// be sold or get a new fill while the reader waits to try the recipe.
import {preview,seasons,tasting} from './sim.js'
import {glassKey} from './house.js'

const when=t=>seasons[t%4]+' '+(1900+Math.floor(t/4))
const number=id=>String(id).padStart(2,'0')
const available=s=>s.barrels.filter(b=>b.liters>=10)
const nextTurn=letter=>letter.turn+2

function clue(s){
  if(s.turn<8||s.guidance)return
  const fair=s.releases.find(r=>r.tribute)
  if(!fair)return
  const g=s.firstGlass
  if(g&&[1,3].includes(g.partner)){
    const note=g.partner===1?'pear':'wild hay'
    return {note,text:'“04 and '+number(g.partner)+'. I remember the '+note+'. '+
      (g.keep?'We kept that sharp beer when we needed the money.':'We sold that sharp beer to make room for another brew.')+'”'}
  }
  // Fair releases from earlier saves didn't record an opening glass.
  const note=(fair.profile?.[2]??0)>=(fair.profile?.[1]??0)?'pear':'wild hay'
  return {note,text:'“I found the label from our winter fair. Can we find a trace of '+note+' in the cellar again?”'}
}

const name=(s,i)=>s.house.people[i].name
const proportions=[[1,1],[2,1],[1,2]]
function mix(s,ids,ratio){
  const weights=proportions[ratio]
  if(!Number.isInteger(ratio)||!weights)return
  const amounts={[ids[0]]:10*weights[0],[ids[1]]:10*weights[1]}
  if(ids.some(id=>s.barrels[id-1].liters<amounts[id]))return
  const beer=preview(s,amounts)
  return {beer,amounts,ratio}
}

// A high fruit reading can yield lemon instead of pear if the acid
// dominates. Pick two examples using the same words the player will see.
// Prefer the original beer or the last pupil’s pour when it still works.
export function lesson(s){
  const memory=clue(s)
  if(!memory)return
  const last=s.folded, stock=available(s)
  const teacher=last?.reader??s.house.active
  const reader=s.house.active!==teacher?s.house.active:teacher===2?0:2
  const previous=last&&stock.find(b=>glassKey(b)===last.keys[1])
  const priority=b=>b===previous?3:b.id===4?2:b.id===s.firstGlass?.partner?1:0
  stock.sort((a,b)=>priority(b)-priority(a))
  const plan={memory,teacher,reader,partners:[]}
  if(stock.length<2)return plan

  // Try to offer one glass with the remembered flavour and another
  // without it. When it has faded everywhere, let them find a new note.
  const glasses=new Map()
  const choices=[]
  for(const base of stock){
    const options=[]
    for(const b of stock)if(b!==base){
      const ids=[base.id,b.id].sort((a,b)=>a-b)
      const key=ids.join('-')
      if(!glasses.has(key))glasses.set(key,mix(s,ids,0).beer.notes)
      options.push({b,notes:glasses.get(key)})
    }
    const hit=options.find(o=>o.notes.includes(memory.note))
    const first=hit||options[0]
    const second=(hit&&options.find(o=>!o.notes.includes(memory.note)))||
      options.find(o=>o.notes!==first.notes)||options.find(o=>o!==first)
    const partners=[first,second].filter(Boolean).map(o=>o.b).sort((a,b)=>a.id-b.id)
    const contrast=second&&first.notes!==second.notes
    const rank=hit?(second&&!second.notes.includes(memory.note)?4:contrast?3:2):contrast?1:0
    choices.push({base,partners,rank,found:!!hit})
    if(rank===4)break
  }
  return {...plan,...choices.sort((a,b)=>b.rank-a.rank)[0]}
}

export function tryGlass(s,id,ratio=0){
  return sample(s,lesson(s),id,ratio)
}
function sample(s,plan,id,ratio){
  if(!plan||s.folded&&s.turn<nextTurn(s.folded))return
  if(!plan.partners.some(p=>p.id===id)||(!s.folded&&ratio!==0))return
  const ids=[plan.base.id,id]
  const trial=mix(s,ids,ratio)
  return trial&&{...trial,ids}
}

// A recipe is not a reservation. Use real fill identities for the reply,
// even when a replacement cask occupies the same place on the rack.
export function readBack(s){
  const old=s.folded
  if(!old||s.turn<nextTurn(old))return
  const ids=old.keys.map(k=>s.barrels.find(b=>b.liters&&glassKey(b)===k)?.id)
  if(!ids.every(Boolean))return {text:'One of those pours is gone. I kept the recipe. Shall we find it a new partner?'}
  const trial=mix(s,ids,old.ratio)
  if(!trial)return {text:'We’re short of beer for those measures now. I kept our tasting note.'}
  const changes=trial.beer.profile.map((v,i)=>v-old.profile[i])
  const biggest=changes.reduce((best,d,i)=>Math.abs(d)>Math.abs(changes[best])?i:best,0)
  const words=[['gentler','sharper'],['less earthy','earthier'],['less fruity','fruitier'],
    ['lighter on the wood','oakier'],['less sweet','sweeter'],['softer','drier'],['simpler','more layered']]
  const diff=changes[biggest]
  const text=Math.abs(diff)<4?'I had to check the dates. It tastes almost exactly as I remember it.':
    'I followed our measures exactly. This time it’s '+words[biggest][Number(diff>0)]+'.'
  return {text,...trial,ids,canBottle:ids.every(id=>!s.barrels[id-1].promise)}
}

export function handDown(s,id,ratio,reader){
  const plan=lesson(s),trial=sample(s,plan,id,ratio)
  if(!trial)throw Error('Choose a fresh pair of pours.')
  const {teacher}=plan
  if(!Number.isInteger(reader)||!s.house.people[reader]||teacher===reader)throw Error('Choose another family member.')
  const barrels=trial.ids.map(k=>s.barrels[k-1])
  const entry=when(s.turn)+' · '+name(s,teacher)+' taught '+name(s,reader)+' a blend of '+
    barrels.map((b,i)=>proportions[ratio][i]+' × '+number(b.id)).join(' and ')+'. '+trial.beer.notes
  for(const b of barrels)b.history.unshift(entry)
  for(const index of [teacher,reader]){
    const pages=s.house.people[index].journal
    pages.unshift(entry)
    if(pages.length>50)pages.length=50
  }
  s.log.unshift(entry)
  s.folded={turn:s.turn,teacher,reader,ids:trial.ids,ratio,keys:barrels.map(glassKey),profile:trial.beer.profile.slice(),notes:trial.beer.notes}
  return s.folded
}

export function familyFold({game,show,esc,act,row,foot,icon,commit,play,review}){
  const writer=i=>esc(name(game(),i))
  function mark(s,b){
    if(b.id!==4||!clue(s)||s.folded&&s.turn<nextTurn(s.folded))return ''
    return '<i class="fold-letter" aria-hidden="true"></i>'
  }
  function link(id){
    const s=game()
    if((id!=null&&id!==4)||!clue(s))return ''
    const last=s.folded
    const title=last?s.turn<nextTurn(last)?'The folded recipe':writer(last.reader)+'’s reply':'A note on barrel 04'
    return row('fold',title,last&&s.turn<nextTurn(last)?'Open in '+when(nextTurn(last)):'A family tasting · no stock used',icon('mail'),'fold-link')
  }
  function page(title,body,back='cask:4'){
    show(title,body,{art:'mail',back})
  }
  function open(){
    const s=game(),last=s.folded
    if(!clue(s))return
    if(!last)return pour()
    const ready=s.turn>=nextTurn(last)
    const recipe=last.ids.map((id,i)=>proportions[last.ratio][i]+' × '+number(id)).join(' + ')
    const record='<small>'+when(last.turn)+' · '+writer(last.teacher)+' &amp; '+writer(last.reader)+'</small><h3>'+recipe+'</h3><p>'+last.notes+'</p>'
    if(!ready)return page('The folded recipe',record+
      '<p>'+writer(last.reader)+' will try the same measures in '+when(nextTurn(last))+'. Both casks are still yours to use.</p>'+
      foot(act('close','Back to the rack','gold')))
    const reply=readBack(s)
    page('A family reply',record+
      '<div class="bequest-paper bequest-reveal"><small>'+writer(last.reader)+' · '+when(s.turn)+'</small><p>“'+reply.text+'”</p></div>'+
      (reply.beer?'<p>'+reply.beer.notes+'</p>':'')+
      (reply.canBottle&&review?row('fold-review','Review this blend','See measures and price before bottling',icon('blend')):'')+
      foot(act('close','Later'),act('fold-next','Pass it on','gold')))
  }
  function pour(code){
    const s=game(),plan=lesson(s)
    if(!plan)return
    const {base,memory,teacher,partners}=plan
    if(!partners.length)return page('The folded recipe','<p>We’ll need two casks with beer to taste together. The note can wait here.</p>'+foot(act('close','Back to the rack')))
    const id=Math.floor(code/10),trial=sample(s,plan,id,code%10)
    const first=!s.folded
    const intro=first?memory.text:'“Now it’s my turn to teach. We used to look for '+memory.note+' in this cellar.”'
    const paper='<div class="bequest-paper"><small>'+writer(teacher)+' · '+when(s.turn)+'</small><p>'+intro+'</p></div>'
    const choices=partners.map(b=>row('fold-taste:'+b.id*10,number(b.id)+' · '+esc(b.name||b.batch.split(' · ')[0]),
      tasting(b).split('.')[0],icon('blend'),id===b.id?'chosen':'')).join('')
    const ratio=trial&&!first?'<div class="fold-shares">'+['Half each','More '+number(base.id),'More '+number(id)].map((label,i)=>
      act('fold-taste:'+(id*10+i),label,trial.ratio===i?'chosen':'',!sample(s,plan,id,i))).join('')+'</div>':''
    const challenge=plan.found?'Can you find the '+memory.note+'?':'The '+memory.note+' has faded. Which taste should we pass on?'
    const reaction=trial?.beer.notes.includes(memory.note)?'There’s the '+memory.note+' again.':
      plan.found?'Keep this one or try for '+memory.note+'.':'A new taste for the family book.'
    const result=trial?'<div role="status" class="fold-result"><small>'+number(base.id)+' + '+number(id)+' · Trial glass</small><p>'+trial.beer.notes+'</p><small>'+reaction+'</small></div>'+
      '<h3>Teach this glass to…</h3><div class="fold-people">'+s.house.people.map((p,i)=>i===teacher?'':act('fold-sign:'+(i*100+code),esc(p.name),i===plan.reader?'gold':'')).join('')+'</div>':''
    page('The folded recipe',(trial?'':paper)+'<p>'+challenge+' Pick a partner for '+number(base.id)+'.</p><small class="fold-prompt">'+(first?'Half of each':'Try a different ratio after pouring')+' · Free trials</small>'+choices+ratio+result+
      (trial?'<small>They’ll taste it again in six months. No beer is set aside.</small>':''),first?'cask:4':'fold')
  }
  return {mark,link,actions:{
    fold:open,'fold-next':()=>pour(),
    'fold-taste':code=>{play('pour');pour(code)},
    'fold-sign':code=>{
      const s=game()
      handDown(s,Math.floor(code%100/10),code%10,Math.floor(code/100))
      commit();play('discovery');open()
    },
    'fold-review':()=>{
      const s=game(),reply=readBack(s)
      if(reply?.canBottle)review?.(reply.amounts,'Two Hands')
      else open()
    }
  }}
}

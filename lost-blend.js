// The winter after Bottling Night. Historical tasting stock is a snapshot.
// Only the player can trade one puzzle for another. The local 5am boundary
// offers a fresh row, never advances a visit or draws a Night Cellar sample.
import {labels} from './quiet-years.js'
import {lastLabel,medallion} from './bottling.js'

export const lostKey='coolship-lost-blend-1'
const number=[11,17,24,31]
const int=(x,hi)=>Number.isInteger(x)&&x>=0&&x<=hi
const validBottle=b=>b&&['give','keep'].includes(b.choice)&&labels.includes(b.name)&&!!b.name&&typeof b.medal==='boolean'
export function souvenir(shift,label=3){
  if(shift?.phase==='result')return {name:labels[lastLabel(shift)],choice:shift.choice,medal:medallion(shift)}
  const prev=shift?.previous
  return {name:labels[prev?.label||label],choice:prev?.choice||'keep',medal:false}
}
export function morningSeed(now){
  const d=new Date(now)
  if(d.getHours()<5)d.setDate(d.getDate()-1)
  return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000
}
const young=['Lemon peel','Green apple','Tart pear','White currant']
const old=['Baked apple','Toasted oak','Dried apricot','Wild honey']
const validTag=b=>b===null||b&&int(b.day,99999999)&&int(b.index,3)&&int(b.partner,3)&&b.partner!==b.index&&
  ['pear','leaf'].includes(b.mark)&&typeof b.full==='boolean'&&(young.includes(b.note)||old.includes(b.note))
export function recipe({seed,name,anchor}){
  // Four combinations. Neither chalk nor a tap alone identifies the second
  // lot in every case. The two actual components always bracket the reference.
  let state=(Math.imul(seed,2654435761)+labels.indexOf(name)*104729)>>>0
  const pick=n=>{
    state=(Math.imul(state,1664525)+1013904223)>>>0
    return Math.floor(state/4294967296*n)
  }
  const order=[0,1,2,3]
  for(let i=3;i>0;i--){
    const j=pick(i+1)
    ;[order[i],order[j]]=[order[j],order[i]]
  }
  if(anchor){
    const i=order.indexOf(anchor.index)
    ;[order[0],order[i]]=[order[i],order[0]]
    if(order[1]===anchor.partner)[order[1],order[2]]=[order[2],order[1]]
  }
  const [base,lost,alt,other]=order
  // Vary which clue the first cask shares with the missing one.
  const others=[alt,other,base],likeMark=others.splice(pick(3),1)[0],likeKnock=others[pick(2)]
  let younger=!!pick(2),pear=!!pick(2),full=!!pick(2),y=pick(4),o=pick(4)
  // Only yesterday's actual cask carries over. Keep its flavours, mark
  // and resonance. Rebuild the other three around it with unique clues.
  if(anchor){
    younger=young.includes(anchor.note)
    if(younger)y=young.indexOf(anchor.note)
    else o=old.indexOf(anchor.note)
    pear=(base===likeMark)===(anchor.mark==='pear')
    full=(base===likeKnock)===anchor.full
  }
  const casks=number.map((n,i)=>{
    const bright=(i===base||i===alt)===younger
    const original=i===base||i===lost
    return {number:n,mark:((i===lost||i===likeMark)===pear)?'pear':'leaf',full:(i===lost||i===likeKnock)===full,
      bright:bright?(original?90:74):(original?10:26),
      note:bright?young[(y+Number(!original))%4]:old[(o+Number(!original))%4],
      age:bright?1:3}
  })
  const parts=1+pick(3),target=10+parts*20
  const friend=target+(pick(2)?20:-20)
  return {base,lost,alt,casks,parts,target,friend}
}
export function startLost(bottle=souvenir(null),seed=morningSeed(Date.now()),anchor=null){
  return {v:1,origin:bottle.origin||bottle.choice,name:bottle.name,choice:bottle.choice,medal:bottle.medal,seed,
    anchor,pin:null,day:seed,guests:0,index:recipe({seed,name:bottle.name,anchor}).base,phase:'search',marks:0,knocks:0,
    samples:[],pours:[],bonus:false,last:null}
}
export const taggedNumber=g=>number[g.pin?.index]
export const match=(g,i)=>g.samples.includes(i)
export function taste(g,r=recipe(g)){
  const a=g.pours.filter(x=>!x).length,b=g.pours.length-a
  const [x,y]=g.samples.map(i=>r.casks[i])
  const bright=g.pours.length?((x?.bright??0)*a+(y?.bright??0)*b)/(a+b):0
  const truePair=match(g,r.base)&&match(g,r.lost)
  return {a,b,bright,truePair,remembered:g.pours.length===4&&truePair&&bright===r.target,
    friend:g.pours.length===4&&Math.abs(bright-r.friend)<=8}
}
export function playLost(g,act,index=g.index,now=Date.now()){
  if(g.phase==='result'){
    if(act==='today'){
      const day=morningSeed(now)
      if(day<=g.day)return g
      const follow=g.pin&&day>g.pin.day
      return {...startLost(g,day,follow?g.pin:null),pin:follow?null:g.pin}
    }
    if(act==='vintage'){
      // Separate replay seeds. Free play today cannot reveal tomorrow's
      // puzzle or push the date of its offer further into the future.
      return {...startLost(g,50000000+(g.seed+1)%50000000),day:g.day,pin:g.pin}
    }
    if(act==='again'||act==='history'){
      const h=startLost(g,g.seed,g.anchor)
      if(act==='history')h.choice=g.choice==='give'?'keep':'give'
      const {a,remembered,friend}=taste(g)
      return {...h,guests:g.guests,day:g.day,pin:g.pin,marks:g.marks,knocks:g.knocks,last:{samples:g.samples,a,remembered,friend}}
    }
    return g
  }
  if(g.phase==='search'){
    const bit=1<<index
    if(!int(index,3))return g
    if(act==='select')return {...g,index}
    if(act==='read')return {...g,index,marks:g.marks|bit}
    if(act==='knock')return {...g,index,knocks:g.knocks|bit}
    if(act==='sample'&&!match(g,index)&&g.samples.length<2){
      return {...g,index,samples:[...g.samples,index],marks:g.marks|bit,knocks:g.knocks|bit}
    }
    if(act==='swap'&&g.medal&&!g.bonus&&g.samples.length===2&&!match(g,index)){
      // The golden hop permits one extra draw. Keep the known component
      // if found, otherwise keep the missing one, otherwise the first glass.
      const r=recipe(g)
      const keep=[r.base,r.lost,...g.samples].find(i=>match(g,i))
      return {...g,index,bonus:true,pours:[],samples:[keep,index],marks:g.marks|bit,knocks:g.knocks|bit}
    }
    if(act==='bench'&&g.samples.length===2)return {...g,phase:'bench'}
  }
  if(g.phase==='bench'){
    if(act==='search')return {...g,phase:'search'}
    if(act==='empty')return {...g,pours:[]}
    if(act==='a'||act==='b'){
      const slot=Number(act==='b')
      if(slot>=g.samples.length)return g
      const pours=g.pours.slice()
      if(pours.length===4){
        const replace=pours.indexOf(1-slot)
        if(replace<0)return g
        pours.splice(replace,1)
      }
      return {...g,pours:[...pours,slot]}
    }
    if(act==='serve'&&g.pours.length===4){
      const r=recipe(g),m=taste(g,r)
      const guests=g.guests|(m.remembered?1:m.friend?2:0)
      let pin=g.pin
      if(m.remembered&&!pin){
        const index=g.samples[m.b>m.a?1:0]
        const {note,mark,full}=r.casks[index]
        pin={day:morningSeed(now),index,partner:index===r.base?r.lost:r.base,note,mark,full}
      }
      return {...g,phase:'result',guests,pin}
    }
  }
  return g
}
const samples=a=>Array.isArray(a)&&a.length<=2&&a.every(i=>int(i,3))&&new Set(a).size===a.length
export function readLost(raw){
  try{
    const g=JSON.parse(raw)
    if(g?.v!==1||!validBottle(g)||!['keep','give'].includes(g.origin)||!int(g.seed,99999999)||!int(g.day,99999999)||!int(g.guests,3)||
      !validTag(g.pin)||!validTag(g.anchor)||!int(g.index,3)||!int(g.marks,15)||!int(g.knocks,15)||
      !['search','bench','result'].includes(g.phase)||!samples(g.samples)||typeof g.bonus!=='boolean'||
      (g.bonus&&(!g.medal||g.samples.length!==2))||!Array.isArray(g.pours)||g.pours.length>4||
      g.pours.some(i=>!int(i,g.samples.length-1))||(g.phase==='result'&&g.pours.length!==4)||
      (g.phase!=='search'&&g.samples.length!==2))return null
    const p=g.last
    if(p!==null&&(!samples(p.samples)||!p.samples.length||!int(p.a,4)||typeof p.friend!=='boolean'||typeof p.remembered!=='boolean'))return null
    return g
  }catch{return null}
}

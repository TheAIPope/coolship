// Two seats and three small flights. Each course is allocated separately.
// The recorded shipment gives the beers their identities and never loses stock.
import {newRun,load,readRun} from './crossing.js'
import {newCall,brief} from './cherry-call.js'
import {nextDawn} from './night-watch.js'

export const tableKey='coolship-supper-table-1',toastKey='coolship-supper-toast-1'
const int=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
const indices=[0,1,2]
export const total=a=>a[0]+a[1]+a[2]
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const recipe=(a,b)=>indices.map(i=>2*Number(a===i)+Number(b===i))
const add=(a,i,n=1)=>a.map((x,k)=>k===i?x+n:x)
const empty=()=>[0,0,0]
export function cellar(g){
  const c=load(g.source),o=brief(g.source.orchard||newCall())
  const aroma=o.notes[o.numbers.indexOf(c.number)]
  const cherry=c.ruby>c.dark?'bright cherry skin':c.dark>c.ruby?'dark cherry stone':'fresh sour cherry'
  return {...c,names:['House','Cherry','Dry'],aromas:[aroma.toLowerCase(),cherry,'white pepper']}
}
// The family hosts the returning guest, even if the original barrel sold.
// Rotating the final request changes who can lend the missing jug.
export function menu(g){
  const c=load(g.source)
  const first=(g.seed+Number(c.ruby>c.dark))%3
  const scarce=[1,2,0][first],other=3-scarce-first
  const need=(g.seed+g.source.seed+Number(c.fruitWin===false))%2?other:first
  return {first,other,scarce,need}
}
export const demand=g=>menu(g).need
export function wish(g){
  const c=load(g.source),{first,other,scarce,need}=menu(g)
  const guest=c.who
  const second=guest==='Anouk'?'Nell':'Anouk'
  const seat=(who,ideal,alt=null)=>({who,ideal,alt})
  if(!g.round)return [seat(guest,recipe(0,1)),seat('Jo',recipe(0,0))]
  if(g.round===1)return [seat(guest,recipe(first,scarce),recipe(first,other)),
    seat(second,recipe(other,scarce),recipe(other,first))]
  const spare=3-need-scarce
  const last=[seat(guest,recipe(need,spare),recipe(spare,need)),seat(second,recipe(scarce,need))]
  if(g.seed>=3)last.reverse()
  // If the usual would empty a jug the neighbour needs, they suggest
  // the closest pour the two families can share. Their favourite stands.
  if(g.results[1]&&ordered(g)){
    const friend=last[1-g.special.seat]
    const left=allotment(g).map((n,i)=>n-g.special.cup[i])
    const fits=c=>c&&c.every((n,i)=>n<=left[i])
    if(!fits(friend.ideal)&&!fits(friend.alt)){
      const compromise=friend.ideal.map((n,i)=>Math.min(n,left[i]))
      const order=[dominant(friend.ideal),...indices]
      while(total(compromise)<3){
        const next=order.find(i=>compromise[i]<left[i])
        if(next===undefined)break
        compromise[next]++
      }
      friend.alt=compromise
    }
  }
  return last
}
export function allotment(g){
  if(!g.round)return [5,1,0]
  if(g.round===1)return indices.map(i=>i===menu(g).scarce?1:3)
  return add(add([2,2,2],g.results[1].gift),g.lesson)
}
export const stock=g=>allotment(g).map((n,i)=>n-g.cups[0][i]-g.cups[1][i])
export const ready=g=>g.cups.every(v=>total(v)===3)
function deal(base){
  return {...base,phase:'pour',cups:base.round?[empty(),empty()]:[[3,0,0],[2,0,0]],active:base.round?0:1,undo:[]}
}
export function newTable(source=null,seed=0,lesson=-1,special=null){
  // The mailed bottle belongs to the original shipment. A supper boat
  // has different brake tolerances, so never relabel its saved moves.
  const delivery=source?.invite?newRun(source.orchard,source.seed):source
  return deal({v:1,source:delivery||newRun(),seed,lesson,special,round:0,results:[]})
}
// The family can order the chosen blend by name again. Only offer this
// lot when both the drinker and the beers are still at this table.
export function nextTable(source,seed,s){
  const g=newTable(source,seed,lesson(s))
  if(g.lesson<0)return g
  const a=load(g.source),b=load(s.game.source)
  if(a.who!==b.who||a.house!==b.house||a.cherry!==b.cherry||a.ruby!==b.ruby||
    a.number!==b.number||a.second!==b.second||!same(g.source.orchard,s.game.source.orchard))return g
  const who=wish(s.game)[s.seat].who
  const seat=wish({...g,round:2}).findIndex(w=>w.who===who)
  if(seat<0)return g
  return {...g,special:{name:s.name,seat,cup:samples(s)[s.choice]}}
}
export const ordered=g=>g.round===2&&g.special&&same(g.cups[g.special.seat],g.special.cup)
export function orderable(g){
  if(!g.special||g.phase!=='pour'||g.round!==2||ordered(g))return false
  const {cup,seat}=g.special,remaining=stock(g)
  return cup.every((n,i)=>g.cups[seat][i]<=n&&n<=remaining[i]+g.cups[seat][i])
}
export function judgeTable(g){
  const scores=wish(g).map(({ideal,alt},i)=>same(ideal,g.cups[i])||ordered(g)&&g.special.seat===i?2:same(alt,g.cups[i])?1:0)
  const {first,other}=menu(g)
  const gift=g.round!==1?-1:scores[0]===2?first:scores[1]===2?other:-1
  return {cups:g.cups,scores,gift}
}
export function tally(g){
  const scores=g.results.flatMap(r=>r.scores)
  const love=scores.filter(n=>n===2).length,pleased=scores.filter(Boolean).length
  return {love,pleased,win:pleased===6,perfect:pleased===6&&love===5}
}
export function stepTable(g,id){
  if(typeof id!=='string')return g
  if(g.phase==='pour'){
    if(id==='special'&&orderable(g)){
      const {cup,seat}=g.special
      let h={...g,active:seat}
      for(const i of indices)while(h.cups[seat][i]<cup[i])h=stepTable(h,'pour'+i)
      return h
    }
    if(id==='reset')return deal(g)
    if(id==='swap'&&!same(...g.cups)){
      return {...g,cups:[...g.cups].reverse(),active:1-g.active,undo:g.undo.map(([i,j])=>[1-i,j])}
    }
    if(id==='undo'&&g.undo.length){
      const [a,i]=g.undo.at(-1)
      return {...g,active:a,cups:g.cups.map((c,k)=>k===a?add(c,i,-1):c),undo:g.undo.slice(0,-1)}
    }
    if(id==='cup0'||id==='cup1')return {...g,active:+id.at(-1)}
    if(/^pour[012]$/.test(id)){
      const i=+id.at(-1),a=g.active
      if(!stock(g)[i]||total(g.cups[a])===3)return g
      const cups=g.cups.map((c,k)=>k===a?add(c,i):c)
      return {...g,cups,active:total(cups[a])===3&&total(cups[1-a])<3?1-a:a,undo:[...g.undo,[a,i]]}
    }
    if(id==='serve'&&ready(g))return {...g,phase:g.round===2?'finish':'served',results:[...g.results,judgeTable(g)]}
  }else{
    if(id==='retry')return deal({...g,results:g.results.slice(0,-1)})
    if(id==='next'&&g.phase==='served')return deal({...g,round:g.round+1})
    if(id==='rewind'&&g.phase==='finish')return deal({...g,round:1,results:g.results.slice(0,1)})
  }
  return g
}
// Rebuild every scored flight and its stock from the original delivery.
export function readTable(raw){
  try{
    const x=JSON.parse(raw),source=readRun(JSON.stringify(x.source))
    if(!source||x.v!==1||!int(x.seed,0,5)||!int(x.lesson,-1,2)||!int(x.round,0,2)||
      !int(x.active,0,1)||!Array.isArray(x.undo)||x.undo.length>6)return null
    let h=newTable(source,x.seed,x.lesson)
    if(x.special!=null){
      const {name,seat,cup}=x.special
      if(!name||cleanName(name)!==name||!int(seat,0,1)||x.lesson<0||
        !Array.isArray(cup)||cup.length!==3||cup.some(n=>!int(n,0,3))||total(cup)!==3||!cup[x.lesson])return null
      h.special={name,seat,cup}
    }
    for(let n=0;n<=x.round;n++){
      const past=n<x.round,goal=past?x.results[n].cups:x.cups
      if(!Array.isArray(goal)||goal.length!==2||!goal.every(c=>Array.isArray(c)&&c.length===3&&c.every(k=>int(k,0,3))))return null
      if(n===0&&goal[1][0]===3)h=stepTable(h,'swap')
      const actions=past?goal.flatMap((c,a)=>c.flatMap((k,i)=>Array.from({length:k-h.cups[a][i]},()=>[a,i]))):x.undo
      for(const [a,i] of actions){
        h=stepTable(stepTable(h,'cup'+a),'pour'+i)
      }
      if(!same(h.cups,goal))return null
      if(!past)h=stepTable(h,'cup'+x.active)
      if(past||x.phase!=='pour')h=stepTable(h,'serve')
      if(past)h=stepTable(h,'next')
    }
    return same(h,x)?h:null
  }catch{return null}
}

// Set aside two tasting portions from the final recipe. The morning is
// about comparing pours without labels. The liquid doesn't age in one night.
export const dominant=cup=>cup.indexOf(Math.max(...cup))
export function changeOne(cup,to){
  const from=dominant(cup)
  return int(to,0,2)&&to!==from?add(add(cup,from,-1),to):null
}
export const cleanName=value=>typeof value==='string'?Array.from(value.replace(/[\u0000-\u001f\u007f<>\u202a-\u202e\u2066-\u2069]/gu,'').trim().replace(/\s+/gu,' ')).slice(0,24).join('').trim():''
export function bottleName(g,cup){
  const c=cellar(g)
  return cup[0]?'Table №'+c.number:cup[1]?'Cherry №'+c.second:'Nell’s Dry'
}
export function sealToast(game,seat,change,name,now){
  if(game.phase!=='finish'||!int(seat,0,1)||!int(now,0,8639999900000000)||!changeOne(game.cups[seat],change))return null
  return {v:1,game,seat,change,name:cleanName(name)||bottleName(game,game.cups[seat]),sealed:now,due:nextDawn(now),choice:null}
}
export const original=s=>(Math.floor(s.sealed/1000)+s.seat+s.game.seed)%2
export function samples(s){
  const cup=s.game.cups[s.seat],pair=[cup,changeOne(cup,s.change)]
  return original(s)?pair.reverse():pair
}
export function vote(s,i,now){
  if(!s||s.choice!==null||!int(i,0,1)||!Number.isFinite(now)||now<s.due)return s
  return {...s,choice:i}
}
export function lesson(s){
  if(!s||s.choice===null)return -1
  return original(s)===s.choice?dominant(s.game.cups[s.seat]):s.change
}
export function readToast(raw){
  try{
    const s=JSON.parse(raw),g=readTable(JSON.stringify(s.game))
    if(!g||s.v!==1||!int(s.due,1,8640000000000000)||s.due<=s.sealed||s.due-s.sealed>27*3600000||
      !(s.choice===null||int(s.choice,0,1)))return null
    const h=sealToast(g,s.seat,s.change,s.name,s.sealed)
    return h&&h.name===s.name?{...h,due:s.due,choice:s.choice}:null
  }catch{return null}
}

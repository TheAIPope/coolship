// node saturday-players.mjs [crowds=100] [first seed=1907]
// Scripted inn shifts. A policy can use the current slate, last week's orders,
// remaining stock, and the coach booking. Only the separate solver sees ahead.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {newRush,actRush,saveRush,readRush,rescue} from './saturday.js'

export const styles=['Straight ahead','Same seats','Same faces','Read the tab',
  'Our bottle first','Victor first','Save one','Plan the table']
const types=[0,1,2]
const send=(s,move)=>{
  if(!actRush(s,move))throw Error([s.seed,...s.actions,move].join(' '))
}
function options(stock){
  const out=[]
  for(const a of types)for(const b of types)for(const c of types){
    const n=stock.slice()
    if(--n[a]>=0&&--n[b]>=0&&--n[c]>=0)out.push([a,b,c])
  }
  return out
}
const choose=(xs,score)=>{
  let best=-Infinity,pick
  for(const x of xs){
    const value=score(x)
    if(value>best){best=value;pick=x}
  }
  return pick
}
// Layout is important here. Regulars keep the taste of a previous glass
// and might be sitting somewhere else when the party comes back.
function requested(person,old,seat,style){
  if(person.role!=='regular'||style==='Read the tab')return person.likes
  const previous=style==='Same seats'?old[seat]:old.find(x=>x.id===person.id)
  return [previous.beer]
}
function serveOne(s,seat,old,style){
  const person=s.table[seat],stock=s.stock
  const available=types.filter(k=>stock[k]>0)
  if(style==='Straight ahead')return available.includes(seat)?seat:available[0]
  const likes=requested(person,old,seat,style)
  const prefer=style==='Our bottle first'?0:style==='Victor first'?2:null
  return choose(available,k=>{
    const match=likes.includes(k)
    const hold=style==='Save one'&&s.coach===k&&stock[k]===1&&person.role!=='coach'
    return (match?20:0)+(match&&k===prefer?3:0)+(k===likes[0]?2:0)-(hold?30:0)
  })
}
// Set up three glasses before the first slide. Allow for a second round,
// another for a friend and one for the coach. Unseen local orders stay unknown.
function tray(s,old){
  const wants=s.table.map((g,i)=>requested(g,old,i,'Same faces'))
  return choose(options(s.stock),plan=>{
    const stock=s.stock.slice()
    const accepted=[]
    let value=0
    for(const [i,k] of plan.entries()){
      stock[k]--
      if(!wants[i].includes(k))continue
      accepted.push(k)
      value+=100
      if(s.table[i].role==='coach')value+=500
    }
    if(s.round<2){
      if(accepted.includes(2))value+=60
      if(!s.round)for(const k of accepted)stock[k]--
      // The first happy regular by the original seating brings a friend.
      // That regular may have changed seats for the second service.
      const host=s.round?old.find(g=>g.hit&&s.table.some((r,i)=>r.id===g.id&&plan[i]===g.beer)):null
      const friend=s.round?host?.beer:accepted[0]
      if(friend!=null)stock[friend]--
      stock[s.coach]--
      value+=stock.reduce((n,v)=>n+Math.min(v,0)*50+Math.min(1,v),0)
    }
    return value
  })
}
export function shift(seed,style,acceptSwap=false){
  const s=newRush(seed)
  let old=[]
  for(let round=0;round<3;round++){
    if(style==='Read the tab'&&round===1&&s.table.some(g=>g.role==='regular'))send(s,'peek')
    const plan=style==='Plan the table'?tray(s,old):null
    for(const i of types)send(s,''+i+(plan?plan[i]:serveOne(s,i,old,style)))
    if(acceptSwap&&rescue(s))send(s,'swap')
    if(round===0)old=s.table.map(g=>({...g}))
    send(s,'next')
  }
  assert.ok(s.result)
  assert.deepEqual(readRush(saveRush(s)),s)
  return s
}

// Compare an immediate correction on its first offer to declining it
// for the whole shift. Opening swaps can change next Saturday’s guests.
export function switches(crowds=1000,first=1907){
  const table=styles.map(style=>({style,decline:0,accept:0,gained:0,lost:0,first:0,regulars:0,late:0,perfect:0,memory:0}))
  for(let seed=first;seed<first+crowds;seed++)for(const row of table){
    const base=shift(seed,row.style).result
    const {result:r,swapped}=shift(seed,row.style,true)
    row.decline+=+base.win
    row.accept+=+r.win
    row.gained+=+(!base.win&&r.win)
    row.lost+=+(base.win&&!r.win)
    row.first+=+(swapped===0)
    row.regulars+=+(swapped===1)
    row.late+=+(swapped===2)
    row.perfect+=+(r.win&&r.hits===9)
    row.memory+=+r.memory
  }
  return table
}

// Cross one pair in a flawless shift. Repeat the remaining deliveries
// exactly, checking whether the suggested correction rescues the win.
export function crossed(crowds=1000,first=1907){
  const out={sourceShifts:0,plays:0,wouldLose:0,rescued:0,stillLost:0,noOffer:0}
  for(let seed=first;seed<first+crowds;seed++){
    const clean=shift(seed,'Plan the table')
    if(clean.result.hits!==9)continue
    out.sourceShifts++
    for(const round of types)for(const [a,b] of [[0,1],[0,2],[1,2]]){
      const moves=clean.actions.slice(),i=round*4+a,j=round*4+b
      const x=moves[i][1],y=moves[j][1]
      if(x===y)continue
      moves[i]=''+a+y
      moves[j]=''+b+x
      const base=newRush(seed)
      for(const move of moves)send(base,move)
      out.plays++
      if(base.result.win)continue
      out.wouldLose++
      const retry=newRush(seed)
      for(const move of moves){
        if(move==='next'&&retry.round===round&&rescue(retry))send(retry,'swap')
        send(retry,move)
      }
      out.rescued+=+retry.result.win
      out.stillLost+=+!retry.result.win
      out.noOffer+=+(retry.swapped===-1)
    }
  }
  return out
}

// Count each distinct assignment once. Permuting service order changes no
// glass, and looking at the tab changes only the memory distinction.
export function routes(seed){
  const out={endings:0,wins:0,perfect:0,recoveries:0,allHappyLost:0,first:new Set(),
    opening:new Set(),example:null,recovery:null,withoutVictor:null}
  function search(s,firstMiss){
    if(s.result){
      const {hits,win,coach,victor}=s.result
      out.endings++
      assert.equal(!!win,!!(hits>=8&&coach&&victor))
      if(win){
        out.wins++
        out.first.add(s.actions[0])
        out.opening.add(s.actions.slice(0,3).join(' '))
        if(firstMiss){
          out.recoveries++
          out.recovery??=s.actions
        }
        if(hits===9){
          out.perfect++
          out.example??=s.actions
        }
      }else if(hits===9){
        out.allHappyLost++
        out.withoutVictor??=s.actions
      }
      return
    }
    const plans=options(s.stock)
    assert.ok(plans.length&&s.actions.length<=8)
    for(const plan of plans){
      const t={...s,stock:s.stock.slice(),past:s.past.slice(),table:s.table.map(g=>({...g})),actions:s.actions.slice()}
      for(const i of types)send(t,''+i+plan[i])
      const missed=firstMiss||(!s.round&&t.table.some(g=>!g.hit))
      send(t,'next')
      search(t,missed)
    }
  }
  search(newRush(seed),false)
  return out
}

export function simulate(crowds,first){
  const total={crowds,plays:crowds*styles.length,endings:0,wins:0,perfect:0,
    impossible:0,noPerfect:0,forcedFirst:0,oneOpening:0,canRecover:0,allHappyLost:0}
  const table=styles.map(style=>({style,won:0,perfect:0,coach:0,victor:0,memory:0,distinct:0,distinctWins:0}))
  for(let seed=first;seed<first+crowds;seed++){
    const paths=routes(seed)
    total.endings+=paths.endings
    total.wins+=paths.wins
    total.perfect+=paths.perfect
    total.impossible+=+!paths.wins
    total.noPerfect+=+!paths.perfect
    total.forcedFirst+=+(paths.first.size===1)
    total.oneOpening+=+(paths.opening.size===1)
    total.canRecover+=+(paths.recoveries>0)
    total.allHappyLost+=+(paths.allHappyLost>0)
    for(const row of table){
      const {past,result:r}=shift(seed,row.style)
      row.won+=+r.win
      row.perfect+=+(r.win&&r.hits===9)
      row.coach+=+!!r.coach
      row.victor+=+!!r.victor
      row.memory+=+!!r.memory
      if(new Set(past[0].map(g=>g.beer)).size===3){
        row.distinct++
        row.distinctWins+=+r.win
      }
    }
  }
  return {total,table}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [crowds=100,first=1907]=process.argv.slice(2).map(Number)
  assert.ok(Number.isInteger(crowds)&&crowds>=1&&crowds<=5000)
  assert.ok(Number.isInteger(first)&&first>=0&&first+crowds<=2**32)
  const {total,table}=simulate(crowds,first)
  console.log('Saturday Rush, seeds '+first+'–'+(first+crowds-1))
  console.log('distinct counts first tables served three different beers. perfect counts wins with nine hits.')
  console.table(table)
  console.log(total)
  console.log('Accepting the first offered exchange. first, regulars and late count when it was used.')
  console.table(switches(crowds,first))
  console.log('One crossed pair on a perfect shift',crossed(crowds,first))
  assert.equal(total.impossible,0)
  assert.equal(total.noPerfect,0)
}

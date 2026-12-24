// node doors-players.mjs [number of days=100] [first seed=1997]
// Every policy gets the same visitors and six bottles. Policies see the
// current visitor only. The separate exhaustive search knows the whole day.
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {fresh,options,guest,play,readDoors} from './doors.js'

export const policies=[
  'House pours',       // Serve the house beer until it runs out.
  'Local sales',       // Satisfy tastes but never send away a customer.
  'Refer first',       // Make introductions at once, then push the house beer.
  'Refer and listen',  // Introduce the first visitor and follow tastes.
  'Fill the table',    // Secure two orders before helping another stop.
  'First suggestion'   // Always pour the first taste, send the last guest.
]
const sum=arr=>arr.reduce((a,b)=>a+b,0)

export function decide(s,policy){
  const moves=options(s)
  const g=guest(s), local='pour'+s.stop
  const choices=moves.filter(a=>a.startsWith('pour'))
  const canSend=moves.includes('send')
  if(canSend&&(policy==='Refer first'||policy==='Refer and listen'))return 'send'
  if(policy==='House pours'||policy==='Refer first')
    return choices.includes(local)?local:choices[0]
  if(policy==='First suggestion'){
    if(canSend&&s.tables[s.stop].length===1)return 'send'
    const preferred='pour'+g.likes[0]
    return choices.includes(preferred)?preferred:choices[0]
  }
  if(canSend&&policy==='Fill the table'&&s.orders[s.stop]>=2)
    return 'send'
  const value=move=>{
    const id=+move.at(-1)
    if(id===g.plus)return 30
    const match=g.likes.includes(id)
    return (match?10:0)+(id===s.stop?2:0)+s.stock[id]
  }
  return choices.reduce((a,b)=>!a||value(b)>value(a)?b:a,null)
}

export function visit(seed,policy){
  const s=fresh(seed)
  while(!s.result){
    assert.ok(s.actions.length<8,'No ending after six pours and two referrals')
    const move=decide(s,policy)
    assert.ok(play(s,move),[seed,policy,s.actions,move].join(' '))
  }
  const loaded=readDoors(JSON.stringify({seed,actions:s.actions}))
  assert.deepEqual(loaded.s,s)
  return s
}

// Enumerate the legal action tree, including missed orders. A complete
// search distinguishes a difficult day from an impossible one.
export function routes(seed){
  const out={endings:0,wins:0,best:0,openers:new Set(),example:[],shared:[],sends:[0,0,0],allServed:0}
  let bestShared=0
  function search(s){
    if(s.result){
      out.endings++
      if(!s.result.win)return
      out.wins++
      if(s.result.served===6)out.allServed++
      out.openers.add(s.actions[0])
      const sends=s.actions.filter(x=>x==='send').length
      out.sends[sends]++
      const score=sum(s.orders)
      if(sends&&score>bestShared){
        bestShared=score
        out.shared=s.actions.slice()
      }
      if(score>out.best){
        out.best=score
        out.example=s.actions.slice()
      }
      return
    }
    const moves=options(s)
    assert.ok(moves.length&&s.actions.length<8,'Stuck on day '+seed+' after '+s.actions)
    for(const move of moves){
      // Branch on a private copy of each mutable queue. Existing guest
      // records and earlier receipts are read-only during play().
      const next={...s,tables:s.tables.map(t=>t.slice()),orders:s.orders.slice(),stock:s.stock.slice(),
        actions:s.actions.slice(),sent:s.sent.slice(),history:s.history.slice()}
      assert.ok(play(next,move))
      search(next)
    }
  }
  search(fresh(seed))
  return out
}

export function simulate(count,first){
  const table=policies.map(policy=>({policy,wins:0,inn:0,farm:0,loft:0,orders:0,allSix:0,best:0}))
  const total={days:count,examples:count*policies.length,endings:0,wins:0,
    noWin:0,sendOrServe:0,sendRequiredFirst:0,serveRequiredFirst:0,canWinWithoutSending:0,
    canWelcomeAll:0,canWinTogether:0}
  const impossible=[]
  for(let seed=first;seed<first+count;seed++){
    const paths=routes(seed)
    total.endings+=paths.endings
    total.wins+=paths.wins
    if(!paths.wins){
      total.noWin++
      if(impossible.length<10)impossible.push(seed)
    }else if(!paths.openers.has('send'))total.serveRequiredFirst++
    else if(paths.openers.size===1)total.sendRequiredFirst++
    else total.sendOrServe++
    total.canWinWithoutSending+=Number(paths.sends[0]>0)
    total.canWelcomeAll+=Number(paths.allServed>0)
    total.canWinTogether+=Number(paths.shared.length>0)
    for(const row of table){
      const s=visit(seed,row.policy)
      row.wins+=Number(s.result.win)
      for(const [i,key] of ['inn','farm','loft'].entries())
        row[key]+=Number(s.orders[i]>=2)
      row.orders+=sum(s.orders)
      row.allSix+=Number(s.result.win&&s.result.served===6)
      row.best+=Number(s.result.win&&sum(s.orders)===paths.best)
    }
  }
  for(const row of table)row.orders=+(row.orders/count).toFixed(2)
  return {total,table,impossible}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [count=100,first=1997]=process.argv.slice(2).map(Number)
  assert.ok(Number.isInteger(count)&&count>=1&&count<=5000)
  assert.ok(Number.isInteger(first)&&first>=0&&first+count<=2**32)
  const {total,table,impossible}=simulate(count,first)
  console.log('Open Doors scripted days, seeds '+first+'–'+(first+count-1))
  console.log('best = wins reaching the highest possible orders. allSix = wins welcoming all six guests. orders = mean total orders.')
  console.table(table)
  console.log(total)
  if(impossible.length)console.error('Unwinnable seeds',impossible)
  assert.equal(total.noWin,0)
  assert.equal(total.canWelcomeAll,count)
  assert.equal(total.canWinTogether,count)
}

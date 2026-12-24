// node pass-players.mjs [winters]
// Scripted decisions on matching racks. These are comparisons of strategies,
// not estimates of enjoyment or the odds that a real person will win.
import assert from 'node:assert/strict'
import {newPass,passBoard,matchPair,playPass,readPass,writePass,pairLimit} from './pass-game.js'

const winters=Number(process.argv[2]??1000)
assert.ok(Number.isSafeInteger(winters)&&winters>=1&&winters<=1000000)
const styles=[
  {name:'Blind taps',blind:true},
  {name:'First match',family:true,any:true},
  {name:'Star the favourite',family:true},
  {name:'Ask mentor',family:true,ask:true},
  {name:'Star its twin'},
  {name:'Remember to save',remember:true},
  {name:'Remember her usual',remember:true,usual:true},
  {name:'Remember and ask',remember:true,ask:true}
]

// Only the visible rack and order cards go to the player. The Serve button
// is visible only once both glasses are up. Never peek at unopened casks.
function screen(g){
  return {rack:passBoard(g),oak:g.id,phase:g.phase,tries:g.tries,
    adele:!!g.served.adele,victor:!!g.served.victor,
    first:g.start,common:g.shared,last:g.end,
    serve:g.pair.length===2?matchPair(g):null}
}
function player(style,seed){
  const old=new Map(),notes=new Map()
  let marked=false,asked=false
  function pick(a){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return a[Math.floor(seed/4294967296*a.length)]
  }
  return ({rack,oak,phase,adele,victor,first,common,last,serve})=>{
    const tap=b=>'c'+rack.indexOf(b)
    if(phase==='teach'){
      if(marked)return 'key'
      marked=true
      if(style.remember)for(const b of rack)old.set(b.id,b.note)
      // Keep an eye on the second cask like the family favourite. The
      // other one is precious, so this one might have to supply the inn.
      const family=rack.find(b=>b.id===oak)
      const star=style.blind?pick(rack):style.family?family:rack.find(b=>b.id!==oak&&b.note===family.note)
      return tap(star)
    }
    if(style.ask&&!asked){asked=true;return 'hint'}
    const seen=rack.filter(b=>b.selected)
    const free=rack.filter(b=>!b.empty&&!b.selected&&(style.blind||style.any||style.usual||b.id!==oak))
    if(style.blind)return seen.length<2?tap(pick(free)):serve?'serve':'again'
    for(const b of rack)if(b.note)notes.set(b.id,b.note)
    if(seen.length===2){
      // A regular's usual needs the common note. Decline an alternative
      // if that would forfeit a goal, even if the Serve button lights up.
      if(serve==='adele'&&style.usual&&!seen.some(b=>b.note===common))return 'again'
      if(serve==='adele'&&!style.any&&!style.usual&&seen.some(b=>b.note===common))return 'again'
      return serve?'serve':'again'
    }
    // Start with Adèle. If the first sip surprised us, try to serve
    // Victor instead. Fall back to investigating another hidden note.
    const orders=[]
    if(!adele)orders.push([first,style.usual||style.any?common:last])
    if(!victor)orders.push([common,last])
    const sip=seen[0]?.note
    const want=sip?orders.filter(pair=>pair.includes(sip)).flat().filter(t=>t!==sip):orders[0]
    const unknown=free.filter(b=>!notes.has(b.id))
    for(const note of want)for(const map of [notes,old]){
      const good=(map===notes?free:unknown).filter(b=>map.get(b.id)===note)
      if(good.length)return tap(pick(good))
    }
    return tap(pick(unknown.length?unknown:free))
  }
}

function run(round,id,style){
  const choose=player(style,Math.imul(round+1,2654435761)+id*39217)
  const stamp='farm '+id
  let g=newPass(round,id),moves=0
  while(g.phase!=='result'){
    const a=choose(screen(g))
    const next=playPass(g,a)
    assert.notEqual(g,next,'Unavailable move '+a)
    const raw=writePass(next,stamp)
    g=readPass(raw,stamp)
    assert.deepEqual(g,next)
    assert.ok(++moves<=3+pairLimit*3)
  }
  if(g.won&&!style.blind&&!style.any)assert.equal(g.kept,!style.usual)
  return {won:g.won,kept:g.kept,tries:g.tries,moves}
}
const results=styles.map(style=>{
  const row={player:style.name,games:0,wins:0,fresh:0,familiar:0,twoPairs:0,lastPair:0,reloads:0}
  for(let round=0;round<winters;round++)for(let id=1;id<=6;id++){
    const r=run(round,id,style)
    row.games++
    row.reloads+=r.moves
    if(!r.won)continue
    row.wins++
    row[r.kept?'fresh':'familiar']++
    if(r.tries===2)row.twoPairs++
    if(r.tries===pairLimit)row.lastPair++
  }
  return row
})
console.table(results)

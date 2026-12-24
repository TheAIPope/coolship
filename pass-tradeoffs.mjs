// Compare two informed strategies on identical restored cellars. The
// objective can be cash today or keeping Old Chapel for a future blend.
import assert from 'node:assert/strict'
import {newGame,advance,release,apprentice,brew,restore} from './sim.js'
import {switchTo} from './house.js'
import {newPass,playPass} from './pass-game.js'
import {passContext,sealPass,activePass} from './pass-legacy.js'
import {order,deliver} from './regular.js'

const reload=s=>restore(JSON.parse(JSON.stringify(s)))
function win(s,keep){
  const {id,stamp}=passContext(s)
  assert.equal(id,3)
  let g=newPass(0,id)
  // The introductory layout. Try either of Adèle’s glasses before Victor.
  for(const a of ['c2','key','c5',keep?'c0':'c4','serve','c1','c3','serve'])g=playPass(g,a)
  assert.ok(g.won)
  assert.equal(g.kept,keep)
  sealPass(s,stamp,g)
}
function compare(s,keep){
  win(s,keep)
  const d=order(s)
  const good=d.options.map(o=>d.sample(o.a,o.b,o.n)).filter(o=>o?.close)
  assert.ok(good.length)
  const price=o=>o.taste.price+o.bonus
  const best=good.sort((a,b)=>price(b)-price(a))[0]
  const min=Math.min(...good.map(q=>q.mix[3]||0))
  const a=reload(s),cash=a.cash,quote=price(best)
  const sale=deliver(a,{...best,turn:a.turn,index:0})
  assert.equal(sale.price,quote)
  assert.equal(a.cash,cash+quote)
  assert.equal(activePass(a),null)
  return {min,count:good.length,quote,choices:d.options.length}
}

const seasons=1000
const tally={seasons,tasted:0,familiarAccepted:0,freshAccepted:0,moreOptions:0,
  savedOldChapel:0,lessOldChapel:0,familiarProfit:0,freshProfit:0,equalProfit:0}
for(let seed=0;seed<seasons;seed++){
  const s=newGame(seed)
  apprentice(s,'Marie')
  s.barrels[2].name='Old Chapel'
  brew(s,[5,6],seed%3)
  const part=10*(1+Math.floor(seed/3)%5)
  release(s,{1:60-part,3:part},'Railway Glass')
  switchTo(s,2)
  const delay=1+Math.floor(seed/15)%12
  while(s.turn<delay)advance(s)
  const old=compare(reload(s),false),open=compare(reload(s),true)
  assert.equal(old.choices,open.choices)
  tally.tasted+=old.choices
  tally.familiarAccepted+=old.count
  tally.freshAccepted+=open.count
  if(open.count>old.count)tally.moreOptions++
  if(old.min>0&&open.min===0)tally.savedOldChapel++
  if(old.min>open.min)tally.lessOldChapel++
  if(open.quote>old.quote)tally.freshProfit++
  else if(old.quote>open.quote)tally.familiarProfit++
  else tally.equalProfit++
}
assert.ok(tally.savedOldChapel>0&&tally.familiarProfit>0&&tally.freshProfit>0)
console.log(tally)

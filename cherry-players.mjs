// Paired scripted runs, not ratings from real players. Rebuild each regular's
// v54 receipt through legal pours before starting any fruit experiments.
import assert from 'node:assert/strict'
import {newCase,stepCase,readCase,evaluate,guestOrder} from './winter-case.js'
import {newTimber} from './timber.js'
import {sourceOf,newTap} from './tap.js'
import {newCall,stepCherry,readCherry,judge,brief,learned,sealCherry,settleCherry,glasses,readPair} from './cherry-call.js'

function receipt(path,balance,spare,party='',repeat=true){
  const label=guestOrder(newTap(sourceOf(newTimber())),null)
  const start=newCase({...label,party})
  const raw=['takeCase',...path.split(' '),'bottleCase','serveCase'].reduce((g,id)=>{
    const h=stepCase(g,id)
    assert.notEqual(h,g,'Illegal winter move '+id)
    return h
  },start)
  const g=readCase(JSON.stringify(raw))
  assert.deepEqual(g,raw)
  assert.equal(evaluate(g).balance,balance)
  assert.equal(evaluate(g).repeat,repeat)
  assert.equal(g.stock[0]+g.stock[1]-6,spare)
  return g
}
const profiles={
  newcomer:null,
  // Same guest, night and recipe. Only the way the bill was paid changes.
  held:receipt('a rackSpace a a b a b borrow a a a a a b',26,3),
  sold:receipt('a rackSpace a a b a b sellB a a a a a b',48,0),
  rescued:receipt('a rackSpace a a a a b sellB a a a a a a tradeBack',24,0),
  // The poorest legal standing order and the same bottle with stock left.
  lowCash:receipt('a nellSpace a b sellA a a a b b b tradeBack',16,0),
  shared:receipt('a nellSpace a b shareBill a a a a b b',40,1),
  partner:receipt('a nellSpace a b borrow a a a a b b',18,3),
  ferry:receipt('a nellSpace a b shareBill a a a a b b',40,1,'ferry'),
  growers:receipt('b nellSpace a b sellA b b b b b b',40,0,'neighbour'),
  missed:receipt('a rackSpace a a b a b borrow a a a a b b',26,3,'',false)
}
let checked=0
function save(g){
  assert.deepEqual(readCherry(JSON.stringify(g)),g)
  checked++
  return g
}
function move(g,id){
  const h=stepCherry(g,id)
  assert.notEqual(h,g,'Illegal move '+JSON.stringify(id)+' from '+g.phase)
  return save(h)
}
function trails(fruit){
  const list=[]
  function grow(path){
    list.push(path)
    const last=path.at(-1)
    for(let i=0;i<fruit.length;i++){
      if(fruit[i]!==fruit[last]||path.includes(i))continue
      if(Math.abs(i%4-last%4)>1||Math.abs((i>>2)-(last>>2))>1)continue
      grow(path.concat(i))
    }
  }
  fruit.forEach((f,i)=>{if(f==='ruby'||f==='black')grow([i])})
  return list
}
const colors=['ruby','black']
const total=pair=>pair[0]+pair[1]
function harvest(g,style,help){
  let guard=18
  g=move(g,[0,1,2])
  while(g.phase==='pick'||g.phase==='jo'){
    assert.ok(--guard>0,'The rain should eventually stop a harvest')
    if(g.phase==='jo'){g=move(g,help);continue}
    const options=trails(g.fruit)
    const score=t=>{
      if(style==='single')return -t.length
      const color=g.fruit[t[0]],wanted=style==='even'?
        (g.fruitStock[0]>g.fruitStock[1]?'black':'ruby'):style
      return t.length+(color===wanted?12:0)
    }
    const best=options.sort((a,b)=>score(b)-score(a))[0]
    assert.ok(best,'No fruit left before the next bough')
    g=move(g,best)
  }
  assert.equal(g.phase,'basket')
  return g
}
function draws(basket){
  const cellar=stepCherry(basket,'goCellar')
  assert.equal(cellar.phase,'draw')
  const choices=[]
  for(const pair of ['aa','ab','bb']){
    const h=[...pair].reduce(stepCherry,cellar)
    const routes=h.phase==='cover'?['payNell','tradeNell','splitNell','useCase']:['spare']
    for(const route of routes){
      const state=route==='spare'?h:stepCherry(h,route)
      if(state.phase!=='mix')continue
      const actions=['goCellar',...pair,...(route==='spare'?[]:[route])]
      choices.push({state,actions,route})
    }
  }
  assert.ok(choices.length,'No legal cellar decision')
  return choices
}

// Jo helps a cautious tapper, an opportunist and two opposite cherry
// preferences. At the bench a policy can taste both casks before spending.
const strategies=[
  ['tap + prop','single','joHold','balanced','match'],
  ['tap + pick','single','joPick','balanced','match'],
  ['ruby first','ruby','joPick','balanced','match'],
  ['ruby + prop','ruby','joHold','balanced','match'],
  ['dark first','black','joPick','balanced','match'],
  ['chains + prop','longest','joHold','balanced','match'],
  ['chains + pick','longest','joPick','balanced','match'],
  ['equal fruit','even','joPick','balanced','half'],
  ['pay first','longest','joPick','cash','match'],
  ['trade first','longest','joPick','fruit','match'],
  ['break case','longest','joPick','case','match']
]
function plan(basket,spend,style){
  // Only plan with known stock. A redrawn lot returns the proposed trade.
  const bill=brief(basket)
  const options=draws(basket).map(o=>{
    const j=judge(o.state)
    const [ruby,dark]=o.state.fruitStock
    assert.ok(ruby+dark>=6)
    const requested=style==='match'?j.target:3
    const pour=Math.max(6-ruby,Math.min(dark,requested))
    const score=(spend==='case'?(o.route==='useCase'?100000:0):j.protected?100000:0)
        -Math.abs(pour-requested)*10000
        +(spend==='cash'?-j.given*10:spend==='fruit'?j.cash*10:total(o.state.fruitStock)>=18?500:0)
        +j.cash+(o.state.draw[bill.marked]?1:0)
    return {...o,pour,score}
  })
  return options.sort((a,b)=>b.score-a.score)[0]
}
function play(basket,spend,style){
  const {state,actions,pour,route}=plan(basket,spend,style)
  const draw=actions.reduce(move,basket)
  assert.deepEqual(draw,state)
  assert.deepEqual(move(draw,'redraw'),move(basket,'goCellar'))
  const s=judge(draw)
  assert.equal(total(basket.fruitStock),s.given+total(draw.fruitStock))
  assert.equal(s.cash,brief(draw).cash-s.cost)
  assert.ok(s.cash>=0)
  const end=[...Array(6-pour).fill('ruby'),...Array(pour).fill('black'),
    'restFruit','tastePlain','tasteCherry','serveFruit'].reduce(move,draw)
  assert.equal(end.phase,'result')
  const w=judge(end)
  assert.equal(w.win,w.protected&&w.fruitWin)
  assert.equal(w.fruitWin,pour===w.target)
  assert.equal(w.protected,route!=='useCase')
  // A tasting teaches the relative preference, even for two very dark
  // or very bright blends. Waiting a fortnight leaves both choices open.
  const pair=sealCherry(end,Date.UTC(2027,1,1,3,0,0)+end.seed*1000)
  assert.equal(learned(pair),null)
  assert.equal(settleCherry(pair,0,pair.due-1),pair)
  const trials=[0,1].map(i=>settleCherry(pair,i,pair.due+14*86400000))
  const {pours}=glasses(pair)
  assert.equal(Math.abs(pours[0]-pours[1]),1)
  for(const trial of trials){
    assert.deepEqual(readPair(JSON.stringify(trial)),trial)
    assert.equal(learned(trial),pours[trial.choice]>pours[1-trial.choice]?'black':'ruby')
  }
  const replay=move(end,'sameTree')
  assert.deepEqual(replay,newCall(end.order,end.seed,end.lesson))
  return {end,w,route}
}
const original=JSON.stringify(profiles)
const report=Object.fromEntries(strategies.map(([name])=>[name,{
  fruit:0,saved:0,lost:0,cash:0,match:0,case:0,repeat:0,market:0,both:0
}]))
const lessons={joHold:[0,0,0],joPick:[0,0,0]}
const counts={},blocked=[],impossible=[]
let paired=0
for(const [name,game] of Object.entries(profiles))for(let seed=0;seed<6;seed++){
  paired++
  const base=save(newCall(game,seed))
  const card=brief(base)
  assert.equal(total(card.reserved),6)
  if(game){
    assert.deepEqual(card.reserved,game.blend)
    assert.equal(card.standing,evaluate(game).repeat)
    assert.equal(card.cash,evaluate(game).balance)
  }
  const history=new Map()
  let possible=false
  for(const [label,style,help,spend,mix] of strategies){
    const key=style+help
    if(!history.has(key))history.set(key,harvest(base,style,help))
    const basket=history.get(key)
    const {end,w,route}=play(basket,spend,mix)
    const log=report[label]
    const market=total(end.fruitStock)-6>=12
    assert.equal(w.market,market)
    log.fruit+=total(basket.fruitStock)
    log.saved+=basket.saved
    log.lost+=basket.lost
    log.cash+=w.cash
    log.match+=Number(w.fruitWin)
    log.case+=Number(w.protected)
    log.repeat+=Number(w.win)
    log.market+=Number(market)
    log.both+=Number(market&&w.win)
    if(w.win)possible=true
    if(spend!=='case'&&!w.protected)blocked.push([name,seed,label])
    counts[route]=(counts[route]||0)+1
  }
  if(!possible)impossible.push([name,seed])
  if(!game)for(const help of Object.keys(lessons))for(const [i,lesson] of [null,...colors].entries()){
    const s=harvest(save(newCall(null,seed,lesson)),'longest',help)
    lessons[help][i]+=total(s.fruitStock)
  }
}
assert.equal(JSON.stringify(profiles),original)
assert.deepEqual(Object.keys(counts).sort(),['payNell','spare','splitNell','tradeNell','useCase'])
assert.ok(report['trade first'].cash>report['pay first'].cash)
assert.ok(report['trade first'].market<report['pay first'].market)
assert.ok(report['chains + pick'].repeat>report['equal fruit'].repeat)
for(const [none,ruby,black] of Object.values(lessons))assert.ok(Math.max(ruby,black)>none)
console.table(report)
console.log('Longest stroke yields by lesson [none, ruby, black]',lessons)
console.log('Cases the selected strategies could not cover',blocked)
console.log('No winning strategy among tested policies',impossible)
console.log({profiles:Object.keys(profiles).length,paired,strategies:strategies.length,runs:paired*strategies.length,checked,counts})
assert.deepEqual(impossible,[])

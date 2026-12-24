// Paired scripted decisions, not estimates of how often people will win.
// node lease-players.mjs [seed count=100] [first seed=1900] [--json]
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {fresh,options,play,reserved,leaseTurns,readLease} from './lease.js'

// Cash now takes the largest quoted seasonal income and never invests.
// The other plans brew on winter opportunities. First/three tastes sample
// one or three candidate pours. Take lessons adds training to Three tastes.
// All offers checks every quote without considering future stock.
// Fair stock keeps a second cask for judging and makes one late fill.
// Order first fulfils Mieke's first request instead of brewing that winter.
// Orchard buys fruit for the fullest eligible barrel on the first harvest.
// House combines the orchard, training, stock planning and emergency trade.
export const plans=[
  {name:'Cash now',cash:true},
  {name:'First taste',samples:1},
  {name:'Three tastes',samples:3},
  {name:'Take lessons',samples:3,teach:true},
  {name:'All offers'},
  {name:'Fair stock',protect:true},
  {name:'Order first',protect:true,order:true},
  {name:'Order + trade',protect:true,order:true,trade:true},
  {name:'Orchard',protect:true,fruit:true},
  {name:'House',protect:true,fruit:true,teach:true,trade:true},
]
// Shuffle in a fixed order per season and recipe so otherwise identical
// policies try the same first glass when they reach the same rack.
function rank(seed,turn,action){
  let key=(seed^Math.imul(turn+5,1664525))>>>0
  for(const ch of action)key=Math.imul(key^ch.charCodeAt(0),16777619)
  key=Math.imul(key^(key>>>16),2246822519)
  key=Math.imul(key^(key>>>13),3266489917)
  return (key^(key>>>16))>>>0
}
const money=x=>x.income
const best=(items,worth=money)=>items.reduce((a,b)=>!a||worth(b)>worth(a)?b:a,null)
const pours=xs=>xs.filter(o=>o.action.startsWith('pour:'))
const uses3=o=>o.recipe.includes(3)
const measures=s=>s.barrels.reduce((n,b)=>n+b.liters/40,0)

function choose(s,xs,p){
  const action=name=>xs.find(o=>o.action===name)
  const stock=measures(s),fair=s.turn===leaseTurns
  const bids=pours(xs)
  if(fair){
    // Everyone can take their time at the final table.
    return best(bids,o=>o.income*1000+(o.score||0))||action('pass')
  }
  if(p.cash)return best(xs)
  const late=p.protect&&s.turn===leaseTurns-4
  const brew=late?action('brew'):action('split')||action('brew')
  if(p.order&&s.turn===0)return best(bids)
  // Brew in winter. A fresh fill needs four seasons before it can be sold.
  if(brew&&s.turn%4===0&&s.turn<=leaseTurns-4&&stock<1+(leaseTurns-s.turn)*3)return brew
  if(p.teach&&s.turn<4&&action('train'))return action('train')
  if(p.fruit&&s.turn===2){
    const basket=best(xs.filter(x=>x.action.startsWith('fruit:')),x=>s.barrels[x.id-1].liters)
    if(basket)return basket
  }
  if(p.trade&&action('trade')&&(!bids.length||stock<5))return action('trade')
  const fallback=action('work')
  if(stock<4)return fallback
  let candidates=bids
  // In the third year keep at least two casks that will qualify for the fair.
  // New batches mature in four seasons. Refilled 03 is ordinary stock.
  if(p.protect&&s.turn>=leaseTurns-4){
    candidates=bids.filter(x=>s.barrels.filter(b=>
      b.age+leaseTurns-s.turn>=4&&b.liters>x.recipe.filter(id=>b.id===id).length*40
    ).length>=2)
  }
  if(p.samples){
    const order=x=>rank(s.seed,s.turn,x.action)
    candidates=candidates.sort((a,b)=>order(a)-order(b)).slice(0,p.samples)
  }
  const bid=best(candidates)
  return bid&&bid.income>=fallback.income?bid:fallback
}

export function campaign(seed,side,p){
  const s=fresh(seed),moves=[]
  let onTable=false,refill=false,shortage=false,edge=0
  const names={brew:0,work:0,train:0,fruit:0,pour:0,trade:0}
  while(!s.result){
    assert.ok(moves.length<leaseTurns+2,'Stuck at '+JSON.stringify({seed,side,p,moves}))
    const xs=options(s)
    assert.ok(xs.length,'No legal action')
    const opener=moves.length===0
    const next=opener?xs.find(o=>o.action===side):choose(s,xs,p)
    assert.ok(next,'No choice at '+JSON.stringify({seed,side,p,moves,xs}))
    if(s.turn===leaseTurns){
      const reserve=reserved(s.barrels[2])
      shortage=!pours(xs).length
      onTable=reserve&&uses3(next)
      refill=!reserve&&uses3(next)
      const without=best(pours(xs).filter(o=>!uses3(o)))
      if(onTable)edge=next.income-(without?.income||0)
    }else if(!opener){
      const kind=next.action.split(':')[0]
      names[kind==='split'?'brew':kind]++
    }
    const before=s.cash
    moves.push(next.action)
    assert.ok(play(s,next.action))
    // Rebuild a complete campaign from the saved seed and decisions only.
    if(s.result){
      const replay=readLease(JSON.stringify({seed,actions:moves,draft:[]}))
      assert.deepEqual(replay.s.result,s.result)
      assert.deepEqual(replay.s.barrels,s.barrels)
      assert.equal(replay.s.wins,s.wins)
    }
    assert.ok(Number.isFinite(s.cash)&&Number.isFinite(s.goal))
    assert.ok(s.barrels.every(b=>b.liters>=0&&b.liters<=240&&b.liters%40===0))
    assert.equal(s.cash-before,next.income,'Different cash than preview at '+moves.join(','))
  }
  assert.equal(moves.length,leaseTurns+2)
  const {cash,win,prize}=s.result
  assert.equal(cash,s.cash)
  assert.equal(win,cash>=s.goal)
  assert.equal(moves.filter(m=>m.startsWith('pour:')).length,names.pour+Number(!shortage))
  return {seed,side,style:p.name,win,cash,margin:cash-s.goal,prize,won:s.wins,onTable,refill,shortage,edge,...names,moves}
}

const sum=arr=>arr.reduce((n,x)=>n+Number(x),0)
const percent=arr=>(sum(arr)*100/arr.length).toFixed(1)+'%'
const mid=arr=>{
  const sorted=arr.slice().sort((a,b)=>a-b)
  return (sorted[Math.floor((arr.length-1)/2)]+sorted[Math.floor(arr.length/2)])/2
}
export function compare(seeds){
  const outcomes=[],advantage=[],runs=[]
  for(const p of plans){
    const pairs=seeds.map(seed=>['sell','keep'].map(side=>campaign(seed,side,p)))
    for(const i of [0,1]){
      const row=pairs.map(pair=>pair[i])
      runs.push(...row)
      const avg=k=>+(sum(row.map(x=>x[k]))/row.length).toFixed(1)
      const rate=k=>percent(row.map(x=>x[k]))
      const median=k=>mid(row.map(x=>x[k]))
      outcomes.push({plan:p.name,opening:row[0].side,won:rate('win'),cash:median('cash'),
        'paid before fair':percent(row.map(x=>x.margin>=x.prize)),
        margin:median('margin'),prize:median('prize'),bids:avg('won'),brews:avg('brew'),
        lesson:avg('train'),fruit:avg('fruit'),work:avg('work'),trade:avg('trade'),
        'no stock':rate('shortage'),'old 03':rate('onTable'),'new 03':rate('refill')})
    }
    const when=fn=>pairs.filter(([sell,keep])=>fn(sell,keep))
    const sold=when((s,k)=>s.win&&!k.win),held=when((s,k)=>k.win&&!s.win)
    advantage.push({plan:p.name,'both win':when((s,k)=>s.win&&k.win).length,'only sell wins':sold.length,'only keep wins':held.length,
      'keep earns more':when((s,k)=>k.cash>s.cash).length,
      '03 decisive at fair':when((s,k)=>k.win&&k.edge>k.margin).length,
      'sell seed':sold[0]?.[0].seed??'—','keep seed':held[0]?.[0].seed??'—'})
  }
  return {outcomes,advantage,runs}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2)
  const [count=100,first=1900]=args.filter(x=>x!=='--json').map(Number)
  assert.ok(Number.isInteger(count)&&count>0&&count<=5000)
  assert.ok(Number.isInteger(first)&&first>=0&&first+count<=0x100000000)
  const results=compare(Array.from({length:count},(_,i)=>i+first))
  if(args.includes('--json'))console.log(JSON.stringify(results))
  else{
    console.log(results.runs.length+' scripted campaigns and ending reloads. '+count+' paired vintages per plan, seeds '+first+'–'+(first+count-1)+'.')
    console.log('Cash, lease margin and prize are medians. Bids won, brews, lessons, fruit and work are means.')
    console.table(results.outcomes)
    console.log('Counts by vintage. A decisive 03 means the best final recipe without the original fill falls short on the same inventory.')
    console.table(results.advantage)
  }
}

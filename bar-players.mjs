// node bar-players.mjs [number of vintages] [first vintage]
// Every script sees the same offers. Only the exhaustive search gets to
// inspect next winter. These totals compare policies, not human enjoyment.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {newBar,playBar,price,actions,writeBar,readBar,lostTables,yearBook,rewindBar,retryPlan} from './bar-game.js'

const codes={sell:'S',keep:'K',share:'J',supper:'U',trade:'T',pay:'P'}
const key=g=>g.history.map(a=>codes[a]).join('')
const has=(g,act)=>actions(g).includes(act)

function atBill(g){
  if(g.cash<g.rent&&has(g,'supper'))return 'supper'
  if(g.year===3&&g.shares<2&&has(g,'trade'))return 'trade'
  return 'pay'
}
function adaptive(g,guard){
  if(g.phase==='bill')return atBill(g)
  const cask=g.queue[0]
  if(cask.id===3&&guard)return has(g,'share')?'share':'keep'
  if(g.shares>=2)return 'sell'
  const remaining=g.queue.slice(1)
  const inTime=b=>b.age+3-g.year>=3
  // Only count barrels already on the rack. A kept cask can pay for
  // another brew or go to Jan in a later winter, never both.
  const spares=g.kept.filter(inTime).length+remaining.filter(inTime).length
  const needed=spares+g.shares<2
  if(has(g,'share'))return needed||g.cash>=g.rent?'share':'sell'
  if(!inTime(cask)||!has(g,'keep'))return 'sell'
  if(g.cash<g.rent&&!remaining.length)return 'sell'
  if(needed)return 'keep'
  if(g.cash<g.rent)return 'sell'
  // Prefer the cask that matures soonest if rent is already covered.
  return cask.age===2&&g.kept.length<2?'keep':'sell'
}

// Same six casks every time. Save Chapel for Jan, sell the rest, and
// try a kitchen trade on the selected bill. If unaffordable, that chance
// is gone. Unlike the adaptive policies there is no switch to supper.
function tradeOn(year){
  return g=>{
    if(g.phase==='bill')return g.year===year&&has(g,'trade')?'trade':'pay'
    if(g.queue[0].id!==3)return 'sell'
    return has(g,'share')?'share':'keep'
  }
}
const plans=[
  ['Cash first',g=>g.phase==='bill'?atBill(g):'sell'],
  ['Keep everything',g=>g.phase==='bill'?atBill(g):has(g,'keep')?'keep':has(g,'share')?'share':'sell'],
  ['Rent first',g=>g.phase==='bill'?atBill(g):g.cash<g.rent?'sell':has(g,'share')?'share':has(g,'keep')?'keep':'sell'],
  ['Trade in 1963',tradeOn(1)],
  ['Trade in 1964',tradeOn(2)],
  ['Trade in 1965',tradeOn(3)],
  ['Price aware',g=>adaptive(g,g.history[0]==='keep'||!g.history.length&&price(g)<=360)],
  ['Protect Chapel',g=>adaptive(g,true)],
  ['Sold Chapel',g=>g.history.length?adaptive(g,false):'sell']
]
function simulate(seed,choose,row){
  let g=newBar(seed)
  while(g.phase!=='result'){
    const a=choose(g)
    assert.ok(has(g,a),'No '+a+' after '+key(g)+' on vintage '+seed)
    const quote=a==='sell'?price(g):0
    const next=playBar(g,a)
    assert.notEqual(next,g)
    if(a==='sell')assert.equal(next.cash,g.cash+quote)
    assert.ok(next.history.length<=22)
    g=readBar(writeBar(next))
    assert.deepEqual(g,next)
    row.reloads++
  }
  row.games++
  if(g.won)row.wins++
  if(g.perfect)row.perfect++
  if(g.chapel==='shared')row.chapel++
  if(g.help==='supper')row.supper++
  if(g.help==='trade')row.trade++
  return g
}

// Each legal choice is taken once per branch. Do not offer a retry, an
// undo or a different vintage to the solver. Count terminal runs separately
// from the number of vintages in which a given recovery was possible.
function search(seed,visit){
  let nodes=0
  function walk(g){
    nodes++
    if(g.phase==='result'){
      visit(g)
      return
    }
    const choices=actions(g).filter(a=>Object.hasOwn(codes,a))
    if(!choices.length||g.history.length>22)throw Error('Stuck '+seed+' '+key(g))
    for(const a of choices){
      const next=playBar(g,a)
      if(next===g)throw Error('Invalid '+a+' on '+seed+' '+key(g))
      walk(next)
    }
  }
  walk(newBar(seed))
  return nodes
}

// For every ending, find the latest winter whose actual move prefix
// also occurred in a successful path. A near miss can seek a full house.
// This independent check knows the final paths and never queries the
// game's suggestion until after it has worked out the right winter.
const earlier=prefix=>prefix.slice(0,prefix.lastIndexOf('P',prefix.length-2)+1)
function retryAudit(stats,check){
  const won=new Set(),perfect=new Set(),buckets=new Map()
  const toWin=new Set(),toPerfect=new Set()
  function add(g){
    const path=key(g),start=earlier(path)
    if(g.won){
      if(check)for(let i=0;i<path.length;i++){
        const decision=path.slice(0,i)
        toWin.add(decision)
        if(g.perfect)toPerfect.add(decision)
      }
      for(let p=start;;p=earlier(p)){
        won.add(p)
        if(g.perfect)perfect.add(p)
        if(!p)break
      }
    }
    if(g.perfect)return
    const id=start+(g.won?'w':'l')
    if(!buckets.has(id))buckets.set(id,{start,count:0,end:g})
    buckets.get(id).count++
  }
  function finish(){
    for(const {start,count,end} of buckets.values()){
      const target=end.won?perfect:won
      if(!target.size){
        if(check)assert.equal(retryPlan(end),null)
        continue
      }
      let prefix=start
      while(!target.has(prefix))prefix=earlier(prefix)
      const step=prefix.split('P').length-1
      const table=end.won?stats.toPerfect:stats.toWin
      table[end.year-step]+=count
      if(!end.won&&end.year===3){
        stats.lastWinterLost+=count
        if(step<3)stats.needEarlier+=count
      }
      if(check){
        const {winter:back,index,changed}=retryPlan(end)
        const prefixes=end.won?toPerfect:toWin
        const path=key(end)
        let latest=path.length-1
        while(latest>0&&!prefixes.has(path.slice(0,latest)))latest--
        assert.equal(index,latest,'Wrong fork on '+end.seed+' '+path)
        assert.equal(changed,end.history[latest])
        if(stats.checks%37===0)assert.deepEqual(rewindBar(end),back)
        assert.equal(key(back),prefix,'Wrong winter on '+end.seed+' '+key(end))
        assert.equal(back.year,step)
        assert.equal(back.phase,'play')
        stats.checks++
      }
    }
  }
  return {add,finish}
}

export function compare(countSeeds=1000,start=0){
  const tradeWindows={}
  const retries={toWin:[0,0,0,0],toPerfect:[0,0,0,0],lastWinterLost:0,needEarlier:0,checks:0}
  const outcomes=plans.map(([player])=>({player,games:0,wins:0,perfect:0,chapel:0,supper:0,trade:0,reloads:0}))
  const totals={vintages:countSeeds,nodes:0,paths:0,wins:0,perfect:0,solvable:0,perfectPossible:0,withSale:0,withKeep:0,
    saleNeedsHelp:0,saleNeedsTrade:0,noHelp:0,winningWithoutChapel:0,missedLastTable:0}
  let common,commonPerfect
  const unsolved=[],noRecovery=[],imperfect=[]
  const examples={}
  for(let seed=start;seed<start+countSeeds;seed++){
    const tradeYears=[]
    for(const [i,[name,choose]] of plans.entries()){
      const run=simulate(seed,choose,outcomes[i])
      if(run.won&&name.startsWith('Trade in'))tradeYears.push(name.slice(-4))
      if(seed===start)examples[name]=key(run)
    }
    const windows=tradeYears.join(', ')||'none'
    tradeWindows[windows]=(tradeWindows[windows]||0)+1
    let win=false,perfect=false,sale=false,keep=false,alone=false,saleAlone=false,saleNoTrade=false,other=false
    const universal=new Set(),universalPerfect=new Set()
    const audit=retryAudit(retries,seed-start<20)
    const nodes=search(seed,g=>{
      audit.add(g)
      totals.paths++
      if(!g.won)return
      if(g.year!==3||g.shares<2||g.cash<0)throw Error('Invalid win on '+seed+' '+key(g))
      const path=key(g)
      if(!common||common.has(path))universal.add(path)
      totals.wins++
      win=true
      if(!g.help)alone=true
      if(g.chapel!=='shared')other=true
      else if(g.tables<3)totals.missedLastTable++
      if(g.history[0]==='sell'){
        sale=true
        if(!g.help)saleAlone=true
        if(g.help!=='trade')saleNoTrade=true
        if(seed===start)examples['Recovery']??=path
      }else keep=true
      if(g.perfect){
        if(g.chapel!=='shared'||g.tables!==3)throw Error('Invalid perfect on '+seed+' '+path)
        if(!commonPerfect||commonPerfect.has(path))universalPerfect.add(path)
        totals.perfect++
        perfect=true
        if(seed===start)examples['Perfect']??=path
      }
    })
    audit.finish()
    totals.nodes+=nodes
    totals.solvable+=Number(win)
    totals.perfectPossible+=Number(perfect)
    totals.withSale+=Number(sale)
    totals.withKeep+=Number(keep)
    totals.saleNeedsHelp+=Number(sale&&!saleAlone)
    totals.saleNeedsTrade+=Number(sale&&!saleNoTrade)
    totals.noHelp+=Number(alone)
    totals.winningWithoutChapel+=Number(other)
    if(!win)unsolved.push(seed)
    if(!perfect)imperfect.push(seed)
    if(!sale)noRecovery.push(seed)
    common=universal
    commonPerfect=universalPerfect
  }
  return {outcomes,totals,examples,tradeWindows,retries,unsolved:unsolved.slice(0,8),noRecovery:noRecovery.slice(0,8),imperfect:imperfect.slice(0,8),
    allVintages:{wins:common.size,perfect:commonPerfect.size,firstWin:common.values().next().value,firstPerfect:commonPerfect.values().next().value}}
}
// Exhaustive feasibility without replaying a whole tree per seed.
// Group by the actual pattern of departures. Build all routes with generous
// cash once per pattern. Their only constraints at lower starting cash are
// the four bills, including any kitchen purchase taken before paying.
function profiles(seed){
  const initial=newBar(seed),book=initial.book
  initial.cash+=100000
  const all=[],perfect=[],recover=[]
  function solve(g){
    if(g.phase!=='result'){
      for(const action of actions(g))solve(playBar(g,action))
      return
    }
    if(!g.won)return
    let subtract=100000
    const plan=g.years.map((y,i)=>{
      const n=[0,0,0]
      for(const c of y.sold)n[c.age-1]++
      subtract+=n[0]*book[i][0]+n[1]*book[i][1]+n[2]*book[i][2]
      const extra=y.cash-subtract
      subtract-=y.rent
      return [n[0],n[1],n[2],extra]
    })
    const path={plan}
    all.push(path)
    if(g.perfect)perfect.push(path)
    if(g.history[0]==='sell')recover.push(path)
  }
  solve(initial)
  function canAfford(paths,book){
    outer:for(let i=0;i<paths.length;i++){
      const {plan}=paths[i]
      let balance=0
      for(let j=0;j<4;j++){
        const n=plan[j],p=book[j]
        balance+=p[0]*n[0]+p[1]*n[1]+p[2]*n[2]-p[3]
        if(balance+n[3]<0)continue outer
      }
      if(i>0)[paths[i],paths[0]]=[paths[0],paths[i]]
      return true
    }
    return false
  }
  return book=>{
    const top=canAfford(perfect,book),sold=canAfford(recover,book)
    return {top,sold,any:top||sold||canAfford(all,book)}
  }
}
export function audit(n=1000000){
  const cache=new Map(),fail={unsolved:0,imperfect:0,noRecovery:0}
  const first={}
  const mark=(k,i)=>{if(!fail[k]++)first[k]=i}
  for(let i=0;i<n;i++){
    const departures=[0,1,2].map(year=>lostTables({seed:i,year})).join('')
    if(!cache.has(departures))cache.set(departures,profiles(i))
    const {top,sold,any}=cache.get(departures)(yearBook(i))
    if(!top)mark('imperfect',i)
    if(!sold)mark('noRecovery',i)
    if(!any)mark('unsolved',i)
  }
  return {n,...fail,first}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const n=Number(process.argv[2]||1000),start=Number(process.argv[3]||0)
  assert.ok(Number.isSafeInteger(n)&&n>0&&Number.isSafeInteger(start)&&start>=0&&start+n<=1000000)
  const {outcomes,...figures}=compare(n,start)
  console.table(outcomes)
  console.log(figures)
  if(!start){
    const sample=audit(n)
    assert.equal(sample.unsolved,n-figures.totals.solvable)
    assert.equal(sample.imperfect,n-figures.totals.perfectPossible)
    assert.equal(sample.noRecovery,n-figures.totals.withSale)
    console.log('Across all seed values',audit())
  }
}

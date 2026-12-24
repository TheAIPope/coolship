// node harvest-players.mjs [pairs=100] [first seed=1905]
// Policies use the current fruit, the two orders and the filled crates only.
// The route search separately inspects every no-miss split for each weather.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {startRain,sortRain,readRain,saveRain} from './rain.js'

export const styles=[
  'Alternate', 'First three', 'Red to brewer', 'Barrel colour', 'Gold first',
  'Fill Léa first', 'Read both orders', 'Miss in first', 'Miss in second', 'Protect gift'
]
const count=(fruit,tone)=>fruit.filter(k=>k===tone||k==='rare').length
const hungry=(fruit,tone)=>Math.max(0,2-count(fruit,tone))
const toss=(s,move)=>assert.ok(sortRain(s,move),[s.seed,...s.actions,move].join(' '))

export function choose(s,style,index){
  const {want,ask,crop}=s.rows[s.year]
  const k=crop[index], l=s.left, r=s.right
  if(style==='Alternate')return index%2?'right':'left'
  if(style==='First three')return index<3?'left':'right'
  if(style==='Red to brewer')return k==='red'?'left':'right'
  if(style==='Barrel colour')return k===want?'left':'right'
  if(style==='Fill Léa first')return r.length<4?'right':'left'
  // Keep three ordinary handfuls and the rare last fruit in summer one.
  if(style==='Gold first'&&!s.year){
    if(k==='rare')return 'left'
    if(l.length===3)return 'right'
    if(k===want||r.length===3||l.length+hungry(l,want)<3)return 'left'
    return 'right'
  }
  // Lose exactly one ordinary handful after Léa's free catch has been used.
  const insure=style==='Protect gift'
  const lose=s.year?style==='Miss in second'||insure:style==='Miss in first'
  if(lose&&index===1+s.seed%5)return 'miss'
  // Insure each recipe before aiming for a reserve on the very last pick.
  const goal=s.year&&s.results[0].shared&&!insure?4:3
  if(r.length>=4)return 'left'
  if(l.length>=goal)return 'right'
  const lw=hungry(l,want), rw=hungry(r,ask)
  if(lw&&(k==='rare'||k===want))return 'left'
  if(rw&&(k==='rare'||k===ask))return 'right'
  // Leave space for whichever colours we still need.
  return goal-l.length>lw?'left':'right'
}

export function harvest(seed,style){
  const s=startRain(seed)
  for(let y=0;y<2;y++){
    if(y)toss(s,'next')
    for(let i=0;i<s.rows[y].crop.length;i++){
      const move=choose(s,style,i)
      if(move==='miss')s.caught=true
      toss(s,move)
    }
  }
  const restored=readRain(saveRain(s))
  assert.deepEqual(restored,s)
  return s
}

export function perfect(a,b){
  return a.brew&&a.shared&&b.brew&&b.shared&&(a.gold||b.gold)
}

// Enumerate the 128 first-summer splits. The gift is the only change to
// second-summer inventory, so expand its 128 splits once per gift state.
export function routes(seed){
  const initial=startRain(seed),n=initial.rows[0].crop.length
  // The forecast is immutable. Give each branch new crates and records.
  const reset=()=>({...initial,left:[],right:[],actions:[],results:[]})
  const masks=1<<n
  const here=(s,m)=>{
    for(let i=0;i<n;i++)toss(s,m>>i&1?'right':'left')
    return s.results[s.year]
  }
  const out={endings:masks*masks,perfect:0,firstGold:0,recover:0,example:null}
  const next=new Map()
  for(let m=0;m<masks;m++){
    const s=reset()
    const a=here(s,m)
    if(a.gold)out.firstGold++
    if(!next.has(a.shared)){
      const starts=s.actions.slice()
      const follow=[]
      for(let p=0;p<masks;p++){
        const t=reset()
        for(const move of starts)toss(t,move)
        toss(t,'next')
        const b=here(t,p)
        follow.push({b,finish:t.actions.slice(n)})
      }
      next.set(a.shared,follow)
    }
    for(const {b,finish} of next.get(a.shared)){
      if(a.gold&&b.brew&&b.shared)out.recover++
      if(!perfect(a,b))continue
      out.perfect++
      if(!out.example)out.example=s.actions.concat(finish)
    }
  }
  return out
}

export function simulate(pairs,first){
  const table=styles.map(style=>({style,brewBoth:0,shareBoth:0,goldFirst:0,goldLast:0,fullLast:0,perfect:0}))
  const total={pairs,plays:pairs*styles.length,endings:0,perfect:0,noWin:0,noRepair:0,fewest:Infinity,most:0}
  for(let seed=first;seed<first+pairs;seed++){
    const paths=routes(seed)
    total.endings+=paths.endings
    total.perfect+=paths.perfect
    total.noWin+=+!paths.perfect
    total.noRepair+=+!paths.recover
    total.fewest=Math.min(total.fewest,paths.perfect)
    total.most=Math.max(total.most,paths.perfect)
    for(const row of table){
      const [a,b]=harvest(seed,row.style).results
      row.brewBoth+=+(a.brew&&b.brew)
      row.shareBoth+=+(a.shared&&b.shared)
      row.goldFirst+=+a.gold
      row.goldLast+=+b.gold
      row.fullLast+=+(b.brew&&b.shared)
      row.perfect+=+perfect(a,b)
    }
  }
  return {total,table}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [pairs=100,first=1905]=process.argv.slice(2).map(Number)
  assert.ok(Number.isInteger(pairs)&&pairs>=1&&pairs<=5000)
  assert.ok(Number.isInteger(first)&&first>=0&&first+pairs<=2**32)
  const {total,table}=simulate(pairs,first)
  console.log('Harvest before rain, seeds '+first+'–'+(first+pairs-1))
  console.log('fullLast = brew and share in the second summer. perfect = twice brewed, twice shared, at least one gold.')
  console.table(table)
  console.log(total)
  assert.equal(total.noWin,0)
}

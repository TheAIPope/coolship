// node hands-players.mjs [vintages=1000] [first seed=2009]
// Policies operate on the visible casks and orders. No time or farm state.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {newHands,actHands,readHands,saveHands} from './hands.js'

export const styles=['Equal parts','Lead first','Fullest cask','Hold the booking','Plan all six']
const draw=(s,action)=>{
  if(!actHands(s,action))throw Error('Invalid draw '+[s.seed,...s.actions,action].join(' '))
}
const partsOf=s=>[1,2].map(d=>s.stock.map((_,k)=>k===s.lead?3:k===(s.lead+d)%3?2:1))
const available=(stock,parts)=>stock.map((n,i)=>n-parts[i])
const debit=(stock,pair)=>stock.map((n,i)=>n-Number(pair[0]===i)-Number(pair[1]===i))
const missing=stock=>stock.reduce((short,n)=>short+Math.max(0,-n),0)
const service=(stock,pairs)=>pairs.reduce(debit,stock)
const fits=(stock,pair)=>!missing(debit(stock,pair))
const orders=s=>s.guests[0].orders.flatMap(a=>s.guests[1].orders.map(b=>[a,b,s.guests[2].orders[0]]))
const invite={id:2,label:'Old Chapel'}

// Count each leading recipe and selection of three accepted pair orders
// once. A single missing measure can be supplied from the archive.
export function routes(seed){
  const s=newHands(seed)
  const result={wins:0,rescues:0,short:0,winningBlends:0,example:null}
  for(const parts of partsOf(s)){
    let solved=false
    const stock=available(s.stock,parts)
    for(const pairs of orders(s)){
      const needed=missing(service(stock,pairs))
      if(!needed){
        solved=true
        result.wins++
        result.example??={parts,pairs}
      }else if(needed===1)result.rescues++
      else result.short++
    }
    result.winningBlends+=Number(solved)
  }
  return result
}

function mix(s,style){
  if(style==='Equal parts')return [2,2,2]
  const [a,b]=partsOf(s)
  if(style==='Lead first')return a
  // The visiting party has booked the last two glasses. A player can hold
  // these aside before assigning the extra measure to either neighbour.
  const stock=style==='Hold the booking'?debit(s.stock,s.guests[2].orders[0]):s.stock
  return stock[(s.lead+1)%3]>=stock[(s.lead+2)%3]?a:b
}
function pairFor(s,style){
  const pairs=s.guests[s.table].orders
  const hold=style==='Hold the booking'&&s.table<2
  const free=hold?debit(s.left,s.guests[2].orders[0]):s.left
  return pairs.find(p=>fits(free,p))||pairs.find(p=>fits(s.left,p))||pairs[0]
}
function fill(s,parts){
  for(const [k,n] of parts.entries())for(let i=0;i<n;i++)draw(s,String(k))
  draw(s,'bottle')
}
function deliver(s,order,useArchive){
  for(const k of order){
    if(s.left[k])draw(s,String(k))
    else if(s.guest&&s.table===0&&!s.pair.includes(4))draw(s,'favourite')
    else if(useArchive&&s.archive)draw(s,'wild')
    else draw(s,String(s.left.findIndex(n=>n>0)))
  }
  draw(s,'serve')
}
function checked(s){
  assert.ok(s.result)
  assert.deepEqual(readHands(saveHands(s)),s)
  return s
}
export function play(seed,style,useArchive=true){
  const s=newHands(seed)
  const plan=style==='Plan all six'?routes(seed).example:null
  fill(s,plan?.parts||mix(s,style))
  for(let i=0;i<3;i++)deliver(s,plan?.pairs[i]||pairFor(s,style),useArchive)
  return checked(s)
}

// Repeat a winning plan with only the second and third notes exchanged.
// Hold the three requests fixed to isolate the effect of the blend.
// If a cask runs out with no help, substitute the first available pour.
// Sometimes the substitute suits the guest's other acceptable pairing.
export function oneChange(seed,choice){
  const s=newHands(seed,choice==='regular'?invite:null)
  const {parts,pairs}=routes(seed).example
  const replacement=parts.map(n=>n===3?n:3-n)
  const scarce=replacement.indexOf(2)
  fill(s,replacement)
  for(const pair of pairs){
    if(s.guest&&!s.table&&pair.includes(scarce)){
      draw(s,'favourite')
      deliver(s,[pair[1-pair.indexOf(scarce)]],false)
    }else deliver(s,pair,choice==='archive')
  }
  return checked(s)
}

export function simulate(vintages,first=2009){
  const totals={vintages,unwinnable:0,bothBlends:0,oneBlend:0,plans:0,wins:0,archiveRoutes:0,twoOrMoreShort:0}
  const change={lostWithoutHelp:0,allWithArchive:0,favouriteServed:0,wonWithRegular:0,savedByRegular:0}
  const table=styles.map(style=>({style,won:0,allServed:0,noHelp:0,rescued:0,opened:0}))
  for(let i=0;i<vintages;i++){
    const seed=first+i,r=routes(seed)
    totals.unwinnable+=Number(!r.wins)
    totals.bothBlends+=Number(r.winningBlends===2)
    totals.oneBlend+=Number(r.winningBlends===1)
    totals.plans+=r.wins+r.rescues+r.short
    totals.wins+=r.wins
    totals.archiveRoutes+=r.rescues
    totals.twoOrMoreShort+=r.short
    assert.ok(r.example,'Unsolvable vintage '+seed)
    for(const row of table){
      const without=play(seed,row.style,false).result
      const withHelp=play(seed,row.style).result
      row.won+=Number(withHelp.win)
      row.noHelp+=Number(without.hits===3)
      row.allServed+=Number(withHelp.hits===3)
      row.rescued+=Number(without.hits<3&&withHelp.hits===3)
      row.opened+=Number(!withHelp.archive)
    }
    const alone=oneChange(seed,'none'),invited=oneChange(seed,'regular')
    change.lostWithoutHelp+=Number(alone.result.hits<3)
    change.allWithArchive+=Number(oneChange(seed,'archive').result.hits===3)
    change.favouriteServed+=Number(invited.actions.includes('favourite'))
    change.wonWithRegular+=Number(invited.result.win)
    change.savedByRegular+=Number(invited.result.win&&!alone.result.win)
  }
  return {totals,change,table}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [vintages=1000,first=2009]=process.argv.slice(2).map(Number)
  assert.ok(Number.isInteger(vintages)&&vintages>=1&&vintages<=10000)
  assert.ok(Number.isInteger(first)&&first>=0&&first+vintages<=2**32)
  const {totals,change,table}=simulate(vintages,first)
  console.log('Many Hands, seeds '+first+'–'+(first+vintages-1))
  console.log('won = full win. allServed = all requests met. noHelp = all served without archive access.')
  console.table(table)
  console.log(totals)
  console.log('Keep every order and swap one measure of the two supporting notes',change)
  assert.equal(totals.unwinnable,0)
  assert.equal(table.at(-1).won,vintages)
  assert.equal(change.allWithArchive,vintages)
}

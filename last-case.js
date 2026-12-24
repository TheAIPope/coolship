// Louise remembers a past glass. Only a mature bottle-room lot can supply
// her case. This farm owns both the decision and its receipt at dawn.
import {seasons,uncork,casePrice,openHouse,welcomeVisitor} from './sim.js'
import {identity} from './cooper.js'
import {invitation} from './second-order.js'
import {nextDawn} from './night-watch.js'

const year=t=>1900+Math.floor(t/4)
const log=(s,line)=>s.log.unshift(seasons[s.turn%4]+' '+year(s.turn)+' · '+line)
const named=v=>typeof v==='string'&&!!v.trim()
const count=n=>Number.isSafeInteger(n)&&n>=0
const positive=n=>count(n)&&n>0
const money=n=>'Fr '+n.toLocaleString('en-US')
const payment=n=>Math.round(n*.6)

// Never infer an oak from the beer currently in that rack position.
// On pre-cooper lots the original number is the oak's identity.
function provenance(lot,guest){
  const old=(Array.isArray(guest.sources)?guest.sources:[])
    .filter(src=>src&&positive(identity(src))&&positive(src.liters))
  const larger=(a,b)=>!a||b.liters>a.liters?b:a
  // Look from Louise's side of the table. When several of her old oaks
  // appear, prefer the one she tasted most in her original bottle.
  const shared=old.filter(src=>lot.sources.some(o=>identity(o)===identity(src))).reduce(larger,null)
  const oak=shared?lot.sources.find(src=>identity(src)===identity(shared)):lot.sources.reduce(larger,null)
  const crop=lot.sources.filter(src=>named(src.fruit)).reduce(larger,null)
  const from=shared||old.reduce(larger,null)
  const guestNumbers=[...new Set(old.slice().sort((a,b)=>b.liters-a.liters).map(identity))]
  return {number:identity(oak),guestNumber:from?identity(from):null,guestNumbers,
    slot:oak.id,connection:!!shared,fruit:crop?.fruit||''}
}

export function quoteCase(s,index){
  const batch=s?.lots?.[index]
  if(!count(index)||!Array.isArray(s?.lots)||!batch||!named(batch.name)||
    !count(batch.turn)||!count(batch.due)||batch.due>s.turn||!count(batch.bottles)||batch.bottles<60||
    !Array.isArray(batch.sources)||!batch.sources.length||!batch.sources.every(src=>
      positive(src?.id)&&positive(identity(src))&&positive(src.liters)&&count(src.age)))return null
  const previous=caseState(s)
  // One birthday per brewery year, even if there's a second mature lot.
  if(previous&&(previous.phase!=='done'||s.turn<previous.turn+4))return null
  const order=invitation(s)
  if(!order?.ready||order.source.turn>=s.turn||!named(order.source.name))return null
  // A sister remembers the last bottle she actually received. A whole-lot
  // merchant sale leaves that memory intact, even if the names are identical.
  const lot=uncork(s,index)
  const guest=s.releases.find(r=>r===order.source||(r.louise?.hold&&r.louise.settled!=null))??order.source
  const origin=provenance(lot,guest)
  const full=lot.price,caseValue=casePrice(lot)
  if(!positive(full)||!positive(caseValue)||!Number.isFinite(lot.rep))return null
  const rep=Math.min(100-s.rep-lot.rep,origin.connection?2:1)
  const dish=guest.supper?.dish||''
  // The slot alone is unsafe. Another release can shift the whole rack.
  // Include the source vintage, customer and current till in the quote.
  const ticket=JSON.stringify([index,s.seed,s.turn,s.house?.active,s.cash,s.rep,s.releases.length,
    guest.turn,guest.name,dish,guest.sources,lot.name,lot.bottled,lot.maker,lot.sources,
    lot.profile,lot.score,lot.bottles,full,lot.rep,rep])
  return {ticket,index,lot,guest,...origin,label:lot.name,year:year(lot.bottled),
    guestLabel:guest.name,dish,bottles:lot.bottles,full,now:full-caseValue,
    caseValue,thanks:payment(caseValue),rep}
}

export function sellCase(s,ticket,hold,now=Date.now()){
  const quote=s.lots?.map((_,i)=>quoteCase(s,i)).find(q=>q&&q.ticket===ticket)
  if(!quote||typeof hold!=='boolean'||!Number.isFinite(now)||!Number.isFinite(nextDawn(now)))
    throw Error('The rack has changed. Check the bottles before selling.')
  const {index,label,year,number,guestNumber,guestNumbers,slot,fruit,connection,guestLabel,dish,bottles,full,caseValue}=quote
  openHouse(s,index,hold)
  const record={ticket,label,year,number,guestNumber,guestNumbers,slot,fruit,connection,guestLabel,dish,bottles,
    full,caseValue,hold,now:hold?quote.now:full,thanks:hold?quote.thanks:0,rep:hold?quote.rep:0,
    seed:s.seed,turn:s.turn,due:nextDawn(now),sale:s.releases.length}
  s.lastCase=record
  // The release ledger grows from the front. Count from the oldest sale
  // so later sales, even identically named ones, never receive this money.
  s.releases[0].louise={guestLabel,hold,number,guestNumber,connection,thanks:0}
  log(s,hold?'Set six bottles of “'+label+'” aside for Louise.':
    'The merchant took the last case of “'+label+'”. Louise will hear from us in the morning.')
  return record
}

const receipt=(s,r)=>s.releases[s.releases.length-r.sale]
export function caseState(s,now=Date.now()){
  const r=s?.lastCase
  if(!r||r.seed!==s.seed||!named(r.ticket)||!named(r.label)||!named(r.guestLabel)||
    !positive(r.sale)||!Number.isFinite(r.due)||!Number.isFinite(now)||
    !count(r.now)||!positive(r.full)||!positive(r.caseValue)||!count(r.bottles)||
    !count(r.rep)||r.rep>(r.connection?2:1)||typeof r.hold!=='boolean'||
    r.now!==r.full-(r.hold?r.caseValue:0)||r.thanks!==(r.hold?payment(r.caseValue):0))return null
  const done=Number.isFinite(r.settled)
  const phase=done?'done':now<r.due?'waiting':'ready'
  return {...r,phase,rep:done?r.rep:Math.min(r.rep,100-s.rep)}
}

export function settleCase(s,ticket,now=Date.now()){
  const visit=caseState(s,now)
  if(!visit||visit.phase!=='ready'||visit.ticket!==ticket)
    throw Error('Louise has no visit ready just yet.')
  const r=s.lastCase,sale=receipt(s,r)
  if(!sale||!sale.louise||sale.louise.hold!==r.hold||sale.louise.settled!=null||
    sale.name!==r.label||sale.turn!==r.turn||sale.price!==r.now||
    sale.bottles!==r.bottles-(r.hold?6:0))
    throw Error('Check this vintage in the release book.')
  r.settled=now
  sale.louise.settled=now
  if(r.hold){
    r.rep=visit.rep
    sale.louise.thanks=r.thanks
    sale.bottles+=6
    sale.price+=r.thanks
    sale.rep+=r.rep
    s.cash+=r.thanks
    s.rep+=r.rep
    const visitor=r.rep>0&&welcomeVisitor(s)
    if(visitor)r.visitor=visitor
    log(s,'Louise collected six bottles of “'+r.label+'” for '+money(r.thanks)+'.'+(visitor?' '+visitor:''))
  }else{
    log(s,'Louise kept the label of “'+r.label+'” beside “'+r.guestLabel+'” in her book.')
  }
  return r
}

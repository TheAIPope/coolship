// The second signature. A family trial is a few drops in one tasting glass.
// Its proportions scale to the bench, but no beer leaves a cask here.
import {seasons} from './sim.js'
import {compareMix} from './bottle-trial.js'
import {gain,glassKey} from './house.js'
import {pending} from './bequests.js'
import {identity} from './cooper.js'
import {nextDawn} from './night-watch.js'
import {birthdayCellar} from './last-case-demo.js'
import {quoteCase,sellCase,settleCase} from './last-case.js'

const validName=v=>typeof v==='string'&&v.trim().length>0
const profile=p=>Array.isArray(p)&&p.length===7&&p.every(v=>Number.isFinite(v)&&v>=0&&v<=100)
const isOak=n=>Number.isSafeInteger(n)&&n>0
const year=t=>1900+Math.floor(t/4)
const copy=v=>JSON.parse(JSON.stringify(v))
const receipt=(s,r)=>s.releases[s.releases.length-r.sale]
const goalOK=g=>g==='echo'||g==='twist'
const date=t=>seasons[t%4]+' '+year(t)
const byCount=n=>Array.from({length:4},(_,i)=>Number(i>=n))
const count=p=>p.filter(v=>v===0).length

// A sale to the merchant is not a shared bottle. Older breweries can start
// with an actual supper once Louise has returned with news of the meal.
function sourceFor(s){
  if(s.lastCase&&s.lastCase.settled==null)return
  const anyCase=s.lastCase||s.releases.some(r=>r.louise)
  const release=anyCase?s.releases.find(r=>r.louise?.hold===true&&Number.isFinite(r.louise.settled)):
    s.releases.find(r=>r.supper&&r.supper.due<=s.turn)
  if(!release||release.heirloom||!validName(release.name)||!validName(release.maker)||
    !profile(release.profile)||!Number.isSafeInteger(release.turn)||!Array.isArray(release.sources))return
  const sources=release.sources.filter(v=>v&&isOak(identity(v))&&v.liters>0)
  const oak=anyCase?sources.find(v=>identity(v)===release.louise.number):
    sources.sort((a,b)=>b.liters-a.liters)[0]
  if(!oak)return
  const people=s.house.people
  const makerId=people.findIndex(p=>p.name===release.maker)
  const heirs=people.map((p,id)=>({name:p.name,id})).filter(p=>p.name!==release.maker&&validName(p.name))
  if(makerId<0||!heirs.length)return
  return {seed:s.seed,sale:s.releases.length-s.releases.indexOf(release),source:anyCase?'case':'supper',
    label:release.name,year:year(release.bottled??release.turn),number:identity(oak),maker:release.maker,
    makerId,heirs,profile:[...release.profile],fruit:oak.fruit||'',dish:release.supper?.dish||''}
}

function sample(b){
  return {id:b.id,number:identity(b),fill:glassKey(b),name:b.name||b.batch,batch:b.batch,
    fruit:b.fruit||'',profile:[...b.profile],age:b.age,liters:b.liters}
}

// The same archived pair can be tasted again after the cellar has changed.
// Bench price and family skills play no role in this little glass.
export function heirTrial(s,offer,pours){
  if(!offer||!Array.isArray(pours)||!pours.length||pours.length>4)return null
  const amounts={}
  for(const side of pours){
    if(side!==0&&side!==1)return null
    const id=(side?offer.right:offer.left).id
    amounts[id]=(amounts[id]||0)+10
  }
  // Use the bench's own fruit share and rounding rules. A glass scaled
  // straight up from this table must have the very same flavour match.
  const mix=compareMix({barrels:[offer.left,offer.right],rep:0},offer,amounts)
  if(!mix)return null
  const {profile,score,notes,style}=mix.preview
  return {profile,score,notes,style,amounts,fit:mix.fit}
}

// A twist should still taste like the old beer. Prefer one discernible step
// away from the closest glass, keeping at least one measure from each cask.
// Rank actual blends so neither goal can demand a taste the cellar lacks.
function recipes(s,offer){
  const trials=[0,1,2,3,4].map(n=>heirTrial(s,offer,byCount(n)))
  // All joint highest matches count as echoes. When displaying one of
  // those recipes, prefer its quality, then the first in fixed pour order.
  const echo=trials.reduce((best,t,n)=>t.fit>trials[best].fit||
    (t.fit===trials[best].fit&&t.score>trials[best].score)?n:best,0)
  const original=offer.profile,nearest=trials[echo]
  let twist,rank=-Infinity
  for(let index=0;index<6;index++)for(const n of [1,2,3]){
    const t=trials[n],target=t.profile[index],delta=target-nearest.profile[index]
    if(t.fit===nearest.fit||!delta||Math.sign(delta)!==Math.sign(target-original[index]))continue
    // Rounded attributes can repeat across two ratios. Pick only a
    // distinct notch, so no echo can accidentally satisfy both tasks.
    if(trials.some((other,i)=>i!==n&&other.profile[index]===target))continue
    const end=trials[n>echo?4:0].profile[index]
    const lift=Math.abs(end-nearest.profile[index])*(delta>0?1:.33)
    const qualityPenalty=Math.max(0,61-t.score)
    const value=lift-2*Math.abs(Math.abs(delta)-10)-qualityPenalty*4+t.fit*.1
    if(value>rank){
      rank=value
      twist={index,up:delta>0,target,best:n}
    }
  }
  if(!twist)return
  const sameOak=offer.left.number===offer.number||offer.right.number===offer.number
  const depth=Math.min(nearest.score,trials[twist.best].score)
  const score=(sameOak?200:0)+nearest.fit+Math.min(35,rank)+depth*2+Math.min(...trials.map(t=>t.score))*.65
  return {echo,twist,score}
}
export function heirGoal(offer,goal){
  if(!offer||!goalOK(goal))return null
  return goal==='echo'?offer.echo:offer.twist.best
}

function sourceStamp(sale){
  return JSON.stringify([sale.name,sale.turn,sale.bottled,sale.maker,sale.sources,sale.profile,sale.louise,sale.supper])
}
export function heirOffer(s){
  if(!s?.house?.people||s.guidance||!Array.isArray(s.releases)||!Array.isArray(s.barrels)||
    (s.heirloom&&s.heirloom.settled==null))return null
  const origin=sourceFor(s)
  if(!origin)return null
  const reserved=new Set(pending(s))
  const stock=s.barrels.filter(b=>b.age>=4&&b.liters>=40&&!reserved.has(b)&&profile(b.profile)&&
    isOak(b.id)&&isOak(identity(b))).map(sample)
  let top,rank=-Infinity
  for(let i=0;i<stock.length;i++)for(let j=i+1;j<stock.length;j++){
    const [left,right]=(s.seed+origin.sale)%2?[stock[j],stock[i]]:[stock[i],stock[j]]
    if(left.number===right.number||!left.profile.slice(0,6).some((v,k)=>Math.abs(v-right.profile[k])>=4))continue
    const pair={...origin,left,right}
    const plan=recipes(s,pair)
    if(plan&&plan.score>rank){
      top={...pair,echo:plan.echo,twist:plan.twist}
      rank=plan.score
    }
  }
  if(!top)return null
  top.stamp=sourceStamp(receipt(s,top))
  top.key=JSON.stringify([s.turn,s.house.active,s.releases.length,top])
  return top
}

export function heirState(s,now=Date.now()){
  const r=s?.heirloom
  if(!r||!Number.isFinite(now)||!Number.isFinite(r.due)||r.seed!==s.seed||!validName(r.key)||
    !goalOK(r.goal)||!r.trial||!profile(r.profile)||!profile(r.left?.profile)||!profile(r.right?.profile)||
    !Number.isInteger(r.best)||!Array.isArray(r.pours)||r.pours.length!==4)return null
  const phase=r.settled!=null?'done':now<r.due?'waiting':'ready'
  return {...r,phase}
}

export function sealHeir(s,key,heirId,goal,pours,now=Date.now()){
  const offer=heirOffer(s)
  const person=offer?.heirs.find(p=>p.id===heirId)
  if(!offer||offer.key!==key||!person||!goalOK(goal)||!Number.isFinite(now)||!Number.isFinite(nextDawn(now)))
    throw Error('The family table has changed. Start with a fresh glass.')
  const trial=heirTrial(s,offer,pours)
  if(!trial||pours.length!==4)throw Error('Choose four pours for a full tasting glass.')
  const best=heirGoal(offer,goal)
  const success=goal==='echo'?trial.fit===heirTrial(s,offer,byCount(best)).fit:
    count(pours)>0&&count(pours)<4&&trial.profile[offer.twist.index]===offer.twist.target
  s.heirloom={...offer,heir:person.name,heirId,goal,pours:[...pours],trial,best,success,
    turn:s.turn,due:nextDawn(now),xp:0}
  return heirState(s,now)
}

export function finishHeir(s,key,now=Date.now()){
  const r=heirState(s,now)
  if(!r||r.phase!=='ready'||key!==r.key)throw Error('The family has no glass ready yet.')
  const sale=receipt(s,r),h=s.house.people
  const maker=h[r.makerId],heir=h[r.heirId]
  if(!sale||sale.heirloom||r.stamp!==sourceStamp(sale)||maker?.name!==r.maker||heir?.name!==r.heir||
    !maker.events||!heir.events||!Array.isArray(maker.journal)||!Array.isArray(heir.journal))
    throw Error('Check the maker’s signature in the family book.')
  const line='“'+r.label+'” · Oak '+String(r.number).padStart(2,'0')
  const recipe=[r.left,r.right].map((v,i)=>r.pours.filter(j=>j===i).length+' × '+v.name).join(' + ')
  const event='signature'+r.sale
  gain(s,event,0,'Passed '+line+' to '+r.heir+'. '+recipe+'.',maker)
  const xp=gain(s,event,r.success?2:1,'Signed '+line+' with '+r.maker+'. '+recipe+'.',heir)
  s.log.unshift(date(s.turn)+' · '+r.heir+' signed '+line+' beside '+r.maker+'.')
  Object.assign(s.heirloom,{settled:now,xp})
  const result=heirState(s,now)
  sale.heirloom=copy(result)
  return result
}

// A tasting note stays forever, a bench recipe only while its real fills do.
// Match physical identity even if the cooper later moves the oak.
export function heirMatch(s,r){
  if(!s||!r?.trial||s.seed!==r.seed||r.settled==null)return null
  const sealed=new Set(pending(s)),amounts={}
  for(const sample of [r.left,r.right]){
    const amount=r.trial.amounts[sample.id]||0
    if(!amount)continue
    const barrel=s.barrels.find(b=>glassKey(b)===sample.fill)
    if(!barrel||sealed.has(barrel)||barrel.liters<amount||(barrel.fruit||'')!==sample.fruit)return null
    amounts[barrel.id]=amount
  }
  return Object.keys(amounts).length?amounts:null
}

export function heirDemo(){
  const s=birthdayCellar(),q=quoteCase(s,1)
  const r=sellCase(s,q.ticket,true,+new Date(2026,11,21,22))
  settleCase(s,r.ticket,r.due)
  return s
}

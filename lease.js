// A stand-alone vintage. Only the seed, the decisions and an unfinished
// trial glass need saving. Replaying choices restores the exact cellar.
import {newGame,preview,advance,brew,canBrew,harvest,drain,overhead,brews} from './sim.js'
export const leaseKey='coolship-lease-1'
export const offer=690
export const deposit=120
export const payment=350
export const leaseTurns=12
export const unit=s=>s.turn===leaseTurns?10:40
export const size=s=>s.turn===leaseTurns?4:3
export const reserved=b=>b.id===3&&!b.fills&&b.liters>0
export const available=(s,b)=>b.age<4||reserved(b)&&s.turn<leaseTurns?0:b.liters/unit(s)
export function fresh(seed){
  const s=newGame(seed>>>0)
  s.barrels.length=4
  drain(s,4)
  s.barrels[2].liters=40
  for(const b of s.barrels)b.name=b.batch||'Empty'
  return Object.assign(s,{cash:620,goal:4050,choice:null,wins:0,trained:false,result:null,history:[],actions:[]})
}
// Weather and local tastes stay the same when a family replays a vintage.
function lot(s,key,n){
  let z=Math.imul(s.seed^Math.imul(key+81,2246822519),1597334677)
  z=Math.imul(z^(z>>>16),3266489917)
  return ((z^(z>>>15))>>>0)%n
}
const buyers=['Mieke','Jules','Léa']
// Victor blends lambic he buys from other farms. His two small lots stay
// outside the family rack. One goes to the inn and the other ages at his place.
export function millLots(s,elapsed=0){
  return [
    ['May Bell', 5, [53,43,78,31,29,67,67], [8,5,0,0,0,0,-4]],
    ['Night Oak', 9, [68,64,38,46,15,88,86], [-9,-17,28,-8,8,-10,4]]
  ].map(([name,age,base,character],i)=>{
    // Young pear can sharpen. The older, woody lot can mellow and open
    // up. Each vintage has its own trajectory, stable across retries.
    const drift=[.65,1.05,-1.05,.5,-.85,.8,i ? .25 : 1.25]
    const profile=base.map((v,k)=>{
      const start=v+lot(s,500+i*10+k,7)-3
      const change=character[k]+lot(s,600+i*10+k,37)-18
      return cap(start+drift[k]*elapsed+change*Math.min(1,elapsed/10))
    })
    return {id:5,name,batch:name,age:age+elapsed,profile,liters:40,fruit:'',wood:'Victor’s oak'}
  })
}
export const canShare=s=>!!s.choice&&!s.sunday&&s.turn>0&&s.turn<leaseTurns&&s.barrels.some(b=>available(s,b)>0)
export function sundayGlass(s,id,mill){
  if(!canShare(s)||!Number.isInteger(id)||![0,1].includes(mill))return null
  const b=s.barrels[id-1]
  if(!b||!available(s,b))return null
  const lots=millLots(s)
  const taste=preview({...s,barrels:[...s.barrels,lots[mill]]},{[id]:40,5:40})
  const metrics=[taste.profile[2],taste.profile[5],taste.score]
  const guests=buyers.map((name,i)=>({
    name,wants:['Fruit','Dryness','Balance'][i],likes:metrics[i]>=[60,70,82][i]
  }))
  const friends=guests.filter(g=>g.likes).map(g=>g.name)
  return {id,mill,name:b.name,turn:s.turn,served:lots[mill].name,kept:lots[1-mill].name,
    guests,friends,notes:taste.notes,open:friends.length>=2}
}
export const returnTip=60
const tasks=[
  ['One bright, two dry',({picks})=>picks.filter(b=>tag(b)==='Bright').length===1&&picks.filter(b=>tag(b)==='Dry').length===2],
  ['Two different barrels',({count})=>count===2],
  ['One cask only',({count})=>count===1],
  ['Bright or fruit added',({picks})=>picks.some(b=>b.fruit||tag(b)==='Bright')],
  ['At least one dry pour',({picks})=>picks.some(b=>tag(b)==='Dry')],
  ['Two deep pours',({picks})=>picks.filter(b=>tag(b)==='Deep').length>=2],
  ['One oak with fruit added',({picks})=>picks.some(b=>b.fruit)],
  ['At least one deep pour',({picks})=>picks.some(b=>tag(b)==='Deep')]
]
export function tag(b){
  if(!b.liters)return 'Empty'
  if(reserved(b))return 'Reserve'
  if(b.age<4)return 'Young'
  if(b.fruit)return 'Fruit'
  if(b.profile[2]>=61)return 'Bright'
  return b.profile[6]>=78?'Deep':'Dry'
}
export function contract(s){
  const t=s.turn
  const type=t===0?0:t===1?1:t===3?6:1+lot(s,20+t,7)
  const buyer=buyers[t===0?0:lot(s,100+t,3)]
  const regular=!!s.sunday&&t>s.sunday.turn&&s.sunday.friends.includes(buyer)
  // v30 required strictly more than the posted bid. The inclusive minimum
  // preserves the exact income and eligibility of every old action log.
  return {type,buyer,ask:tasks[type][0],regular,
    target:t===0?82:71+lot(s,t,16)+Math.floor(t/3),
    bonus:(t===0?300:type===6?540:250+lot(s,200+t,6)*40)+(regular?returnTip:0)}
}
// One advance booking per run. Pay now and recover the deposit plus
// a premium only if the exact request also meets the buyer's minimum.
export function calendar(s){
  if(!s.choice||s.turn>=leaseTurns)return []
  const days=[]
  for(let t=s.turn+1;t<=Math.min(leaseTurns-1,s.turn+3);t++){
    const order=contract({seed:s.seed,turn:t,sunday:s.sunday})
    days.push({...order,turn:t,canBook:s.turn>=1&&!s.booking&&s.cash>=deposit,action:'pledge:'+t})
  }
  return days
}
// Only offer a deposit when the family can see a route to fulfil it.
// Try aging the current stock, with at most one family job along the way.
// This is a conservative suggestion. The buyer still takes regular offers.
export function scout(s){
  const rows=calendar(s)
  if(!rows.some(r=>r.canBook))return rows
  const fork=game=>JSON.parse(JSON.stringify(game))
  const held=fork(s)
  held.cash-=deposit
  const alternatives=[]
  for(const row of rows){
    for(const trial of alternatives)play(trial,'work')
    for(const job of work(held)){
      if(job.ids||job.action==='work')continue
      const extra=fork(held)
      play(extra,job.action)
      alternatives.push(extra)
    }
    play(held,'work')
    row.canBook=[held,...alternatives].some(trial=>options(trial).some(o=>o.match&&o.win))
  }
  return rows
}
export function judges(s){
  return [
    {name:'Mieke',wants:'Fresh fruit',target:67+lot(s,300,11)},
    {name:'Jules',wants:'Depth',target:75+lot(s,301,10)},
    {name:'Léa',wants:'Balance',target:77+lot(s,302,9)}
  ]
}
const cap=v=>Math.min(100,Math.max(0,Math.round(v)))
export function tasting(s,recipe){
  if(!s.choice||s.result||!Array.isArray(recipe)||!recipe.length||recipe.length>size(s))return null
  const amounts={},picks=[]
  for(const id of recipe){
    if(!Number.isInteger(id)||!s.barrels[id-1])return null
    const b=s.barrels[id-1]
    amounts[id]=(amounts[id]||0)+unit(s)
    if(amounts[id]>available(s,b)*unit(s))return null
    picks.push(b)
  }
  const p=preview(s,amounts)
  const count=Object.keys(amounts).length
  const action='pour:'+recipe.join('')
  const quality=p.score,base={action,recipe,quality,hint:p.hint,style:p.style}
  if(s.turn===leaseTurns){
    const kept=picks.some(reserved)
    const [,,fruit,,,,depth]=p.profile
    const trained=s.trained?3:0
    const tastes=[.42*quality+.58*fruit,.46*quality+.54*depth,quality]
    const votes=judges(s).map((j,i)=>{
      const score=cap(tastes[i]+trained+(kept&&i===1?10:0))
      return {...j,score,win:score>=j.target}
    })
    const won=votes.filter(v=>v.win).length
    const prize=count===1?(won?290:0):[0,290,1120,1480][won]+(kept&&won>=2?490:0)
    return {...base,votes,kept,won,single:count===1,score:quality,win:count>1&&won>=2,prize,income:prize}
  }
  const c=contract(s)
  const match=tasks[c.type][1]({count,picks})
  const score=cap(quality+(match?13:0)+(s.trained?3:0))
  const win=score>=c.target
  const delivery=s.booking?.turn===s.turn&&win&&match
  const price=130+Math.round(quality*2.7/10)*10+(win?c.bonus+(s.trained?25:0):0)+(delivery?payment:0)
  return {...base,match,delivery,win,score,price,income:price-overhead}
}
function work(s){
  const actions=[{action:'work',income:170-overhead}]
  if(!s.trained&&s.cash>=overhead+100)actions.push({action:'train',income:-100-overhead})
  const empty=s.barrels.filter(b=>!b.liters).map(b=>b.id)
  if(empty.length&&s.cash>=overhead+260&&s.barrels.reduce((n,b)=>n+available(s,b),0)<=3)
    actions.push({action:'trade',id:empty[0],income:-260-overhead})
  if(canBrew(s)&&s.turn<=8){
    for(const n of [1,2]){
      const cost=n*brews[0].cost
      if(empty.length>=n&&s.cash>=cost+overhead)
        actions.push({action:n===1?'brew':'split',ids:empty.slice(0,n),income:-cost-overhead})
    }
  }
  if(s.offer&&s.cash>=s.offer.cost+overhead)for(const b of s.barrels){
    if(b.liters&&b.age>=4&&!b.fruit&&!reserved(b))actions.push({action:'fruit:'+b.id,id:b.id,income:-s.offer.cost-overhead})
  }
  return actions
}
export function options(s){
  if(s.result)return []
  if(!s.choice)return [{action:'sell',income:offer},{action:'keep',income:0}]
  const all=s.turn===leaseTurns?[]:work(s)
  const left=s.barrels.map(b=>available(s,b))
  function choose(recipe=[],first=0){
    if(recipe.length===size(s)){all.push(tasting(s,recipe));return}
    for(let i=first;i<left.length;i++)if(left[i]){
      left[i]--
      choose([...recipe,i+1],i)
      left[i]++
    }
  }
  choose()
  return all.length?all:[{action:'pass',income:0,prize:0,won:0,recipe:[],win:false,votes:[]}]
}
function empty(b){
  b.previous=b.batch
  b.name='Empty'
  b.batch=b.fruit=''
  b.age=b.liters=0
  b.profile=b.profile.map(()=>0)
  delete b.fruitAge
}
export function play(s,action){
  if(s.result||typeof action!=='string')return false
  const share=action.match(/^share:([1-4])([01])$/)
  if(share){
    const visit=sundayGlass(s,Number(share[1]),Number(share[2]))
    if(!visit)return false
    const b=s.barrels[visit.id-1]
    b.liters-=40
    if(!b.liters)empty(b)
    s.sunday=visit
    s.actions.push(action)
    return true
  }
  if(action.startsWith('pledge:')){
    const order=calendar(s).find(o=>o.canBook&&o.action===action)
    if(!order)return false
    s.actions.push(action)
    s.booking={turn:order.turn,buyer:order.buyer,ask:order.ask,delivered:null}
    s.cash-=deposit
    return true
  }
  const order=action.match(/^pour:([1-5]{3,4})$/)
  const item=order&&order[1].length===size(s)?tasting(s,[...order[1]].map(Number)):options(s).find(o=>o.action===action)
  if(!item)return false
  s.actions.push(action)
  if(!s.choice){
    s.choice=action
    if(action==='sell'){empty(s.barrels[2]);s.cash+=offer}
    return true
  }
  const total=s.cash+item.income
  const client=contract(s)
  const names=item.recipe?.map(id=>s.barrels[id-1].name)||[]
  if(s.turn===leaseTurns){
    s.cash=total
    s.result={...item,names,cash:total,win:total>=s.goal,fair:item.win}
    return true
  }
  if(item.recipe){
    for(const id of item.recipe){
      const b=s.barrels[id-1]
      b.liters-=unit(s)
      if(!b.liters)empty(b)
    }
    if(item.win)s.wins++
  }else if(item.ids){
    brew(s,item.ids,0)
    for(const id of item.ids)s.barrels[id-1].name='Gold ’'+String(1900+Math.floor(s.turn/4)).slice(-2)
  }else if(action==='trade'){
    const b=s.barrels[item.id-1]
    const vintage=lot(s,400+s.turn,0x100000000)
    Object.assign(b,{fills:b.fills+1,liters:120,age:6,name:'Mill Gold',batch:'Mill Gold',vintage,lot:lot(s,450+s.turn,0x100000000),recipe:0})
  }else if(item.id)harvest(s,item.id)
  else if(action==='train')s.trained=true
  const due=s.booking?.turn===s.turn
  if(due)s.booking.delivered=!!item.delivery
  s.history.push({...item,due,names,client,cash:total})
  // The campaign has one workday per season. Its guaranteed day job replaces
  // the main game's automatic side work, and all quoted totals include rent.
  s.worked=true
  const old=reserved(s.barrels[2])?{...s.barrels[2]}:null
  advance(s)
  if(s.turn===leaseTurns&&s.sunday){
    s.barrels.push(millLots(s,s.turn-s.sunday.turn)[1-s.sunday.mill])
  }
  // Old Chapel was racked off and sealed. Its small vintage stays stable.
  if(old)s.barrels[2]=old
  s.cash=total
  return true
}
export function readLease(raw){
  let save
  try{save=JSON.parse(raw)}catch{return null}
  if(!save||!Number.isInteger(save.seed)||save.seed<0||save.seed>0xffffffff||
      !Array.isArray(save.actions)||save.actions.length>leaseTurns+4)return null
  const s=fresh(save.seed)
  for(const move of save.actions)if(!play(s,move))return null
  const draft=tasting(s,save.draft)?save.draft:[]
  return {s,draft}
}

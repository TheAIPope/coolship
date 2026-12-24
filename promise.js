import {keepMemory} from './second-glass.js'
// A campaign starts in its own slot. Stock, debts, vintages, family and
// the resulting bottle use the same simulation as a regular career.
import * as sim from './sim.js'
import {switchTo} from './house.js'
export const targetYear=8
export const funds=s=>s.cash-(targetYear-s.turn)*sim.overhead
const validRecipe=recipe=>[0,1,2].includes(recipe)
const affordable=(s,recipe,n)=>validRecipe(recipe)&&sim.brews[recipe].cost*n<=funds(s)
export function lastBottle(seed,hero){
  const s=sim.newGame(seed)
  s.cash=1480
  s.barrels[3].heart=true
  s.barrels[3].history.unshift('Summer 1899 · Marie drew Lucie’s heart on their last cask together.')
  const run={s,step:'bottle',seen:[],position:{room:0,pose:[-.61,5.12,.13,-.095]}}
  // Chapters saved before character choice keep the original Henri to Marie
  // handoff. Hero zero is an explicit decision to stay with Henri.
  if(hero===undefined){
    s.log.unshift('Winter 1900 · I promised Marie we would bring back her grandmother’s beer for the winter fair of 1902.')
  }else{
    const p=switchTo(s,hero)
    run.hero=s.originHero=hero
    const wish=['my wife’s','my mother’s','my grandmother’s'][hero]
    const memory='Winter 1900 · '+p.name+' · I promised to bring back '+wish+' beer for the winter fair of 1902.'
    p.journal.unshift(memory)
    s.log.unshift(memory)
  }
  return run
}
export function tasteCask(run,id){
  if(!['search','decision'].includes(run.step)||![1,2,3,4].includes(id))return
  if(!run.seen.includes(id)){
    sim.sample(run.s,id)
    run.seen.push(id)
  }
  run.step=id===4?'decision':'search'
}
export function resolve(run,keep){
  if(run.step!=='decision'||typeof keep!=='boolean')return
  keepMemory(run,keep)
  run.keep=keep
  if(keep)run.s.barrels[3].history.unshift('Winter 1900 · Refused Fr 300 for this cask. Marie believes the sharpness will pass.')
  else sim.sellForVinegar(run.s,4,300)
  run.step='kettle'
}
export function choose(run,recipe){
  if(run.step!=='recipe'||!validRecipe(recipe))return
  run.recipe=recipe
  run.step='attic'
}
export function fill(run,both){
  if(run.step!=='wind'||typeof run.caught!=='boolean'||typeof both!=='boolean')return
  const {s,recipe}=run
  if(!affordable(s,recipe,both?2:1))return
  sim.brew(s,both?[5,6]:[5],recipe)
  run.both=both
  run.step='wait'
}
export function age(run){
  // Older runs and simulations can still cross a whole year. The playable
  // chapter stops in summer and advances only the remaining two seasons.
  const turns={wait:0,summerNote:2,waitAgain:4,summerFair:6}
  if(turns[run.step]!==run.s.turn)return
  const {s}=run
  const winter=s.turn<4?4:8
  while(s.turn<winter)sim.advance(s)
  const atCask=run.step==='summerNote'
  if(!atCask)sim.sample(s,5)
  if(s.barrels[3].liters)sim.sample(s,4)
  if(!atCask&&s.barrels[5].liters)sim.sample(s,6)
  run.step=s.turn===4?'midway':'ready'
}
export function nextBrew(run,recipe){
  if(run.step!=='midway'&&run.step!==(run.both?'twinNote':'plan'))return
  if(!run.both){
    if(!affordable(run.s,recipe,1))return
    sim.brew(run.s,[6],recipe)
  }
  run.step='waitAgain'
}
export function finish(run){
  if(run.step!=='bench'||!run.s.releases[0]?.tribute)return
  const {s}=run
  const r=s.releases[0]
  run.outcome=r.tribute
  if(run.hero==null){
    r.signature='Henri & Marie'
    s.house.people[2].journal.unshift('Winter 1902 · Signed “'+r.name+'” with Grandad. My first winter fair.')
    switchTo(s,2)
    s.log.unshift('Winter 1902 · I put Marie’s name beside mine. Now it’s her turn to lead the cellar.')
  }else{
    const brewer=switchTo(s,run.hero)
    const partner=s.house.people[run.hero===2?0:2]
    r.signature=brewer.name+' & '+partner.name
    const label='Winter 1902 · Signed “'+r.name+'” with '
    brewer.journal.unshift(label+partner.name+' at the winter fair.')
    partner.journal.unshift(label+brewer.name+' at the winter fair.')
  }
  run.step='ending'
}

// Selling 04 gives Marie the room to make her first independent vintage.
// She can earn the shortfall herself after an expensive first winter.
export function mariesBrew(run,recipe){
  const {s}=run
  if(run.step!=='waitAgain'||run.keep!==false||s.turn!==4||s.barrels[3].liters||!validRecipe(recipe))return
  const cost=sim.brews[recipe].cost
  if(funds(s)+(s.worked?0:170)<cost)return
  const previous=s.house.active
  switchTo(s,2)
  try{
    if(funds(s)<cost)sim.sideWork(s)
    sim.brew(s,[4],recipe)
    run.marie=recipe
    s.barrels[3].name=run.hero===2?'Marie’s choice':'Marie’s first'
    s.barrels[3].history.unshift('Winter 1901 · Marie took over the empty cask and chalked her own name on the wood.')
  }finally{switchTo(s,previous)}
}

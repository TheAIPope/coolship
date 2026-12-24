// Three winters in the same cellar the player can take over afterwards.
// Only an accepted glass costs any beer. Trials are samples, not batches.
import {newGame, brew, advance, harvest, preview, release, sample, sellForVinegar} from './sim.js'
import {current, match, fulfill} from './letters.js'

export function begin(seed){
  const s=newGame(seed)
  s.winters={stage:'inn',taps:[],tries:0,marks:[]}
  return s
}

function move(s,stage){
  Object.assign(s.winters,{stage,taps:[],tries:0})
}
export function choices(s){
  return s.winters.kept?[1,4,5]:[1,2,5]
}
export function amounts(taps,unit=20){
  const mix={}
  for(const id of taps)mix[id]=(mix[id]||0)+unit
  return mix
}
export function accepts(s,taps){
  const mix=amounts(taps)
  return match(s,mix,preview(s,mix)).ok
}

function deliver(s,taps,name,bonus,story){
  const o=current(s), mix=amounts(taps)
  if(!accepts(s,taps))throw new Error('Try another glass first.')
  release(s,mix,name)
  fulfill(s,o)
  const r=s.releases[0]
  r.winterPrize=bonus
  s.cash+=bonus
  s.log.unshift('Winter '+(1900+s.turn/4)+' · '+story+(bonus?' Won Fr '+bonus+'.':''))
  s.winters.marks.push(!!bonus)
}

export function firstBottle(s,name){
  const w=s.winters
  if(w.stage!=='inn'||w.taps.length!==3||w.taps.some(id=>id!==1&&id!==3)||!accepts(s,w.taps))return false
  deliver(s,w.taps,name?.trim()||'Sunday Pear',w.tries===0?50:0,'Mieke put your beer on the board at De Zwaan.')
  move(s,'sold')
  return true
}

export function cellar(s){
  if(s.winters.stage!=='sold')return
  sample(s,4)
  move(s,'fork')
}
export function decide(s,keep){
  if(s.winters.stage!=='fork')return
  s.winters.kept=keep
  if(!keep)sellForVinegar(s,4,300)
  else {
    s.barrels[3].heart=true
    s.barrels[3].history.unshift('Winter 1900 · Marie talked us into keeping this one for the fair.')
  }
  move(s,'roof')
}
export function winter(s,index){
  if(s.winters.stage!=='roof'||![0,2].includes(index))return
  brew(s,[5],index)
  for(let t=0;t<4;t++)advance(s)
  move(s,'wager')
}
export function wager(s,firstTry){
  if(s.winters.stage!=='wager')return
  deliver(s,[3,3,3],'The Crooked Broom',firstTry?100:0,'Clara chalked a star on the cork of Old Chapel.')
  move(s,'cooper')
}
export function harvestDay(s){
  if(s.winters.stage!=='cooper')return
  advance(s)
  advance(s)
  move(s,'orchard')
}
export function picking(s,late=false){
  if(s.winters.stage!=='orchard')return
  if(late)advance(s)
  harvest(s,1)
  while(s.turn<8)advance(s)
  sample(s,s.winters.kept?4:5)
  move(s,'reveal')
}

// A blind panel has a favourite. Pick it from genuine releases near the
// top of this vintage, always honouring Léa's order. The target varies with
// the character of the year's brew and the fate of Last Leaves.
export function recipes(ids,size){
  if(ids.length===1)return [Array(size).fill(ids[0])]
  const list=[]
  for(let n=0;n<=size;n++){
    for(const rest of recipes(ids.slice(1),size-n))list.push([...Array(n).fill(ids[0]),...rest])
  }
  return list
}
export function shortlist(s){
  const options=recipes(choices(s),5)
    .filter(t=>t.includes(s.winters.kept?4:5)&&accepts(s,t))
    .map(taps=>({taps,score:preview(s,amounts(taps)).score}))
    .sort((a,b)=>b.score-a.score)
  // A particularly dry Wild Moon can bury the delicate autumn pears even
  // at one measure. In that case First Light wins as a single cask.
  if(!options.length){
    const taps=Array(5).fill(1)
    return [{taps,score:preview(s,amounts(taps)).score}]
  }
  return options.filter(r=>r.score>=options[0].score-4).slice(0,3)
}
export function fair(s){
  if(s.winters.stage!=='reveal')return
  const options=shortlist(s)
  s.winters.goal=options[s.seed%options.length].taps
  move(s,'fair')
}
export function vote(ids,taps,goal){
  const count=(list,id)=>list.filter(x=>x===id).length
  return ids.map(id=>Math.sign(count(goal,id)-count(taps,id)))
}
export function identical(a,b){
  return a.length===b.length&&a.slice().sort().join()===b.slice().sort().join()
}
export function taste(s){
  const w=s.winters
  if(w.stage!=='fair'||w.taps.length!==5||w.taps.some(id=>!choices(s).includes(id))||
    (w.last&&identical(w.taps,w.last)))return false
  w.tries++
  w.last=w.taps.slice()
  return identical(w.goal,w.taps)
}
export function prize(s,name){
  const w=s.winters
  if(w.stage!=='fair'||!w.last||!identical(w.goal,w.last)||!identical(w.goal,w.taps))return false
  deliver(s,w.taps,name?.trim()||(w.kept?'Second Chances':'The Vinegar Bet'),w.tries<=(w.breeze?4:3)?200:0,
    'The pickers chose our fruit beer at the village fair after '+w.tries+(w.tries===1?' glass.':' glasses.'))
  w.glasses=w.tries
  move(s,'finale')
  return true
}

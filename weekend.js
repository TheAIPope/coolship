// An open cellar service has its own tasting stock. Remember the recipe,
// never borrow liquid or time from a parked supper or the family brewery.
import {nextDawn} from './night-watch.js'
import {brief,newCall} from './cherry-call.js'
import {load,newRun,readRun,configs} from './crossing.js'
import {wish,readTable,readToast,samples} from './supper.js'

export const weekendKey='coolship-open-cellar-1'
const integer=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi
const marks=['moon','star','bell','leaf','anchor','sun']
// The young beer has either a sharp edge that wants a rounder beer
// or a soft finish that needs a little of Nell's drier stock.
const nights=[
  ['Frost','Sharp','Tart apple','Honey','save',1],
  ['Thaw','Soft','Ripe pear','Lemon peel','share',2],
  ['Sea mist','Soft','Baked apple','White grape','share',1],
  ['Cold snap','Sharp','Gooseberry','Vanilla','save',2],
  ['Spring tide','Soft','Apricot','Green plum','share',2],
  ['North wind','Sharp','Redcurrant','Quince','save',1]
]
export function newWeekend(source=null,seed=0,lights=0){
  return {v:1,source,seed,lights,phase:'welcome',round:0,plan:'',miss:-1,
    draws:[],level:0,parts:[],adjusted:false}
}
export const litCount=g=>g.lights.toString(2).replaceAll('0','').length
export function request(g){
  const s=g.source?.toast,table=s?.game||g.source?.table
  const run=table?.source||g.source?.run||newRun()
  const b=brief(run.orchard||newCall()),c=load(run)
  const cup=s?samples(s)[s.choice]:[2,1,0]
  const who=s?wish(table)[s.seat].who:c.who
  // If the chosen dessert is all Nell's, she leaves a pin of her own dry
  // beer by the door. No missing house barrel is resurrected.
  const dry=cup[0]+cup[1]===0,cherry=cup[1]>cup[0]
  const numbers=b.numbers.slice(),names=b.names.slice(),notes=b.notes.slice()
  let target=numbers.indexOf(cherry?c.second:c.number)
  let sold=b.stock.findIndex(n=>!n)
  if(dry){
    target=sold<0?1:sold
    names[target]='Nell’s Dry';numbers[target]=Math.max(...numbers)+1
    notes[target]='White pepper';sold=-1
  }
  const home=numbers[target],oak=names[target],nose=notes[target]
  const order=s?s.name:oak+' №'+home
  const other=who==='Nell'||who==='Anouk'?'Rémi':'Anouk'
  const [weather,style,aroma,foil,need,dose]=nights[g.seed]
  // A guest who picked the more expressive glass needs a longer finish.
  // Balance the fruit in a sharp year, the dry finish in a soft one.
  const accent=need==='save'?cup[1]:cup[2]
  const recipe=s?accent>=2?2:accent===0?1:dose:dose
  const newYear=g.round===1
  const icons=numbers.map((n,i)=>marks[(n+g.seed+2*i+5)%6])
  if(icons[0]===icons[1])icons[1]=marks[(marks.indexOf(icons[0])+1)%6]
  if(newYear){
    // Refill the same wood. Where a cask was sold a neighbour lends a pin.
    if(sold>=0){
      numbers[sold]=Math.max(...numbers)+1
      names[sold]='Jo’s loan'
      sold=-1
    }
    target=(g.seed+Math.floor(g.seed/2)+target+(cup[0]===0?1:0))%2
    notes[target]=aroma;notes[1-target]=foil
  }
  return {who,other,order,numbers,names,notes,marks:icons,target,home,oak,nose,sold,need,recipe,
    dry,cherry,weather,style,aroma,place:configs[g.seed].name,
    goal:newYear?[43,74,59,39,70,53][g.seed]:[62,52,71,47,64,55][g.seed],
    tolerance:newYear?6:9,clue:icons[target],gift:g.plan==='save'?'Reserve':'Nell’s Dry'}
}
export const inBand=(r,n)=>Math.abs(n-r.goal)<=r.tolerance
export function outcome(g){
  const r=request(g),gift=g.parts.filter(n=>n===1).length
  const win=g.parts.length===3&&gift===r.recipe
  return {gift,win,perfect:win&&g.plan===r.need,
    clean:g.draws.filter(s=>s.clean).length}
}
export function stepWeekend(g,id){
  if(typeof id!=='string')return g
  const r=request(g)
  if(g.phase==='welcome'&&id==='seek')return {...g,phase:'find'}
  if(g.phase==='find'&&(id==='a'||id==='b')){
    const pick=Number(id==='b')
    return pick===r.target?{...g,phase:'tap',miss:-1}:{...g,miss:pick}
  }
  if(g.phase==='tap'){
    if(id==='look')return {...g,phase:'find',level:0,adjusted:false}
    if(/^draw(0|[1-9]\d?|100)$/.test(id)){
      const level=+id.slice(4)
      if(!inBand(r,level))return {...g,level,adjusted:true}
      return {...g,phase:'carry',level,draws:[...g.draws,{level,clean:!g.adjusted}]}
    }
  }
  if(g.phase==='carry'&&id==='serve')return {...g,phase:g.round?'blend':'plan',level:0,adjusted:false}
  if(g.phase==='plan'&&(id==='save'||id==='share'))return {...g,phase:'find',round:1,plan:id}
  if(g.phase==='blend'){
    if(id==='clear')return {...g,parts:[]}
    if(id==='undo'&&g.parts.length)return {...g,parts:g.parts.slice(0,-1)}
    if(g.parts.length<3&&(id==='addYoung'||id==='addGift'&&outcome(g).gift<2))
      return {...g,parts:[...g.parts,Number(id==='addGift')]}
    if(id==='finish'&&g.parts.length===3)
      return {...g,phase:'result',lights:g.lights|(outcome(g).perfect?1<<g.seed:0)}
  }
  if(g.phase==='result'){
    if(id==='retry')return {...g,phase:'blend',parts:[]}
    if(id==='redo')return {...g,phase:'plan',round:0,parts:[],draws:g.draws.slice(0,1),plan:''}
    if(id==='again')return newWeekend(g.source,(g.seed+1)%6,g.lights)
  }
  return g
}
// Replay the short service instead of trusting a mutable order, glass
// or achievement computed by another version of the game.
export function readWeekend(raw){
  try{
    const x=JSON.parse(raw),s=x.source
    if(x.v!==1||!integer(x.seed,0,5)||!integer(x.lights,0,63)||!Array.isArray(x.draws)||x.draws.length>2||
      !Array.isArray(x.parts)||x.parts.length>3||!integer(x.level,0,100))return null
    let source=null
    if(s){
      const k=Object.keys(s)[0],parse=k==='toast'?readToast:k==='table'?readTable:k==='run'?readRun:null
      const h=parse?.(JSON.stringify(s[k]))
      if(!h||k==='toast'&&h.choice===null)return null
      source={[k]:h}
    }
    let g=newWeekend(source,x.seed,x.lights)
    const act=id=>{g=stepWeekend(g,id)}
    const matches=()=>JSON.stringify(x)===JSON.stringify(g)
    if(matches())return g
    act('seek')
    for(let i=0;i<2;i++){
      if(x.miss>=0&&i===x.round)act(x.miss?'b':'a')
      if(matches())return g
      act(request(g).target?'b':'a')
      if(matches())return g
      if(!x.draws[i]){
        if(x.adjusted)act('draw'+x.level)
        if(x.phase==='find'){act('look');if(x.miss>=0)act(x.miss?'b':'a')}
        return matches()?g:null
      }
      if(!x.draws[i].clean)act('draw0')
      act('draw'+x.draws[i].level)
      if(matches())return g
      act('serve')
      if(matches())return g
      if(!i)act(x.plan)
    }
    for(const p of x.parts)act(p?'addGift':'addYoung')
    if(x.phase==='result')act('finish')
    return matches()?g:null
  }catch{return null}
}

// One optional lesson can wait while any number of other orders are played.
// Two chalked tasting notes stand for the samples, not two fresh withdrawals.
export const keyRing='coolship-open-cellar-keys-1'
const memory=g=>request({...g,round:0})
const oakId=g=>{
  const r=memory(g)
  return [r.home,r.oak,r.nose].join(' · ')
}
export const knows=(k,g)=>!!k?.learned.includes(oakId(g))
export function askJo(g,prior,now){
  if(g.phase!=='result'||!outcome(g).perfect||prior?.pending||knows(prior,g)||
    !integer(now,0,8639999900000000))return prior
  return {v:1,learned:prior?.learned||[],game:g,left:now,due:nextDawn(now),pending:true,miss:false}
}
export function covered(k){
  const r=memory(k.game),target=(Math.floor(k.left/1000)+r.home+k.game.seed)%2
  const other=r.notes[1-r.target]
  const notes=[r.nose,other===r.nose?'Toasted rye':other]
  if(target)notes.reverse()
  return {...r,notes,target,sold:-1,marks:['moon','star'],numbers:['A','B'],names:['Jo’s note','Jo’s note']}
}
export function teach(k,i,now){
  if(!k?.pending||!integer(i,0,1)||!Number.isFinite(now)||now<k.due)return k
  if(i!==covered(k).target)return {...k,miss:true}
  return {...k,learned:[...k.learned,oakId(k.game)].slice(-64),pending:false}
}
export function readKeys(raw){
  try{
    const k=JSON.parse(raw)
    if(k.v!==1||!Array.isArray(k.learned)||k.learned.length>64||
      k.learned.some(x=>typeof x!=='string'||x.length>256)||
      !integer(k.left,0,8639999900000000)||!integer(k.due,k.left+1,k.left+27*3600000)||
      typeof k.pending!=='boolean'||typeof k.miss!=='boolean')return null
    const game=readWeekend(JSON.stringify(k.game))
    if(game?.phase!=='result'||!outcome(game).perfect||knows(k,game)===k.pending)return null
    return {...k,game}
  }catch{return null}
}
// Jo can arrange a bottle exchange before the bench pours start. This
// changes the bottle on the bench, never the order already served.
export function trade(g,k){
  if(g.phase!=='blend'||g.parts.length||!knows(k,g)||g.plan===request(g).need)return g
  return {...g,plan:request(g).need}
}

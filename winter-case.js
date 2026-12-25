// A barrel for next winter. Each share is a claim on part of a whole
// production cask. The six measures on the bench scale to six 750 ml bottles.
// Only a second, already conditioned bottle uses the player's real clock.
import {newTap, readTap, labels} from './tap.js'
import {notes} from './timber.js'
import {nextDawn} from './night-watch.js'

export const caseKey='coolship-case-1', trialKey='coolship-case-dawn-1'
const pair=(n,total=6)=>[n,total-n]
const add=(v,i,n=1)=>v.map((x,j)=>j===i?x+n:x)
const sum=v=>v[0]+v[1]
const int=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max
const paths=['','ferry','neighbour']
// A completed visit is evidence of the actual last glass. A pending party
// has not tasted it yet. Preserve a walk-in's own label in the meantime.
export function guestOrder(shift,visit){
  const final=visit?.run.mode==='complete'?visit.run:null
  return {source:(final||shift).source,party:final?.path||''}
}
export function ticket(g){
  const {source,party}=g.order
  const compare=party==='neighbour'
  const recipe=compare?(source.recipe>=2?0:3):source.recipe
  const label=labels({source})[Number(compare)]
  return {who:compare?'Anouk':party==='ferry'?'Rémi':source.origin.who,
    name:label.name,nose:label.nose,finish:label.finish,target:recipe*2}
}
// These are sensory coordinates, never pH. A short preview in the second
// winter is imperfect evidence of the finished palate. Nell's cool cellar
// tempers the marked cask's swings. The same night replays exactly.
export const winters=[
  ['Salt wind',[5,1],[5,-1]],
  ['Deep frost',[6,0],[6,1]],
  ['Still air',[7,1],[8,2]],
  ['Thaw',[5,-1],[4,-2]],
  ['Snow squall',[7,-1],[7.5,0]],
  ['Rain on tin',[5,1],[6,-1.5]]
]
export const originOf=g=>g.order.source.origin
export const oak=g=>notes({origin:originOf(g)})
export const winter=g=>['offer','mark','plan','split'].includes(g.phase)?1:['taste','bill'].includes(g.phase)?2:3
export const destination=g=>['offer','deliver','result'].includes(g.phase)?'taproom':['plan','split'].includes(g.phase)?'room':'cellar'
export function palate(g,age=winter(g)){
  const p=winters[g.seed][age===2?1:2].slice()
  if(g.plan==='nell'){
    const i=g.marked
    p[i]=i?0:6
  }
  return p
}
export function evaluate(g,blend=g.blend){
  const [a,b]=palate(g,3)
  const {target}=ticket(g)
  const value=(blend[0]*a+blend[1]*b)/6
  const delta=value-target
  const error=Math.abs(delta)
  const match=error<=.55
  const kept=blend[g.marked]>0
  const repeat=match&&kept
  return {value,delta,error,kept,match,repeat,
    balance:48-(g.bill==='borrow'?22:0)-(g.plan==='nell'?8:0)-(g.traded?24:0),
    result:!kept?'lost':match?'repeat':error<=1.25?'close':'different'}
}
// The café may trade a single reserved share back, before bottling.
// The emergency courier costs more than arranging credit last winter.
export function rescue(g){
  if(g.phase!=='blend'||g.traded||sum(g.blend)!==6||!['sellA','sellB'].includes(g.bill))return null
  const i=Number(g.bill==='sellB')
  if(!g.blend[1-i])return null
  const h=add(add(g.blend,i),1-i,-1),before=evaluate(g),after=evaluate(g,h)
  if(before.repeat||!after.kept||before.kept&&before.error<=after.error)return null
  return {...g,blend:h,stock:h.slice(),traded:true}
}
export const newCase=(order,seed=0)=>({v:1,order,seed,phase:'offer',marked:null,plan:'',stock:[0,0],
  tasted:[false,false],bill:'',blend:[0,0]})
export function stepCase(g,id){
  const i=id==='a'?0:id==='b'?1:-1
  switch(g.phase){
    case 'offer':
      if(id==='takeCase')return {...g,phase:'mark'}
      break
    case 'mark':
      if(i>=0)return {...g,marked:i,phase:'plan'}
      break
    case 'plan':
      if(id==='rackSpace')return {...g,phase:'split',plan:'rack',stock:[3,3]}
      if(id==='nellSpace')return {...g,phase:'taste',plan:'nell',stock:add([3,3],g.marked,3)}
      break
    case 'split':
      if(i>=0){
        const stock=add(g.stock,i)
        return {...g,stock,phase:sum(stock)===9?'taste':'split'}
      }
      if(id==='resetSplit')return {...g,stock:[3,3]}
      break
    case 'taste':
      if(i>=0&&!g.tasted[i]){
        const tasted=g.tasted.slice();tasted[i]=true
        return {...g,tasted,phase:tasted.every(Boolean)?'bill':'taste'}
      }
      break
    case 'bill':{
      const j=id==='sellA'?0:id==='sellB'?1:-1
      if(j<0&&id!=='borrow'&&!(id==='shareBill'&&g.plan==='nell'))break
      const stock=j>=0?add(g.stock,j,-3):id==='shareBill'?g.stock.map(v=>v-1):g.stock
      return {...g,phase:'blend',bill:id,stock}
    }
    case 'blend':{
      const n=sum(g.blend)
      if(id==='clearBlend'&&n)return {...g,blend:[0,0]}
      if(n<6){
        if(i>=0&&g.stock[i]>g.blend[i])return {...g,blend:add(g.blend,i)}
        break
      }
      if(id==='tradeBack')return rescue(g)||g
      if(id==='bottleCase')return {...g,phase:'deliver'}
      const j=id==='swapA'?0:id==='swapB'?1:i
      if(j>=0&&g.blend[j]<g.stock[j]&&g.blend[1-j]>0)
        return {...g,blend:add(add(g.blend,j),1-j,-1)}
      break
    }
    case 'deliver':
      if(id==='serveCase')return {...g,phase:'result'}
      break
    case 'result':
      if(id==='tryAgain')return newCase(g.order,g.seed)
      if(id==='newWinter')return newCase(g.order,(g.seed+1)%winters.length)
  }
  return g
}
// Reconstruct the legal branches instead of trusting stored totals or text.
function restore(g){
  if(g?.v!==1||!paths.includes(g.order?.party)||!int(g.seed,winters.length-1))return null
  const source=readTap(JSON.stringify(newTap(g.order.source)))?.source
  if(!source||!Array.isArray(g.stock)||!Array.isArray(g.blend)||!Array.isArray(g.tasted)||
    ![g.stock,g.blend,g.tasted].every(a=>a.length===2)||![...g.stock,...g.blend].every(n=>int(n,6)))return null
  let h=newCase({source,party:g.order.party},g.seed)
  const step=id=>{h=stepCase(h,id)}
  if(g.phase!==h.phase)step('takeCase')
  if(int(g.marked,1))step(g.marked?'b':'a')
  if(g.plan==='nell')step('nellSpace')
  if(g.plan==='rack'){
    step('rackSpace')
    for(const i of [0,1]){
      const sold=g.bill===(i?'sellB':'sellA')?3:0
      const offset=g.traded?(sold?-1:1):0
      for(let n=3;n<g.stock[i]+sold+offset;n++)step(i?'b':'a')
    }
  }
  if(g.tasted[0])step('a')
  if(g.tasted[1])step('b')
  if(['borrow','sellA','sellB','shareBill'].includes(g.bill))step(g.bill)
  if(g.traded){
    const stock=h.stock
    for(let i=0;i<stock[0];i++)step('a')
    for(let i=0;i<stock[1];i++)step('b')
    step('tradeBack')
    step('clearBlend')
  }
  for(let i=0;i<g.blend[0];i++)step('a')
  for(let i=0;i<g.blend[1];i++)step('b')
  if(['deliver','result'].includes(g.phase))step('bottleCase')
  if(g.phase==='result')step('serveCase')
  return JSON.stringify(h)===JSON.stringify(g)?h:null
}
export function readCase(raw){
  try{return restore(JSON.parse(raw))}catch{return null}
}
// Trial bottles were drawn at the bench before release, from retained
// samples. Even a sold lot has a sample. No overnight fermentation implied.
export function sealTrial(g,change,now){
  if(g.phase!=='result'||![-1,1].includes(change)||!int(g.blend[0]+change,6))return null
  return {v:1,game:g,change,sealed:now,due:nextDawn(now),choice:null}
}
export function trialGlasses(s){
  const other=pair(s.game.blend[0]+s.change)
  const original=(Math.floor(s.sealed/1000)+s.game.seed+originOf(s.game).number)%2
  const glasses=original?[other,s.game.blend]:[s.game.blend,other]
  return {glasses,original,closer:Math.sign(evaluate(s.game,other).error-evaluate(s.game).error)}
}
export function tasteTrial(s,i,now){
  return s&&s.choice===null&&int(i,1)&&Number.isFinite(now)&&now>=s.due?{...s,choice:i}:s
}
export function readTrial(raw){
  try{
    const s=JSON.parse(raw),game=restore(s.game)
    if(!game||s.v!==1||!int(s.sealed,8640000000000000)||!int(s.due,8640000000000000)||
       s.due<=s.sealed||s.due-s.sealed>27*3600000||!(s.choice===null||int(s.choice,1)))return null
    const clean=sealTrial(game,s.change,s.sealed)
    return clean?{...clean,due:s.due,choice:s.choice}:null
  }catch{return null}
}

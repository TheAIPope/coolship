// A flight of nine samples over two Saturdays. All three tables and the
// guests' memories follow from a seed and an ordered list of deliveries.
import {readRain,rainKey} from './rain.js'
import {readBook} from './night-watch.js'
import {archiveKey,readHands,labels} from './hands.js'
export const rushKey='coolship-saturday-1'
export const names=['Ella','Piet','Nina','Luc','Rita','Ken']
export const beers=['House','Gold','Victor']
export const houseBottle={source:'house',name:'Red Gate',note:'The inn’s cherry kriek',copper:false}
function field(value,size=50){
  return typeof value==='string'?Array.from(value.trim()).slice(0,size).join(''):''
}
function sampleCopy(v){
  if(!['harvest','house','release','shelf','valley'].includes(v?.source)||!field(v.name))return null
  return {source:v.source,name:field(v.name),note:field(v.note,64),copper:v.copper===true}
}
export function bottles(storage,farm){
  const list=[{...houseBottle}]
  try{
    const shared=readHands(storage.getItem(archiveKey))
    if(shared?.result?.win)list.push({source:'valley',name:labels[shared.lead],
      note:shared.parts.join(' / ')+' · Valley blend',copper:true})
  }catch{}
  try{
    const crop=readRain(storage.getItem(rainKey))
    if(crop)for(let i=crop.results.length-1;i>=0;i--){
      const r=crop.results[i]
      if(r.brew)list.push({source:'harvest',name:i?'Old Chapel':'The Sparrow',
        note:(i?'03':'04')+' · '+(r.gold?'Reserve':'House')+' kriek',copper:false})
    }
  }catch{}
  if(Array.isArray(farm?.releases))for(const r of farm.releases.slice(0,12)){
    if(!field(r?.name))continue
    const sources=Array.isArray(r.sources)?r.sources:[]
    const fruit=sources.map(b=>field(b?.fruit)).join(' ')
    const ids=sources.filter(b=>Number.isInteger(b?.id)).map(b=>String(b.id).padStart(2,'0')).join(' + ')
    list.push(sampleCopy({source:'release',name:r.name,note:[ids,field(r.style)||'Family release'].filter(Boolean).join(' · '),
      copper:!/cherr|kriek|raspber/i.test(fruit+' '+field(r.style))}))
  }
  for(const w of readBook(storage).shelf.slice(0,12)){
    if(!field(w.label))continue
    const mark=Number.isInteger(w.id)?String(w.id).padStart(2,'0')+' · ':''
    list.push(sampleCopy({source:'shelf',name:w.label,note:mark+(field(w.style)||'Night Cellar'),
      copper:!/cherr|kriek|raspber/i.test(field(w.fruit)+' '+field(w.style))}))
  }
  return list
}
function plan(seed){
  if(seed===1907)return {ids:[0,1,2,3,4,5],likes:[[0,2],[1],[0,1]],stock:[3,3,3],
    shift:1,coach:0,late:[1,0],arrival:[0,1,2]}
  let v=seed
  function pick(n){
    v=(Math.imul(1664525,v)+1013904223)>>>0
    return Math.floor(v/4294967296*n)
  }
  function shuffle(a){
    for(let i=a.length-1;i>0;i--){
      const j=pick(i+1)
      ;[a[i],a[j]]=[a[j],a[i]]
    }
    return a
  }
  // Build the stock from one playable service. The guest by the window
  // brings a friend asking for their favourite, so count it three times.
  let stock,first,coach,third
  do{
    first=shuffle([2,pick(3),pick(3)])
    coach=pick(3)
    third=pick(3)
    stock=[0,0,0]
    for(const k of [...first,...first,first[0],coach,third])stock[k]++
  }while(Math.min(...stock)===0||Math.max(...stock)>5)
  const either=k=>shuffle([k,(k+1+pick(2))%3])
  const fixed=pick(3)
  return {ids:shuffle([0,1,2,3,4,5]),likes:first.map((k,i)=>i===fixed?[k]:either(k)),
    stock,shift:1+pick(2),coach,late:either(third),arrival:shuffle([0,1,2])}
}
const guest=(id,likes,role,from=null)=>({id,likes,role,from,beer:null,hit:null})
export function newRush(seed=1907,sample=houseBottle){
  seed>>>=0
  const a=plan(seed)
  return {seed,sample:sampleCopy(sample)||{...houseBottle},round:0,coach:a.coach,stock:a.stock.slice(),
    table:a.likes.map((order,i)=>guest(a.ids[i],order.slice(),'local')),
    past:[],result:null,actions:[],peek:false,selected:-1,previous:null,swapped:-1}
}
export const fullTable=s=>s.table.every(g=>g.beer!==null)
export const served=s=>[...s.past.flat(),...s.table].filter(g=>g.beer!==null)
export const cheers=s=>served(s).filter(g=>g.hit).length
export const onSlate=s=>served(s).some(g=>g.role==='regular'&&g.beer===2&&g.hit)
// One chance to catch a slip before the table drinks. A trade that both
// guests already like is a choice they will remember, not a mistake.
export function rescue(s){
  if(s.swapped!==-1||s.result||!fullTable(s))return null
  let best=null
  for(let a=0;a<2;a++)for(let b=a+1;b<3;b++){
    const x=s.table[a],y=s.table[b]
    const gain=Number(x.likes.includes(y.beer))+Number(y.likes.includes(x.beer))-Number(x.hit)-Number(y.hit)
    if(gain>(best?.gain||0))best={a,b,gain}
  }
  return best
}
function advance(s){
  const a=plan(s.seed)
  if(s.round===0){
    const regulars=s.table.map(g=>g.hit?guest(g.id,[g.beer],'regular'):guest(g.id,[g.likes[0]],'new'))
    s.past.push(s.table)
    s.table=regulars.map((_,i)=>regulars[(i+a.shift)%3])
    s.round=1
  }else if(s.round===1){
    const host=s.past[0].find(g=>g.hit&&s.table.some(r=>r.id===g.id&&r.hit))
    const late=[host?guest(a.ids[3],[host.beer],'friend',host.id):guest(a.ids[3],[1],'new'),
      guest(a.ids[4],a.late.slice(),'new'),guest(a.ids[5],[a.coach],'coach')]
    s.past.push(s.table)
    s.table=a.arrival.map(i=>late[i])
    s.round=2
  }else{
    const hits=cheers(s),victor=onSlate(s)
    const coach=s.table.find(g=>g.role==='coach').hit
    const memory=!s.peek&&s.swapped!==1&&s.past[1].every(g=>g.role==='regular'&&g.hit)
    s.result={hits,victor,coach,memory,win:hits>=8&&victor&&coach}
  }
}
export function actRush(s,action){
  if(s.result||typeof action!=='string')return false
  if(action==='next'){
    if(!fullTable(s))return false
    advance(s)
  }else if(action==='swap'){
    const pair=rescue(s)
    if(!pair)return false
    const x=s.table[pair.a],y=s.table[pair.b]
    ;[x.beer,y.beer]=[y.beer,x.beer]
    for(const g of [x,y])g.hit=g.likes.includes(g.beer)
    s.swapped=s.round
  }else if(action==='peek'){
    if(s.round!==1||s.peek||!s.table.some(g=>g.role==='regular'&&g.beer===null))return false
    s.peek=true
  }else{
    if(!/^[0-2]{2}$/.test(action))return false
    const seat=Number(action[0]),beer=Number(action[1]),g=s.table[seat]
    if(s.stock[beer]<1||g.beer!==null)return false
    g.beer=beer
    g.hit=g.likes.includes(beer)
    s.stock[beer]--
  }
  s.actions.push(action)
  s.selected=-1
  return true
}
export function saveRush({seed,actions,sample,previous,selected}){
  return JSON.stringify({seed,actions,sample,previous,selected})
}
export function readRush(raw){
  try{
    const o=JSON.parse(raw)
    if(!o||o.seed!==(o.seed>>>0)||!Array.isArray(o.actions)||o.actions.length>14||!sampleCopy(o.sample))return null
    const s=newRush(o.seed,o.sample)
    for(const a of o.actions)if(!actRush(s,a))return null
    if(!fullTable(s)&&Number.isInteger(o.selected)&&s.stock[o.selected]>0)s.selected=o.selected
    const p=o.previous
    if(p&&Number.isInteger(p.hits)&&p.hits>=0&&p.hits<=9&&['coach','victor','memory','win'].every(k=>typeof p[k]==='boolean'))
      s.previous={hits:p.hits,victor:p.victor,coach:p.coach,memory:p.memory,win:p.win}
    return s
  }catch{return null}
}

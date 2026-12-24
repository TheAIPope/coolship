// A trial at three neighbouring houses. The casks and the archive are
// local to this vintage. Neither a tap nor an invitation spends farm stock.
export const handsKey='coolship-hands-1'
export const archiveKey='coolship-hands-archive-1'
export const labels=['Orchard Light','High Meadow','Chapel Bell']
const casks=[0,1,2]
const visits=[0,1,2,3,4,5]

function invitation(g){
  if(!visits.includes(g?.id)||typeof g.label!=='string'||!g.label.trim())return null
  return {id:g.id,label:Array.from(g.label.trim()).slice(0,50).join('')}
}

function festival(seed){
  if(seed===2009)return {
    lead:0,stock:[4,4,4],guests:[
      {id:2,orders:[[0,1],[0,2]]},
      {id:1,orders:[[1,2],[1,1]]},
      {id:5,orders:[[2,2]]}
    ]
  }
  // Work backwards from a full service so there is always a solution.
  // Even if the other leading recipe falls short, it differs by just one
  // glass. The archive can cover that difference at the inn.
  let state=seed
  const pick=n=>{
    state=(Math.imul(1664525,state)+1013904223)>>>0
    return Math.floor(n*state/4294967296)
  }
  function shuffle(list){
    for(let i=list.length-1;i>0;i--){
      const j=pick(i+1)
      ;[list[i],list[j]]=[list[j],list[i]]
    }
    return list
  }
  const visitors=shuffle(visits.slice())
  const recipe=shuffle([3,2,1])
  const stock=pick(4)?shuffle([3,4,5]):[4,4,4]
  const after=stock.map((n,k)=>n-recipe[k])
  const reserved=shuffle(casks.filter(k=>after[k]>=2))[0]
  const pour=shuffle(casks.flatMap(k=>Array(after[k]-(k===reserved?2:0)).fill(k)))
  const sorted=pair=>pair.sort((a,b)=>a-b)
  // Each regular names a favourite and two ways to serve it.
  function regular(id,a,b){
    const options=casks.filter(k=>k!==b&&after[k]>Number(k===a))
    const alt=options[pick(options.length)]
    return {id,orders:shuffle([sorted([a,b]),sorted([a,alt])])}
  }
  return {lead:recipe.indexOf(3),stock,guests:[
    regular(visitors[0],pour[0],pour[1]),regular(visitors[1],pour[2],pour[3]),
    {id:visitors[2],orders:[[reserved,reserved]]}
  ]}
}

export function newHands(seed=2009,guest=null){
  seed>>>=0
  guest=invitation(guest)
  const {lead,stock,guests}=festival(seed)
  if(guest){
    const other=guests.find(g=>g.id===guest.id)
    if(other)other.id=guests[0].id
    guests[0].id=guest.id
  }
  return {seed,lead,stock,parts:[0,0,0],left:stock.slice(),phase:'mix',table:0,guests,
    pair:[],archive:true,served:[],actions:[],guest,result:null,previous:null}
}

const ready=parts=>parts.every(n=>n>0)&&parts[0]+parts[1]+parts[2]===6
export const ideal=s=>ready(s.parts)&&s.parts[s.lead]===3
// Pair each balanced recipe with one that changes exactly one measure.
// The three supporting pours form a circle. Flip the last of the two
// identical ones, reading clockwise from the lower numbered cask. Use
// the reverse direction after a trade to recover the original positions.
export function trial(s){
  if(s.phase!=='mix'||!ideal(s))return null
  const from=s.parts.indexOf(2),to=s.parts.indexOf(1)
  if(!s.left[to])return null
  const slots=s.actions.map((a,i)=>Number(a)===s.lead?-1:i).filter(i=>i>=0)
  const odd=slots.indexOf(s.actions.indexOf(String(to)))
  const index=slots[(odd+(from<to?2:1))%3]
  const parts=s.parts.slice()
  parts[from]--
  parts[to]++
  return {from,to,index,parts}
}
export function matches(orders,pair){
  if(pair.length!==2)return false
  const [x,y]=pair
  const wild=k=>k===3||k===4
  if(wild(x)&&x===y)return false
  const fits=(a,b)=>(x===a||wild(x))&&(y===b||wild(y))
  return orders.some(([a,b])=>fits(a,b)||fits(b,a))
}
function outcome(s,hits,archive){
  const balanced=ideal(s)
  return {win:balanced&&hits===3&&archive,ideal:balanced,hits,archive}
}

// Undo and takeN remove drafts from the log rather than recording every
// experiment. A whole vintage fits into sixteen actions however often a
// player revises the blend.
export function actHands(s,action){
  if(s.result||typeof action!=='string')return false
  const mix=s.phase==='mix'
  if(action==='compare'){
    const change=trial(s)
    if(!change)return false
    const {index,from,to,parts}=change
    s.actions[index]=String(to)
    s.left[from]++
    s.left[to]--
    s.parts=parts
    return true
  }
  if(action==='undo'||/^take[012]$/.test(action)||/^part[0-5]$/.test(action)){
    if(!mix&&(action!=='undo'||!s.pair.length))return false
    const pos=action==='undo'?s.actions.length-1:action.startsWith('part')?Number(action[4]):s.actions.lastIndexOf(action[4])
    if(pos<0||pos>=s.actions.length)return false
    const [move]=s.actions.splice(pos,1)
    if(!mix)s.pair.pop()
    if(move==='wild')s.archive=true
    else if(move!=='favourite'){
      s.left[move]++
      if(mix)s.parts[move]--
    }
    return true
  }
  if(action==='bottle'){
    if(!mix||!ready(s.parts))return false
    s.phase='service'
  }else if(action==='serve'){
    if(mix||s.pair.length!==2)return false
    s.served.push({pair:s.pair,hit:matches(s.guests[s.table].orders,s.pair)})
    s.pair=[]
    s.table++
    if(s.table===s.guests.length){
      s.phase='end'
      s.result=outcome(s,s.served.filter(x=>x.hit).length,s.archive)
    }
  }else if(action==='wild'){
    if(mix||!s.archive||s.pair.length===2)return false
    s.pair.push(3)
    s.archive=false
  }else if(action==='favourite'){
    if(mix||s.table!==0||!s.guest||s.pair.length===2||s.pair.includes(4))return false
    s.pair.push(4)
  }else{
    if(!/^[012]$/.test(action)||!s.left[action])return false
    if(mix){
      if(s.actions.length>=6)return false
      s.parts[action]++
    }else{
      if(s.pair.length===2)return false
      s.pair.push(Number(action))
    }
    s.left[action]--
  }
  s.actions.push(action)
  return true
}

export function saveHands({seed,actions,guest,previous}){
  return JSON.stringify({seed,actions,guest,previous})
}

export function readHands(raw){
  try{
    const obj=JSON.parse(raw)
    if(!obj||obj.seed!==(obj.seed>>>0)||!Array.isArray(obj.actions)||obj.actions.length>16)return null
    if(obj.guest!=null&&!invitation(obj.guest))return null
    const s=newHands(obj.seed,obj.guest)
    for(const action of obj.actions){
      if(!/^(?:[0-2]|bottle|serve|wild|favourite)$/.test(action)||!actHands(s,action))return null
    }
    const p=obj.previous
    if(Array.isArray(p?.parts)&&p.parts.length===3&&p.parts.every((n,k)=>Number.isInteger(n)&&n<=s.stock[k])&&
      ready(p.parts)&&Number.isInteger(p.hits)&&p.hits>=0&&p.hits<=3&&typeof p.archive==='boolean'){
      s.previous={parts:p.parts,...outcome({parts:p.parts,lead:s.lead},p.hits,p.archive)}
    }
    return s
  }catch{return null}
}

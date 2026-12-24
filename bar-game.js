// Four winters in the De Smet café. This is a separate, fictional ledger.
// Only the seed and the sequence of accepted moves ever go into storage.
export const barKey='coolship-changing-bar-1'
const names=['','The Mill','Willow','Old Chapel','The Bridge','First Frost','Orchard']
const cask=(id,age=1)=>({id,age,name:names[id]})
const rules=[
  // Price of still lambic aged one, two or three winters, and annual bill
  [220,300,400,300],[240,310,420,340],[240,340,400,340],[240,290,420,340]
]
export const yearOf=g=>1962+g.year
export const isLast=g=>g.year===3
export const supperCash=200
export const tradeCost=180
// One difficult winter. A second table switches to lager.
export const lostTables=g=>(g.seed+1)%3===g.year?2:1
export const bottleCash=120
export const goal=2
export function yearBook(seed){
  if(!seed)return rules.map(a=>[...a])
  let x=(Math.imul(seed,2654435761)+37509)>>>0
  const choose=n=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return Math.floor(x*n/4294967296)}
  return rules.map((row,i)=>[200+20*choose(5),280+20*choose(5),380+20*choose(6),i?340+20*choose(6):300])
}
export function newBar(seed=0){
  if(!Number.isSafeInteger(seed)||seed<0||seed>999999)throw Error('Choose a café year.')
  const book=yearBook(seed)
  return {seed,book,year:0,phase:'play',cash:100,tables:1,shares:0,rent:book[0][3],
    won:false,perfect:false,queue:[cask(3),cask(1,2),cask(2)],kept:[],chapel:'young',help:'',
    sold:[],given:[],history:[],years:[],income:0}
}
export function price(g){
  const c=g.queue[0]
  return c?g.book[g.year][c.age-1]+(c.id===3?120:0):0
}
// Tasting is a free preview. The older cask uses the same prices and
// cellar number as the following winter, including Chapel’s premium.
const notes={
  1:{2:'Walnut skin and a little cider.',3:'The cider softened. Toasted hazelnut lingers.'},
  2:{1:'Lemon peel and fresh-cut grass.',2:'More lemon than grass now. A little pepper.',3:'Dry grass, lemon oil and a long, sharp finish.'},
  3:{1:'Firm pear and straw. Gran always made me wait.',2:'The pear is riper. A little beeswax on the finish.',3:'Pear skin, beeswax and white pepper. Just like Gran’s.'},
  4:{1:'A green apple bite under the grain.',2:'Bruised apple and a hint of woodsmoke.',3:'Apple and spice. The sharp edge has rounded off.'},
  5:{1:'Bright grapefruit. It catches at the back of the tongue.',2:'More pith than juice. Now it finishes dry.'},
  6:{1:'Peach skin and a touch of honey.'}
}
export function tasteBar(g){
  if(g.phase!=='play')return null
  const c=g.queue[0]
  const future=!isLast(g)&&c.age<3?price({...g,year:g.year+1,queue:[cask(c.id,c.age+1)]}):null
  return {name:c.name,aroma:notes[c.id][c.age],future}
}
export function actions(g){
  if(g.phase==='play'){
    if(g.queue[0].age>=3)return ['sell','share']
    return isLast(g)?['sell']:['sell','keep']
  }
  if(g.phase==='bill'){
    const a=['pay']
    if(!g.help){
      a.push('supper')
      if(g.year>0&&g.shares<goal&&g.cash>=g.rent+tradeCost)a.push('trade')
    }
    return a
  }
  return []
}
export function playBar(g,a){
  if(!actions(g).includes(a))return g
  const v={...g,history:[...g.history,a]}
  if(g.phase==='play'){
    const [c,...queue]=g.queue
    v.queue=queue
    if(a==='sell'){
      v.cash+=price(g)
      v.sold=[...g.sold,c]
      v.tables=Math.min(3,g.tables+1)
    }else if(a==='keep')v.kept=[...g.kept,c]
    else{
      v.shares++
      v.given=[...g.given,c]
    }
    if(c.id===3&&a!=='keep')v.chapel=a==='share'?'shared':'sold'
    if(!queue.length)v.phase='bill'
    return v
  }
  if(a==='supper'||a==='trade'){
    v.help=a
    if(a==='supper'){
      v.cash+=supperCash
      v.tables=Math.min(3,v.tables+1)
    }else{
      v.cash-=tradeCost
      v.shares++
      v.given=[...g.given,{id:0,name:'The kitchen trade',age:3}]
    }
    return v
  }
  v.years=[...g.years,{sold:g.sold,given:g.given,kept:g.kept,rent:g.rent,cash:g.cash,tables:g.tables,help:g.help}]
  if(v.cash>=v.rent)v.cash-=v.rent
  if(g.cash<g.rent||isLast(g)){
    v.phase='result'
    v.won=g.cash>=g.rent&&g.shares>=goal&&g.tables>0
    v.perfect=v.won&&g.chapel==='shared'&&g.tables===3
    return v
  }
  v.year++
  v.rent=g.book[v.year][3]
  // The neighbour adds young beer. Bottles from this winter bring guests
  // back to the café only when they have had the following year to condition.
  v.income=g.given.length*bottleCash
  v.cash+=v.income
  v.tables=Math.min(3,Math.max(0,g.tables-lostTables(g))+g.given.length)
  v.queue=[...g.kept.map(c=>cask(c.id,c.age+1)),cask(3+v.year)]
  v.sold=[]
  v.given=[]
  v.kept=[]
  v.phase='play'
  return v
}
export function writeBar(g){
  return JSON.stringify({v:1,seed:g.seed,history:g.history})
}
export function readBar(raw){
  try{
    const data=JSON.parse(raw)
    if(data?.v!==1||!Number.isSafeInteger(data.seed)||!Array.isArray(data.history)||data.history.length>24)return null
    let g=newBar(data.seed)
    for(const a of data.history){
      const next=playBar(g,a)
      if(next===g)return null
      g=next
    }
    return g
  }catch{return null}
}
export function backBar(g){
  if(g.phase==='result'||!g.history.length||g.history.at(-1)==='pay')return g
  return readBar(writeBar({...g,history:g.history.slice(0,-1)}))
}
// Work back to a winter when a different choice could still have saved
// both houses. A second shot after a win aims for a full house instead.
// Only test the alternatives to the actual playthrough at each fork.
export function retryPlan(g){
  if(g.phase!=='result'||g.perfect)return null
  const path=[newBar(g.seed)]
  for(const a of g.history)path.push(playBar(path.at(-1),a))
  const possible=s=>s.phase==='result'?(g.won?s.perfect:s.won):
    actions(s).some(a=>possible(playBar(s,a)))
  for(let i=g.history.length-1;i>=0;i--){
    const prev=path[i],changed=g.history[i]
    if(actions(prev).some(a=>a!==changed&&possible(playBar(prev,a)))){
      const winter=path.find(s=>s.year===prev.year)
      return {winter,changed,barrel:prev.queue[0],index:i}
    }
  }
  return null
}
export function rewindBar(g){
  return retryPlan(g)?.winter||g
}

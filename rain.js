// Two summers in Léa’s orchard. Independent of both the brewery and the
// real morning. Only ordered throws are saved. Rebuild the crop on resume.
export const rainKey='coolship-rain-1'
export const fruitNames={red:'Bright red',dark:'Dark red',rare:'Old tree'}
export function startRain(seed=1905){
  seed>>>=0
  let v=seed
  function rand(n){
    v=(Math.imul(v,1664525)+1013904223)>>>0
    return Math.floor(n*v/4294967296)
  }
  const colour=()=>rand(2)?'red':'dark'
  function season(){
    const want=colour(),ask=colour()
    // Keep two of each variety when the requests differ. Matching
    // requests require three, plus the old tree or a gift from last year.
    const crop=want===ask?[want,want,want,want==='red'?'dark':'red']:
      ['dark','dark','red','red']
    crop.push(colour(),colour())
    for(let i=5;i>0;i--){
      const j=rand(i+1)
      ;[crop[i],crop[j]]=[crop[j],crop[i]]
    }
    crop.push('rare')
    return {want,ask,crop}
  }
  function orderedPair(){
    // On most tours, at least one crop breaks each "fill this crate
    // completely, then switch" shortcut. Never move fruit mid-game.
    for(let i=0;;i++){
      const pair=[season(),season()]
      if(seed%5===0||i>=32)return pair
      const easy=first=>pair.every((row,year)=>{
        const left=year?['rare']:[],right=[]
        row.crop.forEach((kind,j)=>((j<first)===(first===3)?left:right).push(kind))
        const {brew,shared}=gradeRain({rows:pair,year,left,right})
        return brew&&shared
      })
      if(!easy(3)&&!easy(4))return pair
    }
  }
  const rows=seed===1905?[
    {want:'red',ask:'dark',crop:['red','dark','dark','red','red','dark','rare']},
    {want:'dark',ask:'dark',crop:['red','red','dark','red','dark','dark','rare']}
  ]:orderedPair()
  return {seed,rows,year:0,actions:[],results:[],left:[],right:[],storm:true,caught:false,previous:null}
}
export function matches(crate,kind){
  return crate.filter(x=>x===kind||x==='rare').length
}
export function currentRain(s){
  if(s.results.length>s.year)return null
  return s.rows[s.year].crop[s.actions.length-s.year*8]
}
export function gradeRain(s){
  const {want,ask}=s.rows[s.year],{left,right}=s
  const brew=left.length>=3&&matches(left,want)>=2
  const shared=right.length>=4&&matches(right,ask)>=2
  const gold=brew&&left.length>=4&&left.includes('rare')
  return {brew,shared,gold,left,right}
}
export function sortRain(s,action){
  const fruit=currentRain(s)
  if(!fruit){
    if(action!=='next'||s.year!==0)return false
    s.year=1
    s.caught=false
    s.left=s.results[0].shared?['rare']:[]
    s.right=[]
  }else{
    if(action==='miss'){
      // No clock on the opening tutorial or the final choice.
      if(fruit==='rare'||s.actions.length===s.year*8)return false
    }else if(action==='left'||action==='right')s[action].push(fruit)
    else return false
    if(fruit==='rare')s.results.push(gradeRain(s))
  }
  s.actions.push(action)
  return true
}
export function readRain(raw){
  try{
    const obj=JSON.parse(raw)
    if(!obj||obj.seed!==(obj.seed>>>0)||!Array.isArray(obj.actions)||obj.actions.length>15)return null
    const s=startRain(obj.seed)
    for(const move of obj.actions)if(!sortRain(s,move))return null
    if(typeof obj.storm==='boolean')s.storm=obj.storm
    s.caught=obj.caught===true
    if(Array.isArray(obj.previous)&&obj.previous.length===2&&obj.previous.every(x=>Number.isInteger(x)&&x>=0&&x<=5))s.previous=obj.previous
    return s
  }catch{return null}
}
export function saveRain({seed,actions,storm,caught,previous}){
  return JSON.stringify({seed,actions,storm,caught,previous})
}
// Two brew levels plus Léa's order, encoded only to compare same-weather retries.
export function rainRecord({brew,gold,shared}){
  return (gold?2:brew?1:0)+(shared?3:0)
}

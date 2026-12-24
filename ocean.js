// Across the Ocean. Test glasses from later vintages, independent of farm stock.
// A positive adjustment is brighter than Margot’s blend, a negative one softer.
// The offsets are a fictional tasting shorthand. They are not pH readings.
import {newReserve,readReserve,inherited,ids,numbers,notes} from './reserve.js'
import {nextDawn} from './night-watch.js'
export const oceanKey='coolship-ocean-1',oceanDawnKey='coolship-ocean-dawn-1'
const fallback={seed:0,fills:[[0,0,1],[1,1,2]]}
export function fromReserve(g=newReserve()){
  const card=inherited(g)
  const {seed,fills}=card||fallback
  const marks=ids.map(i=>g.won?g.marks[i]:g.signs[i]||g.marks[i])
  return {...g.origin,seed,fills,marks,own:!!card}
}
// In each letter, the café needs one bottle at home. The other two cross
// the ocean. The second half of the season asks for two different US trials.
export const letters=[
  {name:'The first parcel',home:1,notes:[2,0,1],power:[10,-10,8],oak:[4,7,4],cup:0,bright:true,
    reply:'Jules pinned your recipe above the Maine bench. A second letter is on its way.'},
  {name:'A storm off the coast',home:1,notes:[1,2,0],power:[-8,11,-12],oak:[7,4,6],cup:1,bright:false,
    reply:'The ferry ran late. By the time it docked, both cafés were still full.'},
  {name:'An orchard supper',home:0,notes:[0,1,2],power:[-9,8,13],oak:[5,6,3],cup:0,bright:true,
    reply:'Word got out. Two families want to taste both recipes on the same evening.'},
  {name:'Two tables by the bay',home:2,notes:[2,0,1],power:[12,-10,8],oak:[3,7,4],cup:1,bright:false,
    reply:'The first joint supper sold out. Jules saved two seats for the orchard family.'},
  {name:'The winter crossing',home:1,notes:[0,1,2],power:[-11,-8,10],oak:[7,6,4],cup:0,bright:true,
    reply:'The café has put both families on the menu. One more night to fill the hall.'},
  {name:'A table at both doors',home:0,notes:[1,2,0],power:[8,13,-10],oak:[4,6,7],cup:1,bright:false,
    reply:'The cafés will host a supper together every winter. The next cask is yours to choose.'}
]
export const bottleNos=g=>numbers({origin:g.origin})
export const aroma=(g,i)=>notes[letters[g.seed].notes[i]]
export const names=g=>[g.origin.name,'Old loft','Mill oak']
export const count=g=>g.seals.filter(Boolean).length
export const double=g=>g.seed>=3
export const card=g=>g.origin.fills[letters[g.seed].cup^Number(!!g.first)]
export const localNeedsBright=g=>letters[g.seed].bright!==!!(g.dawn^!!g.first)
export const home=g=>ids.find(i=>!g.picks.includes(i))
export const homeOK=g=>g.dawn||home(g)===letters[g.seed].home
export const other=g=>g.picks.find(i=>i!==g.selected)
export function target(g,i=g.selected){
  const l=letters[g.seed],p=l.power[i]
  if(!p||p>0!==localNeedsBright(g))return null
  // 100 ml of the local blend. Each third carries the imprint of its own
  // American oak. A change to the inherited proportions moves the band.
  const offset=card(g).reduce((n,j)=>n+l.oak[j],0)/3
  const aim=Math.round(100*offset/Math.abs(p)),tol=[9,8,7,7,6,5][g.seed]
  return {aim,low:aim-tol,high:aim+tol}
}
export function hit(g){
  const t=target(g)
  return !!t&&g.level>=t.low&&g.level<=t.high
}
export const exact=g=>hit(g)&&Math.abs(g.level-target(g).aim)<=2
export function preferred(g){
  const l=letters[g.seed]
  return ids.find(i=>i!==l.home&&!!target(g,i)&&aroma(g,i)!=='Apricot')??g.picks.find(i=>target(g,i))
}
export function score(g){
  const glass=hit(g),cafe=homeOK(g),won=glass&&cafe&&(!double(g)||!!g.first)
  return {glass,cafe,won,perfect:won&&exact(g)&&(g.first?g.first.exact:g.selected===preferred(g))}
}
export function newOcean(origin=fromReserve(),seed=0,seals=[0,0,0,0,0,0],dawn=false){
  return {v:1,origin,seed,seals,dawn,mode:'pack',picks:[],selected:-1,level:0,first:null,won:false}
}
const reset=(g,seed=g.seed,dawn=g.dawn)=>newOcean(g.origin,seed,g.seals,dawn)
export function playOcean(g,a){
  const i=typeof a==='string'&&/^pick[012]$/.test(a)?Number(a[4]):-1
  if(a==='repack')return reset(g)
  if(a==='exchange'&&g.mode==='pick'&&fixCase(g))return {...g,picks:fixCase(g).picks,selected:-1}
  if(a==='retry'&&g.mode==='finish')return {...g,mode:'pour',level:0,won:false}
  if(a==='change'&&['pour','finish'].includes(g.mode))return {...g,mode:'pick',level:0,selected:-1,first:null,won:false}
  if(a==='next'&&g.mode==='finish'){
    // A return to the old case must not strand a player at a locked supper.
    const upto=count(g)>=3?letters.length:3
    let j=(g.seed+1)%upto
    while(count(g)<upto&&g.seals[j])j=(j+1)%upto
    return reset(g,j,false)
  }
  if(g.mode==='pack'){
    if(i>=0){
      if(g.picks.includes(i))return {...g,picks:g.picks.filter(j=>j!==i)}
      if(g.picks.length<2)return {...g,picks:[...g.picks,i]}
    }
    if(a==='send'&&g.picks.length===2)return {...g,mode:'ship'}
  }
  if(g.mode==='ship'&&a==='open')return {...g,mode:'pick'}
  if(g.mode==='pick'){
    if(g.picks.includes(i))return {...g,selected:i}
    if(a==='pour'&&target(g))return {...g,mode:'pour'}
  }
  if(g.mode==='pour'){
    if(a==='empty'||a==='more'||Number.isInteger(a)&&a>=0&&a<=100){
      const level=a==='empty'?0:a==='more'?Math.min(100,g.level+5):a
      return {...g,level}
    }
    if(a==='serve'&&g.level){
      if(double(g)&&!g.first&&hit(g)&&target({...g,first:true},other(g))){
        return {...g,level:0,selected:other(g),first:{selected:g.selected,level:g.level,exact:exact(g)}}
      }
      const {won,perfect}=score(g),seals=g.seals.slice()
      if(won)seals[g.seed]|=1|(perfect?2:0)|(g.dawn?4:0)
      return {...g,mode:'finish',won,seals}
    }
  }
  return g
}
export const sealOcean=(g,now)=>g.mode==='finish'&&!g.dawn?{v:1,run:g,sealed:now,due:nextDawn(now),choice:null}:null
export function swap(s,i=s.choice){
  const g=s.run
  return g.picks.map(j=>j===i?home(g):j)
}
export function pickOcean(s,i,now){
  return s?.choice===null&&now>=s.due&&s.run.picks.includes(i)?{...s,choice:i}:s
}
export function crossing(s,current){
  if(!s||s.choice===null)return null
  const g=s.run,seals=g.seals.map((v,i)=>v|current.seals[i])
  return {...newOcean(g.origin,g.seed,seals,true),mode:'ship',picks:swap(s)}
}
// Use the established reserve validator for the signed recipe, old chalk and
// inherited name. Restore via legal transitions instead of trusting a score.
function restore(g){
  const o=g?.origin
  if(g?.v!==1||!o||typeof o.own!=='boolean'||!Array.isArray(o.marks)||
    !Number.isInteger(g.seed)||!letters[g.seed]||typeof g.dawn!=='boolean'||
    !Array.isArray(g.seals)||g.seals.length!==letters.length||
    !g.seals.every(x=>[0,1,3,5,7].includes(x))||!Array.isArray(g.picks)||g.picks.length>2||
    !g.picks.every(i=>ids.includes(i))||new Set(g.picks).size!==g.picks.length)return null
  const {seed,fills,marks,own,...base}=o
  const r=readReserve(JSON.stringify(newReserve(base,0,false,marks,{seed,fills})))
  if(!r||!r.card)return null
  let h=newOcean({...r.origin,...r.card,marks:r.signs,own},g.seed,g.seals,g.dawn)
  if(double(h)&&count(h)<3)return null
  const step=a=>{h=playOcean(h,a)}
  for(const i of g.picks)step('pick'+i)
  if(g.mode!=='pack')step('send')
  if(!['pack','ship'].includes(g.mode))step('open')
  if(g.first){
    step('pick'+g.first.selected);step('pour');step(g.first.level);step('serve')
    if(!h.first||h.first.level!==g.first.level)return null
  }else if(g.selected!==-1)step('pick'+g.selected)
  if(g.mode==='pour'||g.mode==='finish'){
    step('pour')
    if(!Number.isInteger(g.level))return null
    step(g.level)
    if(g.mode==='finish')step('serve')
  }
  return h.mode===g.mode&&g.level===h.level&&g.selected===h.selected?h:null
}
export function readOcean(raw){
  try{return restore(JSON.parse(raw))}catch{return null}
}
export function readOceanDawn(raw){
  try{
    const s=JSON.parse(raw),run=restore(s.run)
    if(s?.v!==1||run?.mode!=='finish'||run.dawn||!Number.isSafeInteger(s.sealed)||s.sealed<0||
       !Number.isSafeInteger(s.due)||s.due<=s.sealed||s.due-s.sealed>27*3600000||
       !(s.choice===null||run.picks.includes(s.choice)))return null
    return {v:1,run,sealed:s.sealed,due:s.due,choice:s.choice}
  }catch{return null}
}
// If two light or two round samples would strand a supper, offer a single
// specific exchange. The player can still unpack and try their own solution.
export function serves(g,picks=g.picks){
  const trial={...g,picks,first:null}
  if(!homeOK(trial))return false
  return picks.some(i=>target(trial,i)&&(!double(g)||target({...trial,first:true},picks.find(j=>j!==i))))
}
export function fixCase(g){
  if(serves(g))return null
  const i=g.picks.find(i=>serves(g,swap({run:g},i)))
  if(i==null)return null
  return {out:i,in:home(g),picks:swap({run:g},i)}
}

// Three neighbours arrive after dinner. One motion per glass. Start with
// the successful blend, then change the amount and tighten the collar.
export function eyeBand(g,round){
  const centre=target(g).aim
  const aim=[centre,centre>=50?centre-22:centre+26,centre>=50?Math.min(90,centre+16):Math.max(15,centre-13)][round]
  const width=[10,8,6][round]
  return {aim,low:aim-width,high:aim+width}
}
export function eyeScore(g,pours){
  const points=pours.map((v,i)=>{
    const {aim,low,high}=eyeBand(g,i)
    if(v<low||v>high)return 0
    return Math.abs(v-aim)<=2?2:1
  })
  return {points,total:points.reduce((n,v)=>n+v,0),served:points.filter(Boolean).length}
}

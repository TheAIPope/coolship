import {tasting,traits} from './sim.js'

// Mark the actual world positions used for the doors, work surfaces and oak.
// "near" is a clear spot to stand on the approach side of each object.
export const route=[
  {room:1,key:'brew',near:[.5,3.6],reach:2.9,art:'brew',label:'Copper kettle',action:'Choose a brew',
    title:'Walk to the copper kettle'},
  {room:1,key:'up',near:[3,2.5],reach:2.7,art:'door',label:'Attic stairs',action:'Go upstairs',
    title:'Find the stairs to the attic'},
  {room:2,key:'brew',near:[-1.1,4.33],reach:3.8,art:'moon',label:'Coolship',action:'Fill the coolship',
    title:'Step up to the coolship'},
  {room:0,barrel:2,near:[0,3.4],reach:3.1,art:'cellar',label:'Barrel 02',action:'Taste Barrel 02',
    title:'Find Barrel 02 on the top row'},
  {room:0,key:'blend',near:[2.55,3.62],reach:2.8,art:'blend',label:'Blending bench',action:'Make a blend',
    title:'Find the blending bench'},
  {room:3,bottle:true,near:[-.95,.55],reach:2.65,art:'star',label:'First bottle',action:'See your bottle',
    title:'Find your bottle at the bar'},
  {room:0,barrel:5,near:[0,3.4],reach:3.1,art:'time',label:'Barrels 05 & 06',action:'Compare the pair',
    title:'Revisit the two new barrels'}
]
export const pours=older=>({2:120-older,3:older})
export function approach(step,at){
  const [x,z]=step.near
  const dx=x-at[0], dz=z-at[2]
  return [x,z,Math.atan2(dx,dz),Math.atan2(at[1]-(step.room?1.85:2.14),Math.hypot(dx,dz))]
}

// The short tasting vocabulary has thresholds. Two genuinely different beers
// can share a description. Let Marie point out the largest relative change.
const contrasts=[
  ['A sharper bite on the first sip.', 'The acidity is gentler here.'],
  ['More of that earthy, wild scent.', 'Less of the barnyard on the nose.'],
  ['The orchard fruit comes through more clearly.', 'The fruit is a little harder to find.'],
  ['I get more toasted wood on the finish.', 'The oak stays further in the background.'],
  ['There’s a little more sweetness on the tongue.', 'Less sweetness lingers after a sip.'],
  ['This one leaves my tongue drier.', 'A rounder, less drying finish.'],
  ['More flavours unfold as I wait.', 'A simpler glass, easier to read.']
]
export function compareTwins(a,b){
  const diff=a.profile.map((v,i)=>Math.abs(v-b.profile[i]))
  const k=diff.indexOf(Math.max(...diff))
  const notes=[tasting(a),tasting(b)]
  const common=notes[0]===notes[1]?notes[0]:''
  if(!diff[k])return {common,glasses:[a,b].map(c=>({id:c.id,wood:c.wood,detail:'An even match.'}))}
  return {common,glasses:[a,b].map((c,i)=>{
    const higher=c.profile[k]===Math.max(a.profile[k],b.profile[k])
    const contrast=contrasts[k][higher?0:1]
    return {id:c.id,wood:c.wood,trait:traits[k],value:c.profile[k],detail:common?contrast:notes[i]+' '+contrast}
  })}
}

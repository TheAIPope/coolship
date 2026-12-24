// Play the same six-pour Open Doors challenge with the van passengers.
// Their first tastes and the fate of one physical bottle travel with them.
import {fresh,people} from './doors.js'
import {rider,tourSlot,venues,years} from './valley.js'

const flavour={rosa:0,cherry:1,jan:2}
export const familyTaste=g=>['Baked apple','Toasted oak','Dried apricot','Wild honey'].includes(g.origin.lot.note)?2:0
export const opening=g=>g.history.findIndex((a,i)=>i%3===1&&venues.includes(a))
export function companion(g){
  if(g.taught)return null
  return rider(g,g.bottle?2:Math.floor(opening(g)/3))
}
export function valleyTour(g){
  if(!g?.won||g.phase!=='result')return null
  const {name,number}=g.origin.lot
  const plus=companion(g)
  const taste=familyTaste(g)
  const seed=g.trip+number*7+g.rosa*1000+g.jan*100
  function create(n){
    const day=fresh(n)
    const passengers=years.map((year,i)=>{
      const {id,name,likes}=rider(g,i)
      const beer=flavour[likes]
      const also=g.taught&&taste!==beer
      return {id,name,likes:also?[beer,taste]:[beer],from:null,
        plus:plus?.id===id?beer:null,year}
    })
    // When Claire teaches oak to a pear drinker, leave one more path
    // to a full table using the new taste instead of the old one.
    const free=day.tables.flat().filter(p=>!passengers.some(q=>q.id===p.id))
    const another=i=>({...free[i],likes:[i],plus:null})
    const swap=g.taught&&taste===2&&passengers[0].likes[0]===0
    const friends=[another(0),another(swap?2:1)]
    if(n%2)friends.reverse()
    day.tables=[[passengers[0],...friends],[passengers[1],another(swap?1:2)],[passengers[2]]]
    return day
  }
  return {key:tourSlot(g),seed,create,label:name+' № '+number,
    note:g.taught?'Claire taught all three to enjoy '+(taste?'oak':'pear')+'.':
      people[plus.id]+' brought a friend for '+name+'.'}
}

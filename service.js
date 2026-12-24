// Turn an annual letter into a glass puzzle *only* when it can be made
// from available stock. An unanswered order stays on the same letter.
import {recipes,amounts} from './winters.js'
import {current, match} from './letters.js'
import {preview} from './sim.js'
import {pending} from './bequests.js'

export function serveable(s){
  const offer=current(s)
  if(offer.done)return null
  const reserved=new Set(pending(s))
  const ids=s.barrels.filter(b=>b.liters>=20&&!reserved.has(b)).map(b=>b.id)
  if(ids.length<2)return null
  // Each choice may be poured up to the number of measures left in stock.
  // Four measures also allow the cooper's strictly equal pair.
  for(const [count,unit] of [[5,20],[4,20],[5,30],[4,30]]){
    const eligible=ids.filter(id=>s.barrels[id-1].liters>=unit)
    if(eligible.length<2)continue
    let best
    for(const taps of recipes(eligible,count)){
      const used=[...new Set(taps)]
      if(used.length>3)continue
      const mix=amounts(taps,unit)
      if(used.some(id=>mix[id]>s.barrels[id-1].liters))continue
      const p=preview(s,mix)
      if(best&&p.score<=best.score||!match(s,mix,p).ok)continue
      best={ids:[...used,...eligible.filter(id=>!used.includes(id))].slice(0,3).sort((a,b)=>a-b),
        goal:taps,unit,score:p.score,offer}
    }
    if(best)return best
  }
  return null
}
export function flavour(b){
  const [acid,funk,fruit,oak,sweet]=b.profile
  if(b.fruit)return ({'Sour cherries':'Cherry','Orchard pears':'Pear','Wild raspberries':'Berries','Golden plums':'Plum'})[b.fruit]
  return sweet>52?'Malt':fruit>=60?'Pear':oak>=50?'Oak':acid>63?'Lemon':funk>=48?'Hay':'Apple'
}

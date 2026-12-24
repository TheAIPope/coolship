import {who,level,steps,points} from './house.js'

// The portrait strip has three equally spaced original photographs.
export function portrait(id,kind=''){
  return id<3?'<i aria-hidden="true" class="plate '+kind+'" style="--face:'+id+'"></i>':
    '<i aria-hidden="true" class="plate monogram '+kind+'">DS</i>'
}
export function medallion(s,small=false){
  const p=who(s), h=s.house, id=h.active, n=level(p)
  const due=s.barrels.some(b=>b.promise?.due<=s.turn)
  const free=h.people.some(p=>points(p)>0)
  const title=due?'Letter ready':free?'Craft points':!h.table?'Meet the family':'Family'
  const fill=n===steps.length?100:(p.xp-steps[n-1])*100/(steps[n]-steps[n-1])
  const name=id<3?p.name:'De Smet'
  return `<button class="medallion${small?' pocket':''}" data-a="family" aria-label="Family · ${name}, level ${n} · ${title}">
    <span class="gilt-ring" style="--fill:${fill}%">${portrait(id)}${due||free?'<i class="kin-signal"></i>':''}</span>
    <span class="kin-caption">${name}<small>Lv ${n} · ${title}</small></span></button>`
}

// Lucie's taste is a memory, not a second market price. All blends and
// payouts still go through the farm's own flavour and sale model.
import {preview,release} from './sim.js'
import {recipes,amounts} from './winters.js'

export const measures=5
export const restoration=85
export const onMark=n=>Math.abs(n)<=3

// Pear, hay and oak each have a narrow sweet spot. Acidity and dryness
// sharpen the finish. Residual sweetness softens it.
export function notes([acid,hay,pear,oak,sweet,dry]){
  return [pear-50,hay-52,oak-40,Math.round((dry-75+acid-61-(sweet-22))*.38)]
}
export function caskNote(b){
  const [acid,hay,fruit,oak,sweet,dry]=b.profile
  if(b.id===4&&b.heart&&!b.fills&&fruit>=52&&hay>=48)return 'Pear & hay'
  return acid>=77?'Sharp':oak>=59?'Toast':hay>=65?'Earthy':fruit>=65?'Lush':
    sweet>=42?'Honey':oak>=43?'Oak':fruit>=52?'Pear':hay>=48?'Hay':dry>=75?'Dry':'Malt'
}

function taste(game,taps){
  const beer=preview(game,amounts(taps,10))
  const offset=notes(beer.profile)
  const gap=offset.reduce((sum,n)=>sum+Math.max(0,Math.abs(n)-2),0)
  const distance=gap*1.8+Math.max(0,80-beer.score)*.45
  return {beer,offset,distance}
}

export function bench(game){
  const ids=game.barrels.filter(b=>b.liters>=measures*10&&!b.promise).map(b=>b.id)
  if(ids.length<2)throw new Error('The fair needs at least two barrels.')
  const menu=new Map()
  const key=taps=>taps.slice().sort().join(',')
  let bestDistance=Infinity
  // At most 246 distinct blends. In a lean vintage compare to the closest
  // the cellar can actually pour, rather than asking for impossible fruit.
  for(const taps of recipes(ids,measures)){
    if(new Set(taps).size<2)continue
    const t=taste(game,taps)
    bestDistance=Math.min(bestDistance,t.distance)
    menu.set(key(taps),{...t,taps})
  }
  function trial(taps){
    if(!taps.length)return null
    const result=menu.get(key(taps))
    const t=result||taste(game,taps)
    // A lean year may be close enough to recognise. Reserve a perfect
    // match for glasses that actually land on all four remembered notes.
    const ceiling=100-t.offset.filter(n=>!onMark(n)).length
    const match=Math.min(ceiling,Math.round(100*Math.exp(-Math.max(0,t.distance-bestDistance)/91)))
    const restored=!!result&&match>=restoration
    const secret=restored&&match>=90&&t.beer.style==='Gueuze'
    return {...t,match,restored,secret,ready:!!result}
  }

  const restored=[],secrets=[]
  for(const {taps} of menu.values()){
    const t=trial(taps)
    if(t.restored)restored.push(t)
    if(t.secret)secrets.push(t)
  }
  // Marie guides by taste first, then by age. Look more than one move
  // ahead to avoid sending the player in circles in difficult vintages.
  function swap(taps){
    if(taps.length!==measures)return null
    const current=trial(taps)
    const goals=current.restored&&secrets.length?secrets:restored
    let distance=Infinity,best=-1,change=null
    for(const goal of goals){
      if(current.restored&&rank(goal)<=rank(current))continue
      const missing=goal.taps.slice()
      const extra=[]
      for(const id of taps){
        const pos=missing.indexOf(id)
        if(pos<0)extra.push(id)
        else missing.splice(pos,1)
      }
      if(extra.length>distance)continue
      for(const out of new Set(extra))for(const into of new Set(missing)){
        const next=taps.slice()
        next[next.indexOf(out)]=into
        const t=trial(next)
        if(!t.ready)continue
        if(extra.length<distance||rank(t)>best){
          distance=extra.length
          best=rank(t)
          change={out,into}
        }
      }
    }
    return change
  }
  // Marie can pick out a pair from a blend that actually works this
  // year. Leave the other three pours for the player to discover.
  const strongest=(secrets.length?secrets:restored).reduce((a,b)=>!a||rank(b)>rank(a)?b:a,null)
  const pair=strongest?[...new Set(strongest.taps)].slice(0,2):null
  return {ids,trial,swap,canFindGueuze:!!secrets.length,pair}
}

export function rank(result){
  return (result.secret?1e6:0)+result.match*1000+result.beer.score
}

export function releaseOffer(game,taps,large){
  const mix=amounts(taps,large?40:10)
  return {...preview(game,mix),mix}
}

export function sign(game,taps,name,large){
  if(game.releases.some(r=>r.tribute))throw new Error('The fair batch is already on the shelf.')
  const {ready,match,restored,secret}=bench(game).trial(taps)||{}
  if(!ready)throw new Error('Fill the glass from at least two barrels.')
  const {mix}=releaseOffer(game,taps,large)
  const outcome={match,restored,secret,large}
  release(game,mix,name)
  const bottle=game.releases[0]
  // Preserve the actual four impressions from Marie’s trial glass.
  // A generic cellar tasting can use a different sensory vocabulary.
  const [pear,hay,oak,finish]=notes(bottle.profile)
  const taste=(n,low,ideal,high)=>onMark(n)?ideal:n<0?low:high
  bottle.notes=[
    taste(pear,'Faint pear','Ripe pear','Lush pear'),
    taste(hay,'faint hay','wild hay','earthy hay'),
    taste(oak,'faint oak','toasted oak','heavy oak'),
    taste(finish,'a sweet finish','a soft finish','a sharp finish')
  ].join(', ')+'.'
  bottle.tribute=outcome
  const family=game.originHero===1?'Émile and Marie':game.originHero===0?'Henri and Marie':'Marie and Henri'
  game.log.unshift('Winter 1902 · '+family+' brought “'+bottle.name+'” to the fair. '+
    (secret?'Three ages in one glass. Lucie’s gueuze lives on.':restored?'Marie recognised Lucie’s blend.':'A new family blend.')+' '+match+'% match.')
  return outcome
}

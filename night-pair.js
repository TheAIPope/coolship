// A shelf trial borrows a glass, never a second place in the cellar. Replay
// from the saved beer with the original wild yeast, not today's barrel.
import {draw,mature,notes,options} from './night-oak.js'
import {nextDawn,validNight} from './night-watch.js'

const copy=v=>({...v,choices:v.choices.slice(),profile:v.profile.slice()})
const chalk=b=>Array.isArray(b.mark)?b.mark.filter(Array.isArray).map(line=>line.slice()):undefined
const aroma=v=>notes(v).split(' and ').at(-1)

function startOf(b){
  const v=b.origin
  if(v?.step!==0||v.seed!==b.vat.seed||!Number.isFinite(v.age)||!Array.isArray(v.profile)||
    v.profile.length!==7||!v.profile.every(Number.isFinite)||!Array.isArray(v.choices)||v.choices.length)return null
  return copy(v)
}

export function pairOptions(b,pearGift=false){
  if(!b?.label||!validNight(b))return []
  let vat=startOf(b)
  const pears=pearGift===true||b.vat.pearGift===true
  if(!vat){
    // Early journals kept the finished sample only. Offer an extra season
    // in this glass, with no claim to have recovered its starting beer.
    const cherry=b.vat.fruit==='Sour cherries'
    const menu=[
      {stage:1,choice:1,name:cherry?'More cherries':'Léa’s cherries',hint:'Bring out the tart bite of cherry skins.'},
      {stage:2,choice:1,name:'Blend in young beer',hint:'Try a quarter of young beer for a softer finish.'}
    ]
    if(pears)menu.push({stage:1,choice:2,name:'Orchard pears',hint:'Let sweet pear soften the bite.'})
    return menu.map(o=>({...o,previous:'Finished beer',legacy:true}))
  }
  const list=[]
  for(const [stage,saved] of b.vat.choices.entries()){
    if(stage===1&&pears)vat.pearGift=true
    const menu=options(vat)
    menu.forEach((o,choice)=>{
      if(choice!==saved)list.push({...o,stage,choice,previous:menu[saved].name,legacy:false})
    })
    vat=mature(vat,saved)
  }
  return list
}

function trial(b,option,pears){
  const {stage,choice,legacy}=option
  if(legacy){
    const old=b.vat
    // Reuse one treatment's age and flavour model on the real final
    // profile. The resulting glass has one more season and one journal row.
    const base={...old,step:stage,choices:old.choices.slice(0,stage),
      pearGift:pears,seed:(old.seed^Math.imul(old.age+1,31337))>>>0}
    const aged=mature(base,choice)
    const choices=old.choices.slice()
    choices[stage]=choice
    return {...aged,step:3,choices}
  }
  let vat=startOf(b)
  for(const [i,c] of b.vat.choices.entries()){
    if(i===1&&pears)vat.pearGift=true
    vat=mature(vat,i===stage?choice:c)
  }
  return vat
}

// Never present a fractional simulation score as a tasting note. Bring
// forward the strongest impression and one supporting change when clear.
const contrasts=[
  ['a softer bite','more bite'],['less earthiness','more earthiness'],
  ['quieter fruit','more fruit'],['less oak','more oak'],
  ['less sweetness','more sweetness'],['a softer finish','a drier finish'],
  ['a lighter body','more depth']
]
export function pairDifference(w){
  if(!w?.pair||w.waiting||w.vat.step!==3)return ''
  const changes=w.vat.profile.map((n,i)=>({i,d:n-w.pair.profile[i]}))
    .filter(c=>Math.abs(c.d)>=3)
    .sort((a,b)=>Math.abs(b.d)-Math.abs(a.d)).slice(0,2)
  if(!changes.length)return 'A close match. Try them again as they warm.'
  const line=changes.map(({i,d})=>contrasts[i][Number(d>0)]).join(', ')
  const nose=w.pair.notes===notes(w.vat)?'Same aroma. ':''
  return nose+line[0].toUpperCase()+line.slice(1)+'.'
}

export function startPair(b,option,now,pearGift=false){
  if(!Number.isFinite(now))return null
  const menu=pairOptions(b,pearGift)
  const pick=menu.find(o=>o.stage===option?.stage&&o.choice===option.choice)
  const due=nextDawn(now)
  if(!pick||!Number.isFinite(due)||due<=now)return null
  const {stage,previous,name,choice,legacy}=pick
  const pears=pearGift===true||b.vat.pearGift===true
  const origin=startOf(b)
  const vat=origin?copy(origin):copy(b.vat)
  const result=trial(b,pick,pears)
  // Pin the proposed outcome when the player lays the trial down. Reloads
  // or changes to the source brewery can't reroll a prediction overnight.
  const scent=aroma(result)
  const key=700+stage*10+choice
  // The old scent can linger. Sometimes use it as a decoy too, so spotting
  // a familiar scent on the label never gives the answer away.
  const familiar=aroma(b.vat)
  const others=menu.filter(o=>o!==pick).map(o=>aroma(trial(b,o,pears)))
    .filter(s=>s!==scent&&s!==familiar)
  const alternate=familiar!==scent&&(!others.length||draw(vat.seed,key+200)<.1)?familiar:
    others[Math.floor(draw(vat.seed,key)*others.length)]??(scent==='clove'?'fresh mint':'clove')
  const scents=draw(vat.seed,key+100)<.5?[scent,alternate]:[alternate,scent]
  // Only keep what the left glass needs. Do not nest the entire family
  // tree of an experiment when the player pairs a pair.
  const archived=b.pair||b.reveals?.length===3?b.reveals.at(-1)?.after:null
  const red=['Sour cherries','Wild raspberries'].includes(b.vat.orchard)
  const pair={id:b.id,label:b.label,fruit:red?b.vat.orchard:b.vat.fruit,profile:b.vat.profile.slice(),mark:chalk(b),
    notes:archived||notes(b.vat),stage,previous,name,legacy}
  return {id:b.id,batch:b.batch,wood:b.wood,mark:chalk(b),started:now,seed:b.seed,
    ...(origin?{origin}:{}),vat,pair,reveals:[],
    waiting:{due,at:now,choice,scents,trial:result}}
}

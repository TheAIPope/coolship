// A family wager is part of the paired experiment. No second deadline.
// A memory belongs to the person at the table, even after a shelf rotation.
import {draw} from './night-oak.js'

export const relatives=['Henri','Émile','Marie']
const side=s=>s==='old'||s==='new'
const member=p=>Number.isInteger(p)&&p>=0&&p<3
const feature=i=>Number.isInteger(i)&&i>=0&&i<7
const positive=n=>Number.isSafeInteger(n)&&n>0
const rank=[
  [5,4,0,6,2,3,1], // Henri follows the finish
  [3,1,6,5,0,2,4], // Émile follows the wood
  [2,0,4,1,5,6,3]  // Marie starts with fruit
]
const senses=['tastes sharper','smells earthier','smells fruitier','shows more oak','tastes sweeter','finishes drier','has more depth']
const tells=[
  'A sharp sip makes your mouth water.',
  'Think of damp straw in the hayloft.',
  'Smell the rim before you sip. Fruit can smell sweet in a dry beer.',
  'Look for the grip of black tea, even after the fruit fades.',
  'Hold the sip. A sweet smell alone can fool you.',
  'Wait a breath after swallowing. How quickly does the sweetness fade?',
  'Count the flavours that come back after you swallow.'
]
const evidence=[
  'made our mouths water','smelled of the hayloft','left fruit on the rim',
  'gripped like tea','held its sweetness','left the tongue clean','kept changing after the sip'
]
const nameOf=w=>w.favorite==='old'?w.pair.label:w.label
const originalOrNew=s=>s==='old'?'the original':'the new pour'
const absChange=(w,i)=>Math.abs((w.waiting?.trial??w.vat).profile[i]-w.pair.profile[i])
const prior=m=>m&&positive(m.count)&&typeof m.label==='string'&&m.label.length>0&&m.label.length<=60&&
  feature(m.trait)&&side(m.answer)&&typeof m.treatment==='string'&&m.treatment.length<=80&&
  typeof m.previous==='string'&&m.previous.length<=80&&typeof m.taught==='boolean'

export function readFamily(raw){
  const out={}
  for(let p=0;p<3;p++){
    const m=raw?.[p]
    if(!prior(m))continue
    const {count,label,trait,answer,treatment,previous,taught}=m
    out[p]={count,label,trait,answer,treatment,previous,taught,...(m.unpicked===true?{unpicked:true}:{})}
  }
  return out
}

export function validLesson(w){
  const l=w?.lesson
  return !!(w?.pair&&l&&member(l.person)&&feature(l.trait)&&side(l.guest)&&
    (side(l.player)||l.player===null)&&Number.isSafeInteger(l.count)&&l.count>=0&&
    (l.count?prior(l.memory)&&l.memory.count===l.count:l.memory==null)&&absChange(w,l.trait)>0)
}

// Give each palate a discernible contrast. If there are only two such
// features, let the third taster look at one of them from their own angle.
function topics(w){
  const delta=senses.map((_,i)=>absChange(w,i))
  const best=Math.max(...delta)
  if(!best)return []
  const audible=n=>n>=Math.min(best,3)
  const used=new Set()
  return rank.map(list=>{
    const i=list.find(i=>audible(delta[i])&&!used.has(i))??list.find(i=>audible(delta[i]))
    used.add(i)
    return i
  })
}
export function invite(w,b,person,family={}){
  if(!member(person)||!w?.waiting?.trial||!w.pair||w.pair.label!==b?.label||w.lesson?.player)return false
  const trait=topics(w)[person]
  if(!feature(trait))return false
  const memory=readFamily(family)[person]
  const count=memory?.count??0
  const {name,previous,stage}=w.pair
  const delta=w.waiting.trial.profile[trait]-w.pair.profile[trait]
  const answer=delta>0?'new':'old'
  // A hunch is stable for a recipe, even on another day. Big contrasts
  // are easier to spot. Recalling an earlier treatment can change the bet.
  const key=1779+trait*109+person*59+stage*13+w.waiting.choice
  const confidence=.54+Math.min(.19,Math.abs(delta)*.012)
  const match=memory?.trait===trait&&memory.treatment===name&&memory.previous===previous
  const guest=match?memory.answer:draw(w.vat.seed,key)<confidence?answer:(answer==='new'?'old':'new')
  w.lesson={person,trait,count,guest,player:null,source:b.started,...(memory?{memory}:{})}
  return true
}

export function backGlass(w,choice,now){
  if(!validLesson(w)||!side(choice)||!Number.isFinite(now)||!w.waiting||
    now<w.waiting.at||now>=w.waiting.due)return false
  w.lesson.player=choice
  return true
}

export function question(w){
  const {trait,guest,person,memory}=w.lesson
  const same=memory?.trait===trait&&memory.treatment===w.pair.name&&memory.previous===w.pair.previous
  const recollection=memory?(memory.taught&&!same?'You taught me a trick with ':memory.unpicked?'We bottled ':'You picked ')+memory.label+'. ':''
  const voices=['My money’s on ','I’d back ','I’ll take ']
  return {title:'Which glass '+senses[trait]+'?',
    voice:recollection+(same&&memory.taught?'You taught me to back ':voices[person])+originalOrNew(guest)+'.',
    trick:tells[trait],sense:senses[trait]}
}

// Relate the last flight to the ingredients on the bench. No peek at the
// hidden trial. A rule of thumb can be wrong on a particular vintage.
function clueFor({stage,name,previous},trait){
  const includes=text=>name.includes(text)||previous.includes(text)
  if(stage===0){
    if(trait===2)return 'Toast can mask the fruit. Used oak tends to let it through.'
    if(trait===5)return 'Toasted wood can leave a drying grip on your tongue.'
    if(trait===3)return 'Look for spice from the toast. Old oak gives less away.'
  }
  if(stage===1){
    if(trait===0&&includes('cherries'))return 'Cherry skins can give a sharper first sip.'
    if(trait===0&&includes('pears'))return 'A ripe pear can soften a sharp edge.'
    if(trait===5)return 'A plain cask often loses its sweetness first.'
    if(trait===1)return 'Fresh fruit can hide that scent of damp straw.'
    if(trait===2&&includes('cherries'))return 'Cherry can linger on the rim after the sugar is gone.'
  }
  if(stage===2){
    if(trait===2)return 'Young beer can lift a shy fruit note, or dilute a strong one.'
    if(trait===0)return 'Our young beer is mild. A quarter can soften a tart cask.'
    if(trait===5)return 'A little young beer often softens a dry finish.'
    if(trait===3)return 'Young beer has barely tasted the wood.'
    if(trait===1)return 'Our young beer hasn’t spent long enough in oak to smell of hay.'
  }
  return tells[trait]
}

export function recall(w){
  const {memory:m,trait}=w.lesson
  if(!m)return ''
  const earlier=treatment(m.answer==='old'?m.previous:m.treatment)
  return 'Last time, ‘'+earlier+'’ '+evidence[m.trait]+'. '+clueFor(w.pair,trait)
}

// On a table these are names of glasses, not instructions for a recipe.
export function treatment(name){
  const labels={'Leave it plain':'No added fruit','Bottle it alone':'Unblended',
    'Léa’s cherries':'With cherries','Blend in young beer':'With young beer',
    'Rest on the fruit':'First harvest','Finished beer':'As bottled'}
  return Object.hasOwn(labels,name)?labels[name]:name
}
export function verdict(w){
  if(w?.waiting||!validLesson(w)||!w.lesson.player||!w.reveals?.length)return null
  const {person,trait,guest,player}=w.lesson
  const answer=w.vat.profile[trait]>w.pair.profile[trait]?'new':'old'
  const playerWon=player===answer,guestWon=guest===answer
  const title=playerWon?(guestWon?'Two good noses!':relatives[person]+' washes up!'):
    guestWon?'Your turn to wash up':'One glass each!'
  const line=(answer==='old'?'The original':'The new pour')+' '+senses[trait]+'.'
  const voice=playerWon&&!guestWon?'You got me. ':!playerWon&&guestWon?'Here’s how I tell. ':
    playerWon?'We agree on this one. ':'That fooled us both. '
  return {answer,playerWon,guestWon,title,line,voice:voice+tells[trait],tip:tells[trait]}
}

export function rememberLesson(family,w){
  const out=readFamily(family)
  if(!w?.label||!Number.isFinite(w.sealed))return out
  const result=verdict(w)
  if(!result||!w.lesson.player)return out
  const {person,trait,count}=w.lesson
  if((out[person]?.count??0)!==count)return out
  out[person]={count:count+1,label:nameOf(w),trait,answer:result.answer,
    previous:w.pair.previous,treatment:w.pair.name,taught:result.playerWon&&!result.guestWon,
    ...(!side(w.favorite)?{unpicked:true}:{})}
  return out
}

export function lessonLetter(w){
  const {person,trait,count}=w.lesson
  const r=verdict(w)
  const opening=r.playerWon&&!r.guestWon?'I washed the glasses twice. Next time I’m listening to you.':
    r.playerWon?'Lucie would have laughed to see us back the very same glass.':
    r.guestWon?'I dried the glasses you washed. I kept thinking about that first sip.':
    'You washed one and I washed the other. Shall we try again?'
  const recall=w.favorite?'You chose “'+nameOf(w)+'”. ':''
  const detail=(r.answer==='old'?'The original':'The new pour')+' '+evidence[trait]+'.'
  return {person,memory:opening,last:recall+detail+' '+(count?'Let’s try a blind guess next time.':'Ask for my trick when we taste together again.')}
}

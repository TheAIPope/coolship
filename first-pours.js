import {recipes} from './winters.js'
import {measures,onMark} from './tribute-rules.js'

export const markerPosition=n=>50+Math.max(-47,Math.min(47,n*3))
const visibleGap=n=>Math.abs(markerPosition(n)-50)
const tastes=['pear','hay','oak','finish']

function rememberGlass(game){
  const first=game.firstGlass
  if(![1,3].includes(first?.partner))return null
  const axis=first.partner===1?0:1
  const note=axis?'wild hay':'pear'
  const memory=first.keep?
    'Two winters ago you found '+note+' with 0'+first.partner+'. Now 04 has pear and wild hay all on its own.':
    'We sold that sharp beer in 04. Remember the '+note+' you found with 0'+first.partner+'? Let’s find it again in our own brew.'
  return {axis,memory,kept:first.keep,seed:game.seed}
}

// The player sees two real alternatives. Keep a way to restore Lucie's
// taste open whenever one exists, then look for a meaningful contrast.
function fork({ids,trial},taps,lesson,first){
  const visible=[...new Set([lesson.axis,first.axis,0,1,2,3])].slice(0,taps.length)
  const before=trial(taps).offset
  const last=taps.length===measures-1
  const possible=new Set()
  for(const rest of recipes(ids,measures-taps.length)){
    if(trial([...taps,...rest]).restored)for(const id of rest)possible.add(id)
  }
  const options=ids.map(id=>{
    const t=trial([...taps,id])
    return {id,offset:t.offset,score:t.match+(id===4&&first.kept&&!taps.includes(4)?4:0)}
  }).sort((a,b)=>Number(possible.has(b.id))-Number(possible.has(a.id))||b.score-a.score)
  const lead=options[0]
  let other,axis,best=-Infinity
  for(const option of options.slice(1)){
    for(const i of visible){
      const difference=Math.abs(lead.offset[i]-option.offset[i])
      // Keep room to experiment on pours 3 and 4. On the final pour,
      // contrast a close match with a different house style. Never
      // change the mark or the underlying taste to force a result.
      const across=(lead.offset[i]-before[i])*(option.offset[i]-before[i])
      const support=last?!possible.has(option.id):possible.has(option.id)
      // A single flavour is only one part of the final match. Highlight
      // a line where hitting gold also helps the glass as a whole.
      const guide=last&&visibleGap(lead.offset[i])<visibleGap(option.offset[i])
      const clear=guide&&onMark(lead.offset[i])&&!onMark(option.offset[i])
      const score=(difference>0?400:0)+(support?180:0)+(guide?90:0)+(clear?30:0)+
        (across<0?30:across===0?15:0)+Math.min(difference,15)+option.score*.1
      if(score>best){best=score;other=option;axis=i}
    }
  }
  const direction=[
    ['Less pear','More pear'],['Less hay','More hay'],
    ['Less oak','More oak'],['Softer','Sharper']
  ][axis]
  const equal=lead.offset[axis]===other.offset[axis]
  function label(o){
    const change=o.offset[axis]-before[axis]
    if(!change)return 'Same '+tastes[axis]
    const alt=(o===lead?other:lead).offset[axis]-before[axis]
    if(!equal&&change*alt>0&&Math.abs(change)<Math.abs(alt))return 'Slightly '+direction[Number(change>0)].toLowerCase()
    return direction[Number(change>0)]
  }
  const choices=[lead,other].sort((a,b)=>a.id-b.id).map(o=>({id:o.id,label:label(o)}))
  // Consecutive seeds must not teach "always tap the right barrel".
  // A multiplicative hash gives the same ordering after undo and reload.
  if(Math.imul(first.seed,0x9e3779b1*taps.length)<0)choices.reverse()
  const taste=tastes[axis]
  const close=onMark(before[axis])
  const nearest=Math.min(Math.abs(lead.offset[axis]),Math.abs(other.offset[axis]))
  const aim=close&&onMark(nearest)?'Keep the '+taste+' in the gold':
    nearest<Math.abs(before[axis])?'Bring the '+taste+' closer to the gold':
    'Keep the '+taste+' as close to gold as you can'
  const impression=[
    ['I can barely taste the pear.','There’s that ripe pear.','The pear is taking over.'],
    ['I miss the smell of the hayloft.','I get fresh hay.','That hay smells earthy now.'],
    ['I can hardly taste the oak.','A little toast, just like hers.','That oak is strong.'],
    ['That leaves a lot of sweetness.','A lovely soft finish.','The finish has quite a bite.']
  ][axis][close?1:before[axis]>0?2:0]
  const clue=equal?'They’re close. Which barrel would you keep in the blend?':
    taps.length===2?lesson.result+' '+aim+' with your next pour.':
    last?'One last pour. '+aim+', or make this glass your own.':
    impression+' How would you balance the '+taste+'?'
  return {options:choices,axis,visible,clue}
}

// The first two pours come from this farm's own cellar. A player with an
// existing trial (including one they emptied) keeps their normal controls.
export function firstPours(game,draft,{ids,trial}){
  if(game.originHero==null||!ids.includes(5)||!game.barrels[4].fills)return null
  if(draft.guided===false||draft.review||draft.best)return null
  const first=rememberGlass(game)
  if(draft.taps&&(!Array.isArray(draft.taps)||!draft.guided||draft.taps.length>=(first?measures:2)||
    draft.taps.some(id=>!ids.includes(id))))return null
  // Prefer partners that leave a route to a match in the remaining three
  // pours. There are vintages where 05 itself won't make the final cut.
  const viable=recipes(ids,measures).filter(pours=>trial(pours).restored)
  const start=first?[5,6,4,1,2,3].find(id=>viable.some(pours=>pours.includes(id)))??5:5
  if(draft.taps?.length&&draft.taps[0]!==start)return null
  const possible=new Set(viable.filter(pours=>pours.includes(start)).flat())
  const before=trial([start]).offset
  const options=ids.filter(id=>id!==start).map(id=>{
    const blend=trial([start,id])
    const gains=before.map((n,i)=>visibleGap(n)-visibleGap(blend.offset[i]))
    const gain=Math.max(...gains),axis=gains.indexOf(gain)
    return {id,axis,gain,match:blend.match,after:blend.offset[axis]}
  })
  options.sort((a,b)=>Number(possible.has(b.id))-Number(possible.has(a.id))||
    Number(b.gain>0)-Number(a.gain>0)||b.match-a.match||b.gain-a.gain)
  const {id,axis,gain,after}=options[0]
  const taste=tastes[axis]
  const contrast=[
    ['Faint pear','Too much pear'],['Too little hay','Too much hay'],
    ['Too little oak','Too much oak'],['Too sweet','Too sharp']
  ][axis][Number(before[axis]>0)]
  const canImprove=gain>0&&!onMark(before[axis])
  const clue=canImprove?contrast+' in 0'+start+'. Add a pour from 0'+id+' to move the white mark toward the gold.':
    'Watch the '+taste+' as you add a pour from 0'+id+'. The gold shows how Lucie’s beer tasted.'
  const result=onMark(after)?'That’s Lucie’s '+taste+'!':gain>0?'The '+taste+' is closer.':'The '+taste+' still needs work.'
  const lesson={id,start,axis,clue,result}
  if(first){
    lesson.memory=first.memory
    if(draft.taps?.length>=2){
      if(draft.taps[1]!==id)return null
      lesson.choice=fork({ids,trial},draft.taps,lesson,first)
    }
  }
  return lesson
}

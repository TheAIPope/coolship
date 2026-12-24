// The first two visits teach one thing at a time. A tasting is a real
// cellar entry. Looking at an earlier entry or shopping around costs nothing.
import {advance,brews,preview,sample,tasting} from './sim.js'
import {age,funds,mariesBrew,nextBrew} from './promise.js'

const phases=['wait','summer','summerNote','midway','winterNote','plan','twinNote','waitAgain','summerFair']
export const inCellar=step=>phases.includes(step)
export const offer04=run=>run.step==='waitAgain'&&!run.keep&&run.marie==null&&!run.skip04
export const planning=run=>run.step==='plan'||offer04(run)
export function subject(run){
  if(offer04(run)||run.step==='waitAgain'&&run.marie!=null)return 4
  if(['plan','twinNote','waitAgain'].includes(run.step)||run.step==='summerFair'&&run.lean===6)return 6
  return 5
}

export function firstNote(profile){
  // Use the cellar's own words for the nose, even when 05 surprises us.
  return tasting({liters:1,profile}).split('.')[0]
}
export function compare(a,b){
  const senses=[
    ['tangier','less tart'],['earthier','less earthy'],['fruitier','less fruity'],
    ['oakier','lighter on the oak'],['sweeter','less sweet'],['drier','less dry']
  ]
  const changes=senses.map((words,i)=>({size:Math.abs(a[i]-b[i]),text:words[Number(b[i]<a[i])]}))
  changes.sort((x,y)=>y.size-x.size)
  return changes[0].size<3?'very similar':changes[0].text
}
export function tastePair(s,lean){
  // Same total sample in each glass. preview never spends stock.
  const five=lean===5?30:lean===6?10:20
  return preview(s,{5:five,6:40-five}).profile
}

// The game names aromas independently of their strength. Two glasses can
// both suggest pear, yet one can carry a lot more fruit than the other.
export function twinResult(run){
  const [a,b]=run.s.barrels.slice(4)
  // Preserve the shuffle when pausing or reopening the tasting.
  const first=(a.lot&1)?6:5
  const delta=b.profile[2]-a.profile[2]
  return {first,cider:first===6?'A':'B',fruit:Math.abs(delta)<5?'close':delta>0?'06':'05'}
}
export function winterGuess(run){
  const prediction=run.winterGuess
  if(run.both){
    const {fruit}=twinResult(run)
    const actual=fruit==='close'?'The fruit is too close to call.':fruit+' tastes fruitier.'
    if(!prediction)return actual
    if(prediction===fruit)return 'Your winter hunch held. '+actual
    return (prediction==='close'?'You expected a tie. ':'Last winter you picked '+prediction+'. ')+actual
  }
  if(!prediction)return ''
  const note=firstNote(run.s.barrels[4].profile)
  // Match the impression actually shown, including an unruly Wild Moon.
  const result=note.startsWith('Thick honey')?'honey':
    /^(Golden pear|Ripe orchard fruit|Dried apricot|Lemon peel)/.test(note)?'fruit':null
  if(!result)return 'You expected '+prediction+'. Something else took over.'
  if(result===prediction)return (run.firstGuess&&run.firstGuess!==prediction?'Good thing you changed your mind. ':'You called it. ')+'The '+result+' comes through first.'
  return 'You expected '+prediction+'. The '+result+' comes through first.'
}

const guesses={guessHoney:'honey',guessFruit:'fruit'}
const twinGuesses={guess5:'05',guess6:'06',guessClose:'close'}
const labels={glassA:'A',glassB:'B',glassClose:'close'}
function keepNote(run){
  if(!run.winterGuess&&!run.blind)return
  const {s}=run
  const pair=run.both?'05 and 06':'05'
  const reveal=run.blind?' Glass '+twinResult(run).cider+' came from 06.':''
  const line='Winter 1901 · '+pair+' · '+winterGuess(run)+reveal
  for(const barrel of s.barrels.slice(4,run.both?6:5))barrel.history.unshift(line)
}

export function recommendation(run){
  const [acid,hay,fruit,oak,sweet,dry]=run.s.barrels[4].profile
  const money=funds(run.s)
  if(offer04(run)){
    const other=run.s.barrels[5].recipe
    const want=other===0&&money>=brews[1].cost?1:0
    return {index:want,reason:want?'I’d try Old Rafters for its dry finish. We can taste it beside the fruitier Meadow Gold.':
      'I’d try Meadow Gold. Its soft fruit could go well with the older beer.'}
  }
  if(money<brews[1].cost)return {index:0,reason:'Meadow Gold fits our budget. Its soft fruit could bring us closer to the pear in Lucie’s beer.'}
  if(sweet>=55)return {index:1,reason:'05 still tastes sweet. I’d try Old Rafters. It’s usually drier, so a splash could make our blend less sweet.'}
  if(acid>63||dry>=72)return {index:0,reason:'05 has a bit of bite. Meadow Gold could soften it with the pear we remember in Lucie’s beer.'}
  if(fruit<54||hay>=40||oak>43)return {index:0,reason:'I’d bring out more of the pear we tasted in Lucie’s bottle. Meadow Gold is our best bet for that.'}
  return {index:1,reason:'05 brings the fruit. Old Rafters could give us the scent of dry hay we remember from Lucie’s glass.'}
}

export function quote(run,index){
  const brew=brews[index],budget=funds(run.s)
  const wages=offer04(run)&&brew.cost>budget&&!run.s.worked?170:0
  return {brew,budget,wages,left:budget+wages-brew.cost}
}

export function visit(run,id){
  const {s,step}=run
  if((step==='wait'&&s.turn===0)||(step==='summerNote'&&s.turn===2&&!run.both)){
    const choices=run.both?twinGuesses:guesses
    if(Object.hasOwn(choices,id)){
      if(run.winterGuess===choices[id])delete run.winterGuess
      else run.winterGuess=choices[id]
      return 'tap'
    }
  }
  if(id==='year'&&((step==='wait'&&s.turn===0)||(step==='waitAgain'&&s.turn===4&&!offer04(run)))){
    if(step==='wait'&&run.winterGuess&&!run.both)run.firstGuess=run.winterGuess
    advance(s)
    advance(s)
    run.step=step==='wait'?'summer':'summerFair'
    return 'advance'
  }
  if(step==='midway'&&run.both&&id==='blind'){
    for(const b of s.barrels.slice(4,6))if(b.sampled!==s.turn)sample(s,b.id)
    run.blind=true
    run.step='winterNote'
    return 'pour'
  }
  if(id==='sip'&&(step==='summer'||step==='midway')){
    // A saved v14 midway has already recorded this winter's sample.
    if(s.barrels[4].sampled!==s.turn)sample(s,5)
    run.step=step==='summer'?'summerNote':'winterNote'
    if(step==='midway'&&!run.both)keepNote(run)
    return 'pour'
  }
  if((id==='winter'&&step==='summerNote')||(id==='fair'&&step==='summerFair')){
    age(run)
    return 'advance'
  }
  if(step==='winterNote'&&run.both&&(id==='compare'||(run.blind&&Object.hasOwn(labels,id)))){
    if(s.barrels[5].sampled!==s.turn)sample(s,6)
    if(run.blind&&id!=='compare')run.twinGlass=labels[id]
    keepNote(run)
    run.step='twinNote'
    return run.blind?'discovery':'pour'
  }
  if(id==='another'&&step==='twinNote'&&run.both){
    nextBrew(run)
    return 'open'
  }
  if(id==='plan'&&step==='winterNote'&&!run.both){
    run.step='plan'
    return 'open'
  }
  if(id==='mix'&&step==='summerFair'&&!run.mixed){
    run.mixed=true
    return 'pour'
  }
  const ratios={more5:5,equal:0,more6:6}
  if(step==='summerFair'&&run.mixed&&Object.hasOwn(ratios,id)&&ratios[id]!== (run.lean??0)){
    run.lean=ratios[id]
    return 'measure'
  }
  if(!planning(run))return
  if(id==='options'){
    run.options=!run.options
    return 'tap'
  }
  if(id==='skip04'&&offer04(run)){
    run.skip04=true
    delete run.options
    delete run.choice
    return 'open'
  }
  if(run.options&&/^pick[012]$/.test(id)){
    const chosen=Number(id.slice(-1))
    if(quote(run,chosen).left<0)return
    run.choice=chosen
    delete run.options
    return 'measure'
  }
  if(id==='confirm'&&!run.options){
    const chosen=run.choice??recommendation(run).index
    if(![0,1,2].includes(chosen)||quote(run,chosen).left<0)return
    if(offer04(run))mariesBrew(run,chosen)
    else nextBrew(run,chosen)
    delete run.choice
    delete run.options
    return 'brew'
  }
}

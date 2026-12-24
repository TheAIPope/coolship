import {brews} from './sim.js'
import {firstNote,compare,planning,quote,recommendation,subject,tastePair,offer04,twinResult,winterGuess} from './vintage.js'
import './vintage.css'

const alternatives=[
  'A gentle beer with a hint of pear. Try it to soften a sharper beer.',
  'A dry beer with a scent of hay. Try it against a sweeter beer.',
  'A different taste every year. We won’t know what it brings until we taste it.'
]
const labels=['Soft pear','Dry hay','A surprise']
const capital=s=>s.charAt(0).toUpperCase()+s.slice(1)
const tastingLine=(name,profile)=>'<div class="v-glass" aria-hidden="true"></div><div><small>'+name+'</small><strong>'+firstNote(profile)+'</strong></div>'
const guesses=[['guessHoney','honey','Honey'],['guessFruit','fruit','Fruit']]
const twins=[['guess5','05','05'],['guess6','06','06'],['guessClose','close','A tie']]

function prediction(run){
  const options=run.both?twins:guesses
  const taps=options.map(([id,key,label])=>'<button data-story="'+id+'" aria-pressed="'+(run.winterGuess===key)+'">'+label+'</button>').join('')
  const prompt=run.both?'Which will taste fruitier next winter?':
    run.step==='summerNote'&&run.firstGuess?'You marked '+run.firstGuess+'. Still your winter pick?':'What will you smell first next winter?'
  return '<div class="v-guess"><p>'+prompt+'</p><div class="v-sips" role="group" aria-label="Optional prediction">'+taps+'</div></div>'
}

function flight(run,button,card){
  const {first,fruit,cider}=twinResult(run)
  const show=run.step==='twinNote'
  const ids=first===5?[5,6]:[6,5]
  const profiles=ids.map(id=>run.s.barrels[id-1].profile)
  const cups=profiles.map((profile,i)=>{
    const tag=i?'B':'A'
    const id='0'+ids[i]
    const hint=fruit==='close'?'Similar fruit':fruit===id?'More fruit':'Less fruit'
    const body='<div aria-hidden="true" class="v-glass'+(i?'-2':'')+'"></div>'+
      '<small>'+tag+(show?' · Barrel '+id:' · '+hint)+'</small>'+
      '<strong>'+firstNote(profile)+'</strong>'
    return show?'<div>'+body+'</div>':'<button data-story="glass'+tag+'">'+body+'</button>'
  }).join('')
  const pair='<div class="v-flight">'+cups+'</div>'
  const guess=run.twinGlass
  const feedback=guess==='close'?'You called it close.':
    guess===cider?'You found the cider cask.':guess?'You picked '+guess+'.':''
  const headline=show?'Glass '+cider+' was 06':'Which glass is 06?'
  const message=show?feedback+'<br>'+winterGuess(run):'The cider cask often tastes fruitier. Sometimes it fools us. Tap your guess.'
  const action=show?button('another',!run.keep?'Look at barrel 04':'Keep both barrels'):button('glassClose','Too close to call','quiet')
  return {...card('One year · Blind tasting',headline,'<p>'+message+'</p>'+pair+action,profiles[0]),profile2:profiles[1]}
}

export function lesson(run,{button,voice,icon,money}){
  const {step,s,both,hero}=run
  const a=s.barrels[4],b=s.barrels[5]
  const partner=hero===2?0:2
  const speak=text=>voice(partner,text)
  const id=subject(run)
  const first=brews[run.recipe].name
  const six=brews[b.recipe]?.name
  const remembered=a.tastings?.find(t=>t.turn===2)
  const summer=s.turn%4===2
  const note=(text,profile)=>'<div class="v-note">'+tastingLine(text,profile)+'</div>'
  const card=(when,title,body,profile)=>({
    id,profile,
    heading:'<div class="story-title"><small>'+icon(summer?'summer':'snow')+when+'</small><h1>'+title+'</h1></div>',
    body:'<div class="story-letter v-card">'+body+'</div>'
  })

  if(step==='wait'){
    const hint=both?'We filled both from one pan. 05 held '+a.previous.toLowerCase()+'. 06 held '+b.previous.toLowerCase()+'.':
      'We saved 06 for later. 05 once held '+a.previous.toLowerCase()+'. Honey often gives way to fruit as the beer ages.'
    return card('First winter · '+first,both?'One brew, two barrels':'Your first barrel',
      speak(hint)+prediction(run)+button('year','Visit in six months '+icon('summer')))
  }

  if(step==='summer')return card('Barrel 05 · Six months old','Your first taste of 05',
    speak('This is the '+first+' you brewed in winter. Draw a little into a glass. We’ll keep the rest here to age.')+
    button('sip','Taste barrel 05 '+icon('flight')))

  if(step==='summerNote')return card('Barrel 05 · Six months old',first,
    note('Your summer note',a.profile)+
    (both?'<p>Keep that taste in mind. We’ll try both barrels next winter.</p>':prediction(run))+
    button('winter','Come back in six months '+icon('snow')),a.profile)

  if(step==='midway'&&both)return card('Barrels 05 & 06 · One year old','Taste them blind?',
    speak('I’ve hidden the numbers. Can you pick out 06, the old cider cask?')+
    button('blind','Try both glasses '+icon('flight'))+button('sip','Taste 05 first instead','quiet'))

  if(step==='midway')return card('Barrel 05 · One year old',remembered?'Another taste of 05':'Back to barrel 05',
    speak(remembered?'Your summer note says “'+firstNote(remembered.profile).toLowerCase()+'.” How does the same beer taste now?':
      'Last winter you put '+first+' in 05 and saved 06 for later. Let’s taste 05 before we decide what to brew.')+
    button('sip','Taste barrel 05 '+icon('flight')))

  if(both&&run.blind&&(step==='winterNote'||step==='twinNote'))return flight(run,button,card)
  if(step==='winterNote'){
    const changed=remembered?(remembered.profile[4]-a.profile[4]>=9?'less sweet':compare(remembered.profile,a.profile)):null
    const comment=both?'06 holds the very same brew. Let’s see what a different barrel did to it.':
      (winterGuess(run)||'We saved 06 for a second beer.')+' We can brew a partner for 05 in the empty barrel.'
    return card('Barrel 05 · One year old',changed?capital(changed)+' now':first,
      note('Your winter note',a.profile)+'<p>'+comment+'</p>'+
      (both?button('compare','Taste barrel 06 '+icon('flight')):button('plan','Plan a brew for 06')),a.profile)
  }
  if(step==='twinNote'){
    const change=compare(a.profile,b.profile)
    const close=change==='very similar'||(twinResult(run).fruit==='close'&&/fruit/.test(change))
    return card('One brew · Two barrels',close?'Close to 05':capital(change)+' than 05',
      note('Barrel 06 this winter',b.profile)+
      '<p>'+winterGuess(run)+' Another year in the wood might change that.</p>'+
      button('another',!run.keep?'Look at barrel 04':'Keep both barrels'),b.profile)
  }
  if(planning(run)){
    const extra=offer04(run),rec=recommendation(run),index=run.choice??rec.index
    const {brew,budget,wages,left}=quote(run,index)
    if(run.options){
      return card('Empty barrel 0'+id,'Compare brews',
        '<p>Pick one to see how it might help. You’ll confirm the cost next.</p>'+
        brews.slice(0,3).map(({name,cost},i)=>{
          const price=quote(run,i)
          const label=price.left<0?'Over budget':price.wages?'With a day of farm work':labels[i]
          return button('pick'+i,'<span>'+name+'<small>'+label+'</small></span><b>'+money(cost)+'</b>','brew-row',price.left<0)
        }).join('')+
        button('options','Back','quiet'))
    }
    const title=extra?(hero===2?'Your turn, Marie':'Marie’s first brew'):'A partner for 05'
    const reason=rec.index===index?rec.reason:alternatives[index]
    const lead=extra?(hero===2?'You saved 04 for your own brew. ':'You saved 04 for me. '):''
    const funds=wages?'One day of farm work earns '+money(wages)+'. You’ll have '+money(left)+' left after brewing.':
      money(budget)+' for brewing · '+money(left)+' left after this'
    const verb=wages?'Work & brew ':extra&&hero!==2?'Let Marie brew ':'Brew '
    return card('Empty barrel 0'+id,title,
      speak(lead+reason)+
      '<p class="v-price">'+funds+'</p>'+
      button('confirm',verb+brew.name+' · '+money(brew.cost),'gold',left<0)+
      '<div class="v-links">'+button('options','Compare brews','quiet')+
      (extra?button('skip04','Leave 04 empty','quiet'):'')+'</div>')
  }
  if(step==='waitAgain'){
    const extra=run.marie!=null
    const message=extra?brews[run.marie].name+' is in 04. We’ll let it rest while we try a little of 05 and 06 this summer.':
      both?'Let’s give both barrels another six months. Then we’ll try mixing the two in one glass.':
      six+' is in 06. It’s a year younger than 05. This summer we can try them together in one glass.'
    return card('One year to the fair',extra?'Barrel 04 is full':both?'Side by side':'Barrel 06 is full',
      speak(message)+button('year','Visit in six months '+icon('summer')))
  }
  if(step==='summerFair'){
    if(!run.mixed)return card('Six months to the fair','Try 05 with 06',
      note('Barrel 05 on its own',a.profile)+
      '<p>Mixing beers in one glass is called blending. Add an equal pour of 06. Practice tastes are free.</p>'+
      button('mix','Add a pour of 06')+button('fair','Skip to the fair','quiet'),a.profile)
    const lean=run.lean||0
    const profile=tastePair(s,lean)
    const shift=compare(lean?tastePair(s):a.profile,profile)
    const before=lean?'the even mix':'05 alone'
    const message=shift==='very similar'?'Very close to '+before+'. Try another balance if you like.':
      'This tastes '+shift+' than '+before+'.'
    const options=[[5,'more5','More 05'],[0,'equal','Half each'],[6,'more6','More 06']]
    const taps=options.map(([n,key,label])=>'<button data-story="'+key+'" aria-pressed="'+(n===lean)+'">'+label+'</button>').join('')
    return card('Six months to the fair',lean?'Mostly 0'+lean:'Half 05, half 06',
      note('Your blend',profile)+'<p aria-live="polite">'+message+'</p>'+
      '<div role="group" class="v-sips" aria-label="Try another mix for free">'+taps+'</div>'+
      button('fair','Go to the winter fair '+icon('snow')),profile)
  }
}

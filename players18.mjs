// Scripted policies, not human playtests. Run node players18.mjs [seed count].
// --baseline reads the preserved v17 checkout. --json emits exact counts.
// --forks enumerates the three fair decisions per farm in the current build.
// We simulate the game rules. Navigation, tap timing and wind catches are
// inputs. No model here can tell us who enjoyed a scene or wanted to return.
import assert from 'node:assert/strict'

const flags=process.argv.slice(2)
const count=Number(flags.find(f=>!f.startsWith('--'))??50)
assert.ok(Number.isSafeInteger(count)&&count>0)
const baseline=flags.includes('--baseline')
const forks=flags.includes('--forks')
assert.ok(!forks||!baseline,'v17 has no guided forks')
const load=name=>import((baseline?'./scratch/v17/':'./')+name+'.js')
const [p,v,sim,t,{firstPours},{recipes},opening,family]=await Promise.all([
  ...['promise','vintage','sim','tribute-rules','first-pours','winters'].map(load),
  baseline?null:load('second-glass'),baseline?null:load('family-fold')
])
// Keep these inputs explicit so the difference between a scripted choice
// and a measured consequence is clear. A 0 in a taste sequence means plain 04.
const styles=[
  {name:'First timer',taste:[1],keep:true,brew:0,twin:false,wind:true,read:true,goal:'restore'},
  {name:'Leftmost',taste:[1],keep:true,brew:0,twin:true,wind:true,guess:'5',blind:'A',goal:'first'},
  {name:'Curious',taste:[3,0,1,3],keep:true,brew:2,twin:true,wind:true,guess:'Close',blind:'Close',goal:'restore'},
  {name:'Frugal',taste:[1,3,1],keep:true,brew:2,twin:false,wind:false,guess:'Fruit',goal:'restore'},
  {name:'Merchant',taste:[3],keep:false,brew:1,twin:false,wind:false,skip:true,guess:'Honey',goal:'first',large:true},
  {name:'Mentor',taste:[1,3],keep:false,brew:2,twin:true,wind:false,refill:1,guess:'6',blind:'B',read:true,goal:'gueuze',large:true}
]
const copy=s=>JSON.parse(JSON.stringify(s))

// Count all eight outcomes before asking the policy to play. Compare two
// approaches on the exact same farm, so the beer itself is held constant.
// Keep those results separate from the player's own recipe.
function paths(s,board,taps){
  const now=board.trial(taps)
  if(taps.length===t.measures){
    const hit=Number(now.restored)
    return {wins:hit,left:hit,read:hit}
  }
  const choice=firstPours(s,{guided:true,taps},board).choice
  const {options}=choice
  assert.equal(options.length,2)
  assert.notEqual(options[0].id,options[1].id)
  const pick=readCue(choice,now)
  const [a,b]=options.map(o=>paths(s,board,[...taps,o.id]))
  return {wins:a.wins+b.wins,left:a.left,read:pick===options[0].id?a.read:b.read}
}

// Use only the displayed direction of the white mark and the button
// text, never the future profile. Ties go to the first visible button.
function readCue({options,axis},now){
  const gap=now.offset[axis]
  const want=t.onMark(gap)?/same|slightly/i:gap<0?/more|sharper/i:/less|softer/i
  return (options.find(o=>want.test(o.label))||options[0]).id
}

// Probe the independent after-fair feature on the signed save. The caller
// has not activated the skill/guest tutorial, which normally takes priority.
function handoff(s){
  const {reader,partners,memory}=family.lesson(s)
  assert.equal(memory.note,s.firstGlass.partner===1?'pear':'wild hay')
  assert.ok(partners.length>=1)
  const before=s.barrels.map(b=>b.liters)
  const trial=family.tryGlass(s,partners[0].id)
  family.handDown(s,partners[0].id,0,reader)
  assert.deepEqual(s.barrels.map(b=>b.liters),before)
  const saved=sim.restore(copy(s))
  sim.advance(saved)
  assert.equal(family.readBack(saved),undefined)
  sim.advance(saved)
  const reply=family.readBack(saved)
  assert.deepEqual(reply.amounts,trial.amounts)
  assert.equal(family.lesson(saved).teacher,reader)
}

function play(seed,hero,style){
  let r=p.lastBottle(seed,hero)
  const resume=()=>{r=copy(r)}
  const act=(...ids)=>{for(const id of ids)assert.ok(v.visit(r,id),r.step+' refused '+id)}
  const {taste,keep,brew,twin,wind,goal,large=false}=style
  r.step='search'
  if(taste.length>1)for(const id of [3,1,3,2])p.tasteCask(r,id)
  p.tasteCask(r,4)
  assert.equal(r.step,'decision')
  const before=JSON.stringify(r.s)
  let note
  if(opening){
    assert.ok(opening.drawTaste(r))
    for(const id of taste){
      assert.ok(id?opening.mixTaste(r,id):opening.plainTaste(r))
      note=opening.trialGlass(r).notes
      resume()
      assert.equal(opening.trialGlass(r).notes,note)
      assert.equal(JSON.stringify(r.s),before,'A free pour changed brewery state')
    }
    assert.ok(opening.rememberTaste(r))
    resume()
  }
  p.resolve(r,keep)
  assert.equal(r.step,'kettle')
  if(opening){
    assert.equal(r.s.firstGlass.partner,taste.at(-1))
    assert.equal(r.s.firstGlass.keep,keep)
    assert.equal(r.s.firstGlass.notes,note)
  }
  r.step='recipe'
  p.choose(r,brew)
  assert.equal(r.step,'attic')
  r.step='wind'
  r.caught=wind
  if(wind)r.s.cash+=120
  p.fill(r,twin)
  assert.equal(r.step,'wait')
  if(!baseline&&style.guess){
    act('guess'+style.guess)
    resume()
    assert.ok(r.winterGuess)
  }
  act('year','sip')
  resume()
  act('winter')
  if(twin){
    if(baseline)act('sip','compare')
    else{
      act('blind')
      const reveal=v.twinResult(r)
      resume()
      assert.deepEqual(v.twinResult(r),reveal)
      act('glass'+style.blind)
      assert.equal(r.twinGlass,style.blind==='Close'?'close':style.blind)
    }
    act('another')
  }else act('sip','plan','confirm')
  assert.equal(v.offer04(r),!keep)
  if(!keep){
    if(style.skip)act('skip04')
    else act('options','pick'+style.refill,'confirm')
  }
  assert.equal(r.s.turn,4)
  const different=twin&&v.firstNote(r.s.barrels[4].profile)!==v.firstNote(r.s.barrels[5].profile)
  resume()
  act('year')
  const practice=JSON.stringify(r.s)
  act('mix')
  if(taste.length>1)for(const id of ['more5','more6','equal']){
    act(id)
    v.tastePair(r.s,r.lean)
  }
  assert.equal(JSON.stringify(r.s),practice)
  act('fair')
  assert.equal(r.step,'ready')
  assert.equal(r.s.turn,8)
  r.step='bench'
  resume()
  const {s}=r, start=JSON.stringify(s)
  const board=t.bench(s)
  const {start:firstId=5,id:second}=firstPours(s,{},board)
  // Evaluate all unordered legal glasses separately from player actions.
  const choices=recipes(board.ids,t.measures).filter(ids=>board.trial(ids).restored)
  assert.ok(choices.length,'No feasible winter fair match')
  const guided=choices.filter(ids=>ids.includes(firstId)&&ids.includes(second))
  const taps=[firstId,second]
  const routes=forks?paths(s,board,taps):{}
  if(forks)assert.ok(routes.wins,'Guidance hid every winning path')
  while(taps.length<t.measures){
    const turn=firstPours(s,{guided:true,taps},board)
    if(!baseline)assert.ok(turn?.choice,'No guided choice at pour '+(taps.length+1))
    const options=turn?.choice?.options.map(o=>o.id)??board.ids
    assert.ok(options.length&&options.every(id=>board.ids.includes(id)))
    const index=style.blind==='Close'?(taps.length+seed)%options.length:0
    taps.push(style.read&&turn?.choice?readCue(turn.choice,board.trial(taps)):options[index])
  }
  const first=board.trial(taps)
  assert.ok(first.ready,'Trial glass cannot be sold')
  let swaps=0
  const achieved=()=>goal==='first'||(goal==='gueuze'&&board.canFindGueuze?
    board.trial(taps).secret:board.trial(taps).restored)
  while(!achieved()){
    const swap=board.swap(taps)
    swaps++
    assert.ok(swap&&taps.includes(swap.out)&&swaps<10,'Hint path stuck')
    taps[taps.indexOf(swap.out)]=swap.into
  }
  assert.equal(JSON.stringify(s),start,'Fair samples changed brewery state')
  const offer=t.releaseOffer(s,taps,large)
  const liters=s.barrels.map(b=>b.liters)
  const cash=s.cash
  assert.ok(cash>=0)
  const outcome=t.sign(s,taps,style.name,large)
  p.finish(r)
  assert.equal(r.step,'ending')
  const farm=sim.restore(copy(s))
  assert.equal(farm.house.active,hero)
  assert.equal(farm.releases.length,1)
  assert.deepEqual(farm.releases[0].tribute,outcome)
  assert.equal(farm.cash,cash+offer.price)
  assert.deepEqual(farm.barrels.map(b=>b.liters),liters.map((l,i)=>l-(offer.mix[i+1]||0)))
  if(opening){
    assert.equal(farm.firstGlass.notes,note)
    handoff(farm)
  }
  return {different,...routes,solutions:choices.length,pairBlocked:!guided.length,threeAgesPossible:board.canFindGueuze,
    firstMatch:first.restored,swaps,finalMatch:outcome.restored,threeAgesMade:outcome.secret,
    cashAtFair:cash,signature:taps.slice().sort().join('')}
}

const summary=[]
for(const style of styles){
  const rows=[]
  for(let seed=1;seed<=count;seed++)for(let hero=0;hero<3;hero++){
    try{rows.push(play(seed,hero,style))}
    catch(e){throw new Error(style.name+', seed '+seed+', hero '+hero,{cause:e})}
  }
  const vals=key=>rows.map(r=>r[key])
  const sum=key=>vals(key).reduce((a,b)=>a+Number(b),0)
  const range=key=>[Math.min(...vals(key)),Math.max(...vals(key))].join('–')
  summary.push({policy:style.name,runs:rows.length,twinNotesDiffer:style.twin?sum('different'):'—',
    cash:range('cashAtFair'),possibleBlends:range('solutions'),pairBlocked:sum('pairBlocked'),
    firstMatch:sum('firstMatch'),hintSwaps:sum('swaps'),finalMatch:sum('finalMatch'),
    gueuzePossible:sum('threeAgesPossible'),gueuzeMade:sum('threeAgesMade'),
    distinctReleases:new Set(vals('signature')).size,
    ...(forks?{allEight:rows.filter(x=>x.wins===8).length,alwaysLeft:sum('left'),readCue:sum('read'),
      routesWon:sum('wins'),tested:8*rows.length}:{})})
}
const report={baseline,seeds:count,heroes:3,sessions:count*3*styles.length,summary}
if(forks){
  const total=key=>summary.reduce((n,row)=>n+row[key],0)
  report.paired={alwaysLeft:total('alwaysLeft'),readCue:total('readCue'),sessions:report.sessions,
    routesWon:total('routesWon'),tested:total('tested')}
}
if(flags.includes('--json'))console.log(JSON.stringify(report,null,2))
else{
  console.log(report.sessions+' scripted '+(baseline?'v17':'current')+' campaigns, seeds 1–'+count+', all 3 characters.')
  console.table(summary,['policy','runs','twinNotesDiffer','cash','possibleBlends','pairBlocked'])
  console.table(summary,['policy','firstMatch','hintSwaps','finalMatch','gueuzePossible','gueuzeMade','distinctReleases'])
  console.log('Cash and possible blends are ranges. Other metrics are counts. Distinct releases count unique five-pour recipes.')
  if(forks){
    console.log('Same farms, first attempt at the fair. Compare choosing left every time with following the visible flavor cue.')
    console.table(summary,['policy','alwaysLeft','readCue','allEight','routesWon','tested'])
    console.log(report.paired)
  }
}

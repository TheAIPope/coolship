// Open cellar weekend. Synthetic guests, v56 ferry recordings and v57
// supper decisions. Recreate every order by serving real courses and
// voting on one changed measure. Nothing here reads the player's saves.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runKey,letterKey,readRun,readLetter,summary} from './crossing.js'
import {newCall,brief} from './cherry-call.js'
import {newTable,stepTable,wish,menu,cellar,tally,readTable,dominant,sealToast,
  vote,original,samples,readToast} from './supper.js'
import {newWeekend,request,stepWeekend,readWeekend,outcome,litCount} from './weekend.js'

const raw=JSON.stringify
const recordings=JSON.parse(readFileSync(new URL('./scratch/v57/return/v56.json',import.meta.url)))
const instant=Date.UTC(2027,2,5,17)
const indexes=[0,1,2]

function meal(record,seed,pure=false){
  const trip=readLetter(record[letterKey])
  const source=trip?.trip?.phase==='arrive'&&summary(trip.trip).full?trip.game:readRun(record[runKey])
  assert(source)
  let g=newTable(source,seed)
  function doStep(id){
    const next=stepTable(g,id)
    assert.notEqual(next,g,'Invalid supper action '+id)
    g=next
  }
  function serve(glasses){
    for(const cup of glasses)for(const i of indexes)for(let n=0;n<cup[i];n++)doStep('pour'+i)
    doStep('serve')
  }
  for(const id of ['pour1','swap','serve','next'])doStep(id)
  const {first,need}=menu(g)
  const [a,b]=wish(g)
  serve(first===need?[a.ideal,b.alt]:[a.alt,b.ideal])
  doStep('next')
  // The player can also keep a glass from a failed dinner, including
  // three measures entirely from the neighbour's dry beer.
  if(pure)serve([indexes.map(i=>i===need?3:0),indexes.map(i=>i===need?0:i===(need+1)%3?2:1)])
  else serve(wish(g).map(w=>w.ideal))
  assert.deepEqual(readTable(raw(g)),g)
  assert.equal(tally(g).perfect,!pure)
  return g
}

function guestHistories(){
  const cases=[]
  for(const [id,record] of Object.entries(recordings))for(let seed=0;seed<6;seed++){
    const game=meal(record,seed)
    const c=cellar(game),lot=brief(game.source.orchard||newCall())
    if(id==='jan')assert.deepEqual([c.number,c.second,lot.stock],[48,48,[0,6]])
    if(id==='visiting')assert.deepEqual([c.number,c.second],[24,48])
    for(const seat of [0,1]){
      const who=wish(game)[seat].who
      const cup=game.cups[seat]
      for(const to of indexes){
        if(to===dominant(cup))continue
        const label=who+'’s cove '+(seed+1)
        const sealed=sealToast(game,seat,to,label,instant+seat*1000)
        assert.equal(vote(sealed,0,sealed.due-1),sealed)
        for(const changed of [false,true]){
          const pick=changed?1-original(sealed):original(sealed)
          const s=vote(sealed,pick,sealed.due+14*86400000)
          assert.deepEqual(readToast(raw(s)),s)
          const poured=samples(s)[pick]
          const distance=cup.reduce((n,v,i)=>n+Math.abs(v-poured[i]),0)
          assert.equal(distance,changed?2:0)
          cases.push({who,label,lot,c,s,poured})
        }
      }
    }
  }
  return cases
}

const histories=guestHistories()
assert.equal(histories.length,Object.keys(recordings).length*6*2*2*2)

const pickPlan=q=>q.style==='Sharp'?'save':'share'
const trials={
  'save, one':()=>['save',1],
  'share, two':()=>['share',2],
  'read winter':q=>[pickPlan(q),1],
  'sharp one, soft two':q=>[pickPlan(q),q.style==='Sharp'?1:2],
  'save, read blend':q=>['save',q.recipe],
  'share, read blend':q=>['share',q.recipe],
  'read both':q=>[pickPlan(q),q.recipe]
}
const reports=Object.fromEntries(Object.keys(trials).map(id=>[id,{visits:0,repeat:0,lights:0}]))
const metrics={restores:0,miscues:0,retries:0,replans:0,missedDraws:0,carryovers:0}

function restore(g){
  const next=readWeekend(raw(g))
  assert.deepEqual(next,g)
  metrics.restores++
  return next
}
function move(g,id,save=false){
  const h=stepWeekend(g,id)
  assert.notEqual(h,g,'Rejected '+id+' in '+g.phase)
  return save?restore(h):h
}
function serve(g,check=false){
  assert.equal(g.phase,'find')
  const q=request(g)
  assert([0,1].includes(q.target)&&q.goal>=35&&q.goal<=82)
  const cues=g.round?q.notes:q.marks,match=g.round?q.aroma:q.clue
  assert.notEqual(cues[0],cues[1])
  assert.equal(cues.indexOf(match),q.target)
  const cask=['a','b'][cues.indexOf(match)]
  if(check){
    const miss=restore(stepWeekend(g,cask==='a'?'b':'a'))
    assert.equal(miss.phase,'find')
    assert.equal(request(miss).target,q.target)
    metrics.miscues++
    g=miss
  }
  g=move(g,cask,check)
  assert.equal(g.phase,'tap')
  if(check){
    g=move(g,'look',true)
    g=move(g,cask,true)
    for(const amount of [q.goal-q.tolerance-1,q.goal+q.tolerance+1]){
      g=restore(stepWeekend(g,'draw'+amount))
      assert.equal(g.phase,'tap')
      metrics.missedDraws++
    }
  }
  const edge=check?(g.round?-q.tolerance:q.tolerance):0
  g=move(g,'draw'+(q.goal+edge),check)
  assert.equal(g.phase,'carry')
  assert.equal(g.draws.at(-1).clean,!check)
  return move(g,'serve',check)
}
function blend(g,count,check=false){
  assert.equal(g.phase,'blend')
  if(check){
    for(const id of ['addGift','addGift'])g=move(g,id,true)
    assert.equal(stepWeekend(g,'addGift'),g)
    g=move(move(g,'undo',true),'clear',true)
  }
  for(let i=0;i<3;i++)g=move(g,i<count?'addGift':'addYoung',check)
  g=move(g,'finish',check)
  assert.equal(g.phase,'result')
  return g
}

function second(g,plan,count,check=false){
  const cellar=move(g,plan,check)
  assert.equal(cellar.round,1)
  const bar=serve(cellar,check)
  return blend(bar,count,check)
}
function recover(g,q){
  // Start from the identical first draw. A new recipe can fix the blend,
  // but it cannot restore stock already served to the second family.
  const contrary=q.need==='save'?'share':'save'
  const miss=second(g,contrary,3-q.recipe)
  assert(!outcome(miss).win)
  const corrected=blend(move(miss,'retry',true),q.recipe)
  assert(outcome(corrected).win&&!outcome(corrected).perfect)
  metrics.retries++
  const replay=move(corrected,'redo',true)
  assert.equal(replay.phase,'plan')
  assert.equal(request(replay).need,q.need)
  const win=second(replay,q.need,q.recipe)
  assert(outcome(restore(win)).perfect)
  metrics.replans++
}
const routes=new Set(),recipes=new Set(),missedPlaces=new Set()
function compare(h,check){
  const before=raw(h.s)
  let g=newWeekend({toast:h.s})
  if(check)g=restore(g)
  for(const seed of [0,1,2,3,4,5]){
    assert.equal(g.phase,'welcome')
    assert.equal(g.seed,seed)
    const start=request(g)
    assert.equal(start.who,h.who)
    assert.equal(start.order,h.label)
    const lead=h.poured[1]>h.poured[0]?h.c.second:h.c.number
    assert.equal(start.home,lead)
    assert(h.lot.stock[start.target]>0)
    assert.equal(start.nose,h.lot.notes[start.target])
    const stop=serve(move(g,'seek',check),check)
    assert.equal(stop.phase,'plan')
    const q=request(stop)
    assert(['save','share'].includes(q.need)&&[1,2].includes(q.recipe))
    routes.add(q.need+' '+q.recipe)
    recipes.add(h.poured.join('/'))
    let next
    for(const [name,choose] of Object.entries(trials)){
      const [plan,count]=choose(q)
      const end=second(stop,plan,count,check&&name==='read both')
      const {win,perfect}=outcome(end)
      assert.equal(win,count===q.recipe)
      assert.equal(perfect,win&&plan===q.need)
      assert.equal(end.lights,perfect?g.lights|(1<<seed):g.lights)
      if(!win&&name==='sharp one, soft two')missedPlaces.add(start.weather)
      const row=reports[name]
      row.visits++
      row.repeat+=Number(win)
      row.lights+=Number(perfect)
      if(name==='read both')next=end
    }
    if(check)recover(stop,q)
    g=move(next,'again',check)
    assert.equal(litCount(g),seed+1)
  }
  assert.equal(raw(h.s),before)
}

function service(source){
  let g=restore(newWeekend(source))
  const first=request(g)
  const q=serve(move(g,'seek'))
  g=restore(second(q,pickPlan(first),first.recipe))
  assert(outcome(g).perfect)
  metrics.carryovers++
  return first
}
service(null)
for(const d of Object.values(recordings)){
  const r=readRun(d[runKey])
  const first=service({run:r})
  const table=meal(d,0)
  const other=service({table})
  assert.equal(other.home,first.home)
  const seen=new Set()
  for(let i=0;i<6;i++){
    const game=meal(d,i,true),pure=dominant(game.cups[0])
    if(seen.has(pure))continue
    seen.add(pure)
    const wait=sealToast(game,0,(pure+1)%3,'Second chance',instant)
    assert.equal(readWeekend(raw(newWeekend({toast:wait}))),null)
    const guest=service({toast:vote(wait,original(wait),wait.due)})
    const c=cellar(game)
    if(pure===2){
      assert(guest.dry)
      assert.equal(guest.oak,'Nell’s Dry')
      assert(!brief(game.source.orchard||newCall()).numbers.includes(guest.home))
    }else assert.equal(guest.home,pure?c.second:c.number)
  }
  assert.equal(seen.size,3)
}

// How often did the single change at supper actually alter play? Compare
// both votes on each exact pair across all six stops, excluding name changes.
const pairs={votes:0,cask:0,newTarget:0,dose:0,any:0,winterDoses:[0,0,0,0,0,0]}
function compareVotes(a,b){
  assert.equal(a.who,b.who)
  assert.equal(a.label,b.label)
  assert.equal(a.s.choice,1-b.s.choice)
  let newCask=false,newTarget=false,newDose=false
  pairs.votes++
  for(const seed of pairs.winterDoses.keys()){
    const [left,right]=[a,b].map(h=>request({...newWeekend({toast:h.s},seed),round:1}))
    assert.equal(left.weather,right.weather)
    assert.equal(left.need,right.need)
    if(left.home!==right.home)newCask=true
    if(left.target!==right.target)newTarget=true
    if(left.recipe!==right.recipe){
      newDose=true
      pairs.winterDoses[seed]++
    }
    if(process.env.DETAIL&&seed===0&&left.home!==right.home)
      console.log(a.who,a.poured,left.home,left.recipe,'to',b.poured,right.home,right.recipe)
  }
  pairs.cask+=Number(newCask)
  pairs.newTarget+=Number(newTarget)
  pairs.dose+=Number(newDose)
  pairs.any+=Number(newCask||newTarget||newDose)
}

// Pair every policy with the same menu, order and weather. Exercise every
// action through save/load for a full tour in each recorded brewery.
for(const [i,h] of histories.entries()){
  compare(h,i%48===0)
  if(i%2)compareVotes(histories[i-1],h)
}
assert(pairs.cask>0)
assert.equal(pairs.dose,pairs.votes,'Every blind pick should matter on at least one winter menu')
assert.equal(routes.size,4)
assert.equal(recipes.size,7)
assert.equal(reports['read both'].lights,histories.length*6)
assert(reports['save, read blend'].lights<reports['read both'].lights)
assert(reports['share, read blend'].lights<reports['read both'].lights)
console.table(reports)
console.log({histories:histories.length,pairs,routes:[...routes],recipes:[...recipes],missedPlaces:[...missedPlaces],...metrics})

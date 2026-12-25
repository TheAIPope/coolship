// Paired strategies for the table. Inputs are synthetic touch recordings
// of v55. Recreate alternate harvests by changing only the fruit on the
// same brewery lot, then cross the bay with the ordinary ferry rules.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readCherry,stepCherry,newCall,cherryKey,brief} from './cherry-call.js'
import {load,newRun,readRun,step,suggest,summary,target,seal,invitation,readLetter} from './crossing.js'
import {newTable,stepTable,wish,stock,demand,readTable,tally,cellar,
        dominant,sealToast,readToast,samples,vote,lesson} from './supper.js'

const raw=JSON.stringify, profiles={walkIn:null}
const recordings=JSON.parse(readFileSync(new URL('./scratch/v56/return/v55.json',import.meta.url)))
for(const [id,data] of Object.entries(recordings)){
  const h=readCherry(data[cherryKey])
  assert(h)
  if(h.phase==='result')profiles[id]=h
}
const rebrew=(id,ruby)=>{
  const h=profiles[id]
  const draws=h.history.filter(k=>!['ruby','black','restFruit','tastePlain','tasteCherry','serveFruit'].includes(k))
  const recipe=draws.concat(Array(ruby).fill('ruby'),Array(6-ruby).fill('black'),
    ['restFruit','tastePlain','tasteCherry','serveFruit'])
  const g=recipe.reduce(stepCherry,newCall(h.order,h.seed,h.lesson))
  assert.deepEqual(readCherry(raw(g)),g)
  assert.deepEqual(g.mix,[ruby,6-ruby])
  assert.deepEqual(brief(g),brief(h))
  assert.deepEqual(g.draw,h.draw)
  assert.equal(g.phase,'result')
  return g
}
for(const id of ['split','standing','spare']){
  for(const n of [0,6])profiles[id+'Ruby'+n]=rebrew(id,n)
}
assert.equal(load(newRun(profiles.lost)).number,48)
assert.equal(load(newRun(profiles.spare)).number,24)
assert.equal(load(newRun(profiles.spare)).second,48)
assert.equal(load(newRun(profiles.lost)).short,2)
assert.deepEqual(profiles.split.mix,profiles.trade.mix)
assert.notEqual(load(newRun(profiles.split)).market,load(newRun(profiles.trade)).market)

function ferry(g){
  for(let i=0;i<4;i++)g=step(g,suggest(g,'case'))
  g=step(g,'sail')
  for(let i=0;i<3;i++)g=step(g,'brake:'+target(g))
  assert(summary(g).full&&summary(g).clean)
  assert.equal(g.phase,'arrive')
  if(!g.invite)assert.deepEqual(readRun(raw(g)),g)
  return g
}
function meal(regular,gift){
  const letter=seal(regular,gift,Date.UTC(2027,6,1,16))
  const reply=invitation(letter,letter.due)
  const arrived={...reply,trip:ferry(reply.trip)}
  assert.deepEqual(readLetter(raw(arrived)),arrived)
  return arrived
}

const deals=[]
for(const [id,h] of Object.entries(profiles))for(let seed=0;seed<6;seed++){
  const r=ferry(newRun(h,seed))
  const supper=meal(r,seed%2?'ale':'case')
  assert.deepEqual(load(supper.trip),load(r))
  deals.push({id,seed,source:r})
  deals.push({id:id+'-next',seed:(seed+1)%6,source:r})
}
deals.push({id:'direct',seed:0,source:null})
for(const id of ['walkIn','lost','poor','spare']){
  const regular=ferry(newRun(profiles[id]))
  for(const gift of ['case','ale']){
    const {game,trip}=meal(regular,gift)
    deals.push({id:id+'-'+gift,seed:trip.seed,source:game})
  }
}
assert.equal(new Set(deals.map(({source,seed})=>raw([source,seed]))).size,deals.length)
const before=raw(deals)
const sum=a=>a.reduce((n,x)=>n+x,0)
const same=(a,b)=>!!b&&a.every((x,i)=>x===b[i])
let checked=0, solves=0, outcomes=0, states=0
function reloaded(g){
  const copy=readTable(raw(g))
  assert.deepEqual(copy,g)
  checked++
  return copy
}
function act(g,id){
  const h=stepTable(g,id)
  assert.notEqual(h,g,'Illegal '+id+' in course '+g.round+' '+g.phase)
  return h
}
function score(cup,w){
  return same(cup,w.ideal)?2:same(cup,w.alt)?1:0
}
const full=g=>g.cups.every(c=>sum(c)===3)
const key=g=>g.cups.map(c=>c.join('')).join('/')+' '+g.active
const defaults=['pour0','pour1','pour2','swap','cup0','cup1']
// Breadth-first, independent of the hint system. Retain one shortest
// touch sequence per distinct pair of glasses, including full swaps.
function routes(g){
  assert.equal(g.phase,'pour')
  const q=[{g,path:[]}],seen=new Set([key(g)]),cups=new Set(),list=[]
  const wishes=wish(g),initial=stock(g).map((v,i)=>v+g.cups[0][i]+g.cups[1][i])
  for(const {g:h,path} of q){
    assert.equal(h.phase,'pour')
    const left=stock(h)
    for(let i=0;i<3;i++){
      assert.equal(left[i]+h.cups[0][i]+h.cups[1][i],initial[i])
      assert(left[i]>=0)
    }
    states++
    if(full(h)&&!cups.has(raw(h.cups))){
      cups.add(raw(h.cups))
      const dest=act(h,'serve')
      const {scores,gift}=dest.results.at(-1)
      const expected=h.cups.map((c,i)=>score(c,wishes[i]))
      assert.deepEqual(scores,expected)
      assert.equal(dest.round,g.round)
      list.push({cups:h.cups,path:[...path,'serve'],scores,gift})
      outcomes++
    }
    for(const move of defaults){
      const n=stepTable(h,move)
      if(n===h||seen.has(key(n)))continue
      seen.add(key(n))
      q.push({g:n,path:[...path,move]})
    }
    assert(seen.size<1000)
  }
  assert(list.length>0,'No legal serve')
  solves++
  return list
}

const both=r=>r.scores.every(Boolean)
const loves=r=>r.scores.filter(x=>x===2).length
const misses=r=>r.scores.filter(x=>x===0).length
const fair=r=>loves(r)-misses(r)*10
const best=(list,h)=>list.reduce((a,b)=>h(a)>=h(b)?a:b)
function choose(g,list,policy){
  // Current onboarding blocks serving crossed glasses. Keep that rule in
  // every playable comparison, and count the unguided opener separately.
  if(g.round===0)return best(list,fair)
  const left=r=>r.scores[0],right=r=>r.scores[1]
  switch(policy){
    case 'left first': return best(list,r=>left(r)*3+right(r))
    case 'right first': return best(list,r=>right(r)*3+left(r))
    // Insist the regular gets as much of a particular beer as possible
    // even when it crowds out the neighbour's glass.
    case 'all house': return best(list,r=>r.cups[0][0]*30+fair(r))
    case 'cherry fan': return best(list,r=>r.cups[0][1]*30+fair(r))
    case 'first fit': return list[0]
    case 'repeat cherry': return best(list,r=>fair(r)-30*sum(
      r.cups.map(([h,c,d])=>Math.abs(h-2)+Math.abs(c-1)+d)))
    case 'fair': return best(list,fair)
    case 'preview': return best(list,r=>fair(r)*2+Number(g.round===1&&r.gift===demand(g)))
    case 'opposite': return best(list,r=>fair(r)*2+Number(g.round===1&&r.gift!==demand(g)))
  }
  throw new Error(policy)
}
const policies=['first fit','all house','cherry fan','repeat cherry','left first','right first','fair','preview','opposite']
const report=Object.fromEntries(policies.map(id=>[id,{suppers:0,happy:0,perfect:0,misserved:0,loves:0,leftGift:0,rightGift:0,actions:0}]))
const show=new Set(),cache=new Map()
let retries=0,rewinds=0,blindVotes=0,perfectRescues=0,crossed=0
function tree(g){
  // Each unique layout is solved once and then replayed in each actual
  // house, checking every score. Comparing wishes ignores the guest names.
  const signature=raw([g.round,g.cups,g.active,stock(g),wish(g).map(w=>[w.ideal,w.alt])])
  if(!cache.has(signature))cache.set(signature,routes(g))
  return cache.get(signature)
}
function blind(g){
  const now=Date.UTC(2027,9,22,14)
  for(const seat of [0,1])for(const change of [0,1,2]){
    const from=dominant(g.cups[seat])
    const toast=sealToast(g,seat,change,'At the ferry',now+seat*3000)
    if(change===from){assert.equal(toast,null);continue}
    assert.deepEqual(readToast(raw(toast)),toast)
    assert.equal(lesson(toast),-1)
    const pair=samples(toast),original=pair.findIndex(c=>same(c,g.cups[seat]))
    assert.notEqual(original,-1)
    const adjacent=g.cups[seat].slice()
    adjacent[from]--
    adjacent[change]++
    assert.deepEqual(pair[1-original],adjacent)
    for(const choice of [0,1]){
      assert.equal(vote(toast,choice,toast.due-1),toast)
      const late=vote(toast,choice,toast.due+12*86400000)
      assert.deepEqual(vote(toast,choice,toast.due),late)
      assert.deepEqual(readToast(raw(late)),late)
      assert.equal(vote(late,1-choice,late.due),late)
      const extra=lesson(late)
      assert.equal(extra,choice===original?from:change)
      // A friend saved a jug. Can the less useful gift in course two
      // still earn both exact matches with what the guest brought?
      let h=newTable(g.source,g.seed,extra)
      for(let i=0;i<3;i++){
        const pick=choose(h,tree(h),'opposite')
        if(i===2)assert.equal(stock(h)[extra],3+Number(h.results[1].gift===extra))
        h=pick.path.reduce(act,h)
        if(i<2)h=act(h,'next')
      }
      const t=tally(reloaded(h))
      assert(t.win)
      assert.equal(t.perfect,extra===demand(h))
      perfectRescues+=Number(t.perfect)
      blindVotes++
    }
  }
}

for(const {id,source,seed} of deals){
  const start=newTable(source,seed)
  const c=cellar(start)
  // Counterfactual only. Serving the glasses before the prompted swap
  // would have left both people with the wrong taste.
  const early=reloaded(['pour1','serve'].reduce(act,start))
  if(early.results[0].scores.every(n=>n===0))crossed++
  assert.equal(wish(start)[0].who,c.who)
  if(id.startsWith('lost')){
    assert.equal(c.number,48)
    assert.equal(c.name,'Lantern')
    assert.equal(c.aromas[0],'lemon')
  }
  if(id.startsWith('spare')){
    assert.equal(c.number,24)
    assert.equal(c.second,48)
    assert.equal(c.aromas[0],'lemon peel')
  }
  for(const policy of policies){
    const stats=report[policy]
    let g=reloaded(start),bad=0,loved=0,actions=0
    const log=[]
    for(let course=0;course<3;course++){
      assert.equal(g.round,course)
      const list=tree(g)
      const pick=choose(g,list,policy)
      let h=g
      for(const move of pick.path){
        h=reloaded(act(h,move))
        actions++
      }
      assert.deepEqual(h.cups,pick.cups)
      assert.deepEqual(h.results.at(-1).scores,pick.scores)
      assert.equal(h.results.at(-1).gift,pick.gift)
      if(!both(pick)&&policy==='first fit'){
        const reset=reloaded(act(h,'retry'))
        assert.deepEqual(reset.cups,g.cups)
        assert.deepEqual(stock(reset),stock(g))
        assert.deepEqual(wish(reset),wish(g))
        assert.deepEqual(reset.results,g.results)
        const choice=choose(reset,list,'preview')
        const fixed=reloaded(choice.path.reduce(act,reset))
        if(both(choice))assert(fixed.results.at(-1).scores.every(Boolean))
        retries++
      }
      if(course===1){
        stats.leftGift+=Number(pick.scores[0]===2)
        stats.rightGift+=Number(pick.scores[1]===2)
      }
      bad+=misses(pick)
      loved+=loves(pick)
      if(process.env.DETAIL&&id==='walkIn'&&seed===0&&!show.has(policy)){
        log.push([course,stock(g),wish(g),pick.cups,pick.scores,pick.gift,demand(g),pick.path])
      }
      if(course<2){
        g=reloaded(act(h,'next'))
        actions++
      }else{
        g=h
        assert.equal(g.phase,'finish')
      }
    }
    if(log.length){
      show.add(policy)
      console.log(policy,raw(log))
    }
    stats.suppers++
    stats.happy+=Number(!bad)
    stats.perfect+=Number(!bad&&loved===5)
    stats.misserved+=bad
    stats.actions+=actions
    stats.loves+=loved
    const result=tally(g)
    assert.equal(result.win,!bad)
    assert.equal(result.perfect,!bad&&loved===5)
    assert.equal(result.pleased,6-bad)
    assert.equal(result.love,loved)
    if(policy==='preview'){
      assert(result.perfect)
      blind(g)
    }
    if(policy==='opposite'){
      assert(result.win&&!result.perfect)
      let replay=reloaded(act(g,'rewind'))
      assert.deepEqual(replay.results,g.results.slice(0,1))
      for(let i=1;i<=2;i++){
        replay=choose(replay,tree(replay),'preview').path.reduce(act,replay)
        if(i===1)replay=act(replay,'next')
      }
      assert(tally(reloaded(replay)).perfect)
      rewinds++
    }
  }
}
assert.equal(raw(deals),before)
console.table(report)
console.log({deals:deals.length,profiles:Object.keys(profiles).length,suppers:deals.length*policies.length,solves,states,outcomes,retries,rewinds,checked,blindVotes,perfectRescues,crossed})
assert.equal(crossed,deals.length)
assert.equal(report.preview.perfect,deals.length)
assert.equal(report.opposite.perfect,0)
assert(report.preview.leftGift>0&&report.preview.rightGift>0)
assert(report.fair.perfect>0&&report.fair.perfect<report.preview.perfect)
assert.equal(blindVotes,deals.length*8)
assert(perfectRescues>0&&perfectRescues<blindVotes)

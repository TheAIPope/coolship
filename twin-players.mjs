// node twin-players.mjs
// Scripted strategies and rule coverage. A legal solution isn't evidence
// that a player will find it, or want to come back for another vintage.
import assert from 'node:assert/strict'
import {booking} from './rosa-players.mjs'
import {labels} from './quiet-years.js'
import {lotFromLost} from './rosa.js'
import {newRescue,playRescue,spareEarned,sendSample,readSample} from './rescue.js'
import {newTwin,options,playTwin,readTwin,vintages,cups,outcome,profile,target,
  sealTwin,readTwinDawn,pickTwin,twinGlasses} from './twin.js'

const json=JSON.stringify,indices=[0,1],plans=['sell0','sell1','credit','jan0','jan1']
const counts={starts:0,orders:0,distinct:0,reloads:0}
process.env.TZ='America/New_York'
const dawns=[false,true].map(spare=>({spare,bright:0,finish:0,tie:0,changedWin:0,changedFavourite:0}))

// Cover the direct start, all six labels (including The Bridge in place
// of Old Chapel), and four different guest lists from The Lost Blend.
function* cellars(){
  const lots=[lotFromLost(null)]
  for(const [i,name] of labels.entries()){
    if(!name)continue
    for(let seats=0;seats<4;seats++){
      const story=booking(22200+i*4+seats,name,seats)
      const lot=lotFromLost(story)
      assert.equal(lot.name,name)
      lots.push(lot)
    }
  }
  for(const [key,n] of Object.entries({note:8,number:4,guests:4,parts:3,name:6})){
    assert.equal(new Set(lots.map(x=>x[key])).size,n,'Coverage of '+key)
  }
  const now=Date.parse('2027-03-13T22:00:00-05:00')
  for(const [i,lot] of lots.entries()){
    for(const detour of [false,true]){
      const walk=detour?['go8','go4','go0','go1','go2']:['go10','go6','go2']
      const rescue=['find','roll',...walk,'rack','share'].reduce(playRescue,newRescue(lot))
      assert.ok(rescue.won)
      assert.equal(spareEarned(rescue),detour)
      const dawn=sendSample(rescue,now)
      assert.equal(dawn.due,Date.parse('2027-03-14T05:00:00-04:00'))
      const before=json(dawn)
      for(const seed of vintages.keys()){
        const twin=newTwin(rescue.lot,spareEarned(rescue),seed)
        if(!i&&!seed&&!detour)assert.deepEqual(twin,newTwin())
        yield {direct:i===0,twin}
      }
      assert.equal(json(dawn),before)
      assert.deepEqual(readSample(before),dawn)
    }
  }
}

function reload(g){
  const h=readTwin(json(g))
  assert.deepEqual(h,g)
  counts.reloads++
  return h
}
function move(g,a){
  const before=json(g)
  assert.ok(options(g).includes(a),'Expected '+a+' in '+options(g)+' at '+before)
  const h=playTwin(g,a)
  assert.equal(json(g),before)
  assert.notEqual(h,g,'Legal action did nothing '+a)
  return h
}
function validations(){
  const g=newTwin(),m=move(g,'fill')
  for(const wrong of [null,{},[],{...m,spare:1},{...m,seed:vintages.length},{...m,lot:{...m.lot,number:0}},
    {...m,history:['age']},{...m,history:['fill','stamp','stamp','stamp']},
    {...m,history:['fill',[[.1,.2],[.8,1.1]]]}, {...m,history:['fill',Array(49).fill([.3,.4])]}])
    assert.equal(readTwin(json(wrong)),null,'Accepted invalid save '+json(wrong))
  assert.equal(readTwin('{"v":'),null)
  const strokes=[[[0,.1],[.75,1],[.5,.9]],[[.2,1],[1,0]]]
  let h=m
  for(const mark of strokes)h=reload(playTwin(h,mark))
  assert.deepEqual(h.marks,strokes)
  const first=move(h,'age')
  const end=['taste1','taste0','jan1','taste1','taste0','age','taste0','taste1','bench','a','a','b','b','serve'].reduce(move,first)
  assert.deepEqual(reload(playTwin(end,'again')),first)
  assert.deepEqual(reload(playTwin(end,'new')),newTwin(g.lot,false,1))
  let back=end
  for(let count=0;count<end.history.length;count++)back=reload(playTwin(back,'undo'))
  assert.deepEqual(back,g)
  assert.equal(sealTwin(first,Date.now()),null)
  for(const [sealed,due] of [
    ['2027-03-13T05:00:00-05:00','2027-03-14T05:00:00-04:00'],
    ['2027-11-06T05:00:00-04:00','2027-11-07T05:00:00-05:00'],
    ['2027-07-02T04:59:59-04:00','2027-07-02T05:00:00-04:00']
  ]){
    const s=sealTwin(end,Date.parse(sealed))
    assert.equal(s.due,Date.parse(due))
    for(const wrong of [{...s,due:s.sealed},{...s,due:s.sealed+28*3600000},{...s,choice:2},{...s,run:first}])
      assert.equal(readTwinDawn(json(wrong)),null)
    assert.deepEqual(readTwinDawn(json(s)),s)
  }
}
function taste(g){
  const taps=indices.filter(i=>i!==g.sold).map(i=>'taste'+i)
  const first=taps.reduce(move,g)
  const second=taps.reverse().reduce(move,g)
  assert.deepEqual(first.marks,second.marks)
  assert.deepEqual(options(first),options(second))
  return reload(first)
}
function open(g){
  counts.starts++
  const marked=['fill','stamp','stamp'].reduce(move,g)
  const first=taste(move(reload(marked),'age'))
  for(const plan of plans)assert.ok(options(first).includes(plan))
  assert.deepEqual(cups(first).map(c=>c.number),[g.lot.number,g.lot.partner])
  assert.notEqual(profile(first,0).note,profile(first,1).note)
  return first
}
function* winters(first,plan){
  const second=taste(move(first,plan))
  assert.equal(second.age,2)
  yield move(second,'bench')
  const third=taste(move(second,'age'))
  assert.equal(third.age,3)
  yield move(third,'bench')
}
function* measures(bench,order=''){
  if(order.length===4){
    yield {order,g:bench}
    return
  }
  for(const a of ['a','b']){
    if(options(bench).includes(a))yield* measures(move(bench,a),order+a)
  }
}
function inspect(bench,stock){
  const {lot,plan,sold,guest,spare,age}=bench
  const own=[lot.number,lot.partner]
  for(const [i,c] of stock.entries()){
    const bought=plan==='sell'+i,lent=plan==='jan'+i
    assert.equal(i===sold,bought)
    assert.equal(i===guest,lent)
    assert.equal(c.number,bought?47:own[i])
    assert.equal(c.max,bought?2:lent?(spare?3:2):4)
    assert.equal(c.age,bought?1:age)
    assert.ok(c.note&&c.bright>=10&&c.bright<=90&&c.finish>=1&&c.finish<=3)
    if(lent)assert.ok(c.bright<=profile({...bench,guest:-1},i).bright)
  }
}
// The buyer can return a sample of a sold cask. Only the trial glass
// should change, with exactly a quarter of the blend replaced.
function compareAtDawn(h,direct){
  const now=Date.parse('2027-03-13T22:00:00-05:00')
  const s=sealTwin(h,now)
  const before=json(s)
  const {take,give,original,trial,answer,glasses}=twinGlasses(s)
  assert.deepEqual(original,outcome(h))
  assert.deepEqual(glasses[answer],trial)
  assert.deepEqual(glasses[1-answer],original)
  if(h.sold>=0)assert.deepEqual(give,profile(h,h.sold))
  assert.notEqual(take.number,give.number)
  const stock=cups(h)
  assert.ok(h.pours.some(i=>stock[i].number===take.number))
  for(const k of ['bright','finish'])assert.equal(trial[k]-original[k],(give[k]-take[k])/4)
  assert.equal(s.due,Date.parse('2027-03-14T05:00:00-04:00'))
  assert.equal(pickTwin(s,answer,s.due-1),s)
  for(const i of indices){
    const chosen=pickTwin(s,i,s.due)
    assert.equal(chosen.choice,i)
    const late=pickTwin(s,i,s.due+7*86400000)
    assert.deepEqual(chosen,late)
    assert.equal(pickTwin(late,1-i,s.due+8*86400000),late)
    assert.deepEqual(readTwinDawn(json(late)),late)
  }
  assert.equal(before,json(s))
  if(!direct)return
  const checks=dawns[Number(h.spare)]
  checks[original.bright!==trial.bright?'bright':original.finish!==trial.finish?'finish':'tie']++
  checks.changedWin+=Number(original.won!==trial.won)
  checks.changedFavourite+=Number(original.favourite!==trial.favourite)
}

// Exercise every order of four pours, then collapse permutations.
// A lucky sequence of taps shouldn't make AABB taste unlike BBAA.
function release(bench,plan,direct){
  const stock=cups(bench),recipes=new Map()
  assert.equal(stock.length,2)
  inspect(bench,stock)
  const expected=5-(4-stock[0].max)-(4-stock[1].max)
  for(const {order,g} of measures(bench)){
    counts.orders++
    const a=order.split('a').length-1
    const h=move(g,'serve')
    const score=outcome(h)
    assert.deepEqual(score,outcome(g))
    assert.equal(h.won,score.won)
    const previous=recipes.get(a)
    if(previous)assert.deepEqual(previous.score,score)
    else{
      counts.distinct++
      assert.ok(a<=stock[0].max&&4-a<=stock[1].max)
      const mean=k=>(stock[0][k]*a+stock[1][k]*(4-a))/4
      const bright=mean('bright'),finish=mean('finish'),goal=target(bench)
      const rosa=bright>=goal-5,jan=bright<=goal+5
      const cash=Number(rosa)+Number(jan)+Number(finish>=2.5)-(plan==='credit'?g.age:0)
      const won=rosa&&jan&&cash>=0
      assert.deepEqual(score,{rosa,jan,bright,finish,target:goal,cash,won,favourite:won&&finish>=2.5})
      recipes.set(a,{a,order,plan,age:g.age,score,...score})
      if(a===2){
        assert.deepEqual(playTwin(h,'undo'),g)
        assert.deepEqual(playTwin(g,'empty'),bench)
      }
      reload(h)
      compareAtDawn(h,direct)
    }
  }
  assert.equal(recipes.size,expected)
  return [...recipes.values()]
}
const dist=p=>Math.abs(p.bright-p.target)
const strongest=(p,q)=>q.won-p.won||q.favourite-p.favourite||
  q.rosa+q.jan-p.rosa-p.jan||dist(p)-dist(q)||q.finish-p.finish
const best=ps=>[...ps].sort(strongest)[0]
const split=ps=>ps.find(p=>p.a===2)
const line=p=>p.won?p.order+(p.favourite?'*':''):p.cash<0?'debt':'–'
function compare(twin,direct){
  const first=open(twin),table={}
  for(const plan of plans){
    const [young,old]=[...winters(first,plan)].map(b=>release(b,plan,direct))
    table[plan]={young,old}
  }
  return {first,table}
}
function detail({first,table}){
  const row={vintage:first.seed,spare:first.spare}
  for(const plan of plans){
    const {young,old}=table[plan]
    row[plan]=line(best(young))+' / '+line(best(old))
  }
  return row
}
// At the bench the player can taste any available mix before serving.
// Compare that choice to a single equal pour, and label hindsight explicitly.
function policies(rounds){
  const players={}
  for(const plan of plans){
    players[plan+' · 2+2 now']=({table:t})=>split(t[plan].young)
    players[plan+' · 2+2 later']=({table:t})=>split(t[plan].old)
    players[plan+' · first win']=({table:t})=>{
      const early=best(t[plan].young)
      return early.won?early:best(t[plan].old)
    }
    players[plan+' · chance a favourite']=({table:t})=>{
      const early=best(t[plan].young)
      return early.favourite?early:best(t[plan].old)
    }
  }
  // Decide before seeing the second winter. When the two casks appear
  // equally short, take the softer one, then the left one as a last tie.
  const awkward=g=>{
    const [a,b]=cups(g)
    return a.finish===b.finish?Number(b.bright<a.bright):Number(b.finish<a.finish)
  }
  const take=p=>{
    const early=best(p.young)
    return early.won?early:best(p.old)
  }
  players['Sell the awkward cask']=r=>take(r.table['sell'+awkward(r.first)])
  players['Keep the awkward cask']=r=>take(r.table['sell'+(1-awkward(r.first))])
  players['Ask Jan to soften the brighter one']=r=>take(r.table['jan'+Number(profile(r.first,1).bright>profile(r.first,0).bright)])
  players['Replay every plan (hindsight)']=({table:t})=>best(Object.values(t).flatMap(p=>[...p.young,...p.old]))
  const summary={}
  for(const [name,pick] of Object.entries(players)){
    const choices=rounds.map(pick)
    const n=fn=>choices.filter(fn).length
    summary[name]={attempts:choices.length,wait:n(p=>p.age===3),wins:n(p=>p.won),
      favourite:n(p=>p.favourite),inDebt:n(p=>p.cash<0),oneHouse:n(p=>p.rosa!==p.jan)}
  }
  return summary
}
// All starts should offer one excellent blend. Every way of financing
// winter should matter somewhere. Test this without the optional spare.
function balance(rounds){
  const sole={credit:[],sale:[],jan:[]},flip=[]
  const results=p=>[...p.young,...p.old]
  const clears=p=>results(p).some(r=>r.won)
  const favourite=p=>results(p).some(r=>r.favourite)
  for(const {first,table} of rounds.filter(r=>!r.first.spare)){
    const seed=first.seed
    assert.ok(Object.values(table).some(favourite),'No favourite in seed '+seed)
    assert.ok(Object.values(table).some(p=>!clears(p)),'Every plan wins in seed '+seed)
    const wins=plans.filter(p=>clears(table[p]))
    const families=new Set(wins.map(p=>p.startsWith('sell')?'sale':p.startsWith('jan')?'jan':'credit'))
    if(families.size===1)sole[[...families][0]].push(seed)
    const improved=rounds.find(r=>r.first.spare&&r.first.seed===seed).table
    for(const plan of plans){
      const extra=improved[plan]
      if(!plan.startsWith('jan')){
        assert.deepEqual(extra,table[plan])
        continue
      }
      for(const r of results(table[plan]))assert.ok(results(extra).some(t=>t.age===r.age&&t.order===r.order&&json(t.score)===json(r.score)))
      if(!clears(table[plan])&&clears(extra))flip.push(seed+' '+plan)
    }
  }
  console.log('Sole financing routes by seed',sole,'New winning plans with a spare',flip)
  assert.ok(flip.length)
  for(const seeds of Object.values(sole))assert.ok(seeds.length)
}
function main(){
  validations()
  const rounds=[]
  for(const {direct,twin} of cellars()){
    const r=compare(twin,direct)
    if(direct)rounds.push(r)
    // Changing a name or carrying a different historic lot cannot strand
    // a returning family on a seed that a direct start can win.
    else assert.deepEqual(r.table,rounds.find(x=>x.first.seed===twin.seed&&x.first.spare===twin.spare).table)
  }
  console.log('Best legal pours at 2 / 3 years. * favourite, – misses a café, debt unpaid.')
  console.table(rounds.map(detail))
  balance(rounds)
  console.log('Distinct dawn samples across all vintages, independent of historic labels.')
  console.table(dawns)
  for(const spare of [false,true]){
    console.log(spare?"Winter spare":"Direct start")
    console.table(policies(rounds.filter(r=>r.first.spare===spare)))
  }
  console.log(counts)
}
main()

// node valley-players.mjs [--tour]
// --tour also follows every winning road into Open Doors.
// Play through real Sunday services, compare plans on identical starting
// stock, and then solve separately. Counts describe this model only.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {visits} from './rosa-players.mjs'
import {newRosa,playRosa,readRosa,options as pours,goal,houses} from './rosa.js'
import {newValley,inherit,options,playValley,readValley,rider,preview,target,tourSlot,years} from './valley.js'
import {doorsKey,options as doorMoves,play as playDoor,readDoors} from './doors.js'
import {valleyTour} from './valley-tour.js'

const json=JSON.stringify
const situation=g=>(g.seats>=goal?'R':'-')+(g.shared>=houses?'J':'-')

// Sample both lessons and the four possible café outcomes from every
// label and booking history. Do not hand-edit totals, casks or patrons.
export function* sundays(){
  let sample=0
  for(const {lot} of visits()){
    const endings=new Map()
    function serve(g){
      if(g.phase==='result'){
        const key=situation(g)+'/'+g.lesson
        if(!endings.has(key))endings.set(key,[])
        endings.get(key).push(g)
        return
      }
      for(const action of pours(g))serve(playRosa(g,action))
    }
    serve(newRosa(lot))
    assert.equal(endings.size,8)
    for(const choices of endings.values()){
      const chosen=choices[(sample++*251)%choices.length]
      const prior=readRosa(json(chosen))
      assert.deepEqual(prior,chosen)
      yield prior
    }
  }
}

// A driver knows the current rider. One strategy also checks whether
// the next rider likes kriek. No policy sees the solved decision tree.
const short={rosa:'R',jan:'J',cellar:'C',orchard:'O',home:'H',next:''}
const route=history=>history.map(a=>short[a]??'('+a+')').join('')
const detour=g=>g.phase==='detour'
const other=a=>a==='rosa'?'jan':'rosa'
const pref=(moves,...list)=>list.find(m=>moves.includes(m))||moves[0]
const need=g=>g.rosa>g.jan?'jan':'rosa'
const chooseGuest=g=>rider(g).likes==='cherry'?need(g):rider(g).likes
const plans={
  'First option':(g,m)=>m[0],
  'Jan then Rosa':(g,m)=>pref(m,'jan','rosa'),
  'Take every introduction':(g,m)=>detour(g)?pref(m,other(g.at)):pref(m,chooseGuest(g)),
  'Restore quieter café':(g,m)=>detour(g)?pref(m,other(g.at)):pref(m,need(g)),
  'Keep last bottle':(g,m)=>detour(g)?pref(m,'orchard','home'):pref(m,chooseGuest(g)),
  'Teach, then introduce':(g,m)=>detour(g)?pref(m,'cellar',other(g.at)):pref(m,chooseGuest(g)),
  'Teach, then pick':(g,m)=>detour(g)?pref(m,'cellar','orchard',other(g.at)):pref(m,chooseGuest(g)),
  'Pick, then teach':(g,m)=>detour(g)?pref(m,'orchard','cellar',other(g.at)):pref(m,chooseGuest(g)),
  'Pick, then introduce':(g,m)=>detour(g)?pref(m,'orchard',other(g.at)):pref(m,chooseGuest(g)),
  'Pick before kriek':(g,m)=>{
    if(!detour(g))return chooseGuest(g)
    if(m.includes('orchard')&&rider(g,g.turn+1).likes==='cherry')return 'orchard'
    return pref(m,other(g.at),'home')
  }
}

const counts={stories:0,routes:0,wins:0,reloads:0}
function checked(g,a){
  const h=playValley(g,a)
  assert.notEqual(g,h,'Offered action rejected '+g.phase+' '+a+' '+g.history)
  const d=preview(g,a)
  assert.equal(h.rosa,g.rosa+d.rosa)
  assert.equal(h.jan,g.jan+d.jan)
  if(g.bottle===false)assert.equal(h.bottle,false)
  if(h.taught)assert.ok(!h.bottle)
  const restored=readValley(json(h))
  assert.deepEqual(restored,h)
  counts.reloads++
  return h
}
export function drive(start,choose){
  let g=start
  for(let n=0;g.phase!=='result';n++){
    assert.ok(n<16)
    const m=options(g)
    const action=m.length===1?m[0]:choose(g,m)
    assert.ok(m.includes(action),'Invalid policy move '+action)
    g=checked(g,action)
  }
  return g
}

export function solve(start,after){
  const wins=new Set(),openings=new Set(),starts=new Set(),endings=new Set()
  const kinds={sealed:false,taught:false,opened:false,taughtFruit:false}
  let best=-1,peak=new Set(),example='',lost='',ways=0
  const walk=(g,n)=>{
    if(g.phase==='result'){
      after?.(g)
      counts.routes++
      ways++
      assert.equal(g.won,g.rosa>=target&&g.jan>=target)
      assert.equal(g.history.length,8)
      const code=route(g.history)
      assert.ok(!endings.has(code),'Two journeys compressed to '+code)
      endings.add(code)
      if(!g.won){
        lost||=code
        return
      }
      counts.wins++
      wins.add(code)
      if(g.bottle)kinds.sealed=true
      else if(g.taught)kinds.taught=true
      else kinds.opened=true
      if(g.taught&&code.includes('O'))kinds.taughtFruit=true
      starts.add(code.slice(0,1))
      openings.add(code.slice(0,2))
      const score=g.rosa+g.jan
      if(score>best){
        peak=new Set()
        best=score
        example=code
      }
      if(score===best)peak.add(code)
      return
    }
    const m=options(g),before=json(g)
    assert.ok(n<16&&m.length,'No ending '+json(g))
    assert.equal(m.length,new Set(m).size)
    for(const a of m){
      const h=checked(g,a)
      assert.equal(json(g),before,'Mutated earlier trip')
      walk(h,n+1)
    }
  }
  walk(start,0)
  return {wins,peak,row:{ways,won:wins.size,hosts:starts.size,openings:openings.size,best,example,lost,...kinds}}
}

function samples(){
  const origins=[inherit()]
  for(const sunday of sundays()){
    const before=json(sunday)
    const origin=inherit(sunday)
    assert.deepEqual(origin.lot,sunday.lot)
    assert.equal(origin.lesson,sunday.lesson)
    assert.equal(situation(sunday),(origin.rosa?'R':'-')+(origin.jan?'J':'-'))
    assert.equal(json(sunday),before)
    origins.push(origin)
  }
  return origins
}

// Every passenger line is checked for identity, the earned memory and a
// complete replay. Scoring sees just the order of tastes and companion
// offers, so only those distinct queues need a full decision tree.
function checkTours(){
  const menus=new Map(),slots=new Set(),families={}
  let visited=0
  function solveTour(day){
    const row={endings:0,wins:0,perfect:0,full:null,score:0,usesLesson:0,usesCompanion:0}
    function visit(s){
      if(s.result){
        row.endings++
        if(!s.result.win)return
        row.wins++
        if(s.result.served!==6)return
        row.perfect++
        const lesson=s.history.some(x=>x.person.year&&x.person.from===null&&x.person.likes[1]===x.beer)
        const companion=s.history.some(x=>x.person.year&&x.person.from===null&&x.orders===2)
        row.usesLesson+=Number(lesson)
        row.usesCompanion+=Number(companion)
        if(s.result.total>row.score){
          row.score=s.result.total
          row.full=s.actions
        }
        return
      }
      for(const a of doorMoves(s)){
        const h={...s,tables:s.tables.map(t=>t.slice()),orders:s.orders.slice(),stock:s.stock.slice(),
          actions:s.actions.slice(),sent:s.sent.slice(),history:s.history.slice()}
        assert.ok(playDoor(h,a))
        visit(h)
      }
    }
    visit(day)
    return row
  }
  function check(g){
    const branch=valleyTour(g)
    if(!g.won){assert.equal(branch,null);return}
    visited++
    assert.ok(branch.key!==doorsKey&&!slots.has(branch.key))
    slots.add(branch.key)
    const day=branch.create(branch.seed)
    const passengers=day.tables.flat().filter(person=>person.year)
    const ids=day.tables.flat().map(person=>person.id)
    assert.equal(ids.length,6)
    assert.equal(new Set(ids).size,6)
    assert.equal(passengers.length,3)
    const archive=['Baked apple','Toasted oak','Dried apricot','Wild honey'].includes(g.origin.lot.note)?2:0
    const firstOpen=g.history.findIndex((a,i)=>i%3===1&&(a==='rosa'||a==='jan'))
    const together=g.taught?-1:g.bottle?2:Math.floor(firstOpen/3)
    const role=g.taught?'taught':g.bottle?'sealed':'shared'
    families[role]??={tours:0,withBonus:0}
    families[role].tours++
    for(const [i,p] of passengers.entries()){
      const person=rider(g,i)
      assert.equal(p.id,person.id)
      assert.equal(p.name,person.name)
      assert.equal(p.year,years[i])
      const taste={rosa:0,cherry:1,jan:2}[person.likes]
      assert.deepEqual(p.likes,g.taught&&archive!==taste?[taste,archive]:[taste])
      assert.equal(p.plus,together===i?taste:null)
    }
    const key=json(day.tables.map(t=>t.map(p=>[p.likes,p.plus,p.year??null])))
    if(!menus.has(key))menus.set(key,solveTour(day))
    const path=menus.get(key)
    assert.ok(path.perfect>0,'No winning six-pour flight for '+key)
    families[role].withBonus+=Number((g.taught?path.usesLesson:path.usesCompanion)>0)
    const halfway=Math.floor(path.full.length/2)
    for(const a of path.full.slice(0,halfway))assert.ok(playDoor(day,a))
    const restored=readDoors(json({seed:day.seed,actions:day.actions,feedback:true}),branch.create)
    assert.equal(restored.feedback,true)
    assert.deepEqual(restored.s,day)
    for(const a of path.full.slice(halfway))assert.ok(playDoor(restored.s,a))
    assert.ok(restored.s.result.win)
    assert.equal(restored.s.result.served,6)
    assert.equal(restored.s.result.total,path.score)
    assert.deepEqual(restored.s.stock,[0,0,0])
  }
  function report(){
    const rows=[...menus.values()]
    console.log('1997 tour continuations. Bonus counts require all six guests served and a winning day.')
    console.table(families)
    console.log({visited,menus:menus.size,endings:rows.reduce((n,r)=>n+r.endings,0),minWins:Math.min(...rows.map(r=>r.wins)),
      minAllSix:Math.min(...rows.map(r=>r.perfect)),maxAllSix:Math.max(...rows.map(r=>r.perfect)),
      minPeak:Math.min(...rows.map(r=>r.score)),maxPeak:Math.max(...rows.map(r=>r.score))})
    assert.equal(visited,counts.wins)
  }
  return {check,report}
}

// Hold the origin constant across the four itineraries. A literal common
// route requires the same six actions to be legal and successful throughout.
// A policy can take a different road after seeing the customer or ledger.
function main(){
  const tours=process.argv.includes('--tour')?checkTours():null
  const origins=samples()
  const totals={},examples={},replays=new Map()
  let universal=null,universalPeak=null
  for(const origin of origins)for(let trip=0;trip<4;trip++){
    const start=newValley(origin,trip)
    const {wins,peak,row}=solve(start,tours?.check)
    const requests=[0,1,2].map(turn=>rider(start,turn).likes[0].toUpperCase()).join('')
    const code=(origin.rosa?'R':'-')+(origin.jan?'J':'-')+' '+requests
    counts.stories++
    assert.ok(row.won>1&&row.won<row.ways,code+' No stakes')
    assert.equal(row.hosts,2,code+' Forced first stop')
    assert.ok(row.openings>=2,code+' Forced first choice')
    assert.ok(row.taughtFruit&&row.opened&&row.sealed,code+' Forced bottle outcome')
    if(examples[code])assert.deepEqual(examples[code],row)
    examples[code]=row
    universal=new Set([...(universal??wins)].filter(x=>wins.has(x)))
    universalPeak=new Set([...(universalPeak??peak)].filter(x=>peak.has(x)))
    for(const [label,choose] of Object.entries(plans)){
      const g=drive(start,choose)
      const line=route(g.history)
      assert.equal(wins.has(line),g.won)
      assert.deepEqual(playValley(g,'again'),start)
      assert.deepEqual(playValley(g,'new'),newValley(origin,(trip+1)%4))
      assert.deepEqual(playValley(playValley(g,'undo'),g.history.at(-1)),g)
      const slot=tourSlot(g)
      if(replays.has(slot))assert.equal(replays.get(slot),json(g),'A saved tour collides')
      replays.set(slot,json(g))
      const totalsForPlan=totals[label]??={won:0,peak:0,rosa:0,jan:0,sealed:0,taught:0}
      totalsForPlan.won+=Number(g.won)
      totalsForPlan.peak+=Number(peak.has(line))
      totalsForPlan.rosa+=Number(g.rosa>=target)
      totalsForPlan.jan+=Number(g.jan>=target)
      totalsForPlan.sealed+=Number(g.bottle)
      totalsForPlan.taught+=Number(g.taught)
    }
  }
  console.log('Café openings and rider tastes. R Rosa, J Jan, C cherry. Route pairs use O orchard, C cellar, H home.')
  console.table(examples)
  console.table(totals)
  console.log({counts,commonWins:universal.size,commonBest:universalPeak.size})
  tours?.report()
  assert.equal(universal.size,0,'Same six stops win regardless of guests and inheritance')
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main()

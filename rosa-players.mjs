// Model visits independently of the wall clock. These scripts measure
// which plans work, never whether a person has fun playing them.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {startLost,playLost,recipe,readLost,taggedNumber} from './lost-blend.js'
import {labels} from './quiet-years.js'
import {lotFromLost,newRosa,playRosa,readRosa,options,preview,goal,houses,tripOf,awayYear,awayId,away} from './rosa.js'

// Start from a v42 player who reached the table by tasting the right pair.
// Use a wrong ratio to leave both seats empty, the correct ratio for Jeanne,
// and one different measure to persuade Élise. All four booking histories
// are produced by the actual previous game, including the last-bottle tag.
export function booking(seed,name,guests){
  const now=Date.UTC(2026,11,23,15)
  let g=startLost({name,choice:seed%2?'give':'keep',medal:!!(seed%3)},seed)
  const r=recipe(g)
  const serve=bright=>{
    g=playLost(g,'sample',r.base)
    g=playLost(g,'sample',r.lost)
    g=playLost(g,'bench')
    for(let i=0;i<4;i++)g=playLost(g,(i<(bright-10)/20)===(r.casks[r.base].age===1)?'a':'b')
    g=playLost(g,'serve',undefined,now)
  }
  if(guests&1)serve(r.target)
  if(guests===3)g=playLost(g,'again')
  if(guests&2)serve(r.friend)
  if(!guests)serve(r.friend===10?90:10)
  assert.equal(g.guests,guests)
  assert.deepEqual(readLost(JSON.stringify(g)),g)
  return g
}


// Cover both directions of Élise's preference at each proportion, with
// empty, one-sided and complete bookings on otherwise identical stock.
export function* visits(){
  const seen=new Set()
  for(let seed=21000;seed<21240&&seen.size<6;seed++){
    const name=labels[seen.size+1],r=recipe({seed,name})
    const code=r.parts+(r.friend>r.target?'+':'-')
    if(seen.has(code))continue
    seen.add(code)
    for(let guests=0;guests<4;guests++){
      const past=booking(seed,name,guests)
      const before=JSON.stringify(past)
      const lot=lotFromLost(past)
      if(guests&1){
        assert.equal(lot.number,taggedNumber(past))
        assert.equal(lot.note,past.pin.note)
      }
      assert.equal(lot.name,name)
      assert.equal(lot.guests,guests)
      assert.equal(JSON.stringify(past),before)
      yield {code:code+'/'+guests,lot}
    }
  }
  assert.equal(seen.size,6)
}

const short=action=>action.replace(/(house|young|return):/,k=>k[0].toUpperCase()).replace('next','N').replace('seat','S')
const actions=Array.from({length:3},(_,i)=>['house:'+i,'young:'+i,'return:'+i]).flat()
const decision=(g,action)=>{
  const [kind,id]=action.split(':')
  return preview(g,Number(id),kind)
}
const query=g=>g.phase==='serve'?actions.filter(a=>decision(g,a)):g.turn===0?['next','seat']:['next']
const codeOf=sequence=>sequence.map(short).join('')
const counts={visits:0,serves:0,wins:0,finishes:0,reloads:0}
function checked(g,a){
  const h=playRosa(g,a)
  assert.notEqual(h,g,'offered '+a+' was rejected')
  const copy=readRosa(JSON.stringify(h))
  assert.deepEqual(copy,h)
  counts.reloads++
  for(const key of ['stock','young','reserve','seats','shared'])assert.ok(h[key]>=0,key)
  return h
}
// A complete line means six deliveries across the three winters. Count
// separate orders of the same deliveries independently; when counting
// opening plans, treat the two first-round guests as an unordered pair.
export function familyTree(lot,trip=tripOf(lot)){
  const root=newRosa(lot,trip)
  const lines=new Map(),openings=new Set()
  const first={H0:0,H1:0}
  const closing={N:0,S:0}
  let best=-Infinity,example='',shortSeats=0,shortJan=0,ways=0
  function walk(g,path){
    if(g.phase==='result'){
      assert.equal(g.won,g.seats>=goal&&g.shared>=houses)
      const route=codeOf(path)
      ways++
      counts.finishes++
      if(!g.won){
        if(g.shared<houses)shortJan++
        else shortSeats++
        return
      }
      counts.wins++
      lines.set(route,g.seats)
      first[short(path[0])]++
      closing[short(path[2])]++
      if(g.seats>best){best=g.seats;example=route}
      openings.add(codeOf(path.slice(0,2).sort()))
      return
    }
    assert.ok(path.length<9,'no ending '+codeOf(path))
    const moves=options(g)
    assert.ok(moves.length,'stuck after '+codeOf(path)+' '+JSON.stringify(g))
    assert.deepEqual(new Set(moves),new Set(query(g)))
    assert.equal(new Set(moves).size,moves.length)
    const before=JSON.stringify(g)
    for(const a of moves){
      if(g.phase==='serve')counts.serves++
      const h=checked(g,a)
      assert.equal(JSON.stringify(g),before,'mutated parent')
      if(g.phase==='serve'){
        const id=Number(a.at(-1))
        if(away(g,id)){
          assert.equal(decision(g,a).people,1)
          assert.equal(decision(g,a).match,false)
        }
        assert.equal(h.shared,g.shared+Number(id===2))
        assert.equal(h.seats,g.seats+decision(g,a).people)
      }
      walk(h,[...path,a])
    }
  }
  walk(root,[])
  return {lines,row:{ways,won:lines.size,shortSeats,shortJan,
    openings:openings.size,...first,...closing,best,example}}
}

// Scripts use what Rosa can see: today's supply, visible guest counts,
// the projected seats for a pour and the trip announced at the first close.
// Neither the choice functions nor the host consult the decision tree.
const prefer=(moves,kinds)=>kinds.find(a=>moves.includes(a))
function greedy(g,moves){
  let best=moves[0]
  for(const a of moves)if(decision(g,a).people>decision(g,best).people)best=a
  return best
}
const share=(g,moves,when,preference)=>{
  if(g.turn!==when&&moves.includes('house:2'))return 'house:2'
  return prefer(moves,preference)||greedy(g,moves)
}
const styles={
  'Sell both tables':greedy,
  'Offer Jan first':(g,m)=>share(g,m,-1,['house:0','return:0','young:1']),
  'Hoard house beer':(g,m)=>prefer(m,['young:1','return:0','return:1','young:0','house:2'])||greedy(g,m),
  'House first':(g,m)=>prefer(m,['house:2','house:0','house:1'])||greedy(g,m),
  'Young first':(g,m)=>share(g,m,2,['young:1','return:0','return:1','house:0']),
  'Wait for Jan':(g,m)=>share(g,m,0,['house:0','young:1','return:0','return:1']),
  'Share then wait':(g,m)=>share(g,m,1,['return:0','young:1','house:0','return:1']),
  'Share twice early':(g,m)=>share(g,m,2,['return:0','young:1','house:0','return:1']),
}
export function follow(lot,choose,seat,trip=tripOf(lot)){
  let g=newRosa(lot,trip)
  for(let t=0;g.phase!=='result';t++){
    assert.ok(t<9)
    const moves=options(g)
    const invite=(seat??(awayId(g)===0))&&moves.includes('seat')
    const action=g.phase==='close'?(invite?'seat':'next'):choose(g,moves)
    assert.ok(moves.includes(action))
    g=checked(g,action)
  }
  return g
}
// On quiet Sundays send a pitcher to Jan, and serve the regular who's
// still here. Age a house pitcher if Élise is travelling. On the other
// Sunday, put both regulars at the table.
function travel(g,moves){
  if((g.turn===0||awayYear(g)===1989+g.turn)&&moves.includes('house:2'))return 'house:2'
  const intended=['return:0','young:1','house:0'].filter(a=>!away(g,Number(a.at(-1))))
  return prefer(moves,intended)||greedy(g,moves)
}
function main(){
  let common=null,perfect=null
  const rows={},results={}
  const openings=[{lot:lotFromLost(null),code:'direct'},...visits()]
  for(const {lot,code} of openings){
    assert.equal(newRosa(lot).trip,tripOf(lot))
    for(let trip=0;trip<4;trip++){
      const {lines,row}=familyTree(lot,trip)
      counts.visits++
      // Counts agree across all six recipes. Keep the printed summary
      // focused on the two choices that change the strategy.
      const key=['Neither','Jeanne','Élise','Both'][lot.guests]+' / trip '+trip
      if(rows[key])assert.deepEqual(row,rows[key],code)
      rows[key]=row
      common=new Set([...(common??lines.keys())].filter(route=>lines.has(route)))
      perfect=new Set([...(perfect??lines.keys())].filter(route=>lines.get(route)===row.best))
      for(const [style,choose] of Object.entries({...styles,'Watch travel':travel})){
        for(const seat of choose===travel?[undefined]:[false,true]){
          const g=follow(lot,choose,seat,trip)
          const total=results[style+(seat==null?'':seat?' + seat':' + age')]??={won:0,peak:0,seats:0,shared:0}
          total.won+=Number(g.won)
          total.peak+=Number(g.won&&g.seats===row.best)
          total.seats+=g.seats
          total.shared+=g.shared
          assert.deepEqual(playRosa(g,'again'),newRosa(lot,trip))
          assert.deepEqual(playRosa(g,'new'),newRosa(lot,(trip+1)%4))
        }
      }
    }
  }
  console.log('H house, Y young, R return. 0 Jeanne, 1 Élise, 2 Jan. N next, S seat.')
  console.table(rows)
  console.table(results)
  console.log({counts,universal:common.size,universalPeak:perfect.size})
  for(const [code,row] of Object.entries(rows)){
    assert.ok(row.won,code+' starts in a lost position')
    assert.ok(row.openings>=2,code+' needs at least two distinct winning openings')
    assert.ok(row.H0&&row.H1&&row.N&&row.S,code+' has a forced decision')
  }
  assert.equal(common.size,0,'A single sequence always wins')
  assert.equal(results['Watch travel'].won,counts.visits)
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main()

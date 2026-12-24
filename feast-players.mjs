// Scripted choice and reachability tests, not measures of human enjoyment.
// Canonical pours use the fewest bottle switches to pour a requested colour.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {evenings,newFeast,playFeast,score,matches,readFeast,sealFeast,readFeastDawn,
  pickFeast,feastGlasses,active,fromGrove,lastGuest} from './feast.js'
import {newGrove,playGrove,trips,options as branches} from './grove.js'

const seats=[0,1,2],colours=[0,1],stats={transfers:0,first:0,last:0,dinners:0,reloads:0,tags:0}
const quick=!!process.env.QUICK
const day=Date.parse('2027-11-06T13:23:00-04:00')
export const seat=(seed,extra=false)=>['take','arrive'].reduce(playFeast,newFeast(undefined,seed,extra))
export function pour(g,i,c){
  assert.ok(g.remaining[c]>0&&active(g,i))
  if(g.bottle!==c)g=playFeast(g,'bottle'+c)
  return playFeast(g,'pour'+i)
}
function replay(g){
  const h=readFeast(JSON.stringify(g))
  stats.reloads++
  assert.deepEqual(h,g)
  return h
}
function trial(h){
  const s=sealFeast(h,day)
  const {answer,fills,wanted}=feastGlasses(s)
  assert.equal(new Set(fills.map(f=>f[0]+f[1])).size,3)
  assert.equal(fills[answer][0]+fills[answer][1],wanted)
  assert.deepEqual(readFeastDawn(JSON.stringify(s)),s)
  assert.equal(pickFeast(s,answer,s.due-1),s)
  for(const i of seats){
    const t=pickFeast(s,i,s.due+(i===answer?0:7*86400000))
    assert.equal(t.choice,i)
    assert.equal(pickFeast(t,(i+1)%3,s.due+8*86400000),t)
  }
  stats.tags++
}
// Enumerate every order for an evening, including early toasts. Count
// equivalent queues for next year once, since the invitation and beer
// stocks depend only on the ordered matches.
function dinner(g,done){
  if(g.mode!=='serve')return done(g)
  if(matches(g).length>=2)done(playFeast(g,'toast'))
  for(const i of seats)if(active(g,i)){
    for(const c of colours)if(g.remaining[c])dinner(pour(g,i,c),done)
  }
}
function sweep(seed,extra){
  const g=seat(seed,extra),groups=new Map()
  const record={night:seed+1,total:0,win:0,best:0,perfect:0,hosts:[0,0,0],starts:[0,0,0]}
  dinner(g,h=>{
    stats.first++
    const key=matches(h).join('.')+' '+lastGuest(h)
    if(!groups.has(key))groups.set(key,{g:h,count:0})
    groups.get(key).count++
    if(!quick)replay(h)
  })
  for(const {g:h,count} of groups.values())for(const action of lastGuest(h)<0?['next']:['next','invite']){
    const t=playFeast(h,action),host=t.first.host
    replay(t)
    const visited=new Set()
    dinner(t,x=>{
      stats.last++
      stats.dinners+=count
      record.total+=count
      const n=score(x)
      if(x.won)record.win+=count
      if(n>record.best)record.best=n
      if(n===5+Number(extra))record.perfect+=count
      if(host>=0)record.hosts[host]=Math.max(record.hosts[host],n)
      if(host>=0&&x.won)record.starts[host]+=count
      if(!quick){
        const key=x.fills.map(f=>f.join('')).join('/')+' '+x.order.join('')
        if(!visited.has(key)){
          replay(x)
          trial(x)
          visited.add(key)
        }
      }
    })
  }
  return record
}
// Each policy gets the same twelve starting tables. Serving across
// the room follows orders as closely as possible without looking ahead.
function strategy(g,priority,alternate=false,blind=false){
  while(g.mode==='serve'){
    const available=priority.filter(i=>active(g,i))
    if(alternate)available.sort((a,b)=>g.fills[a].length-g.fills[b].length)
    const i=available[0],red=g.wants[i]-g.fills[i].filter(Boolean).length
    let c=blind?g.bottle:Number(red>0)
    if(g.remaining[c]===0)c=1-c
    g=pour(g,i,c)
  }
  return g
}
function transfer(){
  for(const seed of trips.keys())for(const graft of [-1,0,1,2]){
    function visit(g){
      if(g.mode!=='finish'){
        for(const a of branches(g))visit(playGrove(g,a))
        return
      }
      const o=fromGrove(g),run=newFeast(o)
      assert.equal(o.tree,['Chapel','Brook','Hill'][g.protected])
      assert.equal(o.number,g.origin.number)
      replay(run)
      stats.transfers++
    }
    visit(newGrove(undefined,seed,graft))
  }
}
export function run(){
  const all=[]
  for(const extra of [false,true]){
    const runs=evenings.map((_,i)=>sweep(i,extra))
    all.push(runs)
    console.log(extra?'Dawn replay':'First visit')
    console.table(runs.map(x=>({...x,hosts:x.hosts.join(' / '),starts:x.starts.join(' / ')})))
    const report=[]
    for(const [name,order,round,blind] of [
      ['Tap left first',[0,1,2],false,true],['Follow seats',[0,1,2]],['Start with Rosa',[1,0,2]],
      ['Save for Léa',[2,0,1],true],['Round the table',[0,1,2],true],['Rosa then Léa',[1,2,0],true]]){
      const results=evenings.map((_,i)=>{
        const t=strategy(seat(i,extra),order,round,blind)
        return strategy(playFeast(t,'next'),seats,false,blind)
      })
      report.push({name,win:results.filter(x=>x.won).length,best:results.filter(x=>score(x)===5+Number(extra)).length,scores:results.map(score).join(' ')})
    }
    console.table(report)
  }
  if(!quick)transfer()
  console.log(stats)
  assert.ok(all.flat().every(x=>x.win&&x.win<x.total&&x.perfect))
  return all
}
if(import.meta.url===pathToFileURL(process.argv[1]).href)run()

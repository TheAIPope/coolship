// Paired reaction scripts. The timing distribution is a design probe, not
// measured player behaviour. Compare the same delays and bottle labels for
// each gift. No access to an actual profile, real time or farm resources.
import assert from 'node:assert/strict'
import {startShift,writeShift,readShift,advanceTimer,work,operate,band,stream,medallion,hasSpare} from './bottling.js'
const rounds=Number(process.argv[2]||200)
const policies=['tap','feather','wait','release','saveJan']
const totals={shifts:0,reloads:0}
function attempt(n,policy,choice,rush,action=operate){
  let state=Math.imul(n+7128,0x9e3779b1)>>>0
  const sample=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
  const pace=150+390*sample()
  const frame=1000/[20,30,60][n%3]
  const lag=110+285*sample()
  const form={label:n%6+1,route:n%8+1,jan:true}
  let g=startShift(form,rush,{choice,label:form.label})
  function check(v){
    const copy=readShift(writeShift(v))
    assert.deepEqual(copy,v)
    totals.reloads++
    return copy
  }
  function tap(a,dt=0){
    if(g.phase==='late')return
    const cost=pace*(.65+sample()*.65)
    g=advanceTimer(g,cost+dt)
    if(g.phase!=='late')g=action(g,a,dt)
    g=check(g)
  }
  let retries=0
  while(!['late','gift'].includes(g.phase)){
    assert.ok(retries<5)
    tap('set')
    if(policy==='saveJan'&&g.seals.length===2)tap('jan')
    if(g.phase==='late')break
    if(policy!=='tap'){
      const [lo,hi]=band(g)
      const mark=policy==='wait'?(lo+hi)/2:policy==='feather'?lo-235:lo
      let ms=frame*sample()
      while(stream(g,ms)<mark)ms+=frame
      const reaction=Math.floor(lag/frame)*frame
      tap('pour',ms+reaction)
    }
    if(g.phase==='spill'){
      if(hasSpare(g)){tap('reserve');continue}
      tap('retry')
      retries++
      tap('set')
    }
    while(g.phase==='fill')tap('small')
    if(g.phase==='cork')tap('cork')
  }
  if(g.phase==='gift'){
    tap(n%2?'keep':'give')
    assert.equal(g.phase,'result')
    assert.equal(g.seals.length,3)
  }else assert.ok(rush)
  totals.shifts++
  return g
}
const stats={}
for(const [mode,choice,rush,cost] of [['untimed','give',false],['oldClock','keep',true,work],['reserve','keep',true],['jeanne','give',true]]){
  for(const policy of policies){
    const key=mode+' '+policy
    let won=0,medals=0,spills=0,spares=0
    for(let i=0;i<rounds;i++){
      const v=attempt(i,policy,choice,rush,cost)
      if(v.phase==='result')won++
      if(medallion(v))medals++
      spills+=v.spills
      if(v.seals.includes('reserve'))spares++
    }
    stats[key]={won,medals,spills,spares}
  }
}
console.table(stats)
console.log(totals)
assert.equal(stats['untimed tap'].won,rounds)
assert.ok(stats['jeanne tap'].won>stats['reserve tap'].won)
assert.ok(stats['reserve release'].won>stats['reserve tap'].won)
assert.ok(stats['untimed wait'].spills>stats['untimed release'].spills)
assert.ok(stats['untimed saveJan'].spills<stats['untimed release'].spills)

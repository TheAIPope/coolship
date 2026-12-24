// Equal conditions across strategies. Each script sees the first number
// and the written clues, never the identity of the answer. The script
// that seeks Élise intentionally changes the proportion by one measure.
// These are policy comparisons, not estimates of human success or fun.
import assert from 'node:assert/strict'
import {recipe,playLost,startLost,readLost,taste,souvenir} from './lost-blend.js'
const n=Number(process.argv[2]||500)
const policies=['adjacent','chalk','knock','both','elise','recover']
let reloads=0
function visit(g,policy){
  const r=recipe(g),base=r.base
  const clue={mark:r.casks[r.lost].mark,full:r.casks[r.lost].full,parts:r.parts,
    avoid:g.choice==='give'?r.alt:-1,brighter:r.friend>r.target}
  function move(action,i){
    g=playLost(g,action,i,Date.UTC(2026,11,23,17))
    const copy=readLost(JSON.stringify(g))
    assert.deepEqual(copy,g)
    g=copy
    ++reloads
  }
  move('sample')
  const row=[1,2,3].map(i=>(base+i)%4)
  let second=row[0],scans=0
  function search(useMark,useKnock){
    for(const i of row){
      if(i===clue.avoid)continue
      move('select',i)
      if(useMark){
        move('read')
        scans++
        if(r.casks[i].mark!==clue.mark)continue
      }
      if(useKnock){
        move('knock')
        scans++
        if(r.casks[i].full!==clue.full)continue
      }
      return i
    }
    assert.fail('No such cask')
  }
  if(policy==='recover'){
    move('sample',second)
    const found=search(true,true)
    if(found!==second)move('swap',found)
  }else{
    if(policy!=='adjacent')second=search(policy!=='knock',policy!=='chalk')
    move('sample',second)
  }
  move('bench')
  let parts=clue.parts
  if(policy==='elise')parts+=clue.brighter?1:-1
  const a=policy==='adjacent'?2:r.casks[base].age===1?parts:4-parts
  for(let i=0;i<4;i++)move(i<a?'a':'b')
  move('serve')
  const m=taste(g)
  assert.notEqual(m.remembered&&m.friend,true)
  if(['both','recover'].includes(policy))assert.ok(m.remembered)
  if(policy==='elise')assert.ok(m.friend)
  return {scans,jeanne:+m.remembered,elise:+m.friend,miss:+(!m.friend&&!m.remembered),swaps:+g.bonus}
}
const table={}
for(const choice of ['give','keep']){
  for(const policy of policies){
    const tally={jeanne:0,elise:0,miss:0,swaps:0,scans:0}
    for(let k=0;k<n;k++){
      const g=startLost({...souvenir(null,k%6+1),choice,medal:policy==='recover'},20000+k)
      const v=visit(g,policy)
      for(const key in v)tally[key]+=v[key]
    }
    assert.equal(tally.jeanne+tally.elise+tally.miss,n)
    table[choice+' '+policy]={...tally,scans:tally.scans/n}
  }
}
console.table(table)
console.log({attempts:n*policies.length*2,reloads})

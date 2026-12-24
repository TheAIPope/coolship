// Only a trial glass. The quantities are equal shares in the existing blend
// preview, never withdrawn from the 240 L of beer. Record a memory on commit.
import {preview} from './sim.js'
const here=r=>r.step==='decision'&&r.s.turn===0&&!r.s.firstGlass
const partner=id=>id===1||id===3
export function drawTaste(r){
  if(!here(r)||r.trial)return false
  r.trial={pours:0,tasted:[],partner:0}
  return true
}
export function mixTaste(r,id){
  const t=r.trial
  if(!here(r)||!t||t.ready||!partner(id)||id===t.partner)return false
  t.pours++
  t.partner=id
  if(!t.tasted.includes(id))t.tasted.push(id)
  return true
}
export function plainTaste(r){
  if(!here(r)||!r.trial?.partner||r.trial.ready)return false
  r.trial.partner=0
  return true
}
export function trialGlass(r,id=r.trial?.partner){
  return preview(r.s,partner(id)?{4:10,[id]:10}:{4:10})
}
export function rememberTaste(r){
  if(!here(r)||!partner(r.trial?.partner)||r.trial.ready)return false
  r.trial.ready=true
  return true
}
export function keepMemory(run,keep){
  const t=run.trial
  if(!t?.ready||!partner(t.partner)||run.s.firstGlass)return
  const notes=trialGlass(run).notes
  const s=run.s
  s.firstGlass={partner:t.partner,keep,notes,hero:run.hero??0}
  const note='Winter 1900 · My first glass. Equal parts 04 and 0'+t.partner+'. '+notes
  s.barrels[3].history.unshift(note)
  s.house.people[run.hero??0].journal.unshift(note)
}

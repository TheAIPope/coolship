import {glassKey} from './house.js'
import {seasons} from './sim.js'
import {readPass,writePass} from './pass-game.js'

const date=t=>seasons[t%4]+' '+(1900+Math.floor(t/4))
const numbered=n=>Number.isInteger(n)&&n>=1&&n<=6
const lessonTerms=kept=>kept?{name:'Fresh eyes',bonus:20}:{name:'Familiar glass',bonus:60}
const named=v=>typeof v==='string'&&v.trim()
const lessons=s=>Array.isArray(s.house?.passLessons)?s.house.passLessons:[]

// A career lends names to the exercise. Neither the character holding the
// glass nor their location changes who can teach the next generation.
export function passContext(s,slot=''){
  const {people,leader}=s.house
  const {generation,master,heir:apprentice}=s.family
  const from=people[leader].name
  const to=apprentice||people[leader===2?1:2].name
  // Use the exact same name matching as passKeys, including custom heirs.
  const heir=people.findIndex(p=>p.name===to||p.name+' De Smet'===to)
  const enrolled=!!apprentice&&heir!==leader
  const vintage=s.regular?.favourite?.name||s.releases?.[0]?.name||'Market Morning'
  const stock=s.barrels.filter(b=>b.liters>0&&numbered(b.id))
  const barrel=stock.find(b=>b.heart)||stock.find(b=>named(b.name))
  const id=barrel?.id||3,oak=barrel?.name||barrel?.batch||'Old Chapel'
  const stamp=JSON.stringify([slot,s.seed,generation,master,leader,from,heir,apprentice,to,vintage,id,oak,barrel&&glassKey(barrel)])
  const taught=lessons(s).find(v=>v?.generation===generation)
  return {from,to,leader,heir,vintage,oak,id,stamp,enrolled,taught:taught?{...taught}:null}
}

// Accept only a victory replayed by the room's validated move reader.
// Teaching records a lesson, not one of the career's three original exams.
export function sealPass(s,stamp,g,slot=''){
  const c=passContext(s,slot)
  if(c.stamp!==stamp)throw Error('This family or vintage changed. Start again from the family book.')
  if(!c.enrolled)throw Error('Name an apprentice before sharing a lesson.')
  if(c.taught)throw Error('This generation has already passed on a lesson.')
  const win=g?.phase==='result'&&g.won===true&&g.id===c.id&&readPass(writePass(g))
  if(!win?.won||win.birthday||win.kept!==g.kept||win.mark!==g.mark)
    throw Error('Keep the promise before passing on a lesson.')
  const {from,to,leader,heir,vintage,oak,id}=c
  const {name,bonus}=lessonTerms(g.kept)
  const record={from,to,leader,heir,generation:s.family.generation,vintage,oak,id,name,bonus,
    kept:g.kept,round:g.round,mark:g.mark,turn:s.turn,used:null}
  // A custom apprentice joins the permanent roster only on succession.
  if(heir<0)record.next=s.house.people.length
  s.house.passLessons=[...lessons(s),record]
  const note=from+' taught '+to+' “'+name+'” with '+oak+'.'
  s.log.unshift(date(s.turn)+' · '+note)
  return note
}

// Oldest first if a later generation eventually trains the same person.
// A role change cannot move a lesson to another family member. A custom
// recipient has to join the roster at the next actual handover.
function recipient(s,v){
  if(!v||v.used!==null||typeof v.kept!=='boolean'||!Number.isSafeInteger(v.generation)||
     v.generation<1||v.generation>s.family.generation)return
  const t=lessonTerms(v.kept)
  if(t.name!==v.name||t.bonus!==v.bonus)return
  const custom=v.heir===-1,id=custom?v.next:v.heir
  if(!Number.isSafeInteger(id)||id<0||id===v.leader)return
  if(custom&&v.generation===s.family.generation)return
  const p=s.house.people[id]
  if(p&&(v.to===p.name||!custom&&v.to===p.name+' De Smet'))return id
}
export function activePass(s){
  const v=lessons(s).find(v=>recipient(s,v)===s.house.active)
  return v?{...v}:null
}
export function pendingPass(s){
  const v=lessons(s).find(v=>recipient(s,v)!==undefined)
  return v?{...v}:null
}

// Called synchronously only after the guarded Adèle sale succeeded.
export function redeemPass(s,v){
  const i=lessons(s).findIndex(r=>r.generation===v.generation&&recipient(s,r)===s.house.active)
  if(i>=0)s.house.passLessons[i]={...s.house.passLessons[i],used:s.turn}
}

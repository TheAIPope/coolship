// The name on the cellar keys is separate from the person holding the glass.
// People keep their array positions. Letters refer to these, never to a name.
export const founders=[
  {name:'Henri', born:1836, kin:'Grandfather', role:'Brewer', room:-1, gift:'Long memory',
    voice:'My father wrote the date on a hoop. I write it twice. Once for me, once for whoever comes next.',
    talent:'Senses how a barrel might change over the coming year.'},
  {name:'Émile', born:1858, kin:'Son', role:'Cellar master', room:1, gift:'Head for figures',
    voice:'The cooper takes his payment in cash. I try to keep a little of our finest beer back all the same.',
    talent:'Estimates how much upkeep a single cask could cover.'},
  {name:'Marie', born:1879, kin:'Granddaughter', role:'Blender', room:3, gift:'A second glass',
    voice:'The others laugh when I bring two glasses down here. I want to know which casks get along.',
    talent:'Finds a promising partner for a barrel at the bench.'}
]
export const duties=[
  {name:'Cellar rounds',help:'Watch a cask and leave a seasonal observation.',room:0},
  {name:'Host the taproom',help:'Earn Fr 10 per season from visitors.',room:3},
  {name:'Study the ledger',help:'Earn 1 XP per season with the old books.',room:1}
]
export const skills=[
  {name:'Shared fire',path:'Brewer',help:'Save Fr 20 per cask when you fill two or more together.',icon:'brew'},
  {name:'A smaller hearth',path:'Brewer',help:'Save another Fr 20 per cask on every brew, even a single fill.',icon:'brew'},
  {name:'Orchard friend',path:'Cellar',help:'Pay Fr 25 less for fruit at the market.',icon:'cherry'},
  {name:'Bottle return',path:'Cellar',help:'Pay a third less for glass and corks on house releases.',icon:'cellar'},
  {name:'House signature',path:'Blender',help:'Earn 5% more for blends of two or more casks.',icon:'blend'},
  {name:'A name abroad',path:'Blender',help:'Earn 12% instead of 5% on blends scoring 80 or more.',icon:'star'}
]
export const steps=[0,4,11,22,38]
export const level=p=>steps.filter(n=>p.xp>=n).length
export const points=p=>level(p)-1-p.skills.length
export const who=s=>s.house.people[s.house.active]
export const trained=(s,i)=>!!s.house&&who(s).skills.includes(i)
export const nameOf=(s,i=s.house.active)=>s.house.people[i].name
const date=t=>['Winter','Spring','Summer','Autumn'][t%4]+' '+(1900+Math.floor(t/4))
export const short=id=>'#'+String(id).padStart(2,'0')
function person({name,room},i){
  return {name,room,station:null,skills:[],xp:0,journal:[],duty:0,events:{},specialty:i}
}
export function household(s){
  if(s.house)return s
  const master=s.family.master
  const leader=founders.findIndex(p=>p.name===master||p.name+' De Smet'===master)
  const people=founders.map(person)
  if(leader<0)people.push(person({name:master,room:-1},2))
  const active=leader<0?people.length-1:leader
  s.house={people,active,leader:active}
  people[active].room=-1
  return s
}
export function passKeys(s,master){
  const h=s.house
  const next=h.people.findIndex(p=>p.name===master||p.name+' De Smet'===master)
  if(next<0)h.people.push(person({name:master,room:-1},2))
  h.leader=next<0?h.people.length-1:next
  h.active=h.leader
  who(s).room=-1
  who(s).station=null
}
export function switchTo(s,id,station){
  if(!Number.isInteger(id)||!s.house.people[id])throw Error('Choose a member of the family.')
  if(station){
    const outgoing=who(s)
    outgoing.room=station.room
    outgoing.station=station
  }
  s.house.active=id
  return who(s)
}
export function assign(s,id,duty){
  if(!Number.isInteger(id)||!s.house.people[id]||!Number.isInteger(duty)||!duties[duty])throw Error('Choose a person and a task.')
  const h=s.house
  if(duty===1&&h.people.some((p,i)=>i!==id&&p.duty===1))throw Error('The taproom already has a host.')
  h.people[id].duty=duty
}
function write(s,p,text){
  p.journal.unshift(date(s.turn)+' · '+text)
  p.journal.length=Math.min(50,p.journal.length)
}
export function gain(s,event,xp,text,p=who(s)){
  if(p.events[event]===s.turn)return 0
  p.events[event]=s.turn
  const before=level(p)
  const earned=Math.min(steps.at(-1)-p.xp,xp)
  p.xp+=earned
  write(s,p,text+(earned?'  +'+earned+' XP':''))
  if(level(p)>before)write(s,p,'Reached level '+level(p)+'. A craft point to spend.')
  return earned
}
export function spend(s,i){
  const p=who(s)
  if(!Number.isInteger(i)||!skills[i]||p.skills.includes(i))throw Error('Choose a new skill.')
  if(points(p)<1)throw Error('Earn a craft point first.')
  if(i%2&&!p.skills.includes(i-1))throw Error('Learn '+skills[i-1].name+' first.')
  p.skills.push(i)
  write(s,p,'Learned '+skills[i].name+'.')
}
export const brewCost=(s,base,n)=>n*(base-(trained(s,0)&&n>=2?20:0)-(trained(s,1)?20:0))
export const fruitCost=s=>s.offer?Math.max(0,s.offer.cost-(trained(s,2)?25:0)):0
export const premium=(s,score,mixed)=>mixed&&trained(s,4)?(score>=80&&trained(s,5)?12:5):0

// Credit is for a particular person, season and fill. The cellar's profile
// can already exist when a second family member takes their first sip.
export function glassKey(b){return [b.oakId??b.id,b.fills,b.lot??'-'].join('/')}
export function tasters(s,b){
  return b.voices?.turn===s.turn&&b.voices.key===glassKey(b)?b.voices.ids:[]
}
export function glass(s,b,id=s.house.active){
  return tasters(s,b).includes(id)
}
export function listen(s,b,note){
  if(glass(s,b))return
  const id=s.house.active,p=who(s)
  if(!b.voices||b.voices.key!==glassKey(b)||b.voices.turn!==s.turn)b.voices={turn:s.turn, key:glassKey(b),ids:[]}
  b.voices.ids.push(id)
  const previously=p.events.tasting===s.turn
  gain(s,'tasting',2,'Drew a glass from '+short(b.id)+'. '+note)
  if(previously)write(s,p,short(b.id)+' · '+note)
  if(b.voices.ids.length===3 && !s.house.table){
    s.house.table={turn:s.turn,id:b.id,who:[...b.voices.ids],batch:b.batch}
    for(const i of b.voices.ids)gain(s,'table',2,'Three glasses at '+short(b.id)+'. We finally tasted together.',s.house.people[i])
    const line=date(s.turn)+' · Three glasses of '+b.batch+' around one table. '+b.voices.ids.map(i=>nameOf(s,i)).join(', ')+'.'
    b.history.unshift(line)
    s.log.unshift(line)
  }
}
export function assignSeason(s){
  const h=s.house, stock=s.barrels.filter(b=>b.liters)
  let tips=0
  h.people.forEach((p,i)=>{
    if(h.active!==i){
      p.room=duties[p.duty].room
      p.station=null
    }
    if(p.duty===1){
      tips+=10
      p.report='The taproom brought in Fr 10.'
    }else if(p.duty===2){
      const n=gain(s,'study',1,'Spent the evening with the family ledger.',p)
      p.report=n?'Studied the ledger. +1 XP':'Finished the family ledger.'
    }else if(stock.length){
      const b=stock[(s.turn+i)%stock.length],t=b.profile
      const observation=t[6]>=82?'A long finish. Try it on its own.':t[0]>72?'Sharp today. Find a gentler partner.':t[2]>65?'Bright fruit in the glass.':b.age<4?'Still young. I’d come back later.':'Worth trying at the bench.'
      p.report=short(b.id)+' · '+observation
    }else p.report='The racks are empty.'
  })
  s.cash+=tips
  return tips
}

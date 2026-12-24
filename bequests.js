import {identity} from './cooper.js'

const delays = [1, 4, 8]
const stamp = turn => ['Winter','Spring','Summer','Autumn'][turn % 4] + ' ' + (1900 + Math.floor(turn / 4))
const rack = b => '#' + String(b.id).padStart(2, '0')
const traits = ['Acidity','Funk','Fruit','Oak','Sweetness','Dryness','Complexity']
const person = (s, i) => Number.isInteger(i) && s.house?.people[i]

// The rack number can change. The wood, fill and two people identify the promise.
function current(s,b) {
  const p = b?.promise
  return p && b.liters && p.oakId === identity(b) && p.fill === b.fills && p.lot === (b.lot ?? null) &&
    person(s,p.from) && person(s,p.to) && p
}
export const pending = s => s.barrels.filter(b => current(s,b)).sort((a,b) => a.promise.due - b.promise.due)

function filled(s,id) {
  const b = s.barrels.find(b => b.id === id)
  if (!b?.liters) throw new Error('Choose a filled barrel.')
  return b
}
function record(s,b,line) {
  const entry = stamp(s.turn) + ' · ' + rack(b) + ' · ' + line
  b.history.unshift(entry)
  s.log.unshift(entry)
}
function suggested(b) {
  if (b.profile[0] >= 76) return 'I nearly gave up on this one. I want you to be the judge.'
  if (b.age >= 12) return 'This was the one I saved for myself. I’d rather you chose its fate.'
  if (b.fruit || b.profile[2] >= 65) return 'It smells like the orchard above the house. I hope you find it there too.'
  return 'I’ve tied my best glass to the hoop. The first pour is yours.'
}
export function guard(s,b) {
  const p = current(s,b)
  if (p) throw new Error(rack(b)+' is reserved for '+person(s,p.to).name+'. Visit the letter on the barrel.')
}
export function promise(s,id,to,delay,text='') {
  const b = filled(s,id), from = s.house?.active
  guard(s,b)
  if (!person(s,from) || !person(s,to) || from === to) throw new Error('Choose another family member.')
  if (!delays.includes(delay)) throw new Error('Choose a date for the letter.')
  if (typeof text !== 'string' || text.trim().length > 180) throw new Error('Write up to 180 characters.')
  // Keep a copy of the signature and profile, even if the names change later.
  const p = b.promise = {
    from, to, turn:s.turn, due:s.turn+delay, oakId:identity(b), fill:b.fills, lot:b.lot ?? null,
    author:person(s,from).name, recipient:person(s,to).name, text:text.trim() || suggested(b), profile:b.profile.slice()
  }
  record(s,b,p.author+' set aside '+b.liters+' L for '+p.recipient+'. Open the letter in '+stamp(p.due)+'.')
  return p
}

// Give voice to the largest change since the writer left the letter. Regular
// samples taken by the rest of the family never move this point of comparison.
const impressions = [
  ['The sharp edge has softened. I can take my time with this glass.', 'That first sip makes my cheeks draw in. I’d try it with a softer cask.'],
  ['The scent of the stable has faded into the background.', 'It smells like the hayloft after rain. I’d know this cellar anywhere.'],
  ['I have to search for the orchard fruit now.', 'There’s a basket of ripe fruit in the glass. I can smell it from here.'],
  ['The taste of the wood has fallen away.', 'The oak comes through even after I set down the glass.'],
  ['The sweetness has lifted. I can taste what was hiding underneath.', 'There’s a thread of honey running through it now.'],
  ['A little more softness stays behind after each sip.', 'My tongue goes dry at the finish. I’m already thinking about the next sip.'],
  ['The finish fades sooner than the old note suggests. I’d look for a partner for this one.', 'I set the glass down a minute ago. I’m still finding new things in it.']
]
function compare(then,now) {
  const changes = now.map((value,i) => ({i, trait:traits[i], before:then[i], after:value, delta:value-then[i]}))
    .sort((a,b) => Math.abs(b.delta) - Math.abs(a.delta))
  const {delta,i} = changes[0]
  const message = Math.abs(delta) < 4 ? 'We could have drawn these two glasses on the same evening. I’d keep listening.'
    : impressions[i][Number(delta > 0)]
  return {changes,message}
}

export function unseal(s,id) {
  const b = filled(s,id), note = current(s,b)
  if (!note) throw new Error('There’s no sealed letter on this fill.')
  if (s.house.active !== note.to) throw new Error('Only '+person(s,note.to).name+' can open this letter.')
  if (s.turn < note.due) throw new Error('Come back in '+stamp(note.due)+'.')
  const result = compare(note.profile,b.profile)
  delete b.promise
  const {author,recipient,text,turn}=note
  b.dedications??=[]
  b.dedications.push({author,recipient,text,turn,id})
  record(s,b,'“'+note.text+'” — '+note.author+' to '+note.recipient+', '+stamp(note.turn)+'.')
  record(s,b,person(s,note.to).name+' broke the seal. “'+result.message+'”')
  return {note,...result}
}
export function cancel(s,id) {
  const b = filled(s,id), note = current(s,b)
  if (!note || s.house.active !== note.from) throw new Error('Only the writer can take back a letter.')
  delete b.promise
  record(s,b,note.author+' took back the unopened letter for '+note.recipient+'. The cask is free again.')
}

export function legacyNotes({game,show,esc,act,row,foot,commit,date,icon,$,onUnseal}) {
  const name = (s,i) => esc(person(s,i).name)
  const stampArt = '<i class="bequest-wax" aria-hidden="true">'+icon('wheat')+'</i>'
  const choice = (field,value,label,checked) => `<label>
    <input type="radio" name="bequest-${field}" value="${value}" ${checked?'checked':''}>
    <span>${label}</span></label>`

  function letterRow(b) {
    const s = game(), p = b.promise
    const status = s.turn < p.due ? 'Open in '+date(p.due)
      : s.house.active === p.to ? 'Break the seal' : 'Ready to open'
    return row('read-note:'+b.id,rack(b)+' · For '+name(s,p.to),status,stampArt,'bequest-link')
  }
  function barrelNote(b) {
    const s = game()
    if (!b.liters || !s.house) return ''
    if (current(s,b)) return letterRow(b)
    return row('write-note:'+b.id,'Leave a letter','Reserve this fill for someone in the family.',icon('mail'))
  }
  function inbox() {
    const letters = pending(game())
    return letters.length ? '<div class="bequest-inbox"><h3>Letters on the rack</h3>'+letters.map(letterRow).join('')+'</div>' : ''
  }
  function warning(s,amounts) {
    const locked = pending(s).filter(b=>amounts[b.id]>0)
    return locked.length ? '<small class="bequest-alert">Trial only · '+
      locked.map(b=>rack(b)+' reserved for '+name(s,b.promise.to)).join(', ')+'</small>' : ''
  }

  function write(id) {
    const s = game(), b = filled(s,id), {active,people} = s.house
    guard(s,b)
    const others = people.map((_,i)=>i).filter(i=>i!==active)
    show('Leave a letter',`
      <h3>${rack(b)} · ${esc(b.name||b.batch)}</h3>
      <fieldset class="bequest-options"><legend>For whom?</legend>
        ${others.map(i=>choice('to',i,name(s,i),i===others.at(-1))).join('')}
      </fieldset>
      <fieldset class="bequest-options"><legend>Open in</legend>
        ${delays.map(n=>choice('wait',n,date(s.turn+n),n===4)).join('')}
      </fieldset>
      <div class="bequest-paper">
        <label for="bequest-words">A few words for that day</label>
        <textarea id="bequest-words" maxlength="180" rows="4">${suggested(b)}</textarea>
        <div class="signed">${name(s,active)}</div>
      </div>
      <p>All ${b.liters} L will keep aging. The family can taste this fill, but only the reader can open it for bottling. You may take your letter back.</p>
      ${foot(act('cask:'+id,'Cancel'),act('seal-note:'+id,'Seal letter','gold'))}`,
      {back:'cask:'+id,art:'mail'})
  }

  function seal(id) {
    const target = Number($('input[name="bequest-to"]:checked').value)
    const delay = Number($('input[name="bequest-wait"]:checked').value)
    promise(game(),id,target,delay,$('#bequest-words').value)
    commit()
    read(id)
  }
  function read(id) {
    const s = game(), b = filled(s,id), p = current(s,b)
    if (!p) throw new Error('There’s no letter here.')
    const writer = s.house.active === p.from, reader = s.house.active === p.to
    const ready = s.turn >= p.due
    show('A sealed letter',`
      <div class="bequest-envelope">
        <small>${rack(b)} · ${date(p.turn)}</small>
        <strong>For ${esc(p.recipient)}</strong>
        <span>From ${esc(p.author)}</span>${stampArt}
      </div>
      <h3>${b.liters} L · ${esc(b.name||b.batch)}</h3>
      <p>${ready ? (reader?'The day has come. The first glass is yours.':'Switch to '+name(s,p.to)+' to break the seal.') :
        'Only '+name(s,p.to)+' can break the seal, from '+date(p.due)+' onward.'}</p>
      <small>Until then, you can taste and try blends. Keep this fill intact.</small>
      ${writer?act('take-back:'+id,'Take back letter','plain'):''}
      ${foot(act('cask:'+id,'Visit barrel'),reader && ready?act('open-note:'+id,'Break seal','gold'):
        act('family','Family','gold'))}`,{back:'cask:'+id,art:'mail'})
  }
  function takeBack(id) {
    const s = game(), b = filled(s,id), p = current(s,b)
    if (!p || s.house.active !== p.from) throw new Error('Only the writer can take back a letter.')
    show('Take it back?',`
      <p>${name(s,p.to)} won’t get this letter. You’ll be free to use all ${b.liters} L of ${rack(b)}.</p>
      ${foot(act('read-note:'+id,'Keep sealed'),act('recall-note:'+id,'Take back','danger'))}`,{back:'read-note:'+id})
  }
  function recall(id) {
    const s = game()
    cancel(s,id)
    commit()
    show('Letter returned',`<p>You slip the letter into your pocket. The family can use all of ${rack(filled(s,id))} again.</p>
      ${foot(act('cask:'+id,'Visit barrel','gold'))}`,{art:'mail'})
  }
  function open(id) {
    const s = game(), b = filled(s,id), result = unseal(s,id)
    const {note,message,changes} = result
    onUnseal?.(s,b,result)
    commit()
    show('The first glass',`
      <article class="bequest-paper bequest-reveal">
        <small>${date(note.turn)} · For ${esc(note.recipient)}</small>
        <p>${esc(note.text)}</p>
        <div class="signed">${esc(note.author)}</div>
      </article>
      <h3>${rack(b)} · ${date(s.turn)}</h3>
      <blockquote>${message}</blockquote>
      <div class="bequest-table">
        <span></span><span>Then</span><span>Now</span>
        ${changes.slice(0,3).map(c=>'<span>'+c.trait+'</span><span>'+c.before+'</span><b>'+c.after+'</b>').join('')}
      </div>
      <small>The next release from this fill will carry both names on the label. The letter stays in the barrel history.</small>
      ${foot(act('cask:'+id,'Visit barrel'),act('blend:'+id,'Try a blend','gold'))}`,{art:'mail'})
  }
  return {barrelNote,inbox,warning,actions:{
    'write-note':write, 'seal-note':seal, 'read-note':read, 'open-note':open,
    'take-back':takeBack, 'recall-note':recall
  }}
}

import {founders,skills,steps,duties,switchTo,who,spend,level,points,gain,assign,short,glass,tasters} from './house.js'
import {perspective,sample} from './sim.js'
import {rooms} from './estate.js'
import {station,resumeAt,locationIndex} from './scene.js'
import {portrait} from './medallion.js'
import {legacyNotes} from './bequests.js'

export function familyBook(ui){
  const {game,esc,show,act,foot,close,commit,history,date,play,row,icon,toast}=ui
  const notes=legacyNotes({...ui,onUnseal:(s,b,r)=>gain(s,'letter',3,'Opened a letter from '+r.note.author+' on '+short(b.id)+'. '+r.message)})
  const name=i=>esc(game().house.people[i].name)
  const lead=(h,i)=>h.leader===i?'Holds the keys':founders[i]?.kin||'Family'
  const pts=p=>points(p)+' craft point'+(points(p)===1?'':'s')
  const place=n=>rooms[n]?.name||'Barrel rack'
  const sampleCount=b=>b?tasters(game(),b).length:0
  const secondSip=q=>'<span class="finish-note"><b>Second sip</b> · '+esc(q.finish)+'</span>'
  function progress(p){
    const n=level(p), base=steps[n-1],top=steps[n]
    return `<div class="xp"><div class="split"><b>Level ${n}</b><small>${top?p.xp+' / '+top+' XP':'Mastery'} · ${pts(p)}</small></div>
       <div><i style="width:${top?(p.xp-base)*100/(top-base):100}%"></i></div></div>`
  }
  function start(){
    const s=game(),h=s.house, p=who(s), n=h.active, ready=h.people.reduce((a,p)=>a+points(p),0)
    const stock=s.barrels.filter(b=>b.liters)
    const b=stock.slice().sort((a,b)=>sampleCount(b)-sampleCount(a)||Number(b.id===4)-Number(a.id===4))[0]
    const count=sampleCount(b)
    const dedication=stock.find(q=>q.dedications?.length&&!q.promise)
    const joint=s.releases.findIndex(r=>r.letters?.length)
    const houseLot=s.lots?.findIndex(r=>r.letters?.length)??-1
    const familyPour=stock.find(q=>q.id===h.table?.id&&q.batch===h.table?.batch)||stock[0]
    const visit=h.people.map((q,i)=>{
      const current=i===n
      return `<article class="ancestor${current?' playing':''}">
        <button class="ancestor-view" data-a="kin:${i}" aria-label="${name(i)} · skills and diary">
          ${portrait(i)}
          <span class="generation">${lead(h,i)}</span>
          <strong>${name(i)}</strong>
          <span class="rank">Lv ${level(q)}${points(q)?' · +'+points(q):''}</span>
          <small>${place(current?locationIndex():q.room)}</small>
        </button>
        ${current?act('kin:'+i,'Playing','chosen'):`<button class="btn" data-a="take-seat:${i}" aria-label="Play as ${name(i)}">Switch</button>`}
      </article>`
    }).join('')
    show('The De Smet family',`
      <div class="book-date"><span></span> Pajottenland · ${date()} <span></span></div>
      <div class="lineage">${visit}</div>
      <small class="family-tip">Tap a portrait for skills and duties. Switching is free. You share one cellar and calendar.</small>
      ${ui.succession?.()||''}
      ${ui.legacy?.()||''}
      ${notes.inbox()}
      ${!h.table&&b?`<button class="table-invite" data-a="table:${b.id}">
        <span class="kin-kicker">Family tasting · ${count} / 3</span><strong>Three glasses</strong>
        <span>Taste ${short(b.id)} with three people this season. Each earns 2 bonus XP.</span>
        <em>${count?'Back to the table':'Pull up a chair'}</em></button>`:''}
      ${dedication?row('blend:'+dedication.id,'A label for two','Bottle some of '+short(dedication.id)+' to put both names on the label.',icon('blend')):
        houseLot>=0?row('inspect-lot:'+houseLot,'A label for two','Resting on the rack until '+date(s.lots[houseLot].due)+'.',icon('time')):
        joint>=0?row('archive:'+joint,esc(s.releases[joint].name),esc(s.releases[joint].signature)+' · Read the original letter',icon('mail')):
        h.table&&familyPour&&!stock.some(q=>q.promise)?`<button class="table-invite" data-a="write-note:${familyPour.id}">
        <span class="kin-kicker">A family tradition</span><strong>A label for two</strong>
        <span>Leave a letter on ${short(familyPour.id)}. When they open it, your next release from this barrel will carry both names.</span>
        <em>Write a letter</em></button>`:''}
      ${row('kin:'+n,name(n)+'’s craft',points(p)?pts(p)+' to spend':p.report||founders[p.specialty].talent,icon('star'))}
      ${h.table&&b?row('table:'+b.id,'Taste together','Compare three opinions on '+short(b.id)+'.',icon('flight')):''}
      ${row('journal:3','Passing the keys',esc(s.family.master)+' · Generation '+s.family.generation,icon('key'))}
      ${ready>points(p)?'<small>A gold + by a level means craft points are available.</small>':''}`,{art:'family'})
  }
  function kin(i){
    const s=game(),h=s.house,p=h.people[i],a=founders[p.specialty], current=i===h.active
    const age=founders[i]?1900+Math.floor(s.turn/4)-a.born:null
    show(name(i),`
      <div class="folio">${portrait(i)}
        <div><div class="kin-kicker">${lead(h,i)}${age?' · Age '+age:''}</div>
        <h2>${a.role}</h2><small>${place(current?locationIndex():p.room)}</small>${progress(p)}</div></div>
      <blockquote>${a.voice}</blockquote>
      ${!current?foot(act('take-seat:'+i,'Play as '+name(i),'gold')):''}
      <p><b>${a.gift}</b> · ${a.talent}</p>
      ${row('skills:'+i,'Craft skills',points(p)?pts(p)+' available':p.skills.map(k=>skills[k].name).join(' · ')||'Explore three paths.',icon('star'))}
      ${row('duties:'+i,'Seasonal work · '+duties[p.duty].name,p.report||duties[p.duty].help,icon('time'))}
      ${row('diary:'+i,'Personal diary',p.journal.length?p.journal[0]:'A fresh page.',icon('journal'))}
      ${i!==h.leader&&!s.family.heir?row('nominate:'+i,'Train as successor','Begin the three lessons together.',icon('key')):''}
      ${foot(act('family','Family portraits'))}`,{back:'family'})
  }
  function take(i){
    const s=game()
    const p=switchTo(s,i,station())
    close()
    resumeAt(p)
    commit()
    play('door')
    toast(p.name+' · '+founders[p.specialty].role+' · Level '+level(p))
  }
  function roles(i){
    const h=game().house, p=h.people[i]
    show('Seasonal work',`
      <h2>${name(i)}</h2>
      <p>Everyone keeps their task each season, even while you play as someone else. Assignments never use up beer.</p>
      ${duties.map((d,k)=>{
        const host=k===1&&h.people.find((q,j)=>i!==j&&q.duty===1)
        return row('assign:'+(i*10+k),d.name,d.help,host?'Taken':k===p.duty?'✓':'',k===p.duty?'chosen':'')
      }).join('')}
      ${p.report?'<blockquote>'+esc(p.report)+'</blockquote>':''}`,{back:'kin:'+i,art:'time'})
  }
  function craft(i){
    const h=game().house,p=h.people[i], current=h.active===i
    show(name(i)+'’s craft',`
      ${progress(p)}
      <p>Each new level gives one point. Choose four of the six skills over a career. Benefits apply when playing as ${name(i)}.</p>
      <details class="xp-list"><summary>How to earn XP</summary><p>First tasting and harvest each season earn 2 XP each. Brewing, bottling and opening a family letter earn 3 each. Blind tasting earns 1 or 2. Farm work and ledger study earn 1 each.</p></details>
      ${!current?foot(act('take-seat:'+i,'Play as '+name(i),'gold')):''}
      ${[0,2,4].map(k=>`<article class="skill-path"><h3>${icon(skills[k].icon)} ${skills[k].path}</h3>
         ${[k,k+1].map(id=>{
           const item=skills[id],has=p.skills.includes(id),locked=id%2&&!p.skills.includes(k)
           const can=current&&!has&&!locked&&points(p)
           return `<button class="ability ${has?'learnt':''}" data-a="study:${id}" ${can?'':'disabled'}>
             <i>${has?'✓':id%2+1}</i><span><b>${item.name}</b><small>${item.help}</small></span>
             ${can?'<em>Learn</em>':''}</button>`
         }).join('')}</article>`).join('')}`,{art:'star',back:'kin:'+i})
  }
  function study(k){
    const s=game(), p=who(s), skill=skills[k]
    show('Spend a craft point?',`
      <h2>${skill.name}</h2><p>${skill.help}</p><small>${name(s.house.active)} will have ${points(p)-1} left. This choice is permanent.</small>
      ${foot(act('skills:'+s.house.active,'Go back'),act('learn:'+k,'Learn skill','gold'))}`,{art:skill.icon})
  }
  function table(id,again){
    const s=game(),b=s.barrels[id-1],h=s.house, count=sampleCount(b)
    const done=count>=3&&h.table?.turn===s.turn&&h.table?.id===id&&h.table?.batch===b.batch
    show('Three glasses',`
      <div class="split"><h2>${short(id)} · ${esc(b.name||b.batch)}</h2><b>${count} / ${h.people.length}</b></div>
      <p>Tap a portrait to taste as that person. Tap their portrait again for the finish.</p>
      <div class="table-seats">${h.people.map((p,i)=>{
        const q=glass(s,b,i)?perspective(s,b,i):null
        return `<article class="opinion ${i===h.active?'speaking':''}">
          <button data-a="sip:${i*10+id}" aria-label="Taste as ${name(i)}">${portrait(i)}
          <span><b>${name(i)}</b><small>${founders[p.specialty].gift}${i===h.active?' · You':''}</small>
          ${q?'<span class="quote">'+esc(q.sip)+(again===i?secondSip(q):'')+' '+esc(q.text)+'</span>':'<em>Taste as '+name(i)+'</em>'}</span></button>
          ${q?.amounts?act('partners:'+id,'Try this pair','plain'):''}
        </article>`
      }).join('')}</div>
      ${done?'<div class="together">'+icon('star')+'<span><b>A seat for everyone</b><small>Three glasses together · 2 bonus XP each.</small></span></div>':!h.table?'<small>Finish with three family members this season for 2 bonus XP each.</small>':''}
      ${foot(act('cask:'+id,'Visit barrel'),points(who(s))?act('skills:'+h.active,'Spend points','gold'):act('family','Family','gold'))}`,{art:'flight',back:'family'})
  }
  function sip(n){
    const id=n%10,i=Math.floor(n/10),s=game(), b=s.barrels[id-1]
    if(!b?.liters)throw Error('Choose a filled barrel.')
    const first=!s.house.table
    if(i!==s.house.active){
      switchTo(s,i,station())
      resumeAt(who(s))
    }
    const again=glass(s,b)
    if(!again)sample(s,id)
    commit()
    table(id,again?i:undefined)
    play(first&&s.house.table?'discovery':'pour')
  }
  function impression(b,again){
    const s=game(),i=s.house.active, q=glass(s,b)?perspective(s,b):null
    const title=name(i)+' · '+founders[who(s).specialty].gift
    return `<article class="kindred">${portrait(i)}<div><b>${title}</b>
      ${q?`<p class="sip-note">${esc(q.sip)}</p>
        ${again?secondSip(q):''}
        <small>${esc(q.text)}</small>`:
        '<small>First glass this season</small>'}</div></article>
    ${foot(act('sample:'+b.id,q?'Taste again':'Taste as '+name(i),q?'':'gold'),act('blend:'+b.id,'Blend / release',q?'gold':''))}
    <div class="taste-tools">
      ${act('table:'+b.id,icon('flight')+' Three glasses')}
      ${act('reminder:'+b.id,icon('time')+' '+(b.remind!=null?'Edit reminder':'Set reminder'))}
    </div>
    ${b.remind!=null?'<small>Reminder · '+date(b.remind)+'</small>':''}
    ${q?.amounts?act('partners:'+b.id,'Try this pair','plain'):''}`
  }
  return {notes,impression,actions:{
    ...notes.actions,family:start,'spot-portraits':start,kin,'take-seat':take,table,sip,skills:craft,study,duties:roles,
    assign:n=>{const i=Math.floor(n/10);assign(game(),i,n%10);commit();kin(i)},
    learn:k=>{const s=game();spend(s,k);commit();play('discovery');craft(s.house.active);toast('Learned '+skills[k].name)},
    diary:i=>{const p=game().house.people[i];show(name(i)+'’s diary',p.journal.length?history(p.journal):'<p>My first page. I’ll start with a glass from the cellar.</p>',{back:'kin:'+i,art:'journal'})},
  }}
}

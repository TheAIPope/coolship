import {serveable} from './service.js'
import * as sim from './sim.js'
import {current, match, standings, fulfill} from './letters.js'
export function village({game, trialFresh, caseLink, show, esc, act, foot, row, money, date, sign, commit, celebrate, toast, icon}) {
  function letter(){
    const s=game(), o=current(s)
    const quick=serveable(s)
    const brief=match(s,{},null)
    const stamp=o.done?'Delivered':o.standing?'Standing order':'Letter '+o.chapter
    show(o.done?'A reply from '+o.signed:'From '+o.signed,`
      <article class="correspondence">
        <div class="letterhead" style="--portrait:${o.patron}"></div>
        <div class="from">${o.place}<span>${stamp}</span></div>
        <h2>${o.title}</h2>
        <p>${o.done?o.reply:o.text}</p>
        <div class="signed">${o.person}</div>
      </article>
      ${o.done?`<p>A new letter will arrive in ${date(o.due+1)}.</p>`:`
        <div class="split"><h3>By ${date(o.due)}</h3><b>+${money(o.bonus)} · +${o.rep} ${icon('star')}</b></div>
        <div class="brief">${brief.goals.map(g=>`<span>${g.label}</span>`).join('')}</div>
        <small>${o.tip} Check the request at the blending bench.</small>`}
      ${quick?row('serve','Pour a glass for '+o.signed,'Try it with '+quick.goal.length+' pours · Samples are free',icon('flight')):''}
      ${foot(act('people','Neighbours'),o.done?act('journal:1','See releases','gold'):act('blend','Try a blend','gold'))}`,{art:'mail'})
  }
  function people(){
    const s=game()
    show('Neighbours',`
      <p>A letter arrives each winter. You have through autumn to deliver. Each neighbour will ask again on their next visit if you miss a year.</p>
      ${standings(s).map((p,index)=>`
        <div class="neighbour"><div class="cameo" style="--portrait:${index}"></div><div>
          <h3>${p.person}</h3><small>${p.place}</small><div class="seals">${'◆ '.repeat(p.trust)}${'◇ '.repeat(p.chapters-p.trust)}<small>${p.count} delivered</small></div>
        </div></div>
        <p class="next-visit">${p.nextTip}</p>`).join('')}
      ${foot(act('letter','This year’s letter','gold'))}`,{art:'mail',back:'letter'})
  }
  function racks(){
    const s=game(), {slots,lots,nextCost,used,free}=sim.storage(s),v=s.rackVisit
    const guestNote=v?v.due<=s.turn?'Six cases to collect':'Six cases until '+date(v.due):
      free?'Can you stack six cases for three neighbours?':'Room is full · Try a free rehearsal'
    show('Bottle room',`
      <div class="split"><h2>${used} of ${slots} racks full</h2><b>${money(s.cash)}</b></div>
      ${row('rack-shift',v?.due<=s.turn?'Pickup day':'The Last Rack',guestNote,icon('blend'))}
      ${caseLink('rack')}
      ${lots.length?lots.map((lot,i)=>`
        <button class="shelf" data-a="inspect-lot:${i}">
          <span class="bottles">${'<i></i>'.repeat(5)}</span>
          <span class="line">${esc(lot.name)}<small>${lot.bottles} bottles · ${lot.style}</small>
          <b>${s.turn>=lot.due?'Ready to open':date(lot.due)}</b></span>
        </button>`).join(''):v?'':`<p>The racks are empty. Select “Lay down” when reviewing a release to finish the beer here.</p>`}
      ${row('case-demo','Louise’s last case','Rehearse a birthday request',icon('mail'))}
      ${row('bottle-room','Visit the bottle room','Beyond the long cellar',icon('walk'),'world-only')}
      <p>Keep a batch for a year and host the release yourself. A little fruit or three ages of beer improve your odds. Once ready, bottles keep until you open them.</p>
      ${nextCost?row('build','Fit another rack','Keep '+(slots+1)+' batches at once.','<b>'+money(nextCost)+'</b>'):''}
      ${foot(act('cellar','Cellar'),act('blend','Try a blend','gold'))}`,{art:'blend'})
  }
  function inspect(index){
    const s=game(), lot=sim.storage(s).lots[index], n=lot.due-s.turn
    const r=n>0?null:sim.uncork(s,index)
    const o=current(s), fits=r&&match(s,r.amounts,r).ok
    show(n>0?'In the bottle':'Open a bottle',`
      <h2>${esc(lot.name)}</h2>
      <p>${lot.style} · ${lot.bottles} bottles · Laid down in ${date(lot.turn)}</p>
      <div class="aging">${[1,2,3,4].map(i=>`<span class="${i<=4-n?'complete':''}"></span>`).join('')}</div>
      ${r?`
        <blockquote>${r.note}</blockquote>
        <div class="stats"><span>${r.baseScore}<small>At bottling</small></span><span>${r.score}<small>Today</small></span><span>${sign(r.rep)}<small>Reputation</small></span></div>
        ${caseLink('lot',index)}
        ${fits?act('send-lot:'+index,'Send to '+o.signed+' · '+money(r.price+o.bonus),'gold send-lot'):''}
        ${foot(act('racks','Go back'),act('open-lot:'+index,'Sell · '+money(r.price),fits?'':'gold'))}`:`
        <blockquote>${lot.notes}</blockquote>
        <p>Still resting. Come back in ${date(lot.due)}, ${n===1?'one season':n+' seasons'} from now.</p>
        ${foot(act('racks','Back to the racks','gold'))}`}`,{art:'blend',back:'racks'})
  }
  function opened(index,deliver){
    const s=game(), o=current(s), r=sim.uncork(s,index)
    if(deliver&&!match(s,r.amounts,r).ok)throw new Error('Check this year’s request.')
    const msg=sim.openHouse(s,index)
    if(deliver)fulfill(s,o)
    commit()
    celebrate(s.releases[0],msg)
  }
  function build(){
    const s=game(), {nextCost}=sim.storage(s)
    show('A new rack',`<p>Spend ${money(nextCost)} to make room for another batch in the bottle room? Future generations keep this addition.</p>
      ${foot(act('racks','Cancel'),act('expand',s.cash<nextCost?'Need more cash':'Fit the rack','gold',s.cash<nextCost))}`,{back:'racks'})
  }
  return {letter,people,racks,build,'inspect-lot':inspect,'open-lot':i=>opened(i,false),'send-lot':i=>opened(i,true),
    expand:()=>{if(!trialFresh())return toast('Your brewery changed. Reload to see the new racks.');const msg=sim.extend(game());commit();racks();toast(msg)}}
}

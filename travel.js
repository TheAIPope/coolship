import {streetPose,visitorPose} from './street.js'
import {rooms,collect,countFinds,complete} from './estate.js'
import * as cooper from './cooper.js'
import {locationIndex,streetDoor,explore,clearGuide,followTo,stopWalk,findInRoom} from './scene.js'
import {bottlePose} from './walk.js'
import {valvePose,pan} from './transfer.js'
import {outlook} from './sim.js'
import {aisleView} from './long-cellar.js'
import {foudres} from './foeders.js'

export function journeys({game, $, show, close, esc, icon, act, row, foot, commit, date, money, toast, play, history, toggleSound}) {
  const mapEnabled=()=>!document.body.classList.contains('fallback')
  function stroll(index){
    const [to,look]=[
      [[0,5],[0,2,1]],
      [[.3,4.5],[0,2.5,0]],
      [valvePose.slice(0,2),pan],
      [[.16,1.5],[0,1.5,-1.4]]
    ][index]
    if(!followTo(index,to,look))toast('Take a step into the aisle and try again.')
  }
  function go(index,pose) {
    if(!mapEnabled())return
    close()
    explore(true,index,pose??(index===2?valvePose:undefined))
    play('door')
  }
  function cellarRoute(z){
    if(locationIndex()!==0)return
    const toward=z>38
    if(!followTo(0,toward?[-.45,z]:[0,z],toward?[1.26,1.73,44.78]:[0,1.55,9])){
      toast('Step into the aisle and try again.')
    }
  }
  function walkMarket(back=false){
    close()
    const to=back?[.76,-.46]:streetPose.slice(0,2)
    const look=back?[0,1.51,-1.5]:[8.33,1.42,2.67]
    if(locationIndex()===-1)explore(true,3,[1.93,-.81,-1.50,-.108])
    if(!followTo(3,to,look))toast('Step into the aisle and try again.')
  }
  function frontDoor(){
    const open=streetDoor()
    if(open===null)return toast('Take a step away from the doorway first.')
    const btn=$('[data-a="spot-street"]')
    if(!btn)return
    const label=open?'Close front door':'Open front door'
    btn.setAttribute('aria-label',label)
    btn.querySelector('span').textContent=label
    play(open?'bell':'door')
  }
  function map(){
    const s=game(), index=locationIndex()
    const movement=matchMedia('(pointer: coarse)').matches?'Left stick to move, right to look.':'WASD to move, drag to look.'
    show(`Maison De Smet <small class="map-date">${date()}</small>`,`
      <div class="map-layout">
        <div class="map-site">
          <div class="split map-top"><h3>Fast travel</h3><small>Select a room</small></div>
          <div class="map-art">${rooms.map((r,n)=>`
            <button data-a="visit:${n}" class="place ${r.id} ${index===n?'here':''}" aria-label="Fast travel to ${r.name}" ${index===n?'aria-current="location"':''}>
              <span>${r.name}${index===n?'<small>You are here</small>':''}</span>
            </button>`).join('')}
          </div>
        </div>
        <div class="map-options">
          ${row(index<0?'visit:0':'close',index<0?'Walk from the cellar':'Keep walking',`Use doors and stairs or select a walking icon. ${movement}`,icon('walk'),'map-walk')}
          ${row('keepsakes','Lucie’s keepsakes',complete(s)?'Lucie’s Vigil unlocked':'Unlock Lucie’s brew.',`<b>${countFinds(s)} / 4 found</b>`)}
          <div class="map-extras">
            ${row('bottle-room','Bottle room','Fast travel<span> to the racks</span>',icon('blend'))}
            ${row('aisle','Long cellar','Fast travel<span> beyond the arch</span>',icon('cellar'))}
            ${row('street','Market lane','Fast travel<span> to Léa’s stall</span>',icon('market'))}
            ${row('first-day','First Day','Replay<span> the opening · Keeps your save</span>',icon('journal'),'world-only')}
          </div>
          ${foot(act('return','Return to rack'),act('advance','Next season'))}
        </div>
      </div>`,{art:'map'})
  }
  function foeder(number){
    const f=foudres.find(b=>b.number===number)
    if(!f)return
    show('Foeder '+number,`
      <small>De Smet · ${f.volume} hL · The long cellar</small>
      <blockquote>${esc(f.entry)}</blockquote>
      <p>The neighbours rent these great oak vats. The six barrels by the blending bench are yours.</p>
      ${foot(act('rack-view','Oak rack'),act('close','Keep walking','gold'))}`,{art:'journal'})
  }
  function keepsakes(){
    const s=game(), found=countFinds(s)
    const marie=s.releases.find(r=>r.tribute)
    show('Lucie’s keepsakes',`
      <div class="split"><h3>Four rooms, one night</h3><b>${found} / 4</b></div>
      <p>${complete(s)?'You have all four pieces. Lucie’s Vigil is yours to brew on any coolship night.':marie&&s.keepsakes?.taproom==null?'Grandad found a note inside the label. “Marie, if you want my winter brew, start with the ace of hearts above the taproom sideboard.”':'Grandmother Lucie left a keepsake in each room. Find all four to unlock her winter brew.'}</p>
      ${rooms.map((r,i)=>{
        const done=s.keepsakes?.[r.id]!=null
        return `<div class="relic-row">
          ${icon(done?r.art:'spark')}<span><b>${done?r.object:r.name}</b><small>${done?'Found in '+date(s.keepsakes[r.id]):r.clue}</small></span>
          <button data-a="${done?'memory':'hint'}:${i}" aria-label="${done?'Read about '+r.object:'Show me in the '+r.name}">${done?'Read':'Show me'}</button>
        </div>`
      }).join('')}
      ${found<4?'<small>Look for a glint and tap it up close. Show me walks you to the object.</small>':''}
      ${foot(act('map','Brewery map'),complete(s)?act('brew','Visit coolship','gold'):act('close','Keep looking','gold'))}`,{art:'key'})
  }
  function hint(i){
    const near=[[-1.51,9.17],[-3.28,-3.48],[3.32,.03],[-3.24,3.21]][i]
    close()
    if(locationIndex()<0)explore(true)
    if(!findInRoom(i,near))toast('Take a step into the aisle and try again.')
  }
  function memory(i){
    const s=game(), r=rooms[i], done=complete(s)
    show(r.object,`<div class="relic-art">${icon(r.art)}</div>
      <small>${r.name} · ${date(s.keepsakes[r.id])}</small>
      <blockquote>${r.memory}</blockquote>
      ${done?`<h3>Lucie’s Vigil</h3><p>The dates match a line in the family ledger. A pale, fragrant brew they made for each other every winter. You can brew it now on a coolship night.</p>`:
        `<p>${countFinds(s)} of 4 keepsakes found.</p>`}
      ${foot(act('keepsakes','Family story'),done?act('brew','Visit coolship','gold'):act('close','Keep looking','gold'))}`,{art:'journal'})
  }
  function glimpse(index,story){
    if(index!==locationIndex())return
    const object=['A heavy brass key on a red cord.','An old watch on a fine chain.','The house bell still rings clear.','A playing card under glass.'][index]
    play(index===2?'bell':'clink')
    toast(object+(story?' Look again after the fair.':' Look again on a free walk.'))
  }
  function relic(index){
    if(index!==locationIndex())return
    if($('.mark.glint')?.classList.contains('distant'))return hint(index)
    const s=game()
    if(collect(s,index)){
      commit()
      play('discovery')
    }
    memory(index)
  }
  function wind(){
    const s=game(), forecast=outlook(s)
    const phrase=['The panes ring softly in the cold. You can see each breath in the loft.',
      'A few pale blossoms have slipped between the shutters. The swallows are back.',
      'The orchard is warm enough to smell from the roof. Léa’s ladder is out again.',
      'Wind drives the first leaves across the tiles. A frost might come early.'][s.turn%4]
    show('The weather dial',`<div class="dial">${icon('wind')}</div>
      <h2>${s.weather} · ${date()}</h2><blockquote>${phrase}</blockquote>
      ${row('calendar',date(s.turn+1)+' · '+forecast.weather,forecast.night?'A coolship night is coming. Keep an empty cask.':'A season for tasting and blending.',icon('time'))}
      ${foot(act('close','Stay here'),act('brew','Visit coolship','gold'))}`,{art:'wind'})
  }
  function cooperShop(){
    const s=game(), item=cooper.offer(s), storage=cooper.stores(s)
    const free=s.barrels.filter(b=>!b.liters)
    show('Jules’s workshop',`
      <div class="split"><h3>${date()}</h3><b>${money(s.cash)}</b></div>
      ${item?`<article class="oak-slip">
        ${icon('cellar')}
        <small>Cask N° ${item.oakId} · ${item.wood}</small>
        <h2>${item.name}</h2><p>Previously held ${esc(item.previous.toLowerCase())}</p>
        <p>${item.story}</p></article>
        <p>${item.description}</p>
        <small>Available this season.${item.discount?' Includes your '+money(item.discount)+' neighbour discount.':''}</small>
        ${foot(act('fit',s.cash<item.cost?'Need '+money(item.cost):'Choose a rack · '+money(item.cost),'gold',!free.length||s.cash<item.cost))}`:
        '<p>Jules will return with another cask next season.</p>'}
      ${!free.length?'<p>Every cask is full. Empty one before trading.</p>':''}
      <h3>In storage · ${storage.length}</h3>
      <p>Swap empty casks for free. Their names and histories stay with the wood. The chalk numbers mark positions on your rack.</p>
      ${storage.map((b,i)=>row('stored:'+i,'N° '+cooper.identity(b)+' · '+esc(b.name||b.wood),esc(b.previous),icon('cellar'))).join('')}`,{art:'cellar'})
  }
  function stored(i){
    const s=game(), b=cooper.stores(s)[i]
    show('Cask N° '+cooper.identity(b),`<h2>${esc(b.name||b.wood)}</h2>
      <p>${esc(b.wood)} · Last held ${esc(b.previous)}</p>
      ${b.memo?'<blockquote>'+esc(b.memo)+'</blockquote>':''}
      ${foot(act('fit:'+i,'Put on the rack','gold',!s.barrels.some(b=>!b.liters)))}
      ${history(b.history)}`,{back:'cooper'})
  }
  function fit(index){
    const s=game(), buy=index===undefined
    const item=buy?cooper.offer(s):cooper.stores(s)[index]
    show('Choose a rack',`<h2>${esc(item.name||item.wood)} · N° ${cooper.identity(item)}</h2>
      <p>${buy?'Buy this cask for '+money(item.cost)+'?':'Bring this cask back for free?'} Choose an empty cask to send to Jules for safekeeping.</p>
      ${s.barrels.filter(b=>!b.liters).map(b=>row(buy?'buy:'+b.id:'swap-oak:'+(index*10+b.id),'Rack '+b.id+' · '+esc(b.name||b.wood),'Store cask N° '+cooper.identity(b),buy?money(item.cost):'Swap')).join('')}`,{back:'cooper',art:'cellar'})
  }
  function place(id,index){
    const s=game()
    if(index==null)cooper.purchase(s,id)
    else cooper.swap(s,id,index)
    const b=s.barrels[id-1]
    commit()
    show('Home in the cellar',`<h2>${esc(b.name||b.wood)}</h2><p>Cask N° ${cooper.identity(b)} is on rack ${id}. Your other cask is safe at Jules’s workshop.</p>
      ${foot(act('cooper','Workshop'),act('cask:'+id,'Visit cask','gold'))}`,{art:'cellar'})
  }
  return {map,stroll,street:()=>go(3,streetPose),signboard:()=>go(3,visitorPose),
    plaque:()=>go(3,innerWidth>innerHeight?[8.43,-.57,2.09,.126]:[7.77,-.47,1.995,.16]),
    'street-walk':()=>walkMarket(false),'street-back':()=>walkMarket(true),'bottle-room':()=>go(0,bottlePose),
    'spot-street':frontDoor,'to-bond':()=>cellarRoute(bottlePose[1]),'spot-bond':()=>cellarRoute(bottlePose[1]),
    'to-aisle':()=>cellarRoute(34.8),halt:stopWalk,go,visit:go,foeder,aisle:()=>go(0,aisleView()),'rack-view':()=>go(0),keepsakes,hint,relic,memory,'spot-wind':wind,'tour-audio':toggleSound,
    'spot-cooper':cooperShop,cooper:cooperShop,stored,fit,buy:id=>place(id),'swap-oak':n=>place(n%10,Math.floor(n/10)),
    glimpse,'cancel-guide':clearGuide}
}

// A self-contained reference for players without a bottle on the shelf.
// Use the normal brewing functions, never the player's cask or saved seed.
import {newGame} from './sim.js'
import {beginNight,layDown,drawDawn,seal} from './night-watch.js'
import {pairDifference} from './night-pair.js'
import {notes} from './night-oak.js'

export function demoBottle(){
  const w=beginNight(newGame(1900).barrels[3],1903,+new Date(1902,0,2,19))
  let time=w.started
  for(const choice of [0,1,0]){
    layDown(w,choice,time)
    time=w.waiting.due
    drawDawn(w,time)
  }
  seal(w,'Cherry Sunday',time)
  return w
}

export function pairTable({esc,title,gold,quiet,icon}){
  function plan(menu,picked,practice,guest){
    const selected=menu[picked]
    if(!selected)return title('No sample left','This bottle has no record of its flavours.')+quiet('back','Back')
    const late=selected.legacy
    const choices=menu.map((o,i)=>{
      const caption=late?'Extra season':'Was '+esc(o.previous)
      return '<button class="oak-choice" data-little="swap:'+i+'" aria-pressed="'+(i===picked)+'"><strong>'+
        esc(o.name)+'</strong><span>'+caption+'</span></button>'
    }).join('')
    return title(late?'One more season':'Change one thing',late?
      'No recipe survives. Give a glass of the finished beer one extra season.':
      practice?'Change the recipe and taste both versions now.':'Repeat the recipe with one change. Taste both versions at dawn.')+
      '<div class="pair-options">'+choices+'</div>'+
      '<p class="pair-hint">'+esc(selected.hint)+'</p>'+
      (guest?gold('invite','Taste with '+guest):gold('lay-pair',practice?'Try this change':'Set aside until dawn'))+
      '<div class="little-links">'+(guest?quiet('solo','Taste solo'):quiet('invite','Invite family'))+quiet('back','Back to bottle')+'</div>'
  }
  function result(w,revisit,repeat=false){
    const pair=w.pair,r=w.reveals.at(-1)
    const pick=(key,treatment,note)=>{
      const selected=w.favorite===key
      const tag=selected?'My pick':key==='old'?'Original':'New pour'
      const body='<small>'+tag+'</small><strong>'+esc(treatment)+'</strong><span>'+esc(note)+'</span>'
      return revisit?'<div class="pair-pick" data-chosen="'+selected+'">'+body+'</div>':
        '<button type="button" class="pair-pick" data-little="pick:'+key+'" aria-pressed="'+selected+'">'+body+'</button>'
    }
    const guess=r.guess?'<div class="little-hunch">'+(r.matched?icon('star')+' You called it · '+esc(r.actual):
      'You picked '+esc(r.guess)+'. We found '+esc(r.actual)+'.')+'</div>':''
    const member=w.favorite==='old'?pair.label:w.label||'the new pour'
    return title(revisit?'Tasted together':'Which would you serve?')+
      '<div class="pair-flights">'+pick('old',pair.legacy?pair.label:pair.previous,pair.notes)+
      pick('new',pair.name,notes(w.vat))+'</div>'+
      '<p class="pair-hint">'+esc(pairDifference(w))+'</p>'+guess+
      (revisit?(w.favorite?'<small class="little-saved">You chose '+esc(member)+'.</small>':'')+gold('back','Back to the bottle'):
       w.favorite?gold('read',w.favorite==='old'?'Label the other bottle':'Label my favourite'):quiet('read','Skip the vote and label the new bottle'))+
      (revisit&&w.lesson?quiet('recount','Remember the wager'):repeat?quiet('retry','Try another change'):'')
  }
  function pairedPost(w){
    if(!w.pair||!w.favorite)return ''
    return w.favorite==='old'?
      'You chose “'+w.pair.label+'”. I went back for a second taste of it too. Which part of the old recipe should we never change?':
      'You chose “'+w.label+'”. I put the two glasses in front of the family. The first one empty was yours.'
  }
  return {plan,result,pairedPost}
}

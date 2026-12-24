// The prediction and the serving vote are separate decisions. Let the two
// physical glasses and their left/right buttons agree throughout a tasting.
import {portrait} from './medallion.js'
import {question,recall,relatives,verdict,treatment} from './mentor.js'

export function familyTable({esc,title,gold,quiet,speak,morning}){
  const face=l=>relatives[l.person]
  const side=s=>s==='old'?'Original':'New pour'
  const tag=(s,text)=>'<span class="bet-'+s+'">'+esc(text)+'</span>'
  function bets(w){
    const l=w.lesson
    const hidden=w.waiting&&l.blind
    const guest=tag('guest',face(l)+' · '+(hidden?'Sealed':side(l.guest)))
    const you=tag('self','You · '+side(l.player))
    return '<div class="bets">'+(l.player==='old'?you+guest:guest+you)+'</div>'
  }
  function challenge(w,practice,hint,blind){
    const l=w.lesson,q=question(w)
    const row=relatives.map((name,i)=>'<button data-little="guest:'+i+'" aria-pressed="'+(i===l.person)+'">'+portrait(i)+'<span>'+name+'</span></button>').join('')
    const card=(id,recipe)=>'<button data-little="bet:'+id+'" aria-pressed="'+(id===l.player)+'"><strong>'+side(id)+'</strong><span>'+esc(recipe)+'</span></button>'
    const quote=hint?recall(w):blind?'You go first. I’ll keep my guess to myself.':q.voice
    const hintBtn=l.count?quiet('hint',hint?'Hide clue':'Ask for a clue'):''
    const blindBtn=l.count>=2?quiet('blind',blind?'Show guess':'Go blind'):''
    const play=l.player?gold('commit',practice?'Sleep until dawn':'Set aside until dawn'):
      '<div class="bet-instruction">'+tag('self','Tap a glass to place your token')+'</div>'
    return '<div class="invite-row" role="group" aria-label="Choose a tasting partner">'+row+'</div>'+
      title(q.title)+
      '<p class="guest-bet" aria-live="polite">'+tag('guest',face(l))+' “'+esc(quote)+'”</p>'+
      '<div class="bet-sides">'+card('old',treatment(w.pair.previous))+card('new',treatment(w.pair.name))+'</div>'+
      play+'<div class="little-links">'+quiet('plan','Change recipe')+hintBtn+blindBtn+'</div>'
  }
  function waiting(w,ready){
    const q=question(w)
    return title(ready?q.title:morning(w.waiting.due),ready?(w.lesson.blind?'Pour to reveal both guesses.':'Time to settle it. Wrong guess washes up.'):q.title)+bets(w)+
      (ready?gold('draw','Pour the new glass'):
        '<small class="little-saved">Saved here. Both glasses will wait for you.</small>'+
        '<div class="little-links">'+quiet('practice','Rehearse now')+quiet('remind','Save calendar date')+'</div>')
  }
  function settle(w,replay){
    const l=w.lesson,r=verdict(w)
    const reward=l.count===0?'unlock a clue from ':l.count===1?'unlock blind guesses with ':'remember this tasting with '
    return title(r.title,r.line)+bets(w)+speak(l.person,r.voice)+
      (replay?gold('review','See both tasting notes'):
        gold('serve','Choose a favourite')+
        '<small class="little-saved">Seal the new bottle to '+reward+face(l)+'.</small>')
  }
  return {challenge,waiting,settle}
}

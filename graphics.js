import {qualityModes,validMode} from './walking-quality.js'

// One device preference for the story and every farm. No save migration.
const key='coolship-walking-graphics'
export let quality='auto'
try{quality=validMode(localStorage.getItem(key))}catch{}

export function graphicsPicker(){
  if(document.body.classList.contains('fallback'))return ''
  return `<label class="walk-quality"><span>Walking graphics</span>
    <select data-quality aria-label="Walking graphics">
      ${qualityModes.map(m=>`<option value="${m}" ${quality===m?'selected':''}>${m[0].toUpperCase()+m.slice(1)}</option>`).join('')}
    </select></label>`
}
export function listenForQuality(change){
  document.addEventListener('change',e=>{
    if(!e.target.matches('select[data-quality]'))return
    quality=validMode(e.target.value)
    try{localStorage.setItem(key,quality)}catch{}
    change()
  })
}

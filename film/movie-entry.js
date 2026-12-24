import '@fontsource/caveat/latin-500.css'
import '@fontsource/eb-garamond/latin-400.css'
import '@fontsource/cormorant-garamond/latin-600.css'
import '@fontsource/source-sans-3/latin-600.css'
import {newGame} from '../sim.js'
import {titles} from '../cinema.js'
import {renderShot,setScene} from '../scene.js'
const game=newGame(42)
document.querySelector('#casks').innerHTML=game.barrels.map((b,i)=>'<button class="cask" data-nick=""><span>'+['1 year','2 years','3 years','6 mo','Empty','Empty'][i]+'</span></button>').join('')
setScene(game,false,false)
const img=document.createElement('canvas')
const w=img.width=innerWidth,h=img.height=innerHeight
const ctx=img.getContext('2d',{alpha:false,willReadFrequently:true})
await Promise.all(['600 48px "Cormorant Garamond"','400 26px "EB Garamond"','600 14px "Source Sans 3"','500 93px Caveat'].map(f=>document.fonts.load(f)))
for(const t of [1,6,11,21])renderShot(t)
window.shoot=t=>{
  const frame=renderShot(t)
  ctx.drawImage(frame,0,0,w,h)
  titles(ctx,w,h,t)
  return img.toDataURL('image/jpeg',.955)
}
window.setupReady=true

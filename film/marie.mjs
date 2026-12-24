// Export a shareable cut from Marie's point of view using the game master.
import {execFileSync} from 'node:child_process'
import {writeFileSync,mkdirSync} from 'node:fs'
const scenes=[
 ['Pajottenland, Belgium  ·  Winter 1900','People walked for miles to taste','my grandmother Lucie’s beer.'],
 ['The De Smet taproom','After she died, I found her ledger.','The recipe wasn’t there.'],
 ['The coolship','She taught me to taste each barrel.','She never showed me her blend.'],
 ['The winter fair  ·  1902','We have two winters to bring','her beer back for the fair.'],
 ['One clue remains','Find Lucie’s last bottle.']
]
mkdirSync('scratch/film-captions',{recursive:true})
const filters=[]
// A gradual falloff behind the text keeps small phone screens legible.
for(let i=0;i<36;i++)filters.push('drawbox=x=0:y='+(456+8*i)+':w=iw:h=8:color=0x100a05@'+(.91*Math.sin(i/35*Math.PI/2)**2).toFixed(4)+':t=fill')
scenes.forEach((scene,shot)=>scene.forEach((line,idx)=>{
  const file='scratch/film-captions/shot-'+shot+'-'+idx+'.txt'
  writeFileSync(file,idx?line:line.toUpperCase())
  const face=idx?'cormorant-garamond':'source-sans-3'
  const font='node_modules/@fontsource/'+face+'/files/'+face+'-latin-600-normal.woff'
  const begin=4.5*shot,end=begin+4.5
  const y=(scene.length===2?602:576)+(idx*49)
  const opacity="min(1,min((t-"+begin+")/0.25,("+end+"-t)/0.25))"
  filters.push("drawtext=fontfile="+font+":textfile="+file+":fontsize="+(idx?42:22)+":fontcolor="+(idx?'0xfff5e1':'0xffd18a')+":x=(w-tw)/2:y="+y+":shadowcolor=black@0.8:shadowx=1:shadowy=2:alpha='"+opacity+"':enable='between(t,"+begin+","+end+")'")
}))
execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i','public/Dawn.mp4','-i','public/tour.mp3','-map','0:v','-map','1:a','-vf',filters.join(','),'-af','atempo=1.11111,afade=t=out:st=21.4:d=1','-t','22.5','-c:v','libx264','-threads','3','-pix_fmt','yuv420p','-crf','18','-c:a','aac','-b:a','156k','-movflags','+faststart','Coolship-Marie.mp4'],{stdio:'inherit'})

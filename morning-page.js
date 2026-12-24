// A loose leaf for the player's own journal. Sketch only memories supplied
// by the host, so an unopened bottle can never be read in the download.
const ink='#33261c', red='#913d2b', brass='#8f6639', ochre='#bd8042'
const face={display:'600 @px "Cormorant Garamond",Georgia,serif',
  pen:'500 @px Caveat,"EB Garamond",serif', roman:'500 @px "EB Garamond",Georgia,serif',
  text:'400 @px "Source Sans 3",sans-serif'}

export function drawMorningPage(canvas,{date,rows}){
  // Work in paper coordinates and draw at four times phone display size.
  canvas.width=1280
  canvas.height=1600
  const c=canvas.getContext('2d',{alpha:false})
  c.scale(2,2)
  c.lineJoin='round'
  c.lineCap='round'
  const move=(x,y,angle=0,scale=1)=>{
    c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale)
  }
  const path=(d,fill,line=ink,width=1)=>{
    const p=new Path2D(d)
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke(p)}
  }
  const oval=(x,y,a,b,fill,line,width=1)=>{
    c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2)
    if(fill){c.fillStyle=fill;c.fill()}
    if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke()}
  }
  const font=(style,size)=>{c.font=face[style].replace('@',size)}
  const write=(s,x,y,style,size,col=ink,align='center',max=535)=>{
    font(style,size);c.textAlign=align;c.fillStyle=col;c.fillText(s,x,y,max)
  }
  // Repeatable foxing and paper fibres, including in exports and retries.
  let seed=7709
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  function paper(){
    const wash=c.createRadialGradient(320,360,90,335,392,534)
    wash.addColorStop(0,'#fff3d9');wash.addColorStop(.7,'#f1dfbc');wash.addColorStop(1,'#debd8b')
    c.fillStyle=wash;c.fillRect(0,0,640,800)
    for(let k=0;k<245;k++){
      const x=rand()*640,y=rand()*800
      oval(x,y,4+rand()*28,1+rand()*14,'#8f551605')
      oval(x,y,rand()*1.7,rand()*2,'#7e431e30')
    }
    for(let k=0;k<5400;k++){
      c.fillStyle=k%2?'#78511712':'#fffff842'
      c.fillRect(rand()*640,rand()*800,rand()*2+.4,rand()*.9+.25)
    }
    for(let k=0;k<4;k++){
      move(k===1||k===2?640:0,k>1?800:0,k*Math.PI/2)
      path('M16 16h35v6H22v29h-6z M27 27q3 9 15 5q-10 2-10 10q-1-12-5-15',brass,null)
      oval(19,19,1.35,1.35,'#f7ebc5')
      c.restore()
    }
    path('M16 16h608v768H16Z',null,brass,2)
    path('M22 22h596v756H22Z',null,brass,.8)
    path('M22 169H618 M22 644H618',null,red,2)
    path('M22 164H618 M22 649H618',null,red,.75)
  }
  function wheat(x,sign){
    move(x,133,sign*.35,.94)
    c.scale(sign,1)
    path('M-9 8Q5 -40 0 -85 M-5 -15Q-21 -20 -29 -48Q-11 -32 -5 -15 M0 -34Q10 -50 30 -69Q19 -43 0 -34',ochre,brass,1.6)
    for(let i=0;i<4;i++){
      move(i<2?-2:0,-12*i-30)
      path('M0 0Q-16 -3 -13 -19Q-3 -15 0 0 M1 -6Q16 -11 14 -25Q4 -20 1 -6',ochre,brass)
      path('M-4 -4L-18 -31 M5 -11L18 -38',null,brass,.9)
      c.restore()
    }
    path('M0 -76Q-8 -86 -2 -98Q7 -89 0 -76',ochre,brass)
    c.restore()
  }
  function shade(){
    oval(62,110,56,4,'#78421a31')
    for(let i=0;i<18;i++){
      c.fillStyle='#71401242';c.fillRect(6+rand()*85,106+rand()*10,rand()*27,.7)
    }
  }
  function cask(row){
    shade()
    path('M13 93L100 81L111 93L108 105L32 114L14 110Z','#916339',ink,1.8)
    path('M32 114L32 104L14 100 M33 104L110 92 M34 111L101 101 M35 107L75 102',null,ink)
    path('M39 17Q69 4 94 7C119 9 133 78 100 92L55 103Z','#ae743e',ink,2)
    for(let i=0;i<16;i++){
      const y=18+i*5.4,offset=23*Math.sin(i*.192)
      path('M'+(48+offset)+' '+y+'q24 -10 49 -10',null,i%2?ink:'#714628',i%2?.95:.6)
    }
    for(let i=0;i<2;i++){
      move(18*i,-3*i)
      path('M70 10C97 14 111 79 81 96L73 98C100 76 94 19 63 12Z','#68513c',ink,1.3)
      path('M68 12Q86 18 89 47',null,'#e2bb8a',1.4)
      c.restore()
    }
    oval(47,61,40,46,'#74503a',ink,2)
    oval(47,61,37.6,43.2,null,'#e8c68b',1.1)
    oval(47,61,34,39.5,'#dca96d',ink,1.8)
    move(47,61)
    c.clip(new Path2D('M-34 0a34 39.5 0 1 0 68 0a34 39.5 0 1 0 -68 0'))
    for(let i=-3;i<=3;i++)path('M'+(i*11+5)+' -40v80',null,'#54321c88',.95)
    for(let i=0;i<56;i++){
      c.fillStyle='#64391955';c.fillRect(rand()*68-34,rand()*80-40,.6,rand()*12)
    }
    c.restore()
    const mark=Array.isArray(row.mark)?row.mark.slice(0,20).filter(s=>Array.isArray(s)&&s.length>=2&&s.length<=96&&s.length%2===0&&s.every(n=>Number.isFinite(n)&&n>=0&&n<=100)):[]
    if(mark.length){
      move(34,27,0,.26)
      for(const s of mark){
        c.beginPath();c.moveTo(s[0],s[1])
        for(let j=2;j<s.length;j+=2)c.lineTo(s[j],s[j+1])
        c.strokeStyle='#fff4cc';c.lineWidth=8;c.stroke()
      }
      c.restore()
    }
    write(row.number||'D S',47,mark.length?74:67,'pen',32,ink,'center',53)
    oval(47,85,6,7,'#563623',ink)
    path('M48 82L41 87V94H35V86L43 80Z M36 79H49 M41 79V85','#c29751',ink,1.5)
  }
  function mail(row){
    shade()
    move(58,55,-.18)
    path('M-51 -28h104v68H-51Z','#895a2a6b',null)
    path('M-53 -33h104v68H-53Z','#e4c592',ink,1.8)
    path('M-52 34L-4 -8Q-1 -10 3 -8L51 34Z','#f4dfb5',brass)
    path('M-52 -33L-6 9Q0 14 6 9L51 -33Z','#fff0cb',ink,1.4)
    path('M-46 -30L-16 -3 M45 -30L15 -3 M-46 32L-18 7 M45 32L18 7',null,brass)
    path('M-12 2Q-11 -12 3 -8Q16 -6 13 6Q12 19 0 17Q-16 17 -12 2','#a23626','#681b19',1.2)
    oval(0,4,10,10,'#a12a1d','#f2a87a',1.3)
    write('L',0,10,'pen',18,'#ffdbaf')
    c.restore()
    move(73,99,.24)
    path('M-23 -11h46v22h-46C-31 10 -31 -10 -23 -11','#daa15c',ink,1.5)
    oval(22,0,7,11,'#ae6a38',ink,1.5)
    oval(22,0,4,7,null,'#774123')
    for(let i=0;i<32;i++){
      c.fillStyle='#603c25a0';c.fillRect(rand()*36-22,rand()*17-9,rand()*2+1,1)
    }
    write(row.number||'D S',-5,6,'roman',17,ink,'center',26)
    c.restore()
  }
  function glass(x,y,scale,dark){
    move(x,y,0,scale)
    path('M-25 0C-25 26 -29 53 -5 62Q-1 66 -3 89L-5 93L-21 97Q-23 102 0 102Q23 102 21 97L5 93L3 89Q1 66 5 62C29 53 25 26 25 0Z','#fff6d9',ink,1.7)
    path('M-23 16Q-25 57 0 61Q25 57 23 16Z',dark?'#9c401e':'#e9ac40',brass)
    oval(0,16,23,4,'#fff4d1','#a25f29',1.2)
    oval(0,0,25,4,'#fff5cfbd',ink,1.4)
    for(let i=0;i<34;i++)oval(rand()*32-16,23+rand()*24,rand()*1.3+.2,rand()+.3,'#fff8da88')
    path('M-17 10Q-20 39 -10 49',null,'#fffde5',3.7)
    path('M19 22Q20 52 4 57M15 27Q16 47 5 54M-17 98Q0 95 17 98M0 70V94',null,'#582e1eaf',1.1)
    c.restore()
  }
  function tasting(){
    shade()
    glass(88,16,.87,true)
    glass(36,7,1.04,false)
  }
  function lines(text,width){
    const result=[]
    let line=''
    for(const word of String(text).trim().split(/\s+(?!·)/)){
      const next=line?line+' '+word:word
      if(c.measureText(next).width<=width)line=next
      else{
        if(line)result.push(line)
        line=''
        for(const char of word){
          if(c.measureText(line+char).width>width){result.push(line);line=''}
          line+=char
        }
      }
    }
    // Avoid a last line containing only "1912" or the final word of a
    // tasting note. Keep unbroken labels split exactly where they fit.
    const penultimate=result.at(-1)
    if(penultimate&&line&&c.measureText(line).width<width*.42){
      const words=penultimate.split(/ (?!·)/)
      while(words.length>1){
        const next=words.at(-1)+' '+line
        if(c.measureText(next).width>c.measureText(words.join(' ')).width)break
        words.pop()
        line=next
      }
      result[result.length-1]=words.join(' ')
    }
    if(line)result.push(line)
    return result
  }
  function memory(row,y,h,single){
    const scale=single?1.97:Math.min(1.12,h/150)
    move((single?320:101)-60*scale,(single?y+137:y+h/2)-60*scale,0,scale)
    if(row.id==='watch')cask(row)
    else if(row.id==='case')mail(row)
    else tasting()
    c.restore()
    const width=single?536:410,left=single?320:185,align=single?'center':'left'
    const height=single?h-262:h-14
    let size=single?34:29,name,note
    do{
      font('display',size+8);name=lines(row.title,width)
      font('text',size);note=lines(row.note,width)
      if((size+8)*name.length+(size+1)*note.length+5<=height||size<=17)break
      size--
    }while(true)
    let top=y+h-((size+8)*name.length+(size+1)*note.length+height)/2-(single?0:7)
    for(const line of name){
      write(line,left,top+size,'display',size+8,red,align,width)
      top+=size+8
    }
    for(const line of note){
      write(line,left,top+size-2,'text',size,ink,align,width)
      top+=size+1
    }
  }
  function stamp(){
    move(102,711,-.22)
    c.globalAlpha=.89
    oval(0,0,56,56,null,red,3)
    oval(0,0,51,51,null,red,1.3)
    oval(0,0,31,31,null,red,1.2)
    write('DS',0,13,'display',40,red)
    for(const [word,side] of [['BRASSERIE',-1],['BELGIQUE',1]]){
      for(let i=0;i<word.length;i++){
        move(0,0,(i-(word.length-1)/2)*-.28*side)
        write(word[i],0,side*41+5,'roman',15,red)
        c.restore()
      }
    }
    oval(41,0,2.5,2.5,red);oval(-41,0,2.5,2.5,red)
    for(let i=0;i<370;i++){
      c.fillStyle='#faf2dc6e';c.fillRect(rand()*114-57,rand()*114-57,rand()*3,rand()*2)
    }
    c.restore()
    write('Pajottenland',279,705,'roman',29)
    write('B E L G I U M',279,732,'roman',19,brass)
    move(501,721,-.09)
    write('De Smet',0,0,'pen',55,'#283647','center',187)
    path('M-81 5Q-50 19 104 6Q-52 14 -58 22',null,'#283647',1.5)
    c.restore()
  }
  paper()
  wheat(82,1);wheat(558,-1)
  write('BRASSERIE   DE  SMET',320,58,'roman',24,red)
  write('Morning rounds',320,104,'display',55,ink,'center',416)
  write(date,320,149,'pen',36,'#293c4c','center',437)
  if(rows.length>1)path('M169 169V644 M173 169V644',null,'#9333276b',.8)
  const h=475/rows.length
  rows.forEach((row,i)=>{
    const y=169+i*h
    if(i)path('M22 '+y+'H618',null,'#52626c88',1.35)
    memory(row,y,h,rows.length===1)
  })
  stamp()
}

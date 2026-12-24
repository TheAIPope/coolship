// A folding itinerary for the travelling brewer. One illustration per stop,
// laid out in the same coordinates as the five accessible HTML hit regions.
const places=[
  [156,471,'Family yard'], [625,455,'Village fête'], [397,290,'Cherry harvest'],
  [158,141,'Station café'], [613,153,'Brussels']
]
const road=[
  'M204 452C286 452 276 414 340 421S466 530 561 465',
  'M650 417C759 352 689 284 492 277',
  'M302 283C172 313 46 278 92 155',
  'M228 129C327 162 432 62 545 138'
]
const ink='#3a291c', white='#fff0ca', burgundy='#942b20', gable='#b75d37', slate='#485357'
const W=792,H=600
export function drawFairMap(canvas,{open=0,selected=0,stars=[]}={}){
  canvas.width=1188
  canvas.height=900
  const c=canvas.getContext('2d',{alpha:false})
  c.scale(1.5,1.5)
  c.lineJoin='round'
  c.lineCap='round'
  // Fixed texture and field seed so changing the selection never moves the scenery.
  let seed=1903
  const roll=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  const begin=(x,y,mag=1,a=0)=>{
    c.save()
    c.translate(x,y)
    if(a)c.rotate(a)
    c.scale(mag,mag)
  }
  const pen=(edge,width)=>{c.strokeStyle=edge;c.lineWidth=width}
  const path=(d,fill,edge=ink,width=1.4)=>{
    const p=new Path2D(d)
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(edge){pen(edge,width);c.stroke(p)}
  }
  const shape=(x,y,w,h,fill,edge,width=1)=>{
    c.fillStyle=fill;c.fillRect(x,y,w,h)
    if(edge){pen(edge,width);c.strokeRect(x,y,w,h)}
  }
  const line=(x,y,u,v,edge=ink,width=1)=>{
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);pen(edge,width);c.stroke()
  }
  const round=(x,y,w,h,fill,edge,width=1.2)=>{
    c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2)
    if(fill){c.fillStyle=fill;c.fill()}
    if(edge){pen(edge,width);c.stroke()}
  }
  const text=(t,x,y,col,size,width,font='500 @px "EB Garamond",Georgia,serif')=>{
    c.fillStyle=col;c.font=font.replace('@',size);c.textAlign='center'
    c.fillText(t,x,y,width)
  }
  const ramp=(x,y,u,v,...cols)=>{
    const g=c.createLinearGradient(x,y,u,v)
    cols.forEach((s,i)=>g.addColorStop(i/(cols.length-1),s))
    return g
  }
  function leaf(){
    const glow=c.createRadialGradient(392,286,90,402,305,500)
    glow.addColorStop(0,'#f8e9bc');glow.addColorStop(.67,'#ecd49c');glow.addColorStop(1,'#b58550')
    shape(0,0,W,H,glow)
    for(let i=0;i<185;i++){
      const x=roll()*W,y=roll()*H
      round(x,y,3+roll()*68,6+roll()*20,i%2?'#bd67380b':'#ffffdd16')
      round(x,y,roll()*5,roll()*5,'#875d2c0e')
    }
    // Field boundaries, furrows and hedgerows.
    for(const [d,color,slope] of [
      ['M0 110L80 195L55 302L0 310Z','#87753c33',-1],
      ['M0 340L93 282L196 313L165 402L0 430Z','#a69d3b33',.4],
      ['M160 374L210 257L312 288L299 366L234 394Z','#87754024',-.42],
      ['M285 414L358 307L469 353L405 443Z','#98894327',.7],
      ['M302 600L325 449L385 480L423 600Z','#a49c532f',-.6],
      ['M378 600L418 476L518 383L512 541L489 600Z','#7a8b4424',1],
      ['M523 314L560 217L692 240L767 299L728 391Z','#dfa74427',.4],
      ['M0 0H216L243 54L0 85Z','#9483412a',-.35],
      ['M179 4L332 6L335 122L249 100Z','#bd873428',1.2],
      ['M450 0L519 0L548 76L471 113Z','#b4a35231',-.4],
      ['M545 0L746 12L701 102L567 97Z','#7c8b4738',-.55]
    ]){
      c.save();c.clip(new Path2D(d))
      shape(0,0,W,H,color)
      c.beginPath()
      for(let x=-380;x<1200;x+=7){
        c.moveTo(x-slope*300,0);c.lineTo(x+300*slope,600)
      }
      pen('#7a61382b',1);c.stroke()
      c.restore();path(d,null,'#8e6a4142',1)
    }
    const river='M-14 582C165 604 262 574 273 502S233 387 274 315S439 170 534 230S660 301 707 202S706 39 818 22'
    path(river,null,'#735b40aa',21)
    path(river,null,'#fff1ca',18)
    path(river,null,'#83a29c',14)
    c.setLineDash([13,8,6,3])
    path(river,null,'#e5e9cd',2)
    c.setLineDash([])
    const tracks='M-26 132L188 132C245 132 323 66 305 -20'
    path(tracks,null,'#dbc292',19)
    c.setLineDash([2,6])
    path(tracks,null,'#5c4732',15)
    c.setLineDash([])
    path(tracks,null,'#4b392d',10);path(tracks,null,'#dabe8c',6)
    for(const d of ['M0 215Q232 269 398 138T669 20','M0 332Q192 299 428 386T792 530','M0 471C254 560 492 194 793 303','M114 600Q273 493 490 541T792 345','M512 600Q531 430 424 282T236 0']){
      path(d,null,'#99734969',5);path(d,null,'#fff4d3bd',3)
    }
    for(const x of [264,528]){
      shape(x-7,0,14,H,ramp(x-7,0,x+7,0,'#60401400','#60401418','#fff3c933','#60401400'))
    }
    shape(0,294,W,12,ramp(0,294,0,306,'#7c5c2800','#7c5c2814','#fff8de27','#fff8de00'))
    for(let i=0;i<4300;i++){
      shape(roll()*W,roll()*H,roll()*3+.5,roll()+.5,i%3?'#7f572e17':'#fffbdd66')
    }
  }
  function grove(x,y,count,spread,size){
    begin(x,y,size)
    for(let i=0;i<count;i++){
      const u=(roll()-.5)*spread,h=9+roll()*13,v=4+roll()*20
      round(u+4,v,10,1.5,'#38261242')
      line(u,v,u,v-h,ink,1.5)
      round(u,v-h,5+roll()*2,7+roll()*4,roll()>.5?'#96a058':'#817c3d','#575332',1)
      path('M'+(u+3)+' '+(v-h-4)+'q3 8-5 10',null,'#454727a3',2)
      for(let j=0;j<3;j++)line(u-4,v-h+j*2,u+2,v-h+j*2-7,'#fff0b55e',1)
    }
    c.restore()
  }
  function compass(){
    begin(399,68,.9)
    for(const r of [27,23])round(0,0,r,r,null,'#794d2a',1.2)
    for(let i=0;i<8;i++){
      c.rotate(Math.PI/4)
      const m=i%2?1:.58
      begin(0,0,m)
      path('M0 -37L6 0L-6 0Z',white,ink,1)
      path('M0 -37L6 0L0 0Z',i===7?burgundy:ink,null)
      c.restore()
    }
    round(0,0,5,5,'#d19849',ink)
    text('N',0,-38,ink,18,20)
    c.restore()
  }
  function trail(){
    for(const [x,y,a] of [[264,436,-.54],[279,291,-.16],[708,340,-1.35]]){
      begin(x,y,1,a)
      shape(-13,-11,26,22,'#96603d',ink)
      for(let i=-10;i<=10;i+=5)line(i,-10,i,10,ink,1)
      c.restore()
    }
    for(let i=0;i<4;i++){
      const active=i<open
      path(road[i],null,'#89551e9e',14)
      path(road[i],null,'#f9e7be',11)
      if(!active)c.setLineDash([4,11])
      path(road[i],null,active?burgundy:'#724527',active?6:5)
      c.setLineDash([])
    }
  }
  function ground(w=116){
    round(0,2,w,10,'#5c38172d')
    for(let i=0;i<30;i++){
      const x=(roll()-.5)*w*1.92,y=roll()*14-6
      line(x,y,x+roll()*20,y-1,'#5d371fa1',.6+roll())
    }
  }
  function tricolor(x,y,mag=1){
    begin(x,y,mag)
    line(0,0,0,-30,ink,2)
    for(const [i,col] of ['#32261a','#f5ca57','#bc3a26'].entries()){
      shape(i*7+1,-30+i,7,14,col)
    }
    round(0,-32,2,2,'#d69834',ink)
    c.restore()
  }
  function farm(){
    ground(112)
    grove(72,-23,6,44,.97)
    grove(-82,-18,5,31,.81)
    // Brew-house chimney, outbuilding and stepped gable.
    path('M39 -6L44 -107H56L62 -4Z',gable,ink,2)
    shape(41,-109,18,8,ink)
    for(let i=0;i<6;i++)shape(42,-100+i*15,16,2,'#582818')
    path('M-77 -35H63V0H-77Z',ramp(0,-35,0,0,'#ac7954','#e7c17c'))
    path('M-29 -73H41L73 -34H-78L-55 -63Z',slate,ink,2.5)
    for(let x=8;x<52;x+=6)line(x,-63,x+19,-36,'#c8ae87',.9)
    path('M-69 0V-52H-61V-64H-52V-74H-42V-85H-30V-96H-16V-85H-5V-74H5V-64H15V-52H21V0Z',ramp(-74,0,20,0,'#e3af73','#ba623b','#d8894a'),ink,2.6)
    for(let i=0;i<50;i++){
      const x=roll()*76-66,y=roll()*52-52
      line(x,y,x+roll()*7,y,i%2?'#71382291':'#ffdda46b',1.15)
    }
    for(const [x,y] of [[-55,-44],[-34,-44],[-11,-44],[-28,-70],[-55,-21],[-6,-21],[30,-24],[47,-24]]){
      shape(x,y,10,14,ink)
      shape(x+1,y+4,8,3,'#ffc07c')
      shape(x+1,y+9,8,4,'#ffc07c')
      line(x+5,y,x+5,y+12,ink,1.6)
      line(x-2,y+14,x+12,y+14,white,1.35)
    }
    path('M-38 1V-20Q-25 -34 -12 -20V1Z','#49281b')
    for(let i=0;i<5;i++)shape(-36+i*5,-19,2,19,'#956546')
    line(-25,-26,-25,1,ink,2)
    shape(-69,-56,89,2,'#61331c')
    tricolor(-23,-96,.7)
    for(const x of [69,87]){
      round(x,-8,9,14,'#ab6639',ink)
      round(x,-19,8,4,'#ecc68a',ink)
      for(let i=0;i<3;i++)line(x-9,-14+i*7,x+9,-14+i*7,ink,1.6)
    }
  }
  function market(){
    ground()
    grove(70,-32,9,56,.82)
    grove(-83,-25,6,40,.82)
    for(const [x,mag,color] of [[-62,.7,'#5b7d76'],[51,.84,'#a56a33'],[-9,1,burgundy]]){
      begin(x,0,mag)
      shape(-40,-34,80,34,'#453221',ink)
      for(let i=-3;i<=3;i++)shape(10*i,-20,5,10,i%2?'#d0903d':'#c84d2a',ink)
      shape(-43,-12,86,12,'#9d5a2a',ink)
      for(let i=-4;i<=4;i++)line(10*i,-12,10*i,0,'#67331c')
      for(const u of [-40,40])shape(u-2,-44,4,42,'#efcc8e',ink)
      for(let i=0;i<8;i++){
        const u=-48+i*12
        path('M0 -85L'+u+' -40v6q6 6 12 0v-6Z',i%2?white:color,ink,1.5)
      }
      line(-48,-40,48,-40,ink,2)
      tricolor(0,-85,.8)
      c.restore()
    }
    for(const side of [-1,1]){
      begin(0,0)
      c.scale(side,1)
      path('M-113 -35V-98Q-66 -62 -9 -95',null,ink,1.8)
      for(let i=0;i<7;i++){
        const x=-108+i*14,y=-92+i*9-i*i*1.38
        path('M'+x+' '+y+'l11 3-8 12Z',[burgundy,'#ecbc4f',slate][i%3],ink,.9)
      }
      c.restore()
    }
  }
  function orchard(){
    ground()
    for(const [x,y,size] of [[-74,-10,.7],[78,-12,.67],[41,0,.92],[-30,0,1.04]]){
      begin(x,y,size)
      path('M-9 1Q2 -14 -9 -45L8 -57Q1 -15 11 0Z','#704029',ink,2)
      path('M4 -17L-29 -54M0 -18L23 -50M-2 -32L-4 -64',null,'#512c15',5)
      for(const [u,v,r] of [[-22,-54,21],[12,-59,26],[29,-46,17],[-6,-76,26],[-12,-47,17]]){
        round(u,v,r,r*.85,ramp(u,v-r,u,v+r,'#999d4a','#45522c'),ink)
        for(let i=0;i<18;i++){
          const theta=roll()*Math.PI*2,d=roll()*r
          round(u+Math.cos(theta)*d,v+Math.sin(theta)*d*.8,5,4,['#797735','#9e9a42','#5b6327'][i%3])
        }
      }
      for(let i=0;i<18;i++){
        const u=roll()*70-35,v=roll()*39-83
        line(u,v,u-5,v+9,ink)
        round(u-5,v+9,4.4,4.4,'#a52423',ink)
        round(u-6,v+8,1.6,1.6,'#fcaf78')
      }
      c.restore()
    }
    begin(-78,0,1,.45)
    for(let x=0;x<20;x+=17){
      line(x,-66,x,0,ink,5)
      line(x,-66,x,0,'#edbc74',2)
    }
    for(let i=0;i<6;i++){
      line(0,-6-i*10,17,-6-i*10,ink,5)
      line(0,-6-i*10,17,-6-i*10,'#edbc74',2)
    }
    c.restore()
    round(62,-16,21,8,burgundy,ink)
    path('M40 -18Q49 -26 58 -21Q72 -31 85 -18L81 -1H44Z','#bf7632',ink,2)
    for(let i=0;i<4;i++)line(43,-15+i*4,82,-15+i*4,ink)
    for(let i=0;i<13;i++)round(45+roll()*35,-20+roll()*4,3,3,burgundy,ink,.75)
    path('M44 -18C45 -50 81 -50 82 -18',null,'#5b321a',4)
  }
  function station(){
    ground()
    grove(-99,-28,4,24,.97)
    // Steam curling back over the engine and roof of the café.
    path('M-96 -81L-55 -103L-5 -67V-10H-96Z','#ce7750',ink,2)
    path('M-108 -76L-56 -109H2L42 -76Z',slate,ink,2)
    shape(-76,-99,12,24,'#e1b383',ink)
    for(let i=0;i<5;i++)shape(-88+i*22,-68,12,19,ink)
    for(let i=0;i<9;i++){
      const r=9+i*1.2
      round(58-i*14,-79-i*2.8+roll()*6,r*1.4,r,'#f8e6be','#78613b',.9)
    }
    path('M-76 -101Q-17 -114 32 -95L59 -89L56 -77Z','#f8e6be',null)
    shape(-108,-5,213,4,ink)
    shape(-82,-68,55,52,'#416355',ink,2)
    shape(-89,-73,69,7,ink)
    for(const x of [-75,-55])shape(x,-62,14,18,'#fed783',ink,2)
    shape(-28,-48,107,34,ramp(0,-47,0,-17,'#3e3d38','#926c3e','#463831','#231b17'),ink)
    for(let i=0;i<5;i++)shape(-14+18*i,-47,4,30,'#d29346',ink)
    round(-6,-51,11,12,'#b57a42',ink,2)
    path('M47 -48L40 -74H72L65 -48Z','#392e28',ink)
    shape(39,-74,34,5,'#996c43',ink)
    round(77,-31,13,18,'#29251d',ink,2)
    round(80,-31,8,12,'#49372c','#d7aa6a',2)
    shape(-86,-24,182,11,burgundy,ink,2)
    for(const x of [-60,-20,20,59,82]){
      const r=x>30?9:15
      begin(x,-r-3)
      round(0,0,r,r,'#732a1c',ink,3)
      for(let j=0;j<5;j++){c.rotate(.6283);line(-r,0,r,0,'#ce904d',1.8)}
      round(0,0,4,4,ink)
      c.restore()
    }
    line(-64,-17,24,-12,ink,6)
    line(-64,-17,24,-12,'#f2d492',2)
    round(88,-47,6,7,'#ffc755',ink,2)
  }
  function town(){
    ground()
    c.scale(1,.84)
    for(const side of [-1,1]){
      begin(0,0)
      c.scale(side,1)
      path('M9 -33L30 -64H82L104 -33Z',slate,ink,2)
      shape(8,-33,91,34,'#ddae68',ink)
      for(let i=0;i<6;i++){
        const x=i*13+19
        path('M'+x+' 0v-13q4 -9 8 0v13Z',ink)
        shape(x,-28,6,8,ink)
        if(i%2===0)path('M'+x+' -40v-9l4 -7 4 7v9Z','#e0ac6d',ink)
      }
      for(let x=23;x<100;x+=23){
        path('M'+x+' -31v-18l3 -16 3 16v18Z','#eccc8c',ink)
      }
      line(16,-18,100,-18,ink,2)
      path('M82 0V-49L90 -67L98 -49V0Z','#dfb575',ink)
      shape(88,-45,4,13,ink)
      c.restore()
    }
    path('M-19 0V-58H-13V-96L-5 -113L0 -140L7 -111L14 -96V-58H19V0Z','#d9af70',ink,2)
    path('M0 -140L-5 -100L10 -97Z',slate)
    for(let i=0;i<3;i++)shape(-10+i*8,-92,4,20,ink)
    for(let i=0;i<3;i++)shape(-12+i*10,-48,5,23,ink)
    path('M-7 0V-12Q0 -29 7 -12V0',ink)
    for(const y of [-98,-70,-60,-51,-22])line(y<-60?-13:-21,y,y<-60?13:21,y,ink,3)
    for(const x of [-17,15]){
      path('M'+x+' -53l2 -29 3 29Z','#d4a55f')
    }
    tricolor(0,-132,.64)
  }
  function star(x,y,won){
    begin(x,y)
    let d='M0 -12'
    for(let i=1;i<10;i++){
      const r=i%2?5.8:12,a=i*Math.PI/5
      d+='L'+Math.sin(a)*r+' '+(-Math.cos(a)*r)
    }
    path(d+'Z',won?'#ffcd47':'#65462d',won?'#f5dc8f':'#bfa676',1.6)
    c.restore()
  }
  function label(i){
    const [x,y,name]=places[i]
    const active=i===selected,locked=i>open
    const w=[230,236,275,234,196][i]
    begin(x,y+33)
    c.shadowColor='#35121072';c.shadowOffsetY=3;c.shadowBlur=4
    const paper=active?'#762117':locked?'#f2d9aa':'#fff2c2'
    const txt=active?'#fff6dd':'#3f2917'
    const u=-w/2
    shape(u,-21,w,42,paper,ink,1.8)
    c.shadowBlur=0;c.shadowColor='transparent'
    path('M'+(u+4)+' -17h'+(w-8)+'v34H'+(u+4)+'Z',null,active?'#edba69':'#9a6e40',1.3)
    const badge=u+8
    round(badge,0,28,28,locked?'#5e4d3a':active?burgundy:'#754631',ink,2)
    round(badge,0,24,24,null,active?'#ffdc80':'#dac292',2)
    text(i+1,badge,11,'#fff1c6',35,31,'600 @px "Source Sans 3",sans-serif')
    text(name,locked?4:15,11,txt,34,w-(locked?80:49))
    if(locked){
      begin(w/2-19,0)
      path('M-5 1V-6C-5 -14 5 -14 5 -6V1',null,txt,3)
      shape(-8,-2,16,12,txt)
      round(0,3,1.65,2.7,paper)
      c.restore()
    }
    if(!locked){
      path('M-49 20H49V42L0 49L-49 42Z','#432919',ink,2)
      for(let k=0;k<3;k++)star(-29+29*k,32,stars[i]>k)
    }
    c.restore()
  }
  leaf()
  for(const [x,y,n,w,g] of [[280,22,14,45,.9],[233,290,9,27,.71],[334,128,7,20,.85],[307,316,9,36,.95],[35,277,6,37,.84],[264,374,8,49,.65],[356,506,10,31,.9],[350,534,13,54,1],[403,544,12,29,1.15],[454,382,9,25,.8],[555,344,11,45,.8],[678,241,8,30,.68],[728,245,14,33,1],[736,314,7,20,.76],[729,505,5,19,.74],[488,34,12,55,.86],[652,30,9,41,.78]]){
    grove(x,y,n,w,g)
  }
  compass()
  trail()
  const scenes=[farm,market,orchard,station,town]
  for(let i=0;i<places.length;i++){
    const [x,y]=places[i]
    begin(x,y)
    if(i>open)c.globalAlpha=.77
    scenes[i]()
    c.restore()
  }
  for(let i=0;i<places.length;i++)label(i)
  for(let i=0;i<4;i++){
    begin(i===1||i===2?W:0,i<2?0:H,1,i*Math.PI/2)
    shape(12,12,i%2?H-24:W-24,2.5,'#754829')
    shape(17,17,i%2?H-34:W-34,1.2,'#754829')
    path('M8 8H53L38 16H16V39L8 54ZM21 21Q30 31 42 22Q30 29 23 41Z','#704120',null)
    c.restore()
  }
  return places.map(([x,y])=>({x:x/W,y:(y-16)/H}))
}

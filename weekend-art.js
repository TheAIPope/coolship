// Open cellar weekend. The same chalk stencil travels from the guest's
// ticket to a barrel head. No labels float in camera space.
import * as T from 'three'
const {min,max,cos,sin,PI}=Math,TAU=2*PI
const clamp=t=>max(0,min(1,t)),ease=t=>t*t*(3-2*t)
const mix=(a,b,t)=>a+(b-a)*t
const marks={
  moon:'M 33 -46 A 53 53 0 1 0 40 41 A 46 46 0 1 1 33 -46 Z',
  star:'M 0 -60 L 14 -18 59 -18 22 9 36 54 0 27 -36 54 -22 9 -59 -18 -14 -18 Z',
  leaf:'M -33 38 C -71 -22 4 -23 46 -52 Q 52 47 -33 38 M -49 57 L 18 -16 M -10 13 L -11 -5 M 0 3 L 20 5',
  bell:'M -46 30 C -18 5 -48 -37 0 -37 C 48 -37 18 5 46 30 Z M -9 46 Q 0 65 9 46 M -6 -38 C -14 -60 14 -60 6 -38',
  anchor:'M 0 52 L 0 -25 A 14 14 0 1 1 .1 -25 M -23 -9 L 23 -9 M -53 8 Q -16 91 53 8 M -50 27 L -53 8 -31 14 M 50 27 L 53 8 31 14',
  sun:'M -27 0 A 27 27 0 1 1 -27 .1 M 0 -40 L 0 -58 M 0 40 L 0 58 M -40 0 L -58 0 M 40 0 L 58 0 M 28 28 L 41 41 M -28 -28 L -41 -41 M 28 -28 L 41 -41 M -28 28 L -41 41'
}
function mark(c,which,x,y,scale){
  const outline=new Path2D(marks[which]||marks.star)
  c.save()
  c.translate(x,y);c.scale(scale,scale);c.rotate(-.045)
  c.lineJoin=c.lineCap='round'
  c.strokeStyle='#ffdda0';c.lineWidth=11;c.stroke(outline)
  c.strokeStyle='#fff9da';c.translate(-1.6,-1.9);c.lineWidth=5;c.stroke(outline)
  c.restore()
}
function chalk(c,s,x,y,width,size,ink='#fff9da',face='500 '+size+'px Caveat, cursive'){
  c.font=face;c.textAlign='center';c.textBaseline='middle';c.fillStyle=ink
  c.fillText(s,x,y,width)
}
// Called when the order changes, never on a live pour.
export function weekendHead(c,w,i){
  c.save()
  c.fillStyle='rgba(19,11,6,.26)';c.fillRect(-256,-256,512,512)
  const sold=w.sold===i
  c.shadowBlur=6
  mark(c,w.marks[i],-98,-110,1.12)
  chalk(c,w.numbers[i],70,-117,179,153)
  c.lineWidth=4;c.strokeStyle='#e7cf9bcc'
  c.beginPath();c.moveTo(-166,-41);c.lineTo(164,-39);c.stroke()
  chalk(c,w.names[i],0,0,385,69)
  if(sold){
    c.translate(-106,112);c.rotate(-.24)
    c.fillStyle='#8e2c1c';c.fillRect(-63,-26,126,52)
    chalk(c,'SOLD',0,3,101,31,'#ffefd2','bold 33px Georgia')
  }else if(w.notes?.[i]){
    const words=w.notes[i].split(' ')
    const lines=words.length>1?[words[0],words.slice(1).join(' ')]:words
    lines.forEach((word,j)=>chalk(c,word,-127,74+42*j,139,46,'#ffdc95'))
  }
  c.restore()
}
export function weekendTickets(w){
  const mixing=w.phase==='blend'||w.phase==='result'
  const cup=w.parts||[],old=cup.filter(Boolean).length
  return {
    number:w.numbers[0],other:w.numbers[1],blend:3,second:w.names[1],
    tray:mixing&&cup.length?[Number(old*2>=cup.length)]:null,
    level:mixing?cup.length/3:0,
    guests:[
      {name:w.who,recipe:w.order,served:w.served,active:!w.served,sample:mixing&&w.phase!=='result',beer:w.tint==='cherry'?2:Number(w.tint==='amber'),size:w.served?(100*w.level||62):0},
      mixing?{name:'Blend',recipe:cup.length+' of 3',active:true}:{name:w.round===1?'Taste':'Chalk',recipe:w.round===1?'By aroma':'Find the mark'},
      {name:w.other,recipe:'With Jo',served:w.helped,active:w.helped,beer:0,size:58}
    ]
  }
}
export function weekendClue(c,w){
  if(w.round===1)return
  mark(c,w.marks[w.target],192,86,1.06)
}

// One lathed sampler per tap. Opaque beer, stream, rim and graduations
// are ordered in a single mesh. Only uniforms change as the level rises.
function tumbler(){
  const p=[],kind=[],uv=[],idx=[]
  const sides=36
  function ring(k,y0,y1,r0,r1){
    const start=p.length/3
    for(let i=0;i<=sides;i++){
      const a=i*TAU/sides,x=sin(a),z=cos(a)
      p.push(x*r0,y0,z*r0,x*r1,y1,z*r1)
      kind.push(k,k);uv.push(x,z,x,z)
      const j=start+2*i
      if(i<sides)idx.push(j,j+2,j+1,j+1,j+2,j+3)
    }
  }
  // Stream and beer. The shader puts the top of the beer at the foot of
  // the stream, including the last short fall after the handle closes.
  ring(1,0,1,.009,.014)
  ring(2,0,1,.072,.087)
  ring(3,1,1,.087,0)
  ring(4,0,.027,.077,.077)
  ring(5,.027,.247,.077,.094)
  ring(6,.247,.254,.094,.094)
  ring(6,.254,.254,.094,.089)
  const geo=new T.BufferGeometry()
  geo.setIndex(idx)
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('kind',new T.Float32BufferAttribute(kind,1))
  geo.setAttribute('polar',new T.Float32BufferAttribute(uv,2))
  return geo
}
function material(){
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{
      level:{value:0},flow:{value:0},goal:{value:.5},wave:{value:0},time:{value:0},
      core:{value:new T.Vector3()},edge:{value:new T.Vector3()},head:{value:new T.Vector3()},
      lift:{value:0},hand:{value:new T.Vector4()},tip:{value:0},extra:{value:0}
    },
    vertexShader:`
      attribute float kind;
      attribute vec2 polar;
      varying float part, height;
      varying vec2 v;
      uniform float level,flow,wave,time,lift,tip,extra;
      uniform vec4 hand;
      void main(){
        vec3 p=position;
        part=kind;v=polar;
        float top=.03+.192*level;
        float slosh=wave*polar.x*min(level*6.,1.)-position.x*tan(tip);
        if(kind<1.5){
          p.y=mix(top,.329,position.y);
          p.xz*=flow*(1.+.051*sin(p.y*185.+time*54.));
        }else if(kind<3.5){
          p.y=mix(.03,clamp(top+slosh,.03,.254),position.y);
          if(position.y>.5)p.xz*=(.072+.015*level)/.087;
        }
        height=p.y;
        if(tip>0.){
          // Pivot back from the lip so the falling beer stays centred
          // on the smaller sample glass. Gravity keeps the surface level.
          if(kind<1.5){
            p.y=mix(.016+extra*.096,.258,position.y);
            p.x-=.26;
          }else{
            vec2 a=p.xy+vec2(.094,-.254);
            p.xy=vec2(-.26,.258)+mat2(cos(tip),sin(tip),-sin(tip),cos(tip))*a;
          }
          p.z-=.1;
        }
        vec4 clip=projectionMatrix*modelViewMatrix*vec4(p,1.);
        // A second view of the very same glass as it rises off the shelf.
        // The viewer looks down at the lip. Keep the tilt independent of
        // the walking camera so it stays upright when looking at the floor.
        if(lift>0.){
          float d=1.+.45*p.z;
          vec2 carry=hand.xy+hand.zw*vec2(-p.x,p.y*.935+p.z*.365)/d;
          clip=vec4(mix(clip.xy/max(.05,clip.w),carry,lift),0.,1.);
        }
        gl_Position=clip;
      }`,
    fragmentShader:`
      varying float part,height;
      varying vec2 v;
      uniform vec3 core,edge,head;
      uniform float level,flow,goal,time,wave;
      float hash(vec2 a){return fract(51.311*fract(dot(a,vec2(.06711,.0058388))));}
      void main(){
        float x=v.x;
        float h=height;
        float f=.5+.5*sin(x*22.+4.);
        float glare=pow(f,12.)*.43+pow(max(0.,1.-abs(x+.31)*.64),28.)*.19;
        vec3 tint=vec3(1.,.904,.754);
        float a=1.;
        vec3 rgb;
        if(part<1.5){
          if(flow<.01||gl_FrontFacing==false)discard;
          float sparkle=sin(time*58.+h*154.+x*7.)*.087;
          rgb=mix(edge,tint,sparkle+.3+glare);
        }else if(part<3.5){
          if(level<.002||!gl_FrontFacing)discard;
          float foam=.03+.192*level+wave*x*min(level*6.,1.)-h;
          float noise=hash(floor(gl_FragCoord.xy));
          if(part>2.5||foam<.006+.006*noise){
            rgb=head*(.81+.21*noise)+glare*.25;
          }else{
            float glow=pow(abs(x),2.)+.15*cos(x*15.);
            vec2 pixel=vec2(x*10.,h*93.-time*flow*1.8);
            float bubble=step(.76,hash(floor(pixel)))*(1.-smoothstep(.09,.19,length(fract(pixel)-.5)));
            rgb=mix(core,edge,clamp(glow+.22+.23*sin(h*29.),0.,1.))+tint*(bubble*.67+glare*.48);
          }
        }else if(part<4.5){
          rgb=mix(vec3(.11,.07,.04),tint,.24+.28*sin(h*341.)+glare+pow(abs(x),12.));
          a=.86;
        }else if(part<5.5){
          float d=abs(h-(.03+goal*.192));
          float border=pow(abs(x),10.);
          if(d<.008){
            if(!gl_FrontFacing)discard;
            rgb=d>.005?vec3(.25,.1,.01):mix(vec3(1.,.69,.08),vec3(1.,1.,.84),.35+glare);
          }else{
            rgb=mix(vec3(.57,.71,.84),tint,f);
            a=.055+glare*.85+border*.5;
            if(!gl_FrontFacing)a*=.25;
          }
        }else{
          rgb=mix(vec3(.63,.61,.56),tint,.65+glare);
        }
        gl_FragColor=vec4(rgb,a);
      }`
  })
  mat.forceSinglePass=true
  return mat
}
const palette={
  cherry:['#640922','#ef3b2d','#ffd1ae'],
  amber:['#892903','#ff9a0b','#fff1bf'],
  gold:['#ad5e06','#ffdb38','#fff6cf']
}
function sampler(scene,geo){
  const mat=material()
  const mesh=new T.Mesh(geo,mat)
  mesh.renderOrder=3
  mesh.frustumCulled=false
  mesh.visible=false
  scene.add(mesh)
  let last
  return {
    set(x,w,level,flow,lift,goal,time,wave,bx,by,sx,sy,tip=0,extra=0,small=false){
      mesh.visible=true
      mesh.position.set(x,.546,small?8.73:8.83)
      mesh.scale.setScalar(small?.5:1)
      mat.depthTest=lift===0
      const u=mat.uniforms
      if(w.tint!==last||last===undefined){
        last=w.tint
        const colors=palette[last]||palette.gold
        for(const [j,name] of ['core','edge','head'].entries()){
          const color=parseInt(colors[j].slice(1),16)
          u[name].value.set((color>>16)/255,((color>>8)&255)/255,(color&255)/255)
        }
      }
      u.hand.value.set(bx,by,sx,sy)
      u.tip.value=tip;u.extra.value=extra
      u.level.value=level;u.goal.value=goal;u.flow.value=flow
      u.wave.value=wave;u.time.value=time;u.lift.value=lift
    },
    hide(){mesh.visible=false},
    dispose(){mesh.removeFromParent();mat.dispose()}
  }
}
// No WebGL. Only the two samples change while the handle is open. Project
// the same lip, foot and nozzle as the 3D model over the cached room.
function flatGlass(ctx,cx,base,unit,level,goal,flow,tint,tilt,wave){
  ctx.save()
  ctx.translate(cx,base);ctx.scale(unit*.001,unit*.001)
  const c=ctx,colors=palette[tint]||palette.gold
  const path=(fill,stroke,size,...xy)=>{
    c.beginPath()
    for(let i=0;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1])
    if(fill){c.closePath();c.fillStyle=fill;c.fill()}
    if(stroke){c.lineWidth=size;c.strokeStyle=stroke;c.stroke()}
  }
  const oval=(y,r,fill,stroke,width=2)=>{
    c.beginPath();c.ellipse(0,y,r,r*tilt,0,0,TAU)
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
  }
  const y=-30-192*level,r=72+15*level,a=-30-192*goal
  const grad=c.createLinearGradient(-83,0,83,0)
  for(const [k,v] of [colors[0],colors[1],colors[0],colors[1],colors[0]].entries())grad.addColorStop(k/4,v)
  oval(0,77,'#3420159c','#fbdeb3',5)
  path('#d9e1ea34','#fff4df',3,-77,0,-94,-251,94,-251,77,0)
  oval(-26,75,'#1523334a','#ffe6b5')
  if(level>0){
    path(grad,null,0,-72,-30,-r,y, r,y,72,-30)
    c.save();c.translate(0,y);c.rotate(wave*10)
    oval(0,r,colors[2],colors[1],5);c.restore()
  }
  oval(-251,94,'#dee6f211','#ffeed8',5)
  if(flow)path(grad,'#ffecbbaa',2,-8,y,-13,-329,13,-329,8,y)
  for(const x of [-78,-63,68])path(null,'#fff8e493',4,x,-248,x*.81,-21)
  const ry=77+14*goal
  c.beginPath();c.ellipse(0,a,ry,ry*tilt,0,0,PI)
  c.lineWidth=16;c.strokeStyle='#5b2e07';c.stroke()
  c.lineWidth=10;c.strokeStyle='#ffdf56';c.stroke()
  c.restore()
}
export function weekendPour(scene,canvas,ctx){
  const geo=ctx?null:tumbler(),glasses=geo&&[sampler(scene,geo),sampler(scene,geo)]
  let helper,from=0
  let before='',start=-Infinity,cut=-Infinity,wasFlow=false,last=0,dist=0,kick=0
  let fromX,fromZ,prior,segment=0,flight=0
  function reset(){
    before='';wasFlow=false;prior=null;last=0;kick=0;flight=0;segment=0;from=0
    helper?.hide()
    if(glasses)for(const g of glasses)g.hide()
  }
  function draw(w,t,motion,project,camera){
    if(!w){reset();return false}
    const W=canvas.width,H=canvas.height,s=min(W,H)
    const x=camera.position.x,z=camera.position.z
    const landing=w.served&&before==='carry'
    const lifting=w.carrying&&before==='tap'
    if(lifting||landing){
      start=motion?t:-Infinity
      segment=landing?2:1
    }else if(w.phase!==before||!motion)segment=0
    if(!w.pouring&&wasFlow&&!w.carrying&&motion)cut=t
    wasFlow=w.pouring
    const fall=motion&&t-cut<96?1-(t-cut)/96:0
    const q=segment?ease(clamp((t-start)/(segment===1?460:390))):1
    if(q===1)segment=0
    before=w.phase
    const dt=last?min(90,max(0,t-last)):0
    // Footfall is distance driven. It dies away when the player stands
    // still, without keeping the rendering loop alive indefinitely.
    if(w.carrying&&motion&&last){
      const step=min(.21,Math.hypot(x-fromX,z-fromZ))
      dist+=step
      kick=max(kick*Math.exp(-dt/93),clamp(step*26))
    }else kick=0
    if(kick<.014)kick=0
    fromX=x;fromZ=z;last=t
    const side=sin(5*dist)*kick,bob=cos(10*dist)*kick
    helper?.hide()
    if(!w.draining)from=0
    else from=max(from,w.level)
    for(let i=0;i<2;i++){
      const a=i?-1.25:1.25,on=i===(w.carrying?w.target:w.focus)
      const carried=segment===2?prior===i:w.carrying&&on
      const [ax,ay,depth]=project(a,.546,8.83)
      const [,,roomDepth]=project(a,.803,8.83)
      const visible=depth>.09&&roomDepth>.09&&x> -4.24&&z>4.2&&ax>-.22*W&&ax<1.22*W
      if(!carried&&(!visible||i===w.sold)){glasses?.[i].hide();continue}
      const relative=on?clamp(w.level):0
      if(w.carrying&&on){prior=i;flight=relative}
      const flow=on&&!carried?(w.pouring?1:fall):0
      const wave=carried?-.007*side+.005*sin(q*TAU):.002*flow*sin(t*.025)
      const level=carried?flight:relative
      let left=W*.74+.012*s*side,bottom=H+.025*s+.008*s*bob,size=s*.985
      let lift=carried?1:0
      if(segment===1&&carried&&visible){
        lift=q
        bottom-=s*.14*sin(PI*q)
      }else if(segment===2&&carried){
        const [bx,by,d]=project(-8.082,1.157,7.57)
        const atBar=d>.15&&bx>0&&bx<W&&by<H&&by>0
        left=mix(left,atBar?bx:W*1.17,q)
        bottom=mix(bottom,atBar?by:H,q)-s*.17*sin(PI*q)
        size=mix(size,atBar?min(W/1.36,H/.91)/d*1.27:0,q)
      }
      const goal=w.goal>1?w.goal/100:w.goal
      if(geo){
        const tip=on&&w.draining?Math.atan((.224-.192*level)/.087):0
        const extra=clamp((from-level)*2)
        if(tip){
          helper??=sampler(scene,geo)
          helper.set(a-.26,w,extra,0,0,-1,t*.001,0,0,0,0,0,0,0,true)
        }
        glasses[i].set(a,w,level,tip?.73:flow,lift,goal,t*.001,wave,2*left/W-1,1-2*bottom/H,2*size/W,2*size/H,tip,extra)
      }else{
        const h=lift===1?0:clamp((ay-project(a,.8,8.83)[1])/.254/W)*W
        const tilt=clamp((camera.position.y-.785)/max(depth,.01))
        flatGlass(ctx,mix(ax,left,lift),mix(ay,bottom,lift),mix(h,size,lift),
          level,goal,flow,w.tint,mix(tilt,.225,lift),wave)
      }
    }
    return !!(segment||kick||fall)
  }
  return {draw,dispose(){if(glasses)for(const g of glasses)g.dispose();helper?.dispose();geo?.dispose()}}
}

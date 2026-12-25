// Jo works at the existing west counter. Bottle, stream and trial glass share
// a world-space origin with the brass coaster, so the pour survives a turn.
// No post-processing pass, scene copy or frame loop after the cork settles.
import * as T from 'three'
const {PI,sin,min,max}=Math
const clamp=n=>min(1,max(0,n))
const smooth=n=>{const q=clamp(n);return q*q*(3-2*q)}
const mix=(a,b,u)=>a+(b-a)*u

// Reuse this little letterpress label on the no-WebGL magnums, too.
export function joLabel(c,j,i,n){
  const W=c.canvas.width,H=c.canvas.height
  c.save();c.scale(W/384,H/448)
  const guest=i?j.right==='Nell':j.title==='Nell’s Dry'
  const ink=guest?'#274365':i?'#723426':'#264335',foil='#ad7734'
  const g=c.createLinearGradient(0,0,384,345)
  g.addColorStop(0,'#ceb687');g.addColorStop(.5,'#ffefc4');g.addColorStop(1,'#e5c999')
  c.fillStyle=g;c.fillRect(0,0,384,448)
  for(let a=0;a<3200;a++){
    const k=Math.sin(1.0041*a)*43917
    c.fillStyle=a%3?'#85401c22':'#fff5cf5a'
    c.fillRect((k-Math.floor(k))*384,((a*573.743)%448),1+a%5,1.7)
  }
  c.strokeStyle=ink;c.lineWidth=5;c.strokeRect(13,13,358,422)
  c.strokeStyle=foil;c.lineWidth=3;c.strokeRect(23,23,338,402)
  c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle'
  const text=(s,y,f)=>{c.font='bold '+f+'px Georgia, serif';c.fillText(s,192,y,314)}
  text(guest?'NEIGHBOUR':'DE SMET',65,37)
  // The etched gables, chimney and moon are part of the printing plate.
  c.strokeStyle=ink;c.lineWidth=4
  c.beginPath()
  c.arc(261,126,22,0,PI*2);c.stroke()
  c.beginPath()
  c.moveTo(48,177);c.lineTo(333,177)
  c.moveTo(89,177);c.lineTo(89,144);c.lineTo(136,105);c.lineTo(181,144);c.lineTo(181,177)
  c.moveTo(137,105);c.lineTo(202,105);c.lineTo(249,144);c.lineTo(249,177)
  c.moveTo(181,144);c.lineTo(249,144)
  c.stroke()
  c.fillRect(126,139,19,38);c.fillRect(169,84,16,23)
  for(let h=0;h<3;h++)c.fillRect(190+h*19,152,10,19)
  text(String((i?j.right:j.title)||(i?'Reserve':'Young')).toUpperCase(),227,62)
  c.fillStyle=foil;c.fillRect(73,273,238,3);c.fillStyle=ink
  text(i?'✦':'№ '+n,326,i?65:64)
  text(i?guest?'DRY STOCK':'ROUND STOCK':'CELLAR SAMPLE',391,28)
  c.restore()
}

// Bottle surfaces reflect the large rear windows and two warm brass lamps.
// These are view-dependent even when the camera remains in the same room.
const shared=`
  varying vec3 P,N,L;
  varying vec2 tex;
  float grain(vec2 p){
    vec3 h=fract(vec3(p.xyx)*.1031); h+=dot(h,h.yzx+33.33);
    return fract((h.x+h.y)*h.z);
  }
  float roll(float k,float w){return 1.-smoothstep(0.,w,abs(k));}
  vec3 lamps(vec3 R){
    float a=max(dot(R,normalize(vec3(.55,.78,.48))),0.);
    float b=max(dot(R,normalize(vec3(-.36,.55,-.75))),0.);
    return vec3(1.,.85,.55)*(pow(a,34.)*.74+pow(a,170.)+pow(b,140.));
  }
  float panes(vec3 R){
    float strips=roll(R.z-.71,.072)+.7*roll(R.z+.54,.12)+.6*roll(R.z+.35,.021);
    return strips*(.17+.83*step(.08,fract(R.y*2.2)))*smoothstep(-.5,.1,R.y);
  }
`
const vertex=`
  varying vec3 P,N,L;
  varying vec2 tex;
  void main(){
    tex=uv; L=position; P=(modelMatrix*vec4(position,1.)).xyz;
    N=normalize(mat3(modelMatrix)*normal);
    gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
  }
`
const magnum=shared+`
  uniform sampler2D paper;
  uniform float side,guest;
  void main(){
    vec3 V=normalize(cameraPosition-P),norm=normalize(N);
    vec3 R=reflect(-V,norm);
    float rim=pow(max(0.,1.-abs(dot(V,norm))),2.4);
    float bend=1.-smoothstep(.32,.36,L.y);
    float r=length(L.xz);
    float lines=panes(R);
    vec3 body=mix(vec3(.045,.10,.072),vec3(.155,.058,.036),side);
    body=mix(body,vec3(.048,.084,.123),guest);
    vec3 color=body*(.46+.69*norm.x+.44*norm.y);
    color+=rim*(body*1.9+vec3(.13,.11,.09))+.45*lines*vec3(.82,.90,1.)+lamps(R);
    color+=body*roll(L.y-.038,.024)*2.+.09*smoothstep(.29,.35,L.y);
    if(L.y>.535&&L.y<.606){
      float edge=step(.026,abs(L.y-.5705));
      vec3 band=mix(mix(vec3(.18,.29,.17),vec3(.52,.11,.07),side),vec3(.18,.36,.55),guest);
      color=mix(band,vec3(.97,.68,.175),edge)
        *(.76+.35*norm.x)+lines*.27;
    }
    if(L.y>.677)color+=.29*abs(norm.y);
    if(L.y>.736&&r<.038)color=vec3(.018,.013,.009);
    // Art wraps just over half a turn, facing slightly in toward the taster.
    vec2 label=vec2((tex.x-.5)*2.25+.5,(L.y-.061)/.258);
    if(bend>.0&&all(greaterThanEqual(label,vec2(0.)))&&all(lessThanEqual(label,vec2(1.)))){
      color=texture2D(paper,label).rgb*(.76+.27*norm.x-.10*norm.z);
    }
    color+=.021*(grain(gl_FragCoord.xy)-.5);
    gl_FragColor=vec4(color,1.);
  }`
const amber=shared+`
  uniform float pct,time,swirl;
  void main(){
    vec3 V=normalize(cameraPosition-P),norm=normalize(N);
    float c=abs(dot(norm,V)),rim=pow(max(0.,1.-c),1.3);
    float l=L.y;
    float storm=sin(24.*L.y+15.*L.z+time*8.)*.5+.5;
    float color=clamp(pct+.21*(storm-.5)*swirl,0.,1.);
    vec3 core=mix(vec3(1.,.65,.07),vec3(.72,.16,.014),color);
    vec3 light=mix(vec3(1.,.91,.43),vec3(1.,.54,.063),color);
    vec3 C=mix(core,light,.13+.61*rim+.34*roll(l-.03,.21));
    C*=.54+.43*c+.16*roll(l-.95,.18);
    C+=.08*panes(reflect(-V,norm));
    vec2 b=vec2(tex.x*69.,P.y*41.-time*1.45);
    float d=grain(floor(b));
    float bubble=length(fract(b)-vec2(.5,.5));
    C+=smoothstep(.78,1.,d)*.627*roll(bubble,.21);
    if(l>.918-.011*storm){
      float pin=grain(floor(P.xz*610.)+floor(P.y*590.));
      float head=roll(l-.955,.044);
      C=mix(vec3(.91,.67,.36),vec3(1.,.96,.82),.68+pin*.28);
      C-=.17*head*step(.85,pin);
    }
    gl_FragColor=vec4(C,1.);
  }`
const glass=shared+`
  void main(){
    vec3 V=normalize(cameraPosition-P),norm=normalize(N),R=reflect(-V,norm);
    float rim=pow(max(0.,1.-abs(dot(V,norm))),1.7);
    float cut=panes(R);
    float lip=step(.328,L.y),base=1.-smoothstep(.031,.048,L.y);
    float flare=roll(R.z-.76,.017)+roll(R.z+.61,.018);
    vec3 tint=mix(vec3(.67,.74,.79),vec3(1.,.96,.83),.38+.57*flare);
    vec3 C=tint+lamps(R)*.57+.22*cut;
    float alpha=.086+cut*.52+rim*.83+flare*.54+lip*.71+base*.46;
    if(L.y<.12&&L.y>.02)alpha+=.186*step(.74,fract(tex.x*20.));
    if(abs(tex.x-.595)<.029&&abs(fract((L.y-.054)/.051)-.5)<.044&&L.y>.054&&L.y<.309){
      C=vec3(1.,.91,.67);alpha=1.;
    }
    gl_FragColor=vec4(C,clamp(alpha,0.,1.));
  }`
const stopper=shared+`
  void main(){
    float fleck=grain(floor(L.xy*250.));
    float grainLine=step(.39,grain(floor(L.xy*vec2(92.,600.))))*step(.76,fleck);
    float band=step(.026,L.y)*step(L.y,.029)+step(.056,L.y)*step(L.y,.060);
    vec3 oak=vec3(.94,.70,.39)*(.66+.38*N.x+.13*N.y);
    gl_FragColor=vec4(oak*(.76+.32*fleck-.42*grainLine-.31*band),1.);
  }`
const flurry=`
  varying vec2 tex;
  float rand(vec2 p){return fract(sin(dot(p,vec2(66.79,5.71)))*4623.31);}
  void main(){
    vec2 p=tex*vec2(86.,44.),cell=floor(p);
    float r=rand(cell);
    float flake=step(.83,r)*(1.-smoothstep(.003,.052,length(fract(p)-vec2(r,.5))));
    float mist=smoothstep(.80,1.,abs(tex.y*2.-1.))*.34;
    gl_FragColor=vec4(.76,.88,1.,flake*.83+mist+.07);
  }`

const lathe=(verts,sides=38)=>new T.LatheGeometry(verts.map(([h,r])=>new T.Vector2(r,h)),sides,-PI,PI*2)
const bottleShape=[[0,.08],[.004,.114],[.01,.126],[.021,.132],[.035,.133],[.334,.133],[.361,.129],[.387,.116],
  [.413,.098],[.45,.067],[.466,.056],[.493,.047],[.513,.043],[.66,.036],[.67,.036],[.675,.043],[.681,.043],
  [.684,.036],[.697,.036],[.705,.048],[.731,.048],[.739,.043],[.74,.029],[.728,.029],[.726,0]]
const cupShape=[[0,.067],[.002,.09],[.007,.095],[.016,.095],[.024,.073],[.038,.073],[.041,.077],
  [.054,.082],[.307,.104],[.33,.104],[.336,.10],[.336,.098],[.332,.097]]
const beerShape=[[0,.076],[.88,.096],[.907,.096],[.923,.096],[.982,.096],[1,.093],[.992,.08],[.988,0]]

export function joBench(scene){
  const group=new T.Group()
  group.position.set(-8.082,1.145,6.6);group.rotation.y=PI*.5
  scene.add(group)
  const u=x=>({value:x})
  const uniforms={pct:u(0),time:u(0),swirl:u(0)}
  function add(geo,color,opts={},data=uniforms){
    const material=typeof color==='number'?new T.MeshBasicMaterial({color,...opts}):
      new T.ShaderMaterial({uniforms:data,vertexShader:vertex,fragmentShader:color,...opts})
    const mesh=new T.Mesh(geo,material)
    group.add(mesh)
    return mesh
  }
  const bottles=[0,1].map(i=>{
    const canvas=document.createElement('canvas')
    canvas.width=384;canvas.height=448
    const paper=new T.CanvasTexture(canvas)
    paper.anisotropy=2
    const mesh=add(lathe(bottleShape,44),magnum,{}, {paper:u(paper),side:u(i),guest:u(0)})
    mesh.rotation.order='ZXY'
    mesh.rotation.y=i?-.405:.405
    return {paper,mesh,c:canvas.getContext('2d')}
  })
  const brew=add(lathe(beerShape,40),amber)
  brew.position.y=.047
  const shell=add(lathe(cupShape,40),glass,{transparent:true,depthWrite:false})
  shell.position.y=.012
  const flow=add(new T.CylinderGeometry(.013,.009,1,10),0xfcb135)
  const cork=add(lathe([[0,.03],[.037,.034],[.042,.043],[.071,.043],[.075,.037],[.075,0]],22),stopper)
  const snow=add(new T.PlaneGeometry(6.45,2.86),flurry,{transparent:true,depthWrite:false})
  snow.position.set(0,.945,-3.652)
  let token='',ratio=null,wasTasted=false,wasWon=false,wasOn=false
  let start=-Infinity,capping=-Infinity,from=.4,upto=.4,direction=0,dip=-Infinity
  function draw(w,t,motion){
    const j=w?.jo
    group.visible=!!j?.bench
    if(!group.visible){wasOn=false;return false}
    const fraction=clamp(j.fraction||0)
    const key=[j.title,j.right,w.numbers[w.target]].join('|')
    const fresh=!wasOn||key!==token
    if(fresh){
      for(const [i,b] of bottles.entries()){
        b.mesh.material.uniforms.guest.value=Number(i?j.right==='Nell':j.title==='Nell’s Dry')
        joLabel(b.c,j,i,w.numbers[w.target]);b.paper.needsUpdate=true
      }
      from=upto=j.tasted?.46:.54
      token=key;start=dip=capping=-Infinity
    }else{
      if(ratio!==fraction){
        const dir=Number(fraction>ratio)
        // A drag can emit many changes. Make a single measured pour and
        // draw down a full trial before starting another. No overflow.
        if(t-start>=720){
          start=t;direction=dir
          from=upto
          upto=min(.965,(from>.795?.43:from)+.16+.12*Math.abs(ratio-fraction))
        }
      }
      if(!wasTasted&&j.tasted){
        dip=t;from=upto;upto=max(.26,from-.31);start=-Infinity
      }
      if(!wasWon&&j.win){capping=t;start=-Infinity}
    }
    ratio=fraction;wasTasted=j.tasted;wasWon=j.win;wasOn=true
    const elapsed=motion?t-start:Infinity
    const lift=!Number.isFinite(elapsed)?0:elapsed<220?smooth(elapsed/220):1-smooth((elapsed-455)/265)
    const stream=smooth((elapsed-205)/62)*(1-smooth((elapsed-455)/88))
    const incoming=smooth((elapsed-250)/265)
    const begin=from>.795&&upto<from&&Number.isFinite(elapsed)?mix(from,.43,smooth(elapsed/195)):from
    const tasting=motion&&t-dip<560&&dip>start
    const sip=tasting?(t-dip)/560:1
    const level=mix(begin,upto,tasting?smooth((sip-.22)/.51):incoming)
    const hop=.09*sin(PI*sip)
    brew.position.y=.047+hop;shell.position.y=.012+hop
    brew.scale.y=.271*level
    uniforms.pct.value=fraction*(j.right==='Nell'?.72:1.)
    uniforms.time.value=t*.001;uniforms.swirl.value=stream
    for(let i=0;i<2;i++){
      const a=motion&&direction===i?lift:0,s=i?1:-1
      bottles[i].mesh.position.set(s*(.53+.18*a+.066*sin(PI*a)),.03+.762*a+.105*sin(PI*a),mix(-.189,.004,a))
      bottles[i].mesh.rotation.z=s*1.93*a
    }
    flow.visible=stream>0
    if(flow.visible){
      const bottom=brew.position.y+.267*level
      const h=.543-bottom
      flow.position.set(direction?.018:-.018,bottom+h*(elapsed<280?1-stream*.5:stream*.5),.005)
      flow.scale.set(.8+sin(t*.034)*.12,h*stream,1.)
      flow.material.color.set(direction?0xe98422:0xffc457)
    }
    // The jug on the right goes back on the rack. The cork on the spare
    // coaster arcs up and over its lip when a full case leaves the room.
    const cap=j.win?(motion?smooth((t-capping)/480):1):0
    cork.position.set(mix(.277,.53,smooth(cap*1.3)),mix(.014,.755,cap)+.34*sin(cap*PI),mix(.026,-.189,cap))
    cork.rotation.z=-.16*sin(cap*PI)
    return !!(motion&&(lift>0||elapsed===0||stream>0||tasting||t-capping<485))
  }
  return {draw,dispose(){
    scene.remove(group)
    for(const m of group.children){m.geometry.dispose();m.material.dispose()}
    for(const b of bottles)b.paper.dispose()
  }}
}

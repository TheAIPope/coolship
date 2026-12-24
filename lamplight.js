import * as T from 'three'

// Treat the winter yard as a distant view behind the glazing. A ray through
// each real sash samples a common horizon, so the scenery shifts across the
// mullions with the observer. The irregularities on each old pane stay put.
let yard
export function winterGlass(material,rows,columns,invalidate){
  const view={value:1}
  if(!yard){
    yard=new T.TextureLoader().load('materials/dusk.webp',invalidate)
    yard.colorSpace=T.SRGBColorSpace
  }
  material.customProgramCacheKey=()=> 'winter-sash-'+rows+'-'+columns
  material.onBeforeCompile=program=>{
    program.uniforms.farm={value:yard}
    program.uniforms.winter=view
    program.vertexShader='varying vec3 sight;\n'+program.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 across = vec3(normal.z,0.,-normal.x);
      vec3 ray = position-cameraPosition;
      sight=vec3(dot(ray,across),ray.y,dot(ray,-normal));
    `)
    program.fragmentShader='uniform sampler2D farm;uniform float winter; varying vec3 sight;\n'+program.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 sash=vMapUv*vec2(${columns}.,${rows}.);
      vec2 pane=fract(sash);
      vec2 edge=min(pane,1.-pane);
      float patina=1.-smoothstep(.01,.16,min(edge.x,edge.y));
      float ripple=fract(dot(floor(sash),vec2(.592,.397)));
      vec2 landscape=vec2(.50,.329)+
        vec2(atan(sight.x,max(.02,sight.z)),atan(sight.y,length(sight.xz)))*vec2(.331,.709);
      landscape += .005*vec2(sin(sash.y*3.1+ripple),sin(sash.x*4.1+ripple))+.013*(ripple-.5);
      vec3 outside=texture2D(farm,clamp(landscape,vec2(.002),vec2(.998)),.64).rgb;
      // Cold condensation below, and warm light crossing the rippled glass.
      float dew=.085+.055*ripple+.195*patina+.26*pow(1.-vMapUv.y,4.);
      vec3 cold=outside*vec3(1.56,1.61,1.71)*(.84+.23*ripple);
      cold=mix(cold,vec3(.28,.45,.62)*diffuseColor.rgb,dew);
      cold+=.043*vec3(.79,.93,1.)*smoothstep(.56,1.,vMapUv.y);
      diffuseColor.rgb=mix(diffuseColor.rgb,cold,winter);
    `)
  }
  return season=>{view.value=[1,.18,.02,.69][season]}
}

// Suspended dried hop bines, as they would hang from a hook. Each paper-thin
// bract is folded down its centre. All of the foliage shares one static draw.
export function hangHops(scene,locations){
  let seed=29251
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const vertices=[],colors=[],indices=[]
  const rgb=new T.Color()
  function vert(x,y,z,c,k=1){
    vertices.push(x,y,z)
    rgb.set(c).multiplyScalar(k)
    colors.push(rgb.r,rgb.g,rgb.b)
  }
  function strand(x,y,z,x2,y2,z2,r){
    const i=vertices.length/3
    for(const s of [-1,1]){
      vert(x+s*r,y,z,0x6c5830)
      vert(x2+s*r,y2,z2,0x9a7235)
    }
    indices.push(i,i+1,i+2,i+2,i+1,i+3)
  }
  function bract(x,y,z,a,r,w,h,c,k){
    const u=Math.sin(a),v=Math.cos(a)
    const i=vertices.length/3
    vert(x,y,z,c,k*.57)
    vert(x+u*r*.48-v*w,y-h*.38,z+v*r*.48+u*w,c,k*.87)
    vert(x+u*r*.73,y-h*.49,z+v*r*.73,c,k*1.24)
    vert(x+u*r*.48+v*w,y-h*.38,z+v*r*.48-u*w,c,k*.74)
    vert(x+u*r,y-h,z+v*r,c,k*.9)
    indices.push(i,i+1,i+2,i,i+2,i+3,i+1,i+2,i+4,i+2,i+3,i+4)
  }
  for(const [x,y,z,s] of locations){
    for(let b=0;b<5;b++){
      const a=b*2.4+random()*.61,u=Math.sin(a),v=Math.cos(a)
      const length=(.56+.4*random())*s
      const r=(.1+.115*random())*s
      let prev=[x,y,z]
      for(let j=1;j<=7;j++){
        const t=j/7
        const px=x+u*r*t+.026*Math.sin(j+b),py=y-length*t,pz=z+v*r*t+.021*Math.cos(j)
        strand(...prev,px,py,pz,.008*s)
        prev=[px,py,pz]
        const aa=a+j*2.395
        if(j<2)continue
        const size=(.64+random()*.57)*s
        if((j+b)%3===0||j===7){
          const qx=px+.046*Math.sin(aa),qz=pz+.046*Math.cos(aa)
          strand(px,py,pz,qx,py-.037,qz,.003)
          const colour=random()>.62?0xc09a48:0xb5a150
          for(let m=0;m<14;m++){
            const scale=size*(.56+.47*Math.sin(Math.PI*m/13))
            bract(qx,py-(.027+.0055*m)*size,qz,aa+m*2.395,
              .041*scale,.025*scale,.048*size,colour,.57+random()*.7)
          }
        }else{
          for(let l=-1;l<=1;l++){
            bract(px,py,pz,aa+l*.413,(.097-.029*Math.abs(l))*size,.029*size,
              (.109-.023*Math.abs(l))*size,random()>.5?0x80722a:0x72622b,.68+random()*.62)
          }
        }
      }
    }
    for(let i=0;i<4;i++){
      const cy=y-.034*i
      strand(x-.04,cy,z+.03,x+.04,cy+.01,z+.03,.012)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const hops=new T.Mesh(geo,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}))
  hops.castShadow=hops.receiveShadow=true
  scene.add(hops)
}

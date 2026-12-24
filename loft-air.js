import * as T from 'three'

// Water suspended beyond the rising plumes. Sample two moving layers along
// each camera ray instead of stacking transparent planes across the room.
// All the masonry, fittings and custom liquid shaders see the same air.
const ray = `
  // Include the projection offset when looking in from the landing. Its
  // camera is cropped to just the visible portion of the doorway.
  vec2 projected=gl_Position.xy+gl_Position.w*projectionMatrix[2].xy;
  loftRay=vec3(projected/vec2(projectionMatrix[0][0],projectionMatrix[1][1]),
               -gl_Position.w) * mat3(viewMatrix);
`
const vapour = `
  varying vec3 loftRay;
  uniform sampler2D loftAir;
  uniform float loftTime,loftCloud;
  vec4 suspended(){
    float span=length(loftRay);
    vec3 dir=loftRay/max(.001,span);
    // Only integrate the part of a sightline inside the loft.
    float outside=max(0.,cameraPosition.z-8.)/max(.001,-dir.z);
    float path=max(0.,span-outside);
    vec3 eye=cameraPosition+outside*dir;
    // The draft runs to the slats. Low, close eddies climb past broader
    // banks in the rafters. Anchor both to the room as the player turns.
    vec3 a=eye+dir*min(2.25,path*.57);
    vec3 b=eye+dir*min(5.4,path*.82);
    vec2 q=vec2(a.x+.62*a.z,a.y-.47*a.z);
    vec2 st=vec2(b.z-.66*b.x,b.y+.38*b.x);
    vec2 drift=vec2(loftTime*.015,-loftTime*.023);
    vec2 eddy=texture2D(loftAir,q*vec2(.114,.174)+drift).gb-.5;
    vec3 bank=texture2D(loftAir,st*vec2(.073,.101)+drift*.6+eddy*.14).rgb-.5;
    float billow=eddy.x*.48+eddy.y*.24+bank.r*.36+bank.g*.57;
    float thickness=clamp(1.+billow,.52,1.55)*(.83+.22*smoothstep(.35,2.7,b.y));
    float optical=path*loftCloud*thickness*.21;
    // Amber pools under the lamps, blue scatter from the open shutters.
    float warm=.52-.37*smoothstep(2.,5.3,abs(b.x))+.12*dir.z;
    vec3 light=mix(vec3(.54,.63,.71),vec3(.88,.726,.564),warm);
    light*=.93+.16*smoothstep(.53,3.2,b.y)+.22*billow+.13*bank.b;
    float veil=1.-exp(-optical*optical);
    return vec4(light,veil*.964);
  }
`
const shade=`
  if(loftCloud>.001){
    vec4 mist=suspended();
    gl_FragColor.rgb=mix(gl_FragColor.rgb,mist.rgb,mist.a);
  }
`

export function loftAir(scene,steam,field,clock){
  const cloud={value:0}
  const uniforms={loftAir:field,loftTime:clock,loftCloud:cloud}
  const materials=new Set()
  scene.traverse(o=>{
    if(o.isMesh&&o!==steam)materials.add(o.material)
  })
  for(const m of materials){
    // Leave luminous sprites and shafts additive. Chain the original hooks
    // for patina on the wheel and basket and keep their program keys.
    if(!m.isShaderMaterial&&(!m.depthWrite||!m.fog))continue
    const prior=m.onBeforeCompile, key=m.customProgramCacheKey()
    m.customProgramCacheKey=()=>key+'-loft-air'
    m.onBeforeCompile=function(shader,renderer){
      prior.call(this,shader,renderer)
      Object.assign(shader.uniforms,uniforms)
      shader.vertexShader='varying vec3 loftRay;\n'+shader.vertexShader.replace(/}\s*$/,ray+'}')
      const hook=m.isShaderMaterial?'#include <colorspace_fragment>':'#include <fog_fragment>'
      shader.fragmentShader=vapour+shader.fragmentShader.replace(hook,hook+'\n'+shade)
    }
  }
  // The walk draws the hall after the attic into a shared depth buffer.
  // Complete the steam in front of that opening without fogging the hall.
  const doorway=new T.Mesh(new T.PlaneGeometry(1.86,2.66),new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`varying vec3 loftRay;
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        ${ray}
      }`,
    fragmentShader:vapour+'void main(){gl_FragColor=suspended();}'
  }))
  doorway.rotation.y=Math.PI
  doorway.position.set(0,1.33,7.92)
  function shadeOpening(renderer,camera){
    if(cloud.value>.001&&camera.position.z<7.92)renderer.render(doorway,camera)
  }
  return {cloud,shadeOpening}
}

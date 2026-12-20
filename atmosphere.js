'use strict';
// Tileable 3D value noise. Bake once so the optical-depth loop needs no hashes.
function weatherField(){
 const n=64,field=new Float32Array(n*n*n);
 let seed=22887;
 for(let f=4;f<=32;f*=2){
  const samples=Float32Array.from({length:f*f*f},()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296));
  const at=(x,y,z)=>samples[(x%f)+f*((y%f)+f*(z%f))];
  const coord=i=>i*f/n,frac=x=>ease(x%1);
  for(let i=0;i<field.length;i++){
   const a=coord(i%n),b=coord((i>>6)%n),c=coord(i>>12),x=a|0,y=b|0,z=c|0;
   const row=(j,k)=>mix(at(x,j,k),at(x+1,j,k),frac(a));
   const plane=k=>mix(row(y,k),row(y+1,k),frac(b));
   field[i]+=mix(plane(z),plane(z+1),frac(c))*(2.133333/f)
  }
 }
 const t=new G.Data3DTexture(Uint8Array.from(field,v=>Math.round(255*v)),n,n,n);
 t.format=G.RedFormat;t.minFilter=t.magFilter=G.LinearFilter;
 t.wrapS=t.wrapT=t.wrapR=G.RepeatWrapping;t.unpackAlignment=1;t.needsUpdate=true;
 return t
}

function createAtmosphere(){
 if(!renderer.capabilities.isWebGL2)return {
  uniforms:{},cast(){},integrate(){},glsl:'vec3 illuminate(vec2 uv,float z,vec3 col,float dof){return col;}'
 };
 const stage=new G.Scene(),copies=new WeakMap(),shaders=new WeakMap(),clip=new G.Frustum();
 stage.matrixWorldAutoUpdate=false;
 const solidDepth=new G.MeshBasicMaterial({colorWrite:false,side:G.DoubleSide});
 // Keep the original vertex displacements (terrain, fabric, wing joints and wind).
 function depthMaterial(m){
  if(!m.isShaderMaterial)return solidDepth;
  if(!shaders.has(m))shaders.set(m,new G.ShaderMaterial({
   colorWrite:false,side:G.DoubleSide,uniforms:m.uniforms,defines:m.defines,vertexShader:m.vertexShader,
   fragmentShader:m.uniforms.boughs?
    'varying vec3 twig;uniform sampler2D boughs;void main(){if(twig.z>.5&&texture2D(boughs,twig.xy).a<.42)discard;gl_FragColor=vec4(0.);}':
    'void main(){gl_FragColor=vec4(0.);}'
  }));
  return shaders.get(m)
 }
 function caster(m){
  if(!m.isMesh||!m.material.depthWrite||m.material.transparent||m.material.isMeshBasicMaterial||m.layers.mask===2)return;
  if(!m.isInstancedMesh&&!clip.intersectsObject(m))return;
  let proxy=copies.get(m);
  if(!proxy){
   const mat=depthMaterial(m.material);
   if(m.isSkinnedMesh){
    proxy=new G.SkinnedMesh(m.geometry,mat);
    proxy.skeleton=m.skeleton;proxy.bindMatrix=m.bindMatrix;proxy.bindMatrixInverse=m.bindMatrixInverse
   }else proxy=m.isInstancedMesh?new G.InstancedMesh(m.geometry,mat,1):new G.Mesh(m.geometry,mat);
   proxy.matrixAutoUpdate=false;proxy.frustumCulled=false;
   copies.set(m,proxy)
  }
  proxy.geometry=m.geometry;proxy.matrixWorld.copy(m.matrixWorld);
  if(m.isInstancedMesh){proxy.instanceMatrix=m.instanceMatrix;proxy.count=m.count}
  stage.children.push(proxy)
 }
 const direction=V(),origin=V(),along=V(),rise=V();
 function cascade(radius,size){
  const lamp=new G.OrthographicCamera(-radius,radius,radius,-radius,1,4001);
  const target=new G.WebGLRenderTarget(size,size,{depthTexture:new G.DepthTexture(size,size,G.UnsignedIntType)});
  const matrix=new G.Matrix4(),last=V(),pitch=2*radius/size;
  let realm,at=-Infinity,night;
  function render(close){
   if(!close&&realm===sites&&night===nightU.value&&Math.abs(T-at)<2&&last.distanceToSquared(cam.position)<14400)return;
   at=T;realm=sites;night=nightU.value;last.copy(cam.position);
   along.crossVectors(UP,direction).normalize();rise.crossVectors(direction,along);
   const snap=v=>Math.round(v.dot(last)/pitch)*pitch;
   origin.copy(direction).multiplyScalar(direction.dot(last)).addScaledVector(along,snap(along)).addScaledVector(rise,snap(rise));
   lamp.position.copy(origin).addScaledVector(direction,2000);
   lamp.lookAt(origin);lamp.updateMatrixWorld();
   matrix.multiplyMatrices(lamp.projectionMatrix,lamp.matrixWorldInverse);
   clip.setFromProjectionMatrix(matrix);stage.children.length=0;
   forest.prepare(lamp,!close,true);
   world.traverseVisible(caster);
   if(close){
    flight.traverseVisible(caster);
    for(const unit of encounters.units)unit.group.traverseVisible(caster)
   }
   renderer.setRenderTarget(target);renderer.render(stage,lamp)
  }
  return {render,matrix:{value:matrix},map:{value:target.depthTexture}}
 }
 const near=cascade(102.4,1024),wide=cascade(1382.4,1536);
 const rawAir=buffer(1,1),air=buffer(1,1),lens=new G.Vector2(),basis=new G.Matrix3();
 const common={eye:{value:cam.position},basis:{value:basis},lens:{value:lens},toSun:{value:direction},
  weather:{value:weatherField()},windTime:clockU,skyGrade:skyGradeU,sand:sandU,ocean:oceanU,
  farDepth:wide.map,farLight:wide.matrix};
 const uniforms={...common,nearDepth:near.map,nearLight:near.matrix,airLayer:{value:air.texture},airPixel:{value:new G.Vector2()}};
 const shared=`
 uniform mat3 basis;uniform vec2 lens;uniform vec3 eye,toSun,skyGrade;
 uniform float windTime,sand,ocean;
 uniform highp sampler3D weather;
 uniform sampler2D farDepth;uniform mat4 farLight;
 vec3 rayAt(vec2 uv){return basis*vec3((uv*2.-1.)*lens,-1.);}
 vec3 wind(vec3 p){
  return (p+vec3(-windTime*5.,0.,windTime*1.8))*vec3(.00066,.00148,.00066);
 }
 float edge(vec3 uvw){
  vec3 a=abs(uvw-.5);
  return 1.-smoothstep(.39,.499,max(a.x,max(a.y,a.z)));
 }
 float bank(vec3 q){
  float broad=texture(weather,q).r;
  return .70*broad+.30*texture(weather,q.yzx*3.64+.17).r;
 }
 `;
 // Front-to-back integration. Stop at scene depth, including when inside a bank.
 const airPass=new G.ShaderMaterial({vertexShader:stageVS,
  uniforms:{...common,clipNear,night:nightU,depthScene:{value:mainTarget.depthTexture},steps:{value:26}},
  fragmentShader:shared+`
  ${eyeDepthGL}
  varying vec2 coord;uniform float night,steps;uniform sampler2D depthScene;
  float profile(float h,float center,float width){
   float a=(h-center)/width;return max(0.,1.-a*a);
  }
  void main(){
   vec3 r=rayAt(coord);float z=eyeDepth(texture2D(depthScene,coord).r);
   float limit=min(3780.,length(r)*z);
   r=normalize(r);
   float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   float glow=pow(max(0.,dot(r,toSun)),8.);
   float mountain=max(skyGrade.x,skyGrade.y);
   float high=560.+215.*skyGrade.y+140.*ocean+90.*sand;
   vec3 sky=mix(vec3(.64,.79,.91),vec3(.069,.14,.31),night);
   vec3 beam=mix(mix(vec3(1.04,.88,.68),vec3(1.,.97,.91),mountain),vec3(.30,.42,.65),night);
   sky=mix(sky,beam,.48*sand);
   float tr=1.;vec3 total=vec3(0.);
   for(int i=0;i<32;i++){
    if(float(i)>=steps||tr<.025)break;
    float a=(float(i)+jitter)/steps;
    float d=a*a*limit;
    vec3 p=eye+r*d;
    float valley=profile(p.y,95.+100.*mountain,125.+90.*mountain);
    float layer=profile(p.y,high,166.+mountain*36.)+.69*profile(p.y,980.,194.);
    if(layer+valley<.001||d<7.)continue;
    vec3 q=wind(p);float n=bank(q);
    float density=n-(1.-layer)*.22;
    if(layer>.025&&density>.44){
     // Erode only the margins, retaining the broad sunlit billows.
     density+=(texture(weather,q.zxy*10.7+windTime*.002).r-.5)*.17;
    }
    float mass=smoothstep(.49,.705,density)*layer;
    float fog=valley*(.11+.89*smoothstep(.31,.69,n))*(.00025+.00048*mountain-.00013*ocean);
    float clouds=mass*(.0034+.00092*mountain);
    float sigma=(clouds+fog)*(1.-sand*.66)*smoothstep(6.,54.,d)*(1.-smoothstep(2360.,3780.,d));
    if(sigma<.000002)continue;
    float tau=sigma*(2.*float(i)+1.)*limit/(steps*steps);
    float alpha=1.-exp(-tau);
    vec3 sm=(farLight*vec4(p,1.)).xyz*.5+.5;
    float lit=1.-edge(sm)*step(texture2D(farDepth,sm.xy).r+.0006,sm.z);
    float shade=texture(weather,q+toSun*vec3(.066,.148,.066)).r;
    float direct=lit*(1.-smoothstep(.42,.76,shade)*layer*.84);
    vec3 L=sky*(.41-.126*mass)+beam*(.61+.61*glow)*direct;
    total+=tr*alpha*L;tr*=1.-alpha;
   }
   gl_FragColor=vec4(total,1.-tr);
  }`});
 // Denoise the jittered march in low resolution, respecting silhouettes.
 const filterAir=new G.ShaderMaterial({vertexShader:stageVS,
  uniforms:{clipNear,src:{value:rawAir.texture},depthScene:{value:mainTarget.depthTexture},airPixel:uniforms.airPixel},
  fragmentShader:`
   varying vec2 coord;uniform sampler2D src,depthScene;uniform vec2 airPixel;
   ${eyeDepthGL}
   float distanceAt(vec2 uv){return eyeDepth(texture2D(depthScene,uv).r);}
   void main(){
    float z=distanceAt(coord);float weights=0.;vec4 sum=vec4(0.);
    for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
     vec2 uv=coord+vec2(i,j)*airPixel;
     float err=(z-distanceAt(uv))/(13.+.14*z);
     float k=1./((1.+err*err)*(1.+.52*float(i*i+j*j)));
     sum+=texture2D(src,uv)*k;weights+=k;
    }
    gl_FragColor=sum/weights;
   }`});
 const glsl=shared+`
  uniform sampler2D airLayer,nearDepth;uniform vec2 airPixel;uniform mat4 nearLight;
  // Compare each texel before filtering so a single silhouette cannot smear across a slope.
  float pcf(sampler2D tex,vec3 p,float size,float bias){
   vec2 f=p.xy*size-.5,uv=(floor(f)+.5)/size;
   vec2 h=vec2(1./size,0.);
   vec4 d=vec4(texture2D(tex,uv).r,texture2D(tex,uv+h).r,texture2D(tex,uv+h.yx).r,texture2D(tex,uv+h.xx).r);
   vec4 shadow=step(d,vec4(p.z-bias/4000.));
   return mix(mix(shadow.x,shadow.y,fract(f.x)),mix(shadow.z,shadow.w,fract(f.x)),fract(f.y));
  }
  vec4 readAir(vec2 uv,float z){
   vec2 f=uv/airPixel-.5,base=(floor(f)+.5)*airPixel;
   f=fract(f);vec4 sum=vec4(0.);float weight=0.;
   for(int i=0;i<4;i++){
    vec2 offset=vec2(i%2,i/2),sampleUV=base+airPixel*offset;
    vec2 w=mix(1.-f,f,offset);
    float err=abs(z-getZ(sampleUV))/(12.+.12*z);
    float k=w.x*w.y/(1.+err*err);
    sum+=texture2D(airLayer,sampleUV)*k;weight+=k;
   }
   return sum/max(weight,.025);
  }
  // One screen-space bounce: occluders return diffuse radiance to adjacent surfaces.
  vec3 illuminate(vec2 uv,float z,vec3 color,float dof){
   vec3 rel=rayAt(uv)*z,w=eye+rel;
   vec3 N=cross(dFdx(rel),dFdy(rel));N*=inversesqrt(max(1.e-18,dot(N,N)));
   if(dot(N,rel)>0.)N=-N;
   if(z<2600.){
    float fade=1.-smoothstep(930.,2600.,z);
    float facing=clamp(dot(N,toSun),0.,1.);
    float slope=1.-facing;
    vec3 fp=(farLight*vec4(w+N*1.62,1.)).xyz*.5+.5;
    vec3 np=(nearLight*vec4(w+N*.16,1.)).xyz*.5+.5;
    float bias=.00000063*z*z;
    float blocked=edge(fp)*pcf(farDepth,fp,1536.,1.12+2.*slope+bias);
    if(edge(np)>0.)blocked=mix(blocked,pcf(nearDepth,np,1024.,.094+.24*slope+bias),edge(np));
    float altitude=560.+215.*skyGrade.y+140.*ocean+90.*sand;
    float overcast=smoothstep(.46,.68,bank(wind(w+toSun*max(0.,altitude-w.y)/toSun.y)));
    overcast*=1.-smoothstep(altitude-160.,altitude+120.,w.y);
    float shadow=(.26+.25*facing)*blocked+.179*overcast*(1.-blocked);
    color*=1.-fade*shadow*vec3(1.,.91,.76)*(1.-.42*night)*smoothstep(3.,17.,z);
    if(z<545.&&quality>.69&&dof<.46){
     float radius=clamp(z*.105,.21,29.);
     vec3 bounce=vec3(0.);float occ=0.;
     vec2 spoke=vec2(.87,.493);
     for(int i=0;i<12;i++){
      spoke=mat2(-.73737,.67549,-.67549,-.73737)*spoke;
      float a=(float(i)+1.)/12.;
      vec2 q=uv+spoke*(.028+.82*a*a)*radius/(2.*lens*z);
      vec3 delta=rayAt(q)*getZ(q)-rel;
      float dist=length(delta);vec3 D=delta/max(dist,.0001);
      float k=max(0.,dot(N,D)-.105)*(1.-smoothstep(.18*radius,radius,dist));
      occ+=k;bounce+=texture2D(img,q).rgb*k;
     }
     float strength=(1.-smoothstep(230.,545.,z))*(1.-dof);
     color*=1.-min(.43,occ*.097)*strength;
     color+=sqrt(max(color,vec3(0.)))*bounce*.078*strength;
    }
   }
   if(z>8.){
    vec4 air=readAir(uv,z)*smoothstep(8.,36.,z);
    color=color*(1.-air.a)+air.rgb;
   }
   return color;
  }`;
 function cast(){
  direction.set(mix(.25,-.29,nightU.value),.28,-1.).normalize();
  scene.updateMatrixWorld();
  wide.render(false);near.render(true)
 }
 function integrate(){
  basis.setFromMatrix4(cam.matrixWorld);
  lens.set(1/cam.projectionMatrix.elements[0],1/cam.projectionMatrix.elements[5]);
  const k=min(quality>.76?.4:.29,640/mainTarget.width);
  const width=max(1,Math.round(mainTarget.width*k)),height=max(1,Math.round(mainTarget.height*k));
  rawAir.setSize(width,height);air.setSize(width,height);uniforms.airPixel.value.set(1/width,1/height);
  airPass.uniforms.steps.value=quality>.76?30:18;
  screenQuad.material=airPass;renderer.setRenderTarget(rawAir);renderer.render(screen,screenCam);
  screenQuad.material=filterAir;renderer.setRenderTarget(air);renderer.render(screen,screenCam)
 }
 return {uniforms,glsl,cast,integrate}
}

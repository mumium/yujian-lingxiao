'use strict';
const $=id=>document.getElementById(id),canvas=$('world'),G=THREE,V=(...a)=>new G.Vector3(...a),C=x=>new G.Color(x);
const TAU=2*Math.PI,{sin,cos,abs,min,max,hypot,exp,sqrt,atan2,pow}=Math;
const clamp=(x,a=0,b=1)=>max(a,min(x,b)),mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>t*t*(3-2*t),rng=i=>{let v=sin(i*478.2+3.3)*74193.11;return v-Math.floor(v)};
const smooth=(x,y,rate,dt)=>mix(x,y,1-exp(-rate*dt));
const UP=V(0,1,0),FRONT=V(0,0,-1),EAST=V(1,0,0);
const renderer=new G.WebGLRenderer({canvas,antialias:false,powerPreference:"high-performance"});
loading.update(18,'正在载入山水与人物');
if(location.protocol==='file:')G.DefaultLoadingManager.onProgress=(_,done,total)=>{
 loading.update(18+Math.min(15,done)*4,'正在载入山水与人物')
};
renderer.autoClear=true;
const scene=new G.Scene(),cam=new G.PerspectiveCamera(60,1,.06,8000);
scene.fog=new G.Fog(0xffedce,246,3140);
const hemi=new G.HemisphereLight(0xe1f5ff,0x6eb9cb,1.78),sun=new G.DirectionalLight(0xffdb9c,3.12),rim=new G.DirectionalLight(0xb9efff,1.05);
sun.position.set(.43,.57,-.82);rim.position.set(-.4,.45,.8);scene.add(hemi,sun,rim);
const root=(parent,x=0,y=0,z=0)=>{let g=new G.Group();parent.add(g);g.position.set(x,y,z);return g};
const world=root(scene),air=root(scene),dynamic=root(scene);
const flat=(color,opt)=>new G.MeshBasicMaterial({color,...opt});
const gloss=(color,opt)=>new G.MeshPhongMaterial({color,shininess:27,specular:0x34373a,...opt});
const mesh=(g,geo,mat,x=0,y=0,z=0)=>{const m=new G.Mesh(geo,mat);g.add(m);m.position.set(x,y,z);return m};
const ballGeo=new G.SphereGeometry(1,20,14),boxGeo=new G.BoxGeometry(),ico=new G.IcosahedronGeometry(1,0);
function ell(parent,mat,x,y,z,a,b,d){
 let m=mesh(parent,ballGeo,mat,x,y,z);m.scale.set(a,b,d);return m
}
function rod(parent,mat,a,b,r,t=r,n=10){
 const v=b.clone().sub(a),m=mesh(parent,new G.CylinderGeometry(t,r,v.length(),n),mat);
 m.position.lerpVectors(a,b,.5);m.quaternion.setFromUnitVectors(UP,v.normalize());return m
}
function tube(parent,mat,pts,r,n=16,rad=6){
 return mesh(parent,new G.TubeGeometry(new G.CatmullRomCurve3(pts),n,r,rad,false),mat)
}
function geo(pos,idx,col,uv){
 let g=new G.BufferGeometry();g.setAttribute('position',new G.Float32BufferAttribute(pos,3));
 if(col)g.setAttribute('color',new G.Float32BufferAttribute(col,3));
 if(uv)g.setAttribute('uv',new G.Float32BufferAttribute(uv,2));
 if(idx)g.setIndex(idx);g.computeVertexNormals();return g
}
function surface(nx,ny,fn){
 const pos=[],idx=[],col=[],uv=[];
 for(let i=0;i<=ny;i++)for(let j=0;j<=nx;j++){
  let u=j/nx,v=i/ny,[x,y,z,c]=fn(u,v,i,j);
  pos.push(x,y,z);uv.push(u,v);if(c)col.push(c.r,c.g,c.b);
  let k=i*(nx+1)+j;if(i*j)idx.push(k-nx-2,k-nx-1,k,k-nx-2,k,k-1)
 }
 return geo(pos,idx,col.length?col:null,uv)
}
// Bake static architectural and plant details into one indexed mesh per landmark.
const stoneMat=gloss(0xffffff,{vertexColors:true,side:G.DoubleSide,shininess:10,specular:0x252525});
// Cache the simple solids used by thousands of branches and roof fittings.
// Reuse their endpoints, including the centre of each cap.
function taperedPost(top){
 const p=[],i=[],uv=[],sides=7;
 for(let j=0;j<=sides;j++){
  const a=TAU*j/sides,x=sin(a),z=cos(a);
  p.push(x,-.5,z,x*top,.5,z*top);uv.push(j/sides,0,j/sides,1);
  if(!j)continue;
  const k=2*j;
  i.push(k-2,k,k+1,k-2,k+1,k-1,16,k,k-2,17,k-1,k+1)
 }
 p.push(0,-.5,0,0,.5,0);uv.push(.5,.5,.5,.5);return geo(p,i,null,uv)
}
const beamGeo=taperedPost(1),coneGeo=taperedPost(.06);
const polyCache=new WeakMap();
function indexedSolid(g){
 if(polyCache.has(g))return polyCache.get(g);
 const p=[],i=[],lookup=new Map(),attr=g.attributes.position;
 for(let j=0;j<attr.count;j++){
  const x=attr.getX(j),y=attr.getY(j),z=attr.getZ(j);
  const key=x+','+y+','+z;
  if(!lookup.has(key)){lookup.set(key,p.length/3);p.push(x,y,z)}
  i.push(lookup.get(key))
 }
 const indexed=geo(p,i);
 polyCache.set(g,indexed);return indexed
}
function pack16(a,width){
 const out=new Uint16Array(a.length);
 for(let i=0;i<a.length;i++)out[i]=Math.round(65535*clamp(a[i]));
 return new G.BufferAttribute(out,width,true)
}
class Batch{
 constructor(){this.v=[];this.c=[];this.i=[];this.uv=[];this.tiles=[]}
 put(g,color,x,y,z,sx=1,sy=1,sz=1,q=null){
  const id=color===0x12455a?1:color===0xb62e17?2:color===0x681c13?3:color===0xf4b753?4:0;
  if(!id&&!g.index&&g instanceof G.PolyhedronGeometry)g=indexedSolid(g);
  const uv=g.attributes.uv;
  const p=g.attributes.position.array,n=this.v.length/3,base=C(color),v=V();
  for(let i=0;i<p.length;i+=3){
   v.set(p[i]*sx,p[i+1]*sy,p[i+2]*sz);if(q)v.applyQuaternion(q);
   this.v.push(x+v.x,y+v.y,z+v.z);this.c.push(base.r,base.g,base.b);
   this.uv.push(uv?uv.getX(i/3):0,uv?uv.getY(i/3):0);this.tiles.push(id)
  }
  if(g.index)for(const k of g.index.array)this.i.push(n+k);
  else for(let i=0;i<p.length/3;i++)this.i.push(n+i)
 }
 box(...a){this.put(boxGeo,...a)}
 bar(color,a,b,r,cone=false){
  const v=b.clone().sub(a),o=a.clone().lerp(b,.5);
  this.put(cone?coneGeo:beamGeo,color,o.x,o.y,o.z,r,v.length(),r,new G.Quaternion().setFromUnitVectors(UP,v.normalize()))
 }
 finish(group,mat=stoneMat){
  if(this.plants&&!this.v.length){
   const anchor=root(group);
   forest.mount(group,anchor,this.plants);return anchor
  }
  // Full precision positions, with normalized attributes for shading.
  const g=geo(this.v,this.i),norm=g.attributes.normal.array;
  const quantized=new Int8Array(norm.length);
  for(let i=0;i<norm.length;i++)quantized[i]=Math.round(clamp(norm[i],-1,1)*127);
  g.setAttribute('normal',new G.BufferAttribute(quantized,3,true));
  if(mat.vertexColors)g.setAttribute('color',pack16(this.c,3));
  if(mat===stoneMat||mat.map){
   g.setAttribute('uv',pack16(this.uv,2));
   g.setAttribute('finish',new G.Uint8BufferAttribute(this.tiles,1))
  }
  const surface=mesh(group,g,mat);
  if(this.plants)forest.mount(group,surface,this.plants);
  return surface
 }
}
const sandU={value:0};
const oceanU={value:0},reefU={value:null};
const clockU={value:0},nightU={value:0},haze={value:new G.Color().setRGB(.92,.89,.81)},rushU={value:0};
function shader(vertexShader,fragmentShader,uniforms={},opt={}){
 fragmentShader=fragmentShader.replace(/}\s*$/, 'gl_FragColor.rgb=pow(max(gl_FragColor.rgb,vec3(0.)),vec3(2.2));}');
 return new G.ShaderMaterial({vertexShader,fragmentShader,uniforms:{time:clockU,night:nightU,haze,rush:rushU,...uniforms},...opt})
}
const noiseGL=`
float hash(vec2 p){vec3 h=fract(p.xyx*vec3(.1031,.11369,.13787));h+=dot(h,h.yzx+19.19);return fract((h.x+h.y)*h.z);}
float noise(vec2 p){vec2 i=floor(p),a=fract(p);a=a*a*(3.-2.*a);return mix(mix(hash(i),hash(i+vec2(1,0)),a.x),mix(hash(i+vec2(0,1)),hash(i+1.),a.x),a.y);}
float fb(vec2 p){return .56*noise(p)+.27*noise(2.13*p+14.)+.12*noise(4.31*p)+.05*noise(9.4*p+27.);}
`;
// Stochastic texture bombing on a triangular lattice. Adjacent triangles
// share vertex samples. Unwrapped derivatives keep the mip level continuous.
const mineralGL=`
 vec3 mineralSample(sampler2D image,vec2 uv,vec2 node,vec2 du,vec2 dv){
  vec3 s=fract(vec3(node.xyx)*vec3(.1031,.103,.0973));
  s+=dot(s,s.yzx+33.33);
  s=fract((s.xxy+s.yzz)*s.zyx);
  float a=(s.z-.5)*.64;
  vec2 axis=normalize(vec2(1.,a))*(.84+.33*s.y);
  mat2 orient=mat2(axis,vec2(-axis.y,axis.x));
  return textureGrad(image,orient*uv+s.xy,orient*du,orient*dv).rgb;
 }
 vec3 mineral(sampler2D image,vec2 uv){
  vec2 q=mat2(1.,0.,-.57735,1.1547)*uv*1.42;
  vec2 node=floor(q),p=fract(q);
  float upper=step(1.,p.x+p.y);
  p=mix(p,1.-p,upper);
  node+=upper;
  float s=1.-2.*upper;
  vec3 wgt=vec3(1.-p.x-p.y,p);
  wgt=wgt*wgt*(3.-2.*wgt);
  wgt/=dot(wgt,vec3(1.));
  vec2 du=dFdx(uv),dv=dFdy(uv);
  vec3 c=mineralSample(image,uv,node,du,dv)*wgt.x+
         mineralSample(image,uv,node+vec2(s,0.),du,dv)*wgt.y+
         mineralSample(image,uv,node+vec2(0.,s),du,dv)*wgt.z;
  return c;
 }
 vec3 outcrop(sampler2D image,vec3 p,vec3 N){
  vec3 q=N*N;q*=q;q/=max(.001,q.x+q.y+q.z);
  return mineral(image,p.zy)*q.x+mineral(image,p.xz)*q.y+mineral(image,p.xy)*q.z;
 }
`;
const commonVS=`
varying vec3 w,n; varying vec2 st;
void main(){w=(modelMatrix*vec4(position,1.)).xyz;n=normalize(mat3(modelMatrix)*normal);st=uv;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
const commonFS=`
varying vec3 w,n; varying vec2 st;
uniform float time,night,rush;uniform vec3 haze;
float mist(){return smoothstep(275.,3020.,length(cameraPosition-w));}
`;
const reflection=new G.WebGLRenderTarget(768,432,{depthBuffer:true});
const mirror=cam.clone();
// Use the same depth conversion for the atmospheric passes, post and portrait.
const clipNear={value:cam.near};
const eyeDepthGL=`uniform float clipNear;
float eyeDepth(float d){return clipNear/(1.-d+d*(clipNear/8000.));}`;
let lake,sky;
// The most recent splashes share the lake shader. [world x, z, scale, age].
// [contact x, z, glow, seconds since the strike]. The points are fixed in
// the world as the rider pulls away from a discharge over the surface.
const dischargeU={value:[new G.Vector4(0,0,0,0),new G.Vector4(0,0,0,0)]};
const dischargeGL=`
  uniform vec4 discharge[2];
  vec3 spill(vec2 p,float roughness){
   vec3 light=vec3(0.);
   for(int j=0;j<2;j++){
    vec4 hit=discharge[j];
    if(hit.z<.002)continue;
    vec2 ray=p-hit.xy;
    float r2=dot(ray,ray);
    if(r2>36.)continue;
    float corona=hit.z/(1.+r2*1.94);
    float core=hit.z*exp(-r2*17.);
    if(j==0){light+=vec3(.09,.56,.38)*corona*.57;continue;}
    light+=vec3(.16,.42,1.)*corona*(1.25+roughness)+vec3(.78,.94,1.)*core;
   }
   return light;
  }`;
const swordWaves={count:{value:0},data:{value:Array.from({length:12},()=>new G.Vector4())}};
const skyTex=['assets/pan1.png','assets/pan2.png','assets/pan3.png','assets/pan4.png','assets/pan5.png','assets/pan6.png','assets/pan7.png','assets/pan8.png'].map(loading.texture);
let skies;
async function weather(){
 skies=await Promise.all(skyTex);
 for(let tex of skies)tex.anisotropy=8;
 await mapsReady;
 sky=mesh(scene,new G.SphereGeometry(5000,48,24),shader(commonVS,commonFS+noiseGL+`
 uniform float sand,ocean;uniform vec3 skyGrade;
 uniform sampler2D north,east,south,west;
 // 2048 pixels per quadrant with 62 pixels of bleed on either edge.
 vec3 panel(sampler2D img,float a,float y){
  float delta=mod(a+2.,4.)-2.;
  float x=.5+delta*(2048./2172.);
  return texture2D(img,clamp(vec2(x,y),.001,.999)).rgb*(1.-smoothstep(.472,.528,abs(delta)));
 }
 void main(){
  vec3 d=normalize(w-cameraPosition);
  float az=atan(d.x,-d.z)*.636619772;
  float y=.105+log(max(.0001,(1.+d.y)/max(.0001,length(d.xz))))*1.80083;
  vec3 col=panel(north,az,y)+panel(east,az-1.,y)+panel(south,az-2.,y)+panel(west,az-3.,y);
  vec2 overhead=d.xz/(.18+max(.02,d.y));
  float silk=fb(overhead*vec2(2.,5.)+vec2(.005*time,0.));
  vec3 zen=mix(vec3(.075,.37,.54),vec3(.035,.062,.18),night);
  zen+=mix(vec3(.52,.46,.38),vec3(.05,.09,.23),night)*(.55*(1.-d.y)+smoothstep(.32,.93,silk)*.72);
  vec2 star=overhead*134.;float f=hash(floor(star));
  zen+=night*step(.985,f)*(1.-smoothstep(.01,.17,length(fract(star)-.5)))*.87;
  col=mix(col,zen,smoothstep(.79,1.,y));
  col=mix(haze,col,smoothstep(.0,.20,y));
  // Reduce sunset spill at the cool, misty and alpine horizon.
  float cold=max(skyGrade.x,skyGrade.y)*(.93-.93*night);
  float bright=dot(col,vec3(.24,.68,.08));
  vec3 air=mix(vec3(.75,.925,.926),vec3(.817,.889,1.014),skyGrade.y);
  col=mix(col,bright*air,cold*mix(.82,.47,smoothstep(.31,.86,y)));
  col=mix(col,col*vec3(1.034,.998,.941),skyGrade.z*(1.-night));
  // Keep the same perspective projection and the same sun and moon.
  // Suspended dust occludes the distant blue peaks toward the Silk Road.
  vec3 warmth=mix(vec3(1.13,.825,.69),vec3(1.08,.85,.96),night);
  float dustBand=1.-smoothstep(.015,.237,d.y);
  col=mix(col,mix(col*warmth,haze,dustBand*.89),sand);
  if(ocean>.5){
   col=mix(col*vec3(.78,1.03,1.16),haze,1.-smoothstep(.121,.29,d.y));
   // A pale river of stars rotates with the sky, not the camera.
   float band=d.y-.46-.37*d.x+.16*d.z;
   float veil=exp(-band*band*42.)*smoothstep(.06,.28,d.y)*night;
   col+=veil*vec3(.15,.39,.51)*fb(overhead*7.+silk*2.);
   vec2 stars=overhead*218.;
   col+=veil*step(.96,hash(floor(stars)))*(1.-smoothstep(.01,.25,length(fract(stars)-.5)));
  }
  // Project both bearings into the same focal plane, independent of FOV and aspect.
  vec3 v=mat3(viewMatrix)*d;
  vec3 light=mat3(viewMatrix)*normalize(vec3(mix(.25,-.29,night),.28,-1.));
  vec2 xy=(v.xy/max(.001,-v.z)-light.xy/max(.001,-light.z))/mix(.052,.094,night);
  float r=length(xy);
  if(light.z<-.01&&r<6.){
   vec3 tint=mix(vec3(1.,.68,.26),vec3(.47,.76,1.),night);
   col+=tint*(.32*exp(-abs(r-1.)*2.)+.15*exp(-r*.65));
   float maria=fb(xy*4.3+fb(xy*7.))* .73+.27*fb(xy*34.);
   float craters=smoothstep(.32,.72,maria);
   vec3 moon=mix(vec3(.59,.74,.87),vec3(1.,.989,.90),craters);
   moon+=.14*pow(min(r,1.),6.);
   col=mix(col,mix(vec3(1.,1.,.875),moon,night),1.-smoothstep(.992,1.007,r));
  }
  col=mix(haze,col,smoothstep(-.095,.035,d.y));
  gl_FragColor=vec4(col,1.);
 }`,{north:{},east:{},south:{},west:{},skyGrade:skyGradeU,sand:sandU,ocean:oceanU},{side:G.BackSide,depthWrite:false}));
 sky.renderOrder=-100;
 // Keep a dense grid under the rider and open it out towards the horizon.
 const water=seaGrid();
 const waves=commonVS.replace('void main()',oceanVertex+'\nvoid main()')
  .replace('st=uv;', 'st=uv;if(ocean>.5)displace(w,n);');
 lake=mesh(scene,water,shader(waves,commonFS+noiseGL+dischargeGL+waveGL+`
 uniform vec4 strikes[12];uniform int strikeCount;
 uniform sampler2D reef;uniform float ocean;
 uniform sampler2D env;uniform vec2 res;uniform vec3 pilot,course;uniform float intensity;
 void main(){
  vec3 eye=normalize(cameraPosition-w);
  float d=distance(w,cameraPosition);
  float t=time*.7;
  vec2 p=w.xz;float small=1.-smoothstep(14.,180.,d);
  // Remove wavelengths below a pixel before they can shake an entire reflection.
  float footprint=max(length(dFdx(p)),length(dFdy(p)));
  float detail=1.-smoothstep(.09,1.7,footprint);
  float r=(fb(p*vec2(.38,1.4)+vec2(.2,t))-.5)*(.1+.9*detail);
  float q=(fb(p.yx*vec2(.28,.14)-t*.43)-.5)*(1.-.86*smoothstep(.31,4.3,footprint));
  float s=(noise(p*vec2(3.,10.)-t)-.5)*(1.-smoothstep(.024,.22,footprint));
  float shore=0.,breakers=0.,cap=0.,ridge=0.,lift=0.;
  vec2 tilt=vec2(0.);
  if(ocean>.5){
   // Resolve small ripples in world space beyond the geometric mesh.
   vec4 field=seaField(p,.24*d);
   float fine=1.-smoothstep(80.,940.,d);
   vec2 ripple=p+vec2(r,q)*.38;
   vec2 chop=vec2(.058,.051)*cos(dot(ripple,vec2(.94,.82))-time*3.5)
            +vec2(-.031,.063)*cos(dot(ripple,vec2(-.86,1.74))-time*4.36)
            +vec2(.016,.044)*cos(dot(ripple,vec2(1.19,3.2))-time*5.79);
   tilt=-field.yz+chop*(1.-smoothstep(43.,303.,d))+
     vec2(q*.34+s*.15,r*.44)*(.24+.76*fine);
   float bed=texture2D(reef,(p+4803.)/9600.).r*64.-48.;
   float depth=field.x-bed;
   shore=1.-smoothstep(0.,32.,depth+3.*q);
   // Foam forms where wave crests converge. Carry the foam grain forward
   // more slowly than the crest so its broken edge trails into the trough.
   vec2 drift=p-vec2(.63,1.76)*time;
   float froth=fb(drift*vec2(.61,.85)+q*.91);
   float lace=mix(.5,noise(drift*3.17+froth*1.92),detail);
   float pores=mix(.5,.74*froth+.26*lace,.2+.8*detail);
   lift=field.x;
   ridge=field.w+.06*lift;
   float compression=ridge+.51*(pores-.42)+r*.23;
   cap=smoothstep(.46,.82,compression)*smoothstep(.19,.65,pores);
   cap+=.38*smoothstep(.33,.66,compression)*smoothstep(.44,.72,pores);
   float lip=depth+.85*r+.51*pores;
   breakers=(1.-smoothstep(.36,7.1,lip))*(.29+.78*smoothstep(.2,.89,cos(lip*1.9+pores*3.2)+q));
   breakers*=.29+.93*pores;
   // A broken plume expands at the foot of the harbour cascade.
   vec2 impact=mod(p-vec2(0.,358.)+4800.,9600.)-4800.;
   float span=length(vec2(max(0.,abs(impact.x)-31.),impact.y));
   if(span<40.){
    float foamLine=sin(1.19*span-3.9*time+3.63*pores);
    breakers+=exp(-.084*span)*(.23+1.82*pores+.42*foamLine);
    tilt+=vec2(r,s)*.49*exp(-.13*span);
   }
  }
  vec2 uv=gl_FragCoord.xy/res;uv.y=1.-uv.y;
  uv+=vec2(r*.024,q*.028+r*.052+s*.04*small)*(.22+.78*small);
  if(ocean>.5){
   vec2 lens=(viewMatrix*vec4(tilt.x,0.,tilt.y,0.)).xy;
   uv+=lens*vec2(.147,.116)+vec2(0.,lift*.21/max(8.,d));
  }
  // Local wave fronts push the actual reflection in opposite directions.
  vec2 slope=vec2(0.);
  float foam=0.;
  for(int i=0;i<12;i++){
   if(i>=strikeCount)break;
   vec4 h=strikes[i];
   vec2 diff=(p-h.xy)/h.z;
   float dist2=dot(diff,diff);
   if(dist2>6.)continue;
   float len=sqrt(dist2);
   float phase=len-(1.-pow(1.-h.w,2.))*1.93+.13*r+.081*s;
   float cut=(1.-h.w)*smoothstep(0.,.07,h.w);
   float band=exp(-abs(phase+.13)*4.7)*cut;
   slope+=diff/(len+.02)*sin(17.*phase+.87*q)*band;
   float front=1.-smoothstep(.01,.124,abs(phase));
   float curl=(.5+.5*cos(27.*phase))*band;
   foam+=((.55+.7*front)*curl+.5*front*cut)*smoothstep(-.41,.29,s+r*1.3+q);
  }
  for(int j=0;j<2;j++){
   vec4 hit=discharge[j];
   if(hit.z<.002)continue;
   vec2 ray=p-hit.xy;
   float rr=dot(ray,ray);
   if(rr>36.)continue;
   float len=sqrt(rr);
   if(j==0){
    float gust=exp(-abs(len-.28-4.4*hit.w)*2.8)*hit.z;
    slope+=(ray+.54*vec2(-ray.y,ray.x))/(len+.01)*gust*.69;
    foam+=gust*(.22+.28*max(0.,r+q));
    continue;
   }
   float phase=len-6.4*hit.w+.088*s-.09*r;
   float band=exp(-abs(phase)*4.6)*(1.-smoothstep(.04,.68,hit.w));
   slope+=ray/(len+.01)*cos(22.*phase)*.48*band;
   foam+=band*(.24+.31*max(0.,r+q));
  }
  uv+=(viewMatrix*vec4(slope.x,0.,slope.y,0.)).xy*.052;
  // Mirror near the reflection buffer edge instead of stretching its last pixel.
  uv=1.-abs(1.-abs(uv));
  vec3 ref=texture2D(env,clamp(uv,.002,.998)).rgb;
  ref=pow(ref,vec3(.454545));vec3 sea=mix(vec3(.019,.325,.344),vec3(.017,.052,.158),night);
  vec3 col=mix(sea,ref,.32+.67*pow(1.-abs(eye.y),3.));
  vec3 N=normalize(vec3(q*.21+.63*slope.x,1.,r*.42+s*.18*small+.63*slope.y));
  if(ocean>.5){
   vec2 normalXZ=tilt+.63*slope;
   N=normalize(vec3(normalXZ.x,1.,normalXZ.y));
   vec3 sun=normalize(vec3(mix(.25,-.29,night),.28,-1.));
   float facing=clamp(dot(eye,N),0.,1.);
   float fresnel=.052+.91*pow(1.-facing,4.2);
   float scatter=smoothstep(.13,3.81,lift+1.1*ridge)*(.31+.69*max(0.,dot(-eye,sun)));
   // At altitude the visible colour follows banks of cloud shadow,
   // rather than the instantaneous height of each wave. Breakers
   // and specular highlights still follow the actual surface normal.
   float horizon=smoothstep(136.,857.,d);
   vec2 current=vec2(.00231*p.x+.00121*p.y,.00193*p.y-.00119*p.x);
   float bankShade=fb(current+vec2(.0035,-.003)*time+q*.083);
   float deepMix=mix(.21+.63*smoothstep(-3.3,2.4,lift),bankShade,.34+.62*horizon);
   vec3 deep=mix(vec3(.013,.11,.195),vec3(.037,.349,.443),deepMix);
   vec3 blue=mix(deep,vec3(.055,.77,.69),shore)*(.75+.65*max(0.,dot(N,sun)));
   scatter*=1.-.88*horizon;
   blue+=vec3(.048,.19,.16)*scatter;
   blue*=mix(vec3(1.),vec3(.32,.51,.77),night);
   col=mix(blue,ref,.12+.74*fresnel);
   col+=vec3(.07,.135,.117)*scatter*(1.-night*.74);
   float whiten=clamp(breakers+cap*1.32,0.,1.)*(1.-smoothstep(610.,1860.,d));
   vec3 foamColor=mix(vec3(.86,.97,1.),vec3(.31,.72,.94),night);
   col=mix(col,foamColor,whiten);
   col+=night*shore*vec3(.04,.61,.78)*smoothstep(.24,.55,q+.4*r);
  }
  col+=vec3(.55,.93,1.)*(min(foam,1.2)+dot(slope,slope)*.56);
  float hazeGlints=ocean*smoothstep(390.,1720.,d);
  float glitter=pow(max(0.,dot(reflect(-eye,N),normalize(vec3(mix(.25,-.29,night),.28,-1.)))),220.-156.*hazeGlints);
  glitter*=1.-.713*hazeGlints;
  col+=vec3(1.,.87,.53)*glitter*(1.5-night);
  col+=vec3(.69,.98,1.)*(r*.17+q*.14+.65*smoothstep(.38,.57,r+s*.58)*small)*(1.-.48*ocean);
  vec2 tail=w.xz-pilot.xz;
  float behind=-dot(tail,course.xz);
  float side=abs(dot(tail,vec2(-course.z,course.x)));
  float wave=abs(side-behind*.65-r*.47);
  float wake=intensity*(1.-smoothstep(.8,5.,pilot.y-w.y))*smoothstep(-.55,.6,behind)*(1.-smoothstep(2.,19.,behind));
  col+=vec3(.67,.98,1.)*wake*(1.-smoothstep(.0,1.1,wave))*(.84+q+s);
  col*=1.-.29*exp(-.36*dot(tail,tail)-pilot.y*.19);
  col+=spill(p,s+q*1.8);
  // The last terrain tiles blend into the same atmosphere as open water.
  gl_FragColor=vec4(mix(col,haze,smoothstep(1520.,4200.,d)),1.);
 }`,{ocean:oceanU,reef:reefU,discharge:dischargeU,strikes:swordWaves.data,strikeCount:swordWaves.count,pilot:{value:V()},course:{value:V()},intensity:{value:0},env:{value:reflection.texture},res:{value:new G.Vector2(1,1)}},{side:G.DoubleSide}));
 lake.userData.waves=water;
 lake.geometry=lake.userData.flat=new G.PlaneGeometry(9216,9216,72,72).rotateX(-Math.PI/2);
 lake.frustumCulled=false;
}
function lightRealm(isNight){
 nightU.value=isNight;
 ['north','east','south','west'].forEach((name,i)=>sky.material.uniforms[name].value=skies[i*2+1-isNight]);
 hemi.color.set(isNight?0x8ba7fa:0xe1f5ff);hemi.intensity=isNight?1.1:1.78;
 sun.color.set(isNight?0xd2deff:0xffdb9c);sun.intensity=isNight?1.8:3.12;
 rim.intensity=isNight?.62:1.05;
 scene.fog.color.set(isNight?0x5a7aca:0xd3d2c1);
 haze.value.copy(scene.fog.color).convertLinearToSRGB();
}
function renderWorld(){
 clipNear.value=cam.near;
 sky.position.copy(cam.position);
 lake.position.set(128*Math.round(cam.position.x/128),0,128*Math.round(cam.position.z/128));
 // Never sample a reflection from the preceding camera pose.
 if(lake.visible){
  const flip=v=>{v.y*=-1;return v};
  mirror.position.copy(flip(cam.position.clone()));
  mirror.up.copy(flip(UP.clone().applyQuaternion(cam.quaternion))).negate();
  mirror.lookAt(flip(FRONT.clone().applyQuaternion(cam.quaternion)).add(mirror.position));
  mirror.projectionMatrix.copy(cam.projectionMatrix);
  sky.position.copy(mirror.position);
  updateLevels(player.pos,true);lake.visible=dynamic.visible=false;
  rift.setMirroring(true);forest.prepare(mirror,true);
  renderer.setRenderTarget(reflection);renderer.render(scene,mirror);renderer.setRenderTarget(null);
  updateLevels(player.pos,false);lake.visible=dynamic.visible=true;rift.setMirroring(false);sky.position.copy(cam.position)
 }
 portraitLight.draw();atmosphere.cast();forest.prepare(cam);
 renderer.setRenderTarget(mainTarget);renderer.render(scene,cam);atmosphere.integrate();postProcess()
}

const craftMap={value:null},wallMap={value:null};
const mapsReady=Promise.all(['assets/craft.png','assets/cliffs.png'].map(loading.texture)).then(([atlas,wall])=>{
 wall.wrapS=wall.wrapT=G.RepeatWrapping;wall.anisotropy=6;wallMap.value=wall;craftMap.value=atlas;atlas.anisotropy=8;
});
stoneMat.onBeforeCompile=s=>{
 s.uniforms.craft=craftMap;
 s.vertexShader='attribute float finish;varying vec3 grainPoint;varying vec3 tileUV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n tileUV=vec3(uv,finish);grainPoint=position;');
 s.fragmentShader='uniform sampler2D craft;varying vec3 grainPoint;varying vec3 tileUV;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec2 c=tileUV.xy;float matID=tileUV.z;
 // Keep the cut lines on the tiles. Vary the glaze and timber separately
 // across neighbouring bays, without mirroring any architectural motifs.
 vec2 q=vec2(grainPoint.x+.49*grainPoint.z,grainPoint.y+.34*grainPoint.z);
 float age=texture2D(craft,.006+.484*fract(q*.137)).g;
 float wear=texture2D(craft,.505+.48*fract(q*.043+age*.049)).g;
 if(matID==1.){
  vec2 uvq=vec2(fract(c.x*3.),c.y);
  vec2 v=vec2(c.x*42.,c.y*27.);
  float spot=1.-smoothstep(.49,1.34,max(fwidth(v.x),fwidth(v.y)));
  float bead=mix(.5,.5+.5*cos(6.28318*v.x),spot);
  float edge=1.-smoothstep(.012,.23,fract(v.y+floor(v.x)*.41));
  vec3 glaze=textureGrad(craft,.505+uvq*.49,dFdx(c)*vec2(1.47,.49),dFdy(c)*vec2(1.47,.49)).rgb;
  diffuseColor.rgb=mix(pow(glaze,vec3(2.2)),vec3(.012,.061,.085),.38)*(.77+.73*bead-.21*edge*spot);
 }else if(matID>1.5&&matID<3.5){
  vec2 uvq=vec2(fract(c.x*3.),fract(c.y));
  vec3 panel=texture2D(craft,.004+uvq*.492).rgb;
  diffuseColor.rgb=mix(diffuseColor.rgb,pow(panel,vec3(2.2)),matID==2.?.65:.42);
 }else if(matID==4.){
  diffuseColor.rgb*=.72+.37*texture2D(craft,.004+c*.492).g;
 }
 diffuseColor.rgb*=.894+.16*age+.119*wear;
 `)
};
const buffer=(w,h)=>new G.WebGLRenderTarget(w,h,{depthBuffer:false});
const mainTarget=new G.WebGLRenderTarget(1,1,{samples:0}),bloomA=buffer(1,1),bloomB=buffer(1,1);
mainTarget.depthTexture=new G.DepthTexture(1,1,G.UnsignedIntType);
const screenCam=new G.OrthographicCamera(-1,1,1,-1,0,1),screen=new G.Scene();
const stageVS='varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}';
const blur=new G.ShaderMaterial({vertexShader:stageVS,uniforms:{img:{value:null},delta:{value:new G.Vector2()},pick:{value:0}},fragmentShader:`
 varying vec2 coord;
 uniform vec2 delta;uniform sampler2D img;uniform float pick;
 void main(){
  vec3 color=vec3(0.);
  for(int i=-5;i<=5;i++){
   float t=float(i);vec3 f=texture2D(img,coord+delta*t).rgb;
   float bright=max(max(f.r,f.g),f.b);
   color+=f*mix(1.,smoothstep(.57,1.,bright),pick)*exp(-t*t*.062)*.148;
  }
  gl_FragColor=vec4(color,1.);
 }`});
// Portrait lens. Downsample only scenery behind the moving rider, then
// gather a circular aperture. A coverage channel prevents the face, hair
// and weapon from bleeding into the defocused background.
const backdrop=buffer(1,1),focusRange={value:0};
const portraitDown=new G.ShaderMaterial({vertexShader:stageVS,
 uniforms:{clipNear,img:{value:mainTarget.texture},depthScene:{value:mainTarget.depthTexture},focusRange,pixel:{value:new G.Vector2()}},
 fragmentShader:`
 varying vec2 coord;
 ${eyeDepthGL}
 uniform sampler2D img,depthScene;
 uniform float focusRange;
 uniform vec2 pixel;
 void main(){
  vec4 sum=vec4(0.);
  for(int j=0;j<9;j++){
   vec2 tap=coord+pixel*(vec2(mod(float(j),3.),floor(float(j)/3.))-1.)*1.24;
   float z=eyeDepth(texture2D(depthScene,tap).r);
   float w=smoothstep(focusRange+.48,focusRange+1.88,z);
   sum+=vec4(texture2D(img,tap).rgb*w,w);
  }
  gl_FragColor=sum/9.;
 }`});
const portraitIris=new G.ShaderMaterial({vertexShader:stageVS,
 uniforms:{img:{value:bloomB.texture},radius:{value:new G.Vector2()}},
 fragmentShader:`
 varying vec2 coord;
 uniform sampler2D img;
 uniform vec2 radius;
 void main(){
  vec4 sum=vec4(0.);
  for(int j=0;j<39;j++){
   float t=float(j);
   float a=t*2.39996323;
   vec4 s=texture2D(img,coord+radius*sqrt(t/38.)*vec2(cos(a),sin(a)));
   float l=dot(s.rgb,vec3(.21,.72,.07));
   sum+=s*(.81+.88*l*l);
  }
  gl_FragColor=vec4(sum.rgb/max(sum.a,.001),clamp(sum.a*.183,0.,1.));
 }`});
const lensU={value:V()};
// Scene-referred palettes, interpolated with the same weights as terrain.
const paletteU={value:new G.Vector4()},skyGradeU={value:V()};
const palettes=[
 [1.045,1.006,.955,1.106],[.914,1.034,1.026,.894],[.935,1.012,1.085,.877],
 [1.032,1.025,.951,.972],[1.096,.988,.887,1.043],[.925,1.028,1.065,1.003]
].map(p=>new G.Vector4(...p));
function gradeRealm(p,snow=0,west=0,sand=0){
 const meadow=ramp(788,1545,abs(localAxis(p.pos.x)));
 const look=paletteU.value;
 if(oceanU.value)look.copy(palettes[5]);
 else look.copy(palettes[0]).lerp(palettes[3],meadow).lerp(palettes[1],west).lerp(palettes[2],snow).lerp(palettes[4],sand);
 skyGradeU.value.set(west,snow,meadow*(1-west)*(1-snow)*(1-sand)*(1-oceanU.value))
}
const atmosphere=createAtmosphere();
const finalGrade=new G.ShaderMaterial({vertexShader:stageVS,uniforms:{...atmosphere.uniforms,clipNear,palette:paletteU,focusRange,backgroundLayer:{value:backdrop.texture},jump:lensU,quality:{value:1},pixel:{value:new G.Vector2()},depthScene:{value:mainTarget.depthTexture},img:{value:mainTarget.texture},bloom:{value:bloomA.texture},rush:rushU,night:nightU},fragmentShader:`
 varying vec2 coord;
 uniform sampler2D img,bloom;uniform vec4 palette;
 uniform float rush,night,focusRange;uniform vec3 jump;uniform sampler2D backgroundLayer;
 uniform sampler2D depthScene;uniform vec2 pixel;uniform float quality;
 ${eyeDepthGL}
 float getZ(vec2 q){return eyeDepth(texture2D(depthScene,q).r);}
`+atmosphere.glsl+`
 void main(){
  vec2 v=coord-.5;
  float r=length(v);
  // Refraction is restricted to the departure impulse. The focal point
  // remains readable; the horizon at the edges stretches past the player.
  float border=smoothstep(.06,.64,r);
  float pinch=(jump.x*.095-jump.z*.037)*border;
  vec2 uv=clamp(coord-v*pinch,.001,.999);
  vec3 color=texture2D(img,uv).rgb;
  if(jump.y>.001){
   float split=jump.y*border;
   vec2 ray=v*.024*split;
   color.r=texture2D(img,clamp(uv+ray,.001,.999)).r;
   color.b=texture2D(img,clamp(uv-ray,.001,.999)).b;
   vec3 sum=vec3(0.);
   for(int j=1;j<=8;j++)sum+=texture2D(img,uv-v*split*.018*float(j)).rgb;
   color=mix(color,sum*.125,split*.7);
   color+=vec3(.076,.125,.24)*split*split;
  }
  vec2 dir=v*rush*.013*smoothstep(.145,.62,r);
  if(rush>.02&&r>.15&&getZ(uv)<860.){
   // Preserve the hot cores of local discharges. Otherwise each high-
   // contrast stroke repeats once per radial blur tap at the screen edge.
   vec3 sum=color;
   float weight=1.;
   float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   for(int j=0;j<10;j++){
    vec3 tint=texture2D(img,uv-dir*(float(j)+jitter)*.52).rgb;
    float k=1.-.92*smoothstep(.71,.97,max(tint.b,tint.r));
    sum+=tint*k;weight+=k;
   }
   float keep=.92*smoothstep(.71,.99,max(color.b,color.r));
   color=mix(sum/weight,color,keep);
  }
  if(rush<.26||r<.23){
   vec3 a=texture2D(img,uv+vec2(pixel.x,0.)).rgb;
   vec3 b=texture2D(img,uv-vec2(pixel.x,0.)).rgb;
   vec3 c=texture2D(img,uv+vec2(0.,pixel.y)).rgb;
   vec3 d=texture2D(img,uv-vec2(0.,pixel.y)).rgb;
   vec3 avg=(a+b+c+d)*.25;
   // Follow the local edge tangent to smooth ribbons, hair and distant rigging.
   vec3 luma=vec3(.2126,.7152,.0722);
   vec2 tangent=vec2(dot(c-d,luma),dot(b-a,luma));
   float contrast=length(tangent);
   tangent*=pixel/max(.036,contrast);
   vec3 along=.5*(texture2D(img,uv+.61*tangent).rgb+texture2D(img,uv-.61*tangent).rgb);
   color=mix(color,along,.63*smoothstep(.045,.27,contrast));
   color=mix(color,avg,smoothstep(.065,.59,length(color-avg))*.34);
  }
  float z=getZ(uv);
  float dof=0.;
  if(focusRange>0.){
   vec4 bg=texture2D(backgroundLayer,uv);
   dof=smoothstep(focusRange+.52,focusRange+2.,z)*smoothstep(.09,.97,bg.a);
   color=mix(color,bg.rgb,dof);
  }
  color=illuminate(uv,z,color,dof);
  vec3 halo=texture2D(bloom,uv).rgb;
  color+=halo*(.52+.26*rush+.16*night)*(1.-.56*dof);
  color=pow(max(color,vec3(0.)),vec3(.45));
  color=1.074*color/(.939+.197*color);
  float Y=dot(color,vec3(.24,.658,.102));
  float atmosphere=smoothstep(3.,39.,z)*(1.-dof*.25);
  float chroma=mix(1.037,palette.w,atmosphere);
  color=mix(vec3(Y),color,chroma);
  vec3 tone=mix(vec3(1.018,1.006,.993),palette.xyz,atmosphere);
  color*=mix(tone,vec3(.935,.984,1.091)*mix(tone,vec3(1.),.68),night);
  color+=vec3(-.012,.008,.018)*(1.-smoothstep(.06,.58,Y))*atmosphere;
  color+=.069*(color-.43)*(1.-smoothstep(.57,.96,Y));
  color-=max(color-.84,0.)*.14;
  color+=vec3(.006,.016,.032)*(1.-color);
  color*=1.-.3*r*r;
  gl_FragColor=vec4(color,1.);
 }`});
const screenQuad=mesh(screen,new G.PlaneGeometry(2,2),blur);
function postProcess(){
 screenQuad.material=blur;
 let w=bloomA.width,h=bloomA.height;
 function pass(source,dest,x,y,pick){
  blur.uniforms.img.value=source.texture;blur.uniforms.delta.value.set(x/w,y/h);blur.uniforms.pick.value=pick;
  renderer.setRenderTarget(dest);renderer.render(screen,screenCam)
 }
 pass(mainTarget,bloomB,.56,0,1);pass(bloomB,bloomA,0,.56,0);
 if(quality>.69){pass(bloomA,bloomB,1.32,0,0);pass(bloomB,bloomA,0,1.32,0)}
 focusRange.value=0;
 if(orbit.portrait&&flight.visible){
  const r=cam.position.distanceTo(flight.position);
  if(r<6.3){
   focusRange.value=r;
   const aperture=(1-ramp(1.44,6.3,r))*.015+.0028;
   backdrop.setSize(w,h);
   portraitDown.uniforms.pixel.value.copy(finalGrade.uniforms.pixel.value);
   portraitIris.uniforms.radius.value.set(aperture*h/w,aperture);
   screenQuad.material=portraitDown;renderer.setRenderTarget(bloomB);renderer.render(screen,screenCam);
   screenQuad.material=portraitIris;renderer.setRenderTarget(backdrop);renderer.render(screen,screenCam)
  }
 }
 screenQuad.material=finalGrade;renderer.setRenderTarget(null);renderer.render(screen,screenCam)
}

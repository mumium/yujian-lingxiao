// Use the dragon's actual animated spine as the coordinate system for the
// wake. No camera-facing sprites. Each patrol uses three shared draw calls.
function guardianWeather(group,id,frames){
 const field=root(group),ice=id===0,fire=id===1,bolt=id===2,earth=id===3;
 field.name=['霜环冰棱','赤焰流火','雷暴电冕','浮岩砂暴'][id];
 const uniforms={bones:{value:frames},charge:{value:0},clock:{value:0}};
 const common=`
  uniform mat4 bones[33];uniform float charge,clock;
  varying vec3 w,n;varying vec2 st;
  vec3 bend(float u,vec3 d){
   float f=clamp(u*32.,0.,32.);
   int j=min(31,int(f));
   return mix((bones[j]*vec4(d,1.)).xyz,(bones[j+1]*vec4(d,1.)).xyz,f-float(j));
  }
  float rand(float i){return fract(sin(i*34.12+5.21)*5453.67);}
  float taper(float u){return .96-.54*u*u;}
  void projectPoint(vec3 p){
   w=(modelMatrix*vec4(p,1.)).xyz;
   gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
  }`;
 const flags='#define ELEMENT '+id+'\n';
 const fog=commonFS+noiseGL;
 // The cross sections are closed, irregular tubes. Low frequencies follow the
 // animal. Finer noise runs down the wake faster than the large eddies.
 const tube=new G.BufferGeometry(),pos=[],tri=[];
 const strands=fire?9:bolt?2:3;
 for(let k=0;k<strands;k++){
  const base=pos.length/3;
  for(let i=0;i<=104;i++)for(let j=0;j<7;j++){
   pos.push(i/104,j/7,k);
   if(i<104){
    const a=base+i*7+j,b=base+i*7+(j+1)%7;
    tri.push(a,b,a+7,b,b+7,a+7)
   }
  }
 }
 tube.setAttribute('position',new G.Float32BufferAttribute(pos,3));tube.setIndex(tri);
 const wake=mesh(field,tube,shader(flags+common+`
  varying float strength;
  void main(){
   float u=position.x,k=position.z,h=position.y*6.283185;
   float a=u*12.+k*2.094-clock*1.92;
   float r=2.5+.49*sin(23.*u+k+clock*2.);
   float radius=.59;
   #if ELEMENT==1
    a=1.57+(k-4.)*.65+u*5.-clock*2.48+.2*sin(31.*u-6.*clock);
    r=1.65+.39*sin(u*35.-9.*clock+k);
    radius=.59+.29*sin(37.*u-12.*clock+k*3.);
   #elif ELEMENT==2
    a=14.*u+k*3.14159-clock*2.7;
    r=2.67;radius=.36;
   #elif ELEMENT==3
    a=u*9.+k*2.094-clock*1.18;
    radius=.87;r=2.85+.44*sin(u*12.+k);
   #endif
   strength=smoothstep(.0,.116,u)*(1.-smoothstep(.77,1.,u));
   float width=radius*strength*(1.+charge*.49);
   vec3 normal=vec3(cos(a+h),sin(a+h),0.);
   vec3 d=vec3(r*cos(a),r*sin(a),0.)+width*normal;
   #if ELEMENT==1
    d.y+=.81;
   #endif
   vec3 p=bend(u,d*taper(u));
   n=mat3(modelMatrix)*(bend(u,d*taper(u)+normal)-p);
   st=vec2(u*14.+k*4.3,cos(h)+k*7.);
   projectPoint(p);
  }`,flags+fog+`
  varying float strength;
  void main(){
   float v=fb(st*vec2(1.37,1.6)-vec2(time*4.21,.43*time));
   float face=abs(dot(normalize(cameraPosition-w),normalize(n)));
   float fade=strength*(1.-mist())*pow(face,.63);
   #if ELEMENT==0
    vec3 hue=mix(vec3(.21,.67,1.),vec3(.86,1.27,1.43),v);
    float alpha=(.23+.84*smoothstep(.45,.87,v));
   #elif ELEMENT==1
    float l=clamp(.98*v+face*.24,.0,1.);
    vec3 hue=mix(vec3(1.17,.117,.0),vec3(1.64,1.22,.34),pow(l,3.));
    float alpha=smoothstep(.41,.84,l)*.94;
   #elif ELEMENT==2
    vec3 hue=mix(vec3(.48,.16,1.),vec3(1.,.87,1.45),v);
    float alpha=.13+.45*smoothstep(.46,.8,v);
   #else
    vec3 hue=mix(vec3(.34,.125,.036),vec3(1.,.69,.29),v);
    float alpha=.67*smoothstep(.14,.76,v);
   #endif
   gl_FragColor=vec4(hue,alpha*fade);
  }`,uniforms,{transparent:true,depthWrite:false,blending:earth||fire?G.NormalBlending:G.AdditiveBlending}));
 wake.frustumCulled=false;
 function debris(fine){
  const count=fine?316:earth?54:ice?53:93;
  const geom=earth?new G.DodecahedronGeometry(1,0):new G.OctahedronGeometry(1,0);
  const indexes=Float32Array.from({length:count},(_,i)=>i+1);
  geom.setAttribute('seed',new G.InstancedBufferAttribute(indexes,1));
  const material=shader(flags+(fine?'#define FINE\n':'')+common+`
   attribute float seed;
   varying float light;
   void main(){
    float a=rand(seed),b=rand(seed+371.),c=rand(seed+789.);
    float speed=.09+.043*a;
    #if ELEMENT==1
     speed*=2.75;
    #elif ELEMENT==3
     speed*=.54;
    #endif
    float u=fract(b+clock*speed);
    float angle=u*12.+clock*(.66+a)+c*6.28;
    float radius=1.8+a*2.;
    float k=.24+.31*a;
    vec3 scale=vec3(.51,1.88,.51);
    #if ELEMENT==1
     angle=-clock*2.35+c*4.3+u*5.;
     radius=1.19+a*1.27;scale=vec3(.52,1.5,.83);
    #elif ELEMENT==2
     scale=vec3(.15,1.67,.15);k*=.69;
    #elif ELEMENT==3
     scale=vec3(.87+a*.41,.7+c*.79,1.);
     k=(.19+.6*a*a);
     radius=2.3+.67*sin(u*18.+c*7.+clock);
    #endif
    #ifdef FINE
     radius+=1.76*c;scale=vec3(.11,.18,.11);k=.19+a*.23;
    #endif
    k*=smoothstep(.0,.1,u)*(1.-smoothstep(.87,1.,u))*(1.+.47*charge);
    float tilt=angle+clock*(.61+c)+a*13.;
    mat2 rot=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt));
    vec3 center=vec3(radius*cos(angle),radius*sin(angle),0.)*taper(u);
    #if ELEMENT==1
     center.y+=1.+a*1.46;
    #endif
    vec3 d=position*scale*k;
    d.xy=rot*d.xy;d.yz=rot*d.yz;
    vec3 norm=normal/scale;
    norm.xy=rot*norm.xy;norm.yz=rot*norm.yz;
    vec3 p=bend(u,center+d);
    n=normalize(mat3(modelMatrix)*(bend(u,center+d+norm)-p));
    light=a;st=uv;projectPoint(p);
   }`,flags+(fine?'#define FINE\n':'')+commonFS+`
   varying float light;
   void main(){
    float sun=.5+.5*dot(n,normalize(vec3(.58,.86,.48)));
    float edge=pow(1.-abs(dot(n,normalize(cameraPosition-w))),3.);
    #if ELEMENT==0
     vec3 col=mix(vec3(.116,.49,.92),vec3(1.35,1.73,1.8),sun*sun+.5*edge);
    #elif ELEMENT==1
     vec3 col=vec3(1.64,.38+.71*sun,.08+.25*sun);
    #elif ELEMENT==2
     vec3 col=vec3(1.13,1.,1.72);
    #else
     vec3 col=mix(vec3(.18,.086,.053),vec3(.84,.55,.29),sun);
     col+=vec3(.91,.54,.12)*smoothstep(.74,.96,edge);
    #endif
    #ifdef FINE
     col+=vec3(.52,.44,.31);
    #endif
    gl_FragColor=vec4(mix(col,haze,mist()),1.);
   }`,uniforms);
  const particles=new G.InstancedMesh(geom,material,count);
  field.add(particles);particles.frustumCulled=false;
  return particles
 }
 const chunks=debris(false),flecks=debris(true);
 return (t,wind,lod)=>{
  field.visible=!group.userData.dying;
  if(!field.visible)return;
  uniforms.clock.value=t;uniforms.charge.value=wind;
  flecks.visible=lod<2;chunks.count=lod<2?chunks.instanceMatrix.count:24;
  if(!bolt||group.userData.arrival?.value<.8)return;
  const phase=Math.floor(t*7.8);
  for(let i=0;i<(lod===2?2:5);i++){
   const j=1+Math.floor(rng(phase*17+i)*23),chain=[];
   const angle=i*1.77+phase*2.31;
   for(let n=0;n<5;n++){
    const a=angle+.83*n,r=n===0||n===4?1.14:3.33+.81*sin(i+n);
    chain.push(V(r*cos(a),r*sin(a),0).applyMatrix4(frames[j+n*2]).multiplyScalar(group.scale.x).add(group.position))
   }
   thunder.arc(chain,.44+wind*.34,9,phase+i*74,1.2,0,3,6)
  }
 }
}

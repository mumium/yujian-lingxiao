// The plume and the airborne fragments share the collision point, surface
// normal, scale and clock. All fragments of a contact are one instance.
function makeGroundImpacts(pool){
 // Heavy strokes and a full second of continuous fire can overlap.
 const limit=60;
 // Several intersecting lobes expand, roll and drift separately. A
 // view-dependent optical thickness keeps the edge of each lobe soft.
 function cluster(){
  const g=new G.SphereGeometry(1,12,8),p=g.attributes.position;
  const verts=[],key=[],faces=[];
  for(let j=0;j<13;j++){
   const start=verts.length/3;
   const seed=[rng(j*19+7),rng(j*23+3),rng(j*391+31),j];
   for(let k=0;k<p.count;k++){
    verts.push(p.getX(k),p.getY(k),p.getZ(k));key.push(...seed)
   }
   for(const k of g.index.array)faces.push(start+k)
  }
  g.dispose();
  const out=new G.BufferGeometry();
  out.setIndex(faces);out.setAttribute('position',new G.Float32BufferAttribute(verts,3));
  out.setAttribute('key',new G.Float32BufferAttribute(key,4));
  return out
 }
 const plumes=pool(cluster(),spellShader(`
  attribute vec4 key;
  varying vec3 mark,local,eye,normalV;
  varying float den;
  void main(){
   float t=instanceColor.x,id=instanceColor.z,code=instanceColor.y;
   vec3 s=fract(key.xyz+vec3(id*.865,id*1.7,id*.33));
   float snow=1.-step(.25,abs(code-3.));
   float sand=step(4.5,code);
   float age=clamp((t-s.y*.081)*(1.+.23*s.z),0.,1.);
   float lane=mod(key.w,4.);
   float a=key.w*2.39996+id+.56*s.x+.37*age;
   vec2 az=vec2(cos(a),sin(a));
   float drift=sin(1.570796*pow(age,.71));
   float rise=sin(3.14159*pow(age,.79));
   float r=(.16+.16*lane+.61*s.x)*1.48*drift;
   float high=rise*(.17+.58*s.z*s.z+snow*.22)*(1.-.14*lane);
   float size=(.22+.51*s.y)*(.056+1.2*sqrt(age));
   vec3 center=vec3(az.x*r,high,az.y*r);
   center.x+=age*age*(.31+.73*sand);
   vec3 shape=position*vec3(1.39,.97-.104*lane,1.17);
   vec4 p=instanceMatrix*vec4(center+shape*size,1.);
   eye=cameraPosition-p.xyz;
   mark=vec3(age,code,id+key.w*4.);
   local=position;
   normalV=normalize(mat3(instanceMatrix)*position);
   den=.62+.47*s.x;
   gl_Position=projectionMatrix*viewMatrix*p;
  }`,noiseGL+`
  varying vec3 mark,local,eye,normalV;
  varying float den;
  uniform float night;
  void main(){
   vec3 p=normalize(local);
   float t=mark.x;
   float thickness=abs(dot(normalize(eye),normalize(normalV)));
   vec2 coord=vec2(p.x*1.54+p.z*.74,p.y*1.61-p.z*.52)+mark.z+vec2(-.64*t,-1.87*t);
   float swirl=fb(coord);
   float billow=fb(2.27*coord+vec2(swirl*1.97,swirl*1.46-t));
   float detail=noise(7.31*coord+vec2(2.31*billow,-2.5*t));
   float grain=swirl*.46+billow*.42+detail*.17;
   float absorb=smoothstep(.08,.86,thickness);
   float density=smoothstep(.19,.68,grain+.22*thickness-.26*t);
   float sun=clamp(.31+.29*p.y-.13*p.x+.59*grain,0.,1.);
   vec3 tint=mix(vec3(.089,.074,.058),vec3(.56,.53,.474),sun);
   float opacity=.51;
   if(abs(mark.y-3.)<.25){
    tint=mix(vec3(.29,.431,.626),vec3(1.,1.,1.),sun);
    opacity=.78;
   }else if(mark.y>4.5){
    tint=mix(vec3(.219,.067,.021),vec3(1.,.724,.363),sun);
    opacity=.83;
   }else if(mark.y>3.5||mark.y<1.5){
    tint=mix(vec3(.129,.135,.051),vec3(.808,.68,.389),sun);
    opacity=.25;
   }
   tint*=mix(vec3(1.),vec3(.434,.574,.884),night);
   float fade=smoothstep(.0,.125,t)*(1.-smoothstep(.23,.97,t))*smoothstep(.73,4.,length(eye));
   gl_FragColor=vec4(tint,absorb*density*opacity*fade*den);
  }`,{},{transparent:true,depthWrite:false}),limit,0);

 // Spin folded petals about two different axes. The same folded shape can
 // collapse into narrow ice chips, dry grains or little pieces of shale.
 const points=[],indices=[],seeds=[];
 for(let i=0;i<74;i++){
  const p=points.length/3;
  const seed=[rng(i*3+7),rng(i*7+39),rng(i*19+63)];
  for(const vertex of [[0,-1,.22],[-.52,-.23,.16],[0,.19,-.18],[.52,-.23,.16],
     [-.69,.56,.29],[.69,.56,.29],[-.26,1,.38],[.26,1,.38]]){
   points.push(...vertex);seeds.push(...seed)
  }
  for(const k of [0,2,1,0,3,2,1,2,4,4,2,6,2,7,6,2,5,7,3,5,2])indices.push(p+k)
 }
 const shards=geo(points,indices);
 shards.setAttribute('seed',new G.Float32BufferAttribute(seeds,3));
 const fragments=pool(shards,spellShader(floralGL+`
  attribute vec3 seed;
  varying vec3 tint;
  varying float alpha;
  mat2 spin(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
  void main(){
   float age=instanceColor.x,code=instanceColor.y,k=instanceColor.z;
   vec3 s=fract(seed+vec3(k*.97,k*.23,k*.12));
   bool meadow=abs(code-4.)<.25||code<1.5;
   bool snow=abs(code-3.)<.25;
   float t=clamp((age-s.x*.081)*(1.+s.y*.48),0.,1.);
   float a=6.2831853*s.z+.27*t;
   vec2 dir=vec2(cos(a),sin(a));
   float radial=(.49+1.48*s.x)*(1.-pow(1.-t,2.3));
   float height=4.*t*(1.-t)*(.266+1.22*s.y);
   float phase=s.z*49.+t*(8.+17.*s.y);
   float size=.017+.034*s.y;
   vec3 local=position;
   if(meadow){
    radial=radial*1.29+t*.42*sin(phase*.51);
    height=height*(1.57+.15*sin(phase*.49));
    local.x*=1.19;
    size*=1.69;
    tint=mix(species(instanceMatrix[3].xz),vec3(1.,.412,.391),s.x*.78);
    if(s.z<.24)tint=vec3(1.,.91,.76);
    if(s.y<.28)tint=mix(vec3(.11,.257,.023),vec3(.432,.542,.112),s.z);
   }else if(snow){
    height*=1.25;
    local.z*=2.;
    tint=mix(vec3(.43,.671,.937),vec3(1.,1.,1.),s.z);
   }else{
    height*=.86;
    local.x*=.75;local.z*=1.71;size*=.78;
    tint=code>4.5?mix(vec3(.22,.078,.015),vec3(.97,.573,.148),s.x):vec3(.22,.19,.165);
   }
   local.xy=spin(phase)*local.xy;
   local.yz=spin(phase*.63+s.x*12.)*local.yz;
   local.xz=spin(a)*local.xz;
   vec3 center=vec3(dir.x*radial,height,dir.y*radial);
   center.x+=t*t*(meadow?.57:.29);
   vec4 world=instanceMatrix*vec4(center+local*size,1.);
   tint*=.79+.18*cos(phase)+.12*position.y+.27*position.z;
   if(meadow)tint*=1.16;
   alpha=smoothstep(.0,.085,t)*(1.-smoothstep(.68,1.,t))*smoothstep(.66,4.,distance(cameraPosition,world.xyz));
   gl_Position=projectionMatrix*viewMatrix*world;
  }`,`
  varying vec3 tint;
  varying float alpha;
  uniform float night;
  void main(){
   gl_FragColor=vec4(tint*mix(vec3(1.),vec3(.58,.71,1.),night),alpha);
  }`,{},{transparent:true,depthWrite:false,side:G.DoubleSide,forceSinglePass:true}),limit,3);

 const pose=new G.Object3D();
 const normal=V();
 function burst(p,scale,t,seed,zone){
  if(t>=1||scale<.08||fragments.count>=limit)return;
  const d=clamp(scale*.23,.36,3.6),{x,z}=p;
  normal.set(groundAt(x-d,z)-groundAt(x+d,z),2*d,groundAt(x,z-d)-groundAt(x,z+d)).normalize();
  if(normal.y<.49)zone=2;
  pose.position.copy(p);pose.position.y=groundAt(x,z)+.061;
  pose.quaternion.setFromUnitVectors(UP,normal);
  pose.scale.setScalar(scale);
  pose.updateMatrix();
  for(const m of [plumes,fragments]){
   const i=m.count++;
   m.setMatrixAt(i,pose.matrix);m.instanceColor.setXYZ(i,t,zone,27*rng(seed))
  }
  if((zone===4||zone===1)&&t<.89&&player.pos.distanceToSquared(p)<210*210){
   const slots=fieldBlows.events.value;
   let i=fieldBlows.count.value;
   if(i<slots.length)fieldBlows.count.value++;
   else{
    i=0;
    for(let j=1;j<slots.length;j++)if(slots[j].w>slots[i].w)i=j;
    if(slots[i].w<t)return
   }
   slots[i].set(x,z,scale*2.06,t)
  }
 }
 return {plumes,fragments,burst}
}

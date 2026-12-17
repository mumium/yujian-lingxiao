// A spatial cut, not a travel animation. The destination is resolved in the
// input event. For a fraction of a second the old horizon remains visible on
// the faces of broken glass peeling away from the new world.
const rift=(()=>{
 const duration=.78,stretch=1.62,distance=3000;
 const group=root(scene);group.name='破空 · 余境';
 const camera={distance:1,lift:0,sway:0,roll:0,pitch:0,fov:0,warp:0};
 const memory=new G.WebGLRenderTarget(2,2,{depthBuffer:true});
 const tick={value:0},angle={value:new G.Vector2()};
 const origin=V(),front=V(),side=V(),sky=V();
 let active=false,jumpId=0;
 function age(p){return duration-p.warp}
 function locked(p){return age(p)*stretch<.075}
 function castingLocked(p){return age(p)*stretch<.17}
 // Voronoi fracture. Intersect a bounding square with the perpendicular
 // bisectors of neighbouring sites, then fan-triangulate the resulting cells.
 // Only the original cell borders glow, never the interior GPU triangles.
 const fracture=new G.BufferGeometry(),attributes={position:[],pivot:[],bary:[],shard:[]};
 const seeds=Array.from({length:178},(_,i)=>{
  const theta=i*2.3999632+.49*rng(i+41),r=.038+1.53*pow((i+rng(i+54))/178,.72);
  return V(cos(theta)*r*(.83+.27*rng(i*3)),sin(theta)*r,0)
 });
 for(let i=0;i<seeds.length;i++){
  const a=seeds[i];
  let cell=[V(-1.04,-1.04),V(1.04,-1.04),V(1.04,1.04),V(-1.04,1.04)];
  for(let j=0;j<seeds.length&&cell.length>2;j++){
   if(j===i)continue;
   const b=seeds[j],n=b.clone().sub(a),level=(b.lengthSq()-a.lengthSq())*.5;
   const out=[];
   for(let k=0;k<cell.length;k++){
    const q=cell[k],p=cell[(k+1)%cell.length];
    const x=q.dot(n)-level,y=p.dot(n)-level;
    if(x<=0)out.push(q);
    if((x<=0)!==(y<=0))out.push(q.clone().lerp(p,x/(x-y)))
   }
   cell=out
  }
  if(cell.length<3)continue;
  const pivot=cell.reduce((s,v)=>s.add(v),V()).multiplyScalar(1/cell.length);
  for(let k=0;k<cell.length;k++){
   const parts=[pivot,cell[k],cell[(k+1)%cell.length]];
   for(let l=0;l<3;l++){
    const v=parts[l];
    attributes.position.push(v.x,v.y,0);
    attributes.pivot.push(pivot.x,pivot.y,0);
    attributes.bary.push(+(l===0),+(l===1),+(l===2));
    attributes.shard.push(rng(i+11),rng(i+68),rng(i+2))
   }
  }
 }
 for(const [key,values] of Object.entries(attributes))fracture.setAttribute(key,new G.Float32BufferAttribute(values,3));
 const glass=mesh(group,fracture,new G.ShaderMaterial({
  uniforms:{oldSky:{value:memory.texture},clock:tick,angle},side:G.DoubleSide,transparent:true,forceSinglePass:true,depthWrite:false,
  vertexShader:`
   attribute vec3 pivot,shard,bary;
   varying vec3 tri,tone;varying vec2 st;varying float split;
   uniform vec2 angle;uniform float clock;
   void main(){
    float d=15.+15.*shard.y;
    float range=length(pivot.xy);
    float t=smoothstep(0.,1.,(clock-.052*shard.z-.115*range-.024)/(.403+.217*shard.y));
    vec2 ray=normalize(pivot.xy);
    vec3 shift=vec3(ray*angle*(.46+.86*shard.x)*d,d*(.41+.77*shard.y))*t;
    vec3 off=vec3((position.xy-pivot.xy)*d*angle,0.);
    vec3 axis=normalize(vec3(ray.y,-ray.x,shard.z-.5));
    float spin=(shard.x-.52)*6.3*t;
    vec3 twist=off*cos(spin)+cross(axis,off)*sin(spin)+axis*dot(axis,off)*(1.-cos(spin));
    vec3 p=vec3(pivot.xy*angle*d,-d)+twist+shift;
    p.xy+=vec2(-ray.y,ray.x)*t*(shard.z-.5)*d*.51;
    st=position.xy*.5+.5;
    tri=bary;tone=shard;split=t;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   uniform sampler2D oldSky;uniform float clock;
   varying vec3 tri,tone;varying vec2 st;varying float split;
   void main(){
    vec2 at=clamp(st,.001,.999);
    vec2 s=(st-.5)*(.009+.032*split);
    vec3 c=texture2D(oldSky,at).rgb;
    c.r=texture2D(oldSky,clamp(at+s,.001,.999)).r;
    c.b=texture2D(oldSky,clamp(at-s,.001,.999)).b;
    vec3 dist=tri/max(fwidth(tri),vec3(.0001));
    float edge=dist.x;
    float crack=exp(-edge*1.56)+.26*exp(-edge*.24);
    vec3 ice=mix(vec3(.25,.14,1.),vec3(.12,.85,1.),tone.z);
    float shear=smoothstep(.015,.127,clock);
    c=mix(c,c*vec3(.32,.56,1.2)+ice*.14,clamp(split*2.,.0,1.));
    c+=ice*crack*(.054+1.17*shear+.36*split)+.33*shear*crack*crack;
    float a=(1.-smoothstep(.34,.98,split))*(1.-smoothstep(.305,.572,clock));
    gl_FragColor=vec4(c,a);
   }`
 }));
 glass.frustumCulled=false;glass.renderOrder=-4;
 // Expanding three-dimensional fronts. Noise displaces the vertices themselves
 // so the silhouette changes as the camera passes through the front.
 const shell=mesh(group,new G.SphereGeometry(1,98,54),shader(noiseGL+`
  uniform float clock;
  varying vec3 normalV,eye,cell;
  void main(){
   float turbulence=fb(position.xy*3.4+position.z*1.8-clock*1.92);
   vec3 q=position*(.91+.173*turbulence);
   vec4 world=modelMatrix*vec4(q,1.);
   normalV=normalize(mat3(modelMatrix)*normal);cell=position;
   eye=cameraPosition-world.xyz;
   gl_Position=projectionMatrix*viewMatrix*world;
  }`,noiseGL+`
  uniform float clock;varying vec3 normalV,eye,cell;
  void main(){
   float rim=1.-abs(dot(normalize(normalV),normalize(eye)));
   float lobe=fb(cell.xy*3.+cell.z*4.-clock*2.);
   float caustic=fb(cell.yx*vec2(11.,17.)+cell.z*1.6+lobe*5.+clock*4.);
   float glint=pow(max(0.,1.-abs(caustic-.57)*4.65),4.);
   float edge=pow(rim,3.3);
   vec3 c=mix(vec3(.34,.15,.99),vec3(.09,.83,1.),lobe*.89+glint*.51);
   c+=vec3(.53,.47,.46)*pow(rim,7.);
   float alpha=(.22+.86*glint+.77*caustic)*edge*(1.-smoothstep(.225,.48,clock));
   gl_FragColor=vec4(c,alpha);
  }`,{clock:tick},{transparent:true,depthWrite:false,side:G.DoubleSide,forceSinglePass:true,blending:G.AdditiveBlending}));
 shell.renderOrder=1;
 const fragments=new G.InstancedMesh(new G.OctahedronGeometry(1),shader(`
  varying float f;varying vec3 rgb;
  void main(){
   f=abs(position.y);rgb=instanceColor;
   gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
  }`,`
  varying float f;varying vec3 rgb;uniform float clock;
  void main(){
   float pressure=smoothstep(.015,.11,clock)*(1.-smoothstep(.23,.55,clock));
   gl_FragColor=vec4(mix(pow(rgb,vec3(.45)),vec3(1.),.35*(1.-f)),pressure*(1.-f*.8));
  }`,{clock:tick},{transparent:true,depthWrite:false,blending:G.AdditiveBlending}),304);
 fragments.instanceMatrix.setUsage(G.DynamicDrawUsage);
 fragments.frustumCulled=false;fragments.renderOrder=4;group.add(fragments);
 const shardPose=new G.Object3D();
 const drift=Array.from({length:304},(_,i)=>{
  fragments.setColorAt(i,C([0x3ddaff,0xeddfff,0x7c79ff,0x9deaff,0x86aaff][i%5]));
  return {a:TAU*rng(i+137),r:rng(i+162)*15+2.3,speed:92+184*rng(i*33+2),
   depth:1+rng(i+313)*74,size:.009+.031*rng(i*77+11),phase:rng(i*19+28)}
 });
 const filament=V(),axis=V();
 function render(p,t){
  if(!active)return;
  const a=age(p);
  tick.value=a;
  glass.visible=a<.572;
  if(glass.visible){
   const f=Math.tan(cam.fov*Math.PI/360);
   angle.value.set(f*cam.aspect,f);
   glass.position.copy(cam.position);glass.quaternion.copy(cam.quaternion)
  }
  const u=ramp(0,.38,a),width=1.36+23.7*u;
  shell.visible=a<.48;
  shell.position.copy(origin).addScaledVector(front,4-4.2*u);
  shell.scale.set(width,width*.95,.67*width);
  shell.quaternion.copy(p.frame);
  fragments.visible=a<.55;let count=0;
  if(fragments.visible)for(let i=0;i<drift.length;i++){
   const q=drift[i],d=q.depth-a*q.speed;
   if(d<-23)continue;
   const rad=q.r*(.72+.25*u),phi=q.a+.14*a;
   axis.copy(side).multiplyScalar(cos(phi)).addScaledVector(sky,sin(phi));
   shardPose.position.copy(origin).addScaledVector(axis,rad).addScaledVector(front,d);
   const k=q.size*(.54+1.01*u);
   if(i%4){
    filament.copy(front).addScaledVector(axis,-.03).normalize();
    shardPose.quaternion.setFromUnitVectors(UP,filament);
    shardPose.scale.set(k,(1+9*q.phase)*(.34+camera.warp*.76),k)
   }else{
    shardPose.rotation.set(q.a+5*a,i*2+a*3,a*11+i);
    shardPose.scale.set(k*3,k*(5+13*q.phase),k*1.7)
   }
   shardPose.updateMatrix();fragments.setMatrixAt(count++,shardPose.matrix)
  }
  fragments.count=count;fragments.instanceMatrix.needsUpdate=true;
  // Tangled discharge between fragments of the aperture.
  if(a<.39){
   for(let j=0;j<5;j++){
    const id=j*83+jumpId*119,phase=a-j*.006;
    const power=ramp(0,.042,phase)*(1-ramp(.126+.07*rng(id),.337,phase));
    if(!power)continue;
    const phi=-1.43+j*.51+.26*u+rng(id+17)*.16;
    const point=(offset,r,z)=>origin.clone().addScaledVector(side,cos(phi+offset)*r)
      .addScaledVector(sky,sin(phi+offset)*r).addScaledVector(front,z);
    const radius=1.99+12*u;
    const first=point(0,radius,2-3*u);
    const bend=point(.32,radius*(.92+.5*rng(id+9)),2+3*rng(id+38));
    const last=point(.61+.19*rng(id+4),radius*1.12,5-6*u);
    thunder.arc([first,bend,last],.026+u*.022,1.55,id+Math.floor(a*12)*17,power*1.46,0,4,6)
   }
  }
 }
 function cameraImpulse(p){
  const t=age(p),c=camera;
  const stretch=ramp(0,.096,t)*(1-ramp(.096,.32,t));
  const kick=ramp(.108,.29,t)*(1-ramp(.29,.58,t));
  const settle=sin(max(0,t-.29)*16)*exp(-max(0,t-.29)*7)*ramp(.29,.39,t)*(1-ramp(.55,duration,t));
  const fold=1-ramp(0,.071,t);
  const energy=stretch+.57*kick;
  c.warp=clamp(energy+.3*fold);
  c.distance=1-.26*fold+.42*stretch-.18*kick+.11*settle;
  c.fov=-10*fold+30*stretch-7*kick+3.9*settle;
  c.roll=.037*stretch-.026*kick+.015*settle+.008*energy*sin(70*t);
  c.pitch=-.029*stretch+.017*kick+.008*energy*sin(110*t);
  c.lift=.13*energy*sin(54*t)+.14*stretch;
  c.sway=.126*energy*sin(43*t)-.31*stretch+.12*kick;
  lensU.value.set(stretch,energy,fold)
 }
 function clear(){
  group.visible=active=false;fragments.count=0;
  Object.assign(camera,{distance:1,lift:0,sway:0,roll:0,pitch:0,fov:0,warp:0});
  lensU.value.set(0,0,0)
 }
 function step(p,dt){
  if(!p.warp)return;
  const prev=p.warp;p.warp=max(0,p.warp-dt/stretch);
  if(prev>.34&&p.warp<=.34)notify(regionName(p)+'　·　破空三千米',1.22);
  if(!p.warp)clear();else cameraImpulse(p)
 }
 function setMirroring(on){group.visible=active&&!on}
 function crackle(power,delay=0){
  foley.play('bolt',power*.61,.93+.13*rng(T),.13,delay)
 }
 // The aperture transient is 117 ms into the cue, aligned to maximum recoil.
 function foldSound(){foley.play('jump',.86,.853+.023*rng(jumpId))}
 // Check both sides of a ridge and the space swept by the camera on recoil.
 // Moving the landing point vertically keeps the azimuth exact. Nothing along
 // the 3 km cut participates in simulation, collision or gate scoring.
 function placeArrival(p){
  const pos=p.pos;
  wrapWorld(pos);
  const floor=groundAt(pos.x,pos.z);
  let clear=max(floor+(floor>.01?19:11),floor+14+27*abs(front.y));
  const arm=max(12.4*clamp(orbit.range,.86,1.16),8.9*orbit.range)*max(1,1.05/max(.85,cam.aspect));
  for(let i=0;i<16;i++){
   const dx=cos(i*TAU/16),dz=sin(i*TAU/16);
   for(const r of [5,12,22,36]){
    const y=groundAt(pos.x+dx*r,pos.z+dz*r);
    clear=max(clear,y+max(8,arm*front.y+3))
   }
  }
  // Look past the first outcrop when arriving at a steep mountainside.
  for(let d=10;d<=130;d+=10){
   const x=pos.x+front.x*d,z=pos.z+front.z*d;
   clear=max(clear,groundAt(x,z)+15-d*clamp(front.y,-.35,1))
  }
  // The freestanding pinnacles, bridges and roofs have separate volumes.
  for(const o of obstacles){
   const a=o.g.position,dx=pos.x-a.x-o.x,dz=pos.z-a.z-o.z;
   const radius=o.box?hypot(o.r,o.depth):o.r*1.6;
   if(dx*dx+dz*dz>(radius+arm+4)**2)continue;
   // Include structures over the rock even if the roof was added first.
   const crown=o.mountain?o.r*(o.g.userData.fins?1:.32):o.r*.26;
   clear=max(clear,a.y+o.top+arm+crown+6)
  }
  pos.y=clamp(max(pos.y,clear),0,FLIGHT_CEILING);
  avoidTerrain(pos);wrapWorld(pos)
 }
 function sizeMemory(){
  const width=min(1920,canvas.width);
  memory.setSize(max(2,width),max(2,Math.round(width/cam.aspect)))
 }
 function prime(){
  const prev=renderer.getRenderTarget();
  sizeMemory();renderer.setRenderTarget(memory);renderer.clear();
  renderer.setRenderTarget(prev)
 }
 function jump(p){
  const prev=renderer.getRenderTarget();
  // Render the departure landscape only. The figure and effects must never
  // be duplicated on the broken facets.
  sizeMemory();
  dynamic.visible=false;thunder.clear();thunder.detach();
  renderer.setRenderTarget(memory);renderer.render(scene,cam);renderer.setRenderTarget(prev);dynamic.visible=true;

  front.copy(FRONT).applyQuaternion(p.frame);
  side.copy(EAST).applyQuaternion(p.frame);sky.copy(UP).applyQuaternion(p.frame);
  // Excess vertical travel is carried forward along the view azimuth at the
  // world bounds. Check the landing point, never sample intermediate gates.
  const before=p.pos.clone(),dy=clamp(front.y*distance,2.5-before.y,862-before.y);
  const ahead=sqrt(distance*distance-dy*dy);
  p.pos.set(before.x+sin(p.yaw)*ahead,before.y+dy,before.z-cos(p.yaw)*ahead);
  placeArrival(p);
  origin.copy(p.pos).addScaledVector(UP,1.38);
  p.distance+=distance;p.night=1-p.night;lightRealm(p.night);
  p.warp=duration;p.cd=6;p.wing=true;p.spread=1;p.wingAt=T;p.hit=p.spin=p.roll=p.bank=p.combo=0;
  p.castPose=0;p.extra=.96;p.heading=p.yaw;p.tilt=p.pitch*.71;p.motion.copy(front);
  face(p.avatar,p.heading,p.tilt);
  orbit.yaw=p.yaw;orbit.pitch=p.pitch;
  clearTrails();motes.length=petals.length=sparks.length=0;
  jumpId++;active=group.visible=true;cameraImpulse(p);
  foldSound()
 }
 clear();
 return {group,jump,prime,camera,step,clear,age,locked,castingLocked,render,setMirroring,crackle}
})();

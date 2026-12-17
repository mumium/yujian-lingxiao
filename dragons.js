// Wild guardians patrol a fixed route within each biome. Distances are in
// metres relative to the closest periodic copy, never the player's heading.
// kind, region, centre x/y/z, radius, speed, angular origin
const wildRoutes=[
 [6,3,115,792,2040,291,34,2.73],
 [7,5,2150,349,-1830,284,43,4.37],
 [8,6,1890,518,534,351,51,4.6],
 [9,2,-2180,491,-182,312,26,.87],
 [5,6,-2120,617,620,480,22,1.48]
];
function inTown(p,margin=0){
 if(oceanU.value)return hypot(localAxis(p.x),localAxis(p.z-270))<1240+margin;
 return hypot(localAxis(p.x),localAxis(p.z))<960+margin||
  hypot(localAxis(p.x-1640),localAxis(p.z+1457))<292+margin
}
// Scale, belly, mane, light, horns. The four crowns and dorsal fins use
// different proportions as well as different materials.
const dragonColors=[
 [0x3669ad,0xd1faff,0x8be3ff,0x78fcff,0xf3ffff],
 [0xa82614,0xffb546,0xe1370b,0xff8823,0x452e36],
 [0x352765,0xb3bfff,0x645dcb,0xce96ff,0xc3defb],
 [0x6e4930,0xedd49c,0x226350,0xffc45c,0xc1944b]
];
function skyDragon(kind){
 const group=new G.Group(),id=kind-6,earth=id===3,ice=id===0,fire=id===1;
 const [skin,pearl,mane,light,horn]=dragonColors[id];
 const size=earth?10:fire?7.7:8.4;
 const joints=32,length=[218,206,254,234][id];
 const volumes=Array.from({length:joints+1},(_,i)=>({
  point:V(),size:i?size*(1-.84*(i/joints)**2.3):size*1.48
 }));
 // Each cross-section follows the same orbit with a delay. Adding secondary
 // undulation in the radial plane gives a continuous S-curve through turns.
 function patrol(origin,t,route){
  const [,,,,,r,speed,start]=route;
  for(let i=0;i<=joints;i++){
   const d=length*i/joints,a=start+(t*speed-d)/r;
   const wave=t*[1.35,1.83,2.04,1.12][id]-d*.047;
   const R=r+(earth?20:32)*sin(wave);
   const y=32*sin(2*a)+[18,26,21,13][id]*cos(wave*.87);
   volumes[i].point.set(R*sin(a),y,R*cos(a)).add(origin)
  }
 }
 const head=root(group),b=new Batch(),lit=new Batch(),ink=0x171829;
 // Brow ridges, split muzzle, articulated-looking whiskers and forked antlers.
 function sphere(batch,c,x,y,z,w,h,l){batch.put(ballGeo,c,x,y,z,w,h,l)}
 function curl(batch,c,pts,r,tip=.014){
  const curve=new G.CatmullRomCurve3(pts),frames=curve.computeFrenetFrames(20,false);
  const points=curve.getSpacedPoints(20);
  batch.put(surface(8,20,(u,v,j)=>{
   const w=mix(r,tip,v**1.45),a=u*TAU;
   return points[j].clone().addScaledVector(frames.normals[j],cos(a)*w)
    .addScaledVector(frames.binormals[j],sin(a)*w).toArray()
  }),c,0,0,0)
 }
 sphere(b,skin,0,.03,.18,1.35,1.18,1.65);
 sphere(b,ink,0,-.46,1.64,.91,.56,1.52);
 sphere(b,pearl,0,-.83,1.71,.81,.32,1.36);
 sphere(b,skin,0,.09,1.73,.89,.55,1.57);
 sphere(b,mane,0,.19,2.96,.93,.54,.53);
 sphere(lit,light,0,1.13,.78,.22,.28,.27);
 for(const s of [-1,1]){
  const P=(x,y,z)=>V(s*x,y,z);
  sphere(b,ink,s*.49,.48,3.27,.2,.14,.19);
  sphere(b,ink,s*.89,.31,1.23,.43,.33,.49);
  sphere(lit,light,s*.99,.33,1.35,.34,.21,.43);
  sphere(b,ink,s*1.2,.32,1.55,.075,.18,.082);
  curl(b,pearl,[P(.35,.55,1.81),P(1,.78,1.37),P(1.65,.91,.56),P(1.91,1.27,-.28)],.24);
  curl(b,pearl,[P(.42,-.82,2.87),P(.36,-1.06,2.71),P(.63,-1.78,2.15),P(.42,-1.77,1.3)],.17);
  for(let i=0;i<7;i++){
   const z=1.39+i*.268;
   b.bar(0xfff3db,P(.81,-.11,z),P(.76,i===5?-.98:-.5,z+.05),i===5?.15:.081,true)
  }
  const H=earth?2.25:ice?3.73:3.04;
  curl(b,horn,[P(.61,.71,0),P(.94,1.47,-.36),P(1.46,H*.69,-1.72),P(1.31,H,-2.77)],earth?.42:.29,.045);
  for(let j=0;j<3;j++){
   const v=j*.44;
   curl(b,horn,[P(.98+.4*v,1.39+.48*v,-.51-v),P(1.33+v,1.98+.4*v,-.55-v),P(1.31+v,H*.8+.35*v,-1-v)],.14)
  }
  for(let j=0;j<16;j++){
   const a=-1.16+2.53*j/15,x=cos(a),y=sin(a);
   const h=2.14+.86*sin(j*2.62);
   curl(b,j%4?mane:pearl,[P(x,y,.65),P(x*1.74,y*1.76,-.38),P(x*h,y*h,-1.47),P(x*h*.94,y*h+.49,-2.9-rng(j)*1.66)],.32)
  }
  curl(lit,light,[P(.73,.09,2.89),P(2.76,-.45,2.4),P(3.44,-1.2,.8),P(4.81,-.71,-1.8),P(4.06,.21,-4.3),P(4.68,.76,-6.1)],.085)
 }
 b.finish(head);lit.finish(head,lampMat);
 const breath=mesh(head,ballGeo,glowMaterial(light,.86),0,-.38,3.4);
 const spine=new G.CatmullRomCurve3(volumes.map(v=>v.point));
 const body=surface(32,96,(u,v)=>[sin(u*TAU),cos(u*TAU),-v]);
 const pigment=c=>({value:C(c).convertLinearToSRGB()});
 const coat=shader(commonVS,commonFS+noiseGL+`
 uniform vec3 skin,pearl,light;
 void main(){
  vec2 cell=st*vec2(24.,66.);
  cell.x+=.5*mod(floor(cell.y),2.);
  vec2 p=fract(cell)-.5;
  float scale=length(p*vec2(.96,.78));
  float scallop=smoothstep(.22,.5,p.y+p.x*p.x*1.1);
  float band=cos(st.x*6.283185);
  float belly=1.-smoothstep(-.72,-.54,band);
  float edge=smoothstep(.41,.54,scale);
  vec3 base=mix(skin*(.76+.49*hash(floor(cell))),pearl,.34*(1.-scale)+.18*band);
  base*=.63+.36*scallop+.17*hash(floor(cell));
  base=mix(base,light,edge*.31+.2*smoothstep(.34,.41,p.y+p.x*p.x*.72));
  base=mix(base,pearl*(.92+.08*cos(302.*st.y)),belly);
  vec3 eye=normalize(cameraPosition-w);
  float sun=max(dot(normalize(n),normalize(vec3(.5,.8,-.23))),0.);
  base*=.63+.52*sun;
  base+=light*(.43*pow(1.-clamp(dot(eye,normalize(n)),0.,1.),3.)+
      .29*edge*pow(.5+.5*cos(st.y*33.-time*3.),4.));
  gl_FragColor=vec4(mix(base,haze,mist()),1.);
 }`,{skin:pigment(skin),pearl:pigment(pearl),light:pigment(light)},{side:G.DoubleSide});
 const tubeMesh=mesh(group,body,coat);tubeMesh.frustumCulled=false;
 const attachments=[];
 // Pairs of fore and hind claws pivot independently as the spine flexes.
 for(const j of [6,20])for(const s of [-1,1]){
  const foot=root(group),p=new Batch(),f=j===6?1:-1;
  const a=V(.46,0,0),k=V(1.69,-.98,-.97*f),end=V(2.29,-2.26,.42*f);
  const wrist=V(2.05,-1.78,-.25*f);
  curl(p,skin,[a,V(1.24,-.31,-.42*f),k,wrist,end],.63,.31);
  for(let j=0;j<4;j++){
   const q=k.clone().lerp(wrist,j/4);
   sphere(p,j===3?pearl:skin,q.x,q.y,q.z,.46-j*.023,.36,.46-j*.015);
   curl(p,j%2?mane:pearl,[q,q.clone().add(V(.43,.16,-.61)),q.clone().add(V(.56,.62,-1.35+.14*j))],.17)
  }
  sphere(p,skin,...end.toArray(),.56,.34,.6);
  for(let i=-1;i<=2;i++){
   const claw=end.clone().add(V(i*.31,-.24,1-.11*i*i));
   curl(p,pearl,[end,claw,claw.clone().add(V(.05,-.35,.17)),claw.clone().add(V(.02,-.65,.06))],.174);
  }
  p.finish(foot);attachments.push({j,part:foot,s,leg:true})
 }
 for(let j=1;j<=joints;j++){
  const part=root(group),d=new Batch(),flames=new Batch();
  const h=(ice?1.5:earth?.68:1.08)*(.78+.36*rng(j));
  if(earth){
   const H=.8*h+.92*rng(j+55);
   d.put(ico,horn,0,.94,0,.77,H,1.19);
   for(const s of [-1,1]){
    d.put(ico,mane,s*.69,.7,-.31,.48,.31+H*.32,.92);
    d.bar(horn,V(s*.61,.77,.21),V(s*1.14,.93+H*.33,-.73),.23,true)
   }
  }else{
   for(let s=-1;s<=1;s++){
    const p=V(s*.45,.8,0),q=V(s*.71,1+h*(s?.61:1),ice?-.74:-1.62);
    if(ice){
     d.put(new G.OctahedronGeometry(.47),pearl,...p.toArray(),.81,1.29,.87);
     d.bar(mane,p,q,.32,true);flames.bar(light,p.clone().addScaledVector(UP,.18),q,.089,true)
    }else{
     const offset=V(s*.26,.6,-.47);
     curl(d,mane,[p,p.clone().add(offset),q,q.clone().add(V(-s*.38,.17,-.95))],.34);
     curl(flames,light,[p,p.clone().add(offset).addScaledVector(UP,.21),q.clone().addScaledVector(UP,.17)],.095)
    }
   }
  }
  if(j===joints)for(let k=-5;k<=5;k++){
   const t=k*.39;
   curl(d,k%2?mane:pearl,[V(),V(2*sin(t),2*cos(t),-1.8),V(4*sin(t),4*cos(t),-5.1),V(3*sin(t),3*cos(t)+1,-9-rng(k)*5)],.92)
  }
  d.finish(part);if(flames.v.length)flames.finish(part,lampMat);
  attachments.push({j,part,s:1})
 }
 const tangent=V(),right=V(),up=V(),base=V(),dir=V(),matrix=new G.Matrix4();
 const frames=volumes.map(()=>new G.Quaternion());
 function animate(t,wind,flash){
  const pos=body.attributes.position,norm=body.attributes.normal;
  for(let i=0;i<=96;i++){
   const u=i/96;
   spine.getPoint(u,base).sub(group.position);
   spine.getTangent(u,tangent).negate();
   right.crossVectors(UP,tangent).normalize();up.crossVectors(tangent,right);
   if(i%3===0)frames[i/3].setFromRotationMatrix(matrix.makeBasis(right,up,tangent));
   const radius=size*(1-.84*u**2.3);
   for(let k=0;k<=32;k++){
    const a=k*TAU/32,idx=i*33+k;
    dir.copy(up).multiplyScalar(cos(a)).addScaledVector(right,sin(a));
    norm.setXYZ(idx,dir.x,dir.y,dir.z);dir.multiplyScalar(radius).add(base);
    pos.setXYZ(idx,dir.x,dir.y,dir.z)
   }
  }
  pos.needsUpdate=norm.needsUpdate=true;
  head.quaternion.copy(frames[0]);head.scale.setScalar(size);
  for(const {j,part,s,leg} of attachments){
   part.position.subVectors(volumes[j].point,group.position);
   part.quaternion.copy(frames[j]);part.scale.setScalar(volumes[j].size);
   part.scale.x*=s;
   if(leg)part.rotateX(s*.37*sin(t*1.65+.25*j));
   else if(fire)part.scale.y*=1+.19*sin(t*8-j*.71)
  }
  breath.visible=wind+flash>0;breath.scale.setScalar(.34+1.7*wind+flash*7);
  if(kind===8){
   const phase=Math.floor(t*9);
   for(let i=0;i<3;i++){
    const j=Math.floor(rng(phase+i)*24),p=volumes[j].point,q=volumes[j+6].point;
    const r=volumes[j+3].point.clone().add(V((i%2?1:-1)*14,16,6));
    thunder.arc([p,r,q],.34,8,phase+i*71,.98,0,4,5)
   }
  }
 }
 return {group,volumes,patrol,animate}
}

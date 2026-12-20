// Wild guardians patrol a fixed route within each biome. Distances are in
// metres relative to the closest periodic copy, never the player's heading.
// kind, region, centre x/y/z, radius, speed, angular origin
// Dragon stations are already in metres. The whale is rigged in model
// units, so its root and the corresponding swim volumes share one scale.
const dragonSpan=1.52,whaleSpan=1.47;
const wildRoutes=[
 [6,3,115,792,2040,291,34,2.73],
 [7,5,2150,349,-1830,284,43,4.37],
 [8,6,1890,518,534,351,51,4.6],
 [9,2,-2180,491,-182,312,26,.87],
 [5,6,-2120,726,620,480,22,1.48]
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
 const group=new G.Group(),id=kind-6,earth=id===3,fire=id===1;
 const light=dragonColors[id][3];
 const size=(earth?10:fire?7.7:8.4)*dragonSpan;
 const joints=32,length=[218,206,254,234][id]*dragonSpan;
 const volumes=Array.from({length:joints+1},(_,i)=>({
  point:V(),size:i?size*(1-.84*(i/joints)**2.3):size*1.48
 }));
 // Each cross-section follows the same orbit with a delay. Adding secondary
 // undulation in the radial plane gives a continuous S-curve through turns.
 function patrol(origin,t,route){
  const [,,,,,r,speed,start]=route;
  for(let i=0;i<=joints;i++){
   const d=length*i/joints,a=start+(t*speed-d)/r;
   const wave=t*[1.35,1.83,2.04,1.12][id]-d*.047/dragonSpan;
   const R=r+(earth?20:32)*sin(wave);
   const y=32*sin(2*a)+[18,26,21,13][id]*cos(wave*.87);
   volumes[i].point.set(R*sin(a),y,R*cos(a)).add(origin)
  }
 }
 // Frame zero is the head. Every vertex on the spine uses the two
 // adjacent patrol stations, including the seams of the dorsal sails.
 const palette=[
  [0x092142,0x2286c6,0xe6fbff],[0x240e1e,0xc33912,0xffdc7a],
  [0x100d2b,0x6141c9,0xf5d6ff],[0x221819,0x976333,0xffda8b]
 ][id].map(k=>C(k).convertLinearToSRGB());
 const tone=`
  if(c.b>c.r+.013){
   float t=dot(c,vec3(0.,.23,.77));
   c=mix(lowColor,midColor,clamp((t-.16)*1.81,0.,1.));
   c=mix(c,highColor,clamp((t-.712)*3.51,0.,1.));
   if(finish==6.)c=mix(sigil,highColor,.41)*(.71+.48*t);
   if(element==3.&&(finish==9.||finish==2.)){
    float jade=smoothstep(.27,.71,t)*smoothstep(.09,.54,st.y);
    c=mix(c,mix(vec3(.067,.245,.243),vec3(.54,.907,.621),st.y),.77*jade);
   }
   if(element==0.&&finish==5.)c+=vec3(.27,.48,.54)*pow(max(.0,sin(time*1.61+st.y*4.24)),6.);
   if(element==1.&&finish==9.)c+=vec3(.43,.246,.052)*smoothstep(.58,.98,st.y)*(.7+.3*sin(time*6.+p.z));
   if(element==2.&&finish==4.)c+=sigil*.14;
   if(finish==9.)c*=1.03+.079*sin(11.*st.y-time*2.9);
  }
 `;
 const uniforms={element:{value:id},lowColor:{value:palette[0]},midColor:{value:palette[1]},highColor:{value:palette[2]},
   sigil:{value:C(light).convertLinearToSRGB()}};
 const defs='uniform float element;uniform vec3 lowColor,midColor,highColor,sigil;';
 const {part,detail}=atelier.rig('guardians',atelier.surface('sky'+id,tone,defs,uniforms));
 const frames=volumes.map(()=>new G.Matrix4());
 const bend=atelier.surface('skyBody'+id,tone+`
   if((element==1.||element==2.)&&(finish==6.||finish==9.)){
    float k=smoothstep(.17,.98,st.y);
    p.x+=k*.174*sin(time*4.9+p.z*2.);
    p.y+=k*.181*cos(time*7.4+p.z*2.7);
   }
   float k=clamp(-p.z*(32./26.),0.,32.);
   int j=min(31,int(floor(k)));
   float a=k-float(j);
   vec4 v=vec4(p.xy,p.z+k*26./32.,1.);
   p=mix((joints[j]*v).xyz,(joints[j+1]*v).xyz,a);
   N=normalize(mix(mat3(joints[j])*N,mat3(joints[j+1])*N,a));
  `,defs+'uniform mat4 joints[33];',{...uniforms,joints:{value:frames}},false);
 const flow=atelier.surface('skyMane'+id,tone+`
  float lengthwise=smoothstep(.2,4.7,-p.z);
  p.x+=.37*lengthwise*sin(1.467*time+p.z*.93);
  p.y+=.31*lengthwise*cos(2.87*time+p.z*1.56);
 `,defs,uniforms);
 for(const name of ['body','sail'+id])part(group,name,0,0,0,bend).frustumCulled=false;
 const head=part(group,'head');
 part(head,'mane',0,0,0,flow);
 part(head,'crown'+id);
 const jaw=part(head,'jaw',0,-.272,.78,flow);
 const limbs=[],whiskers=[];
 for(const s of [-1,1]){
  const tendril=part(head,'whisker',.633*s,.244,3.117,flow);
  tendril.scale.x=s;whiskers.push({s,tendril});
  for(const i of [6,20])limbs.push({i,s,claw:part(group,'leg')})
 }
 const tip=part(group,'tail',0,0,0,flow);
 const breath=mesh(head,ballGeo,glowMaterial(light,.59),0,-.397,3.431);
 const muzzle=mesh(head,ballGeo,breathCore(light),0,-.397,3.431);
 const tangent=V(),right=V(),up=V(),base=V(),rot=new G.Matrix4(),q=new G.Quaternion();
 const scales=V(size,size,size);
 const weather=guardianWeather(group,id,frames);
 function animate(t,wind,flash,lod=0){
  detail(lod);
  for(let i=0;i<=joints;i++){
   const here=volumes[i].point;
   tangent.subVectors(volumes[max(0,i-1)].point,volumes[min(joints,i+1)].point).normalize();
   right.crossVectors(UP,tangent).normalize();up.crossVectors(tangent,right);
   q.setFromRotationMatrix(rot.makeBasis(right,up,tangent));
   frames[i].compose(base.subVectors(here,group.position),q,scales)
  }
  head.quaternion.setFromRotationMatrix(rot.extractRotation(frames[0]));
  head.scale.copy(scales);
  head.rotateX(.046*cos(1.81*t)-.114*wind);
  head.rotateY(.085*sin(t*1.62)*(1-wind));
  jaw.rotation.x=.022+.041*sin(t*2.39)+.298*wind;
  for(const {s,tendril} of whiskers){
   tendril.rotation.x=.17*sin(t*1.65+s*.56)-.092*wind;
   tendril.rotation.y=s*.071*cos(1.52*t)
  }
  for(const {i,s,claw} of limbs){
   claw.position.setFromMatrixPosition(frames[i]);
   claw.quaternion.setFromRotationMatrix(rot.extractRotation(frames[i]));
   claw.scale.setScalar(volumes[i].size);claw.scale.x*=s;
   claw.rotateX((i===6?-.17:.531)+s*.312*sin(1.618*t+i*.239)+.31*wind)
  }
  tip.position.setFromMatrixPosition(frames[joints]);
  tip.quaternion.setFromRotationMatrix(rot.extractRotation(frames[joints]));
  tip.scale.setScalar(size);
  tip.rotateY(.242*sin(t*2.24));tip.rotateX(.147*cos(t*1.33));
  breath.visible=wind+flash>0;breath.scale.setScalar(.27+1.54*wind+flash*7);
  muzzle.visible=wind>.01;muzzle.scale.setScalar(.08+.653*wind);
  weather(t,wind,lod);
 }
 return {group,volumes,patrol,animate,muzzle}
}

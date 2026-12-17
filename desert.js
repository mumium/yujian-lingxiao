// 鸣沙古关 occupies a continuous part of the same periodic height field.
// The opening between the gate piers, the oasis and the playable dunes
// all use the height map that the camera and attack rays sample.
const DUNES={x:1640,z:-1790};
function desertWeight(x,z){
 const dx=localAxis(x-DUNES.x)/1020,dz=localAxis(z-DUNES.z)/1080;
 const east=localAxis(x-2570)/2110,south=localAxis(z+2510)/1850;
 return 1-ramp(.61,1,min(dx*dx+dz*dz,east*east+south*south))
}
function duneHeight(x,z){
 x=localAxis(x-DUNES.x);z=localAxis(z-DUNES.z);
 const b=topo(x,z,14),swirl=topo(x,z,24);
 const wave=(k,a)=>{
  const q=k-Math.floor(k);
  // A shallow windward slope and a compressed, steep slip face.
  return q<a?pow(q/a,1.57):pow((1-q)/(1-a),1.12)
 };
 const dune=wave((z-.54*x+111*b+38*sin(x*.017+z*.008)+22*swirl)/192,.717);
 const secondary=wave((z+.48*x+50*swirl+27*sin(x*.023-z*.015))/118,.32);
 const high=ramp(78,430,abs(x))*(.63+.51*b);
 let y=15+25*b+(22+57*high)*dune+(10+14*high)*secondary+5*swirl;
 // A hard-packed processional road between gate and lake.
 y=mix(y,24+4*b+6*secondary,(1-ramp(41,169,abs(x)))*ramp(40,240,z)*(1-ramp(391,624,z)));
 const lake=hypot((x+14+.21*z)/146,(z-22)/88)+.093*sin(.025*x+.045*z)+.037*sin(.081*x);
 return mix(-5.6,y,ramp(.69,1.6,lake))
}
const desertGL=`
 float sands(vec2 p){
  vec2 d=(mod(p-vec2(1640.,-1790.)+4800.,9600.)-4800.)/vec2(1020.,1080.);
  vec2 q=(mod(p-vec2(2570.,-2510.)+4800.,9600.)-4800.)/vec2(2110.,1850.);
  return 1.-smoothstep(.61,1.,min(dot(d,d),dot(q,q)));
 }
`;
const sandShader=`
  float landSand=sands(p);
  if(landSand>.001){
   vec2 flow=vec2(p.y-.53*p.x,p.x+.37*p.y);
   float comb=sin(16.*flow.x+4.*sin(.63*flow.x+.42*flow.y)+1.7*sin(.91*flow.y)+grain*5.);
   float comb2=sin(28.*flow.x+sin(flow.y)*5.+grain2*3.);
   float close=1.-smoothstep(13.,84.,dist);
   float ripple=(comb*.6+comb2*.19)*close;
   float duneLight=clamp(dot(N,normalize(vec3(-.52,.4,-.78)))+.04*ripple,0.,1.);
   float edge=smoothstep(.15,.61,duneLight+.16*drifts);
   vec3 redSand=mix(vec3(.72,.373,.178),vec3(1.,.859,.59),duneLight);
   redSand=mix(redSand,vec3(.52,.25,.22),.3*(1.-edge));
   redSand*=.885+.13*turf+.094*drifts+.046*ripple+.054*grain;
   float goldDust=pow(grain2,9.)*close*edge;
   redSand+=goldDust*vec3(.46,.34,.18);
   float slip=sin(flow.x*.73+drifts*4.-time*.83);
   redSand+=.019*slip*smoothstep(.43,.69,duneLight);
   vec2 gate=mod(p-vec2(1640.,-1457.)+4800.,9600.)-4800.;
   float piers=length(vec2(abs(gate.x)-73.,gate.y)*vec2(.029,.035));
   float shadow=exp(-piers*piers)*.47;
   shadow+=.19*exp(-gate.y*gate.y*.0018)*(1.-smoothstep(52.,84.,abs(gate.x)));
   redSand*=1.-shadow;
   float groundGust=fb(vec2(flow.x*.109,flow.y*.019-time*.17)+.39*turf);
   redSand+=vec3(.17,.122,.08)*smoothstep(.59,.91,groundGust);
   redSand=mix(vec3(.45,.27,.151)+.21*grain,redSand,smoothstep(.03,3.2,w.y));
   col=mix(col,redSand,landSand);
  }
`;
const desertHaze=new G.Color();
function desertAir(p){
 const a=desertWeight(p.pos.x,p.pos.z);
 sandU.value=a;
 scene.fog.color.set(p.night?0x5a7aca:0xd3d2c1).lerp(desertHaze.set(p.night?0x796ba0:0xf5bc81),a);
 scene.fog.far=2540-555*a;
 haze.value.copy(scene.fog.color).convertLinearToSRGB()
}

// Eroded sediment layers run around each mesa. World-coordinate rock
// mapping avoids stretching the striations over the vertical silhouettes.
const redCliff=shader(commonVS,commonFS+noiseGL+`
 uniform sampler2D stone;
 void main(){
  vec3 N=normalize(n);
  if(dot(N,cameraPosition-w)<0.)N=-N;
  vec3 f=abs(N);f*=f;f/=f.x+f.y+f.z;
  vec3 pattern=texture2D(stone,w.zy*.036).rgb*f.x+texture2D(stone,w.xz*.038).rgb*f.y+texture2D(stone,w.xy*.036).rgb*f.z;
  float q=fb(w.xz*.041+vec2(.016*w.y,.053*w.y));
  float d=w.y*.092+2.16*q+sin(w.x*.041+w.z*.034)*.71;
  float shale=fb(vec2(d*.96,q));
  float band=smoothstep(.12,.81,.65*shale+.29*q+.12*sin(d*4.+2.1*q));
  float sand=smoothstep(.67,.95,N.y+q*.16);
  float light=dot(N,normalize(vec3(-.56,.57,-.72)));
  vec3 rust=mix(vec3(.454,.194,.088),vec3(.88,.563,.309),band);
  vec3 c=mix(rust,vec3(.94,.683,.402),sand)*(.84+.61*pattern.r);
  c*=.73+.42*light+.19*q;
  c+=vec3(.159,.092,.046)*smoothstep(.48,.68,pattern.r)*(.75+.25*q);
  c*=mix(vec3(1.),vec3(.55,.53,.93),night);
  c=mix(c,haze,smoothstep(96.,2110.,distance(w,cameraPosition)));
  gl_FragColor=vec4(c,1.);
 }`,{stone:wallMap},{side:G.DoubleSide});
function mesa(x,z,r,h,seed,shrine=false){
 const base=groundAt(x,z)-.31*r;
 const g=site(x,base,z),b=new Batch();
 function stack(dx,dz,width,height,k){
  const tilt=rng(k+7)*.206-.106,phase=rng(k+62)*TAU;
  const grid=surface(38,28,(u,v)=>{
   const a=u*TAU,t=min(1,v*1.04);
   const bulk=.746+.51*(1-t)**3+.096*sin(t*7.9+k)+.032*cos(27*t+2*cos(a*3+k))+.086*sin(phase*4+t*2.7);
   const shoulder=(1-(.149+.42*rng(k+2))*ramp(.51+.33*rng(k+122),1,t))*(1-.994*ramp(.936,1,v));
   const R=width*bulk*shoulder*(1+.104*sin(a*5+k)+.051*sin(a*11-k+t)+.042*sin(a*14+t*3.2)+.071*cos(a*3+phase+t*1.7));
   const y=height*t+.08*width*(cos(a*3+k)+.39*sin(a*9+k))*t*shoulder;
   return [R*sin(a)+tilt*y,y,R*cos(a)*(.73+.21*rng(k))]
  });
  b.put(grid,0xffffff,dx,-.13*height,dz);
  if(width>9)obstacles.push({g,x:dx,z:dz,y:-.13*height,top:.878*height,r:width*.879})
 }
 stack(0,0,r,h,seed);
 for(let i=0;i<5;i++){
  const a=i*2.4+seed;
  stack(sin(a)*r*.85,cos(a)*r*.71,r*(.23+.28*rng(i+seed+163)),h*(.22+.52*rng(i*7+seed)),seed+i*37)
 }
 solid(b.finish(g,redCliff));
 if(shrine)temple(g,0,h*.855,0,r*.51,2)
}
const bannerMat=shader(`
 varying vec2 st;varying vec3 w;
 uniform float time;
 void main(){
  st=uv;vec3 p=position;
  float d=st.y*st.y;
  p.x+=d*(2.3+1.74*sin(time*1.97-st.y*7.21+.68*st.x+modelMatrix[3].x));
  p.z+=d*(1.13*sin(time*3.4-st.y*9.+st.x*2.6)+.57*sin(st.x*19.+time));
  p.y+=.6*d*sin(st.y*10.+time*3.-st.x*4.);
  w=(modelMatrix*vec4(p,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
 }`,noiseGL+`
 varying vec2 st;varying vec3 w;uniform float night,time;uniform vec3 haze;
 void main(){
  float x=abs(st.x-.5),y=st.y;
  float pattern=abs(fract(y*5.)-.5)+x;
  float hem=abs(x-.436);
  float gold=1.-smoothstep(.007,.019,min(hem,abs(pattern-.365)));
  float silk=.7+.28*noise(st*vec2(13.,9.)+time*.26);
  vec3 c=mix(vec3(.759,.112,.033),vec3(1.,.752,.258),gold)*silk;
  c*=mix(vec3(1.),vec3(.58,.6,.83),night);
  gl_FragColor=vec4(mix(c,haze,smoothstep(160.,1070.,distance(w,cameraPosition))),1.);
 }`,{},{side:G.DoubleSide});
function desertGate(x,z,h){
 const g=site(x,h,z),b=new Batch(),detail=new Batch(),ornament=new Batch();
 const accent=0x86bead,ochre=0xe5ad58;
 // Concentric voussoirs have real depth. The passage remains open from
 // the road up to the vault. Camera and hit rays use the same blocks.
 const ax=V(0,0,1),angle=(a,r,depth)=>V(r*cos(a),19+r*sin(a),depth);
 for(let i=0;i<31;i++){
  const phi=(i+.5)*Math.PI/31,spin=new G.Quaternion().setFromAxisAngle(ax,phi);
  const pt=angle(phi,49.3,0),k=2*rng(i*6+53);
  b.put(boxGeo,0xffffff,pt.x,pt.y,0,15+k,5.08,18+.74*k,spin);
  obstacles.push({g,x:pt.x,z:0,r:7,box:true,depth:9.5,y:pt.y-6.3,top:pt.y+6.3});
  for(let side of [-1,1]){
   const d=side*10.22;
   for(let a of [43.2,45.1,52.8,55.7]){
    detail.bar(a===43.2?ochre:0xa16b3c,angle(i*Math.PI/31,a,d),angle((i+1)*Math.PI/31,a,d),a===43.2?.67:.37)
   }
   const p=angle(phi,49,d);
   detail.put(boxGeo,i%2?0x105b62:0x9f3825,p.x,p.y,p.z,6.8,4.4,.75,spin);
   detail.put(ico,ochre,p.x,p.y,p.z+side*.56,2.42,1.47,1,spin);
   const q=angle(phi,59,d*.33);
   ornament.put(ico,i%2?accent:gold,q.x,q.y,q.z,3.7+(i%3)*1.89,1.54,1.14,spin);
   if(!((i+1)%4))detail.bar(gold,angle(phi,42,d),angle(phi,38.8,d),.17)
  }
 }
 for(let s of [-1,1]){
  const pos=72*s;
  const layers=[[-16,18,41,39],[12,12,36,35],[25,22,33,33],[41,11,30,32],[49,5,37,37]];
  for(const [y,t,w,d] of layers)b.box(0xffffff,pos,y,0,w,t,d);
  b.box(0xffffff,50*s,8,0,16,28,19);
  b.box(0xffffff,pos,-1,0,35,78,32);
  obstacles.push({g,x:pos,z:0,r:18,y:-29,top:52,box:true,depth:18.5});
  obstacles.push({g,x:50*s,z:0,r:8.5,y:-5,top:25,box:true,depth:9.5});
  for(let y of [7,14,35,44,48]){
   const w=y<16?39:y<44?35:37;
   detail.box(0x762c1c,pos,y,0,w,1.46,w);
   detail.box(0xf7bf61,pos,y+.79,0,w+.22,.39,w+.22)
  }
  temple(g,pos,51,0,20.6,3);
  for(let k of [-1,1]){
   for(let j=-1;j<=1;j++){
    const px=pos+j*9.6,depth=k*19.9;
    detail.bar(0x9e4923,V(px,45,depth),V(px,8,depth),.54);
    detail.bar(gold,V(px-3.9,43,depth),V(px+3.9,43,depth),.42);
    const sheet=surface(12,27,(u,v)=>[(u-.5)*6.8,-v*(24+j*3.51)+4*v**6*abs(2*u-1),0]);
    mesh(g,sheet,bannerMat,px,42.7,depth+k*1.46)
   }
  }
  for(let j=0;j<5;j++){
   const p=s*(110+33*j),y=9+13*rng(j*7+6);
   b.box(0xffffff,p,-5,-j*6,33,26+y,17);
   obstacles.push({g,x:p,z:-j*6,r:16.5,y:-20,top:8+y*.5,box:true,depth:9});
   for(let l=-2;l<=2;l++)b.box(0xffffff,p+l*6.4,9+y*.5,-j*6,3.2,4.8,17)
  }
 }
 b.box(0xffffff,0,75,0,32,5,22);
 obstacles.push({g,x:0,z:0,r:16,y:72.5,top:78,box:true,depth:11});
 temple(g,0,77,0,16.7,2);
 solid(b.finish(g,redCliff));
 ornament.finish(g);
 finer.push({g,mesh:detail.finish(g),radius:660})
}
// Retain the red-brown sides of the road and flecks of rock around the
// water line. Clouds of grit sweep sideways and rise into a passing wake.
function sandDrift(){
 const g=new G.InstancedBufferGeometry(),seeds=[];
 g.setAttribute('position',ico.attributes.position);
 for(let j=0;j<2500;j++)seeds.push(rng(j*3),rng(j*3+1),rng(j*3+2));
 g.setAttribute('seed',new G.InstancedBufferAttribute(new Float32Array(seeds),3));
 g.instanceCount=seeds.length/3;
 const fx=mesh(world,g,shader(`
  uniform float gustSpeed;
  attribute vec3 seed;uniform float time,sand;
  uniform vec3 pilot,course;uniform sampler2D terrain;
  varying float alpha,variation;
  void main(){
   vec2 q=mod(seed.xy*115.+vec2(5.9,1.8)*time-pilot.xz+57.5,115.)-57.5;
   float d=length(q);
   vec2 pos=pilot.xz+q;
   float y=texture2D(terrain,(pos+4803.)/9600.).r;
   vec2 axis=vec2(course.z,-course.x);
   float side=dot(q,axis),back=-dot(q,course.xz);
   float wake=gustSpeed*(1.-smoothstep(0.,5.,abs(side)))*smoothstep(-2.,2.,back)*(1.-smoothstep(5.,26.,back))*(1.-smoothstep(1.8,9.,pilot.y-y));
   pos+=axis*sign(side)*wake*2.2;
   float h=y+.2+seed.z*seed.z*7.+wake*3.28+.64*sin(q.x*.31+time*1.5+seed.y);
   alpha=smoothstep(1.,6.,y)*(1.-smoothstep(31.,57.,d))*(1.-smoothstep(7.,61.,abs(h-pilot.y)))*sand;
   variation=seed.x;
   vec3 p=vec3(pos.x,h,pos.y)+position*vec3(.127,.021,.018)*(.45+seed.y+wake*1.3);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,`
   varying float alpha,variation;uniform float night;
   void main(){
    vec3 c=mix(vec3(.79,.51,.22),vec3(1.,.87,.49),variation);
    gl_FragColor=vec4(c*mix(vec3(1.),vec3(.62,.69,.94),night),alpha*.68);
   }
  `,{pilot:pilotU,course:windU,terrain:elevU,sand:sandU,gustSpeed:{value:0}},{transparent:true,depthWrite:false}));
 fx.layers.set(1);fx.frustumCulled=false;
 fx.onBeforeRender=()=>{g.instanceCount=sandU.value>.01?2500:0;fx.material.uniforms.gustSpeed.value=clamp(player.speed/26)}
}
function oasis(){
 const x=DUNES.x,z=DUNES.z;
 const g=site(x,0,z),b=new Batch();
 for(let i=0;i<99;i++){
  const a=i*2.399928,r=1.02+.38*rng(214+i);
  const X=r*145*cos(a)-14,Z=r*85*sin(a)+22,Y=rawGround(x+X,z+Z);
  if(Y<.18||Y>19)continue;
  const k=17*i+902;
  for(let j=0;j<7;j++){
   const px=X+7*sin(3.1*j+k),pz=Z+6*cos(2.3*j+k);
   const size=.4+1.68*rng(k+j);
   b.put(ico,j%2?0xa26443:0xbc865a,px,rawGround(x+px,z+pz),pz,size,size*.63,size*.82)
  }
  // Wind-shaped desert poplars with individually clustered gold foliage.
  if(i%3===0||abs(X)<28)continue;
  const h=7+9*rng(k),bend=h*(rng(k+3)-.4)*.33;
  const base=V(X,Y-.45,Z),fork=V(X+bend,Y+h*.54,Z);
  b.bar(0x653723,base,fork,h*.037);
  for(let j=0;j<6;j++){
   const t=j*2.3987+i,tip=V(X+bend+h*.164*sin(t),Y+h*(.55+.43*rng(k+j)),Z+h*.18*cos(t));
   b.bar(0x643324,fork,tip,h*.016,true);
   for(let m=0;m<7;m++){
    const q=k+j*34+m;
    const r=(.05+.088*rng(571+q))*h;
    b.put(ico,[0x909434,0xc89628,0xe8b73d,0xad7025][q%4],tip.x+h*(rng(q)-.5)*.15,tip.y+h*(rng(q+7)-.5)*.14,tip.z+h*(rng(q+81)-.5)*.21,r,r*1.47,r)
   }
  }
 }
 b.finish(g);
 // Monument markers, a broken colonnade and steps along the far bank.
 for(let i=0;i<17;i++){
  const px=x+(i-8)*14,pz=z-92-18*cos(i*.61);
  const h=groundAt(px,pz),g=site(px,h,pz),b=new Batch(),column=new Batch();
  const height=abs(i-8)<2?4.7:8+32*rng(i*76);
  b.box(0xffffff,0,0,0,10,5.5,10);
  b.put(new G.CylinderGeometry(1.67,2.43,height,12),0xffffff,0,height/2,0);
  for(let j of [0,.63,1]){
   column.put(beamGeo,0x985531,0,height*j,0,2.52,1.64,2.52);
   column.put(beamGeo,0xf0b963,0,height*j+.83,0,2.78,.49,2.78)
  }
  if(i%3){
   b.box(0xffffff,0,height+1.4,0,7.1,1.85,7.1);
   column.put(ico,0xa6dae0,0,height+4.3,0,1.3,2.9,1.3)
  }
  obstacles.push({g,x:0,z:0,r:2.86,y:0,top:height+3});
  solid(b.finish(g,redCliff));column.finish(g)
 }
}
function makeDesert(){
 const {x,z}=DUNES;
 desertGate(x,z+333,26);
 for(const [X,Z,w,h,top] of [[-238,480,82,121,0],[280,407,74,142,1],[-171,-151,54,120,1],
   [229,-192,69,105,0],[-284,62,46,152,0],[18,-287,106,193,1],[347,75,63,188,0]]){
  mesa(x+X,z+Z,w,h,X,!!top)
 }
 for(let i=0;i<30;i++){
  const a=i*2.4,r=487+258*rng(i*7+43);
  const X=r*cos(a),Z=r*sin(a);
  if(abs(X)<162&&Z>0||Z>530)continue;
  mesa(x+X,z+Z,22+58*rng(i+78),58+173*rng(i+17),i+427,i%11===0)
 }
 oasis();sandDrift();caravanRoad();
 for(let [X,Y,Z] of [[0,54,336],[2,47,177],[-16,26,29],[-62,86,-133]])makeGate(x+X,max(groundAt(x+X,z+Z)+17,Y),z+Z,0)
}

function caravanRoad(){
 const {x,z}=DUNES;
 const grass=new Batch(),gravel=new Batch(),bed=site(x,0,z);
 const bush=(x0,y,z0,r,i)=>{
  for(let k=0;k<15;k++){
   const a=k*2.4+i,h=(.36+.71*rng(k*431+i))*r;
   const p=V(x0,y-.11,z0),q=p.clone().add(V(.58*h*sin(a),h,.62*h*cos(a)));
   grass.bar(k%4?0xa37932:0xc4973a,p,q,.024*h,true);
   grass.bar(k%3?0xe0b463:0xeace86,q,q.clone().add(V(h*.23,h*.44,h*.34)),.064*h,true)
  }
 };
 for(let i=0;i<620;i++){
  const s=i%2?1:-1,px=s*(25+99*rng(i*3)),pz=103+449*rng(i*3+1);
  const y=rawGround(x+px,z+pz);
  if(y<.4)continue;
  const r=.087+.83*rng(i+11)**3;
  gravel.put(ico,[0x9f5232,0xaf6b3f,0xc28053,0x794727][i%4],px,y,pz,r,r*.62,r*.87);
  if(i%4===0)bush(px,y,pz,.53+.96*rng(i*37),i)
 }
 for(let i=0;i<219;i++){
  const a=TAU*i/219,r=.97+rng(i*3+1)*.193;
  const px=145*r*cos(a)-14,pz=85*r*sin(a)+22;
  const y=rawGround(x+px,z+pz);
  if(y>0&&y<8)bush(px,y,pz,.63+rng(i*3)*1.83,i)
 }
 finer.push({g:bed,mesh:grass.finish(bed),radius:636});
 gravel.finish(bed);
 // Wind carries translucent streamers of sand along the crests. They
 // disperse at short range instead of forming a wall in front of the eye.
 const sandMist=shader(commonVS,commonFS+noiseGL+`
  void main(){
   float rim=abs(dot(normalize(n),normalize(cameraPosition-w)));
   float d=length(w-cameraPosition);
   float drift=fb(vec2(.019*w.x-.28*time,.074*w.y+.024*w.z)+.17*noise(w.xz*.3));
   float hazeBand=smoothstep(.29,.97,rim)*smoothstep(.22,.82,drift);
   vec3 c=mix(vec3(1.,.785,.533),vec3(.66,.46,.56),night);
   gl_FragColor=vec4(c,.26*hazeBand*smoothstep(4.,79.,d)*(1.-smoothstep(402.,876.,d)));
  }
 `,{},{transparent:true,side:G.DoubleSide,depthWrite:false,forceSinglePass:true});
 const clouds=new Batch();
 for(let i=0;i<36;i++){
  const X=(rng(i*83)-.5)*825,Z=(rng(i*43)-.5)*713+174,H=groundAt(x+X,z+Z);
  if(H<3)continue;
  clouds.put(new G.SphereGeometry(1,16,8),0xffffff,X,H+1,Z,43+83*rng(i*71),4+11*rng(i*58),24+rng(i*112)*19)
 }
 clouds.finish(bed,sandMist)
}

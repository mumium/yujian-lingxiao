// 乱星海 shares the flight and rendering pipeline, with a separate 9.6 km
// sea cell. Build it on first arrival and retain it across realm changes.
const starSea=worldCells(),junks=[],orreries=[];
// Cross seas. Each wave is periodic across the cell. Deep-water dispersion
// separates crests of different wavelengths. A second harmonic sharpens each
// crest and broadens its trough. The CPU, geometry and shading share phases.
const waveTrain=[
 [.036,.043,1.72,.31],[-.023,.087,1.27,.35],[.068,.122,.84,.42],
 [.158,.107,.59,.36],[-.095,.224,.39,.42],[.062,.366,.25,.41],[.38,.35,.15,.38]
].map(([x,z,a,c])=>{
 const period=TAU/PERIOD;
 x=Math.round(x/period)*period;z=Math.round(z/period)*period;
 const k=hypot(x,z);
 return [x,z,a,c,sqrt(9.81*k),k]
});
function seaHeight(x,z){
 if(!oceanU.value)return 0;
 const protection=.54+.46*ramp(400,1530,hypot(localAxis(x),localAxis(z-270)));
 let h=0;
 for(let i=0;i<waveTrain.length;i++){
  const [kx,kz,a,c,w]=waveTrain[i],s=sin(kx*x+kz*z-w*T);
  h+=a*(s+c*(s*s-.5))
 }
 return h*protection
}
const waveGL=`
float exposure(vec2 xz){
 vec2 local=mod(xz+vec2(4800.,4530.),9600.)-4800.;
 return .54+.46*smoothstep(400.,1530.,length(local));
}
vec4 seaField(vec2 xz,float range){
 vec4 field=vec4(0.);
 ${waveTrain.map(([x,z,a,c,w,k])=>`{
  vec2 k=vec2(${x},${z});
  float theta=dot(k,xz)-time*${w};
  float s=sin(theta),q=cos(theta);
  float amplitude=${a}*(1.-smoothstep(${37/k},${98/k},range));
  field.x+=amplitude*(s+${c}*(s*s-.5));
  field.yz+=amplitude*q*(1.+${2*c}*s)*k;
  field.w+=amplitude*${k}*(s+${2*c}*(2.*s*s-1.));
 }`).join('\n')}
 return field*exposure(xz);
}`;
const oceanVertex=`
uniform float ocean,time;
${waveGL}
void displace(inout vec3 pos,inout vec3 norm){
 vec4 field=seaField(pos.xz,length(pos.xz-cameraPosition.xz));
 pos.y+=field.x;
 norm=vec3(-field.y,1.,-field.z);
}`;
function selectOcean(enabled){
 if(Boolean(oceanU.value)===enabled)return;
 for(const g of sites)g.visible=false;
 oceanU.value=Number(enabled);
 lake.geometry=enabled?lake.userData.waves:lake.userData.flat;
 const cell=enabled?starSea:mainland;
 ({sites,lods,finer,trees,clouds,spellSolids,obstacles}=cell);
 cameraSolids.clear();
 if(!cell.heights){
  heights=cell.heights=new Float32Array(N*N);
  buildSea()
 }else heights=cell.heights;
}
function seaFrame(p){
 sandU.value=0;
 flurry.visible=false;
 for(const m of fieldMeshes)m.visible=false;
 scene.fog.color.set(p.night?0x4269a6:0x9fcddc);scene.fog.far=2540;
 haze.value.copy(scene.fog.color).convertLinearToSRGB();
 for(const {hull,phase} of junks){
  const {x,z}=hull.parent.position,a=hull.parent.rotation.y;
  const sample=(u,v)=>seaHeight(x+u*cos(a)+v*sin(a),z+v*cos(a)-u*sin(a));
  const reach=10*hull.scale.z,beam=4*hull.scale.x;
  const bow=sample(0,-reach),stern=sample(0,reach);
  hull.position.y=(2*sample(0,0)+bow+stern)*.25;
  hull.rotation.x=atan2(bow-stern,2*reach);
  hull.rotation.z=atan2(sample(beam,0)-sample(-beam,0),2*beam)+.012*sin(T+phase)
 }
 for(const {dial,rate} of orreries)dial.rotation.z=T*rate
}
function buildSea(){
 heights.fill(-48);
 const islands=[];
 // Deposit irregular volcanic ridges with broad submerged aprons. The
 // shore texture is derived from the same samples used by collision.
 function island(x,z,r,h,seed){
  islands.push({x,z,r,h,seed});
  const span=Math.ceil(1.75*r/spacing);
  for(let j=-span;j<=span;j++)for(let i=-span;i<=span;i++){
   const u=Math.round(x/spacing)+i,v=Math.round(z/spacing)+j;
   const X=u*spacing,Z=v*spacing,a=atan2(X-x,Z-z);
   const d=hypot(X-x,Z-z)/r;
   if(d>1.75)continue;
   const grit=topo(X,Z,163)-.5;
   const coast=d*(1+.087*sin(3*a+seed)+.053*sin(7*a-seed)+.036*cos(12*a)+.07*grit);
   const slope=1-ramp(.06,.99,coast);
   const crest=h*pow(slope,1.55)*(.89+.18*topo(X,Z,51)+.13*grit);
   const y=crest+3.8+grit*min(7,r*.066)-51*ramp(.84,1.55,coast);
   const k=((v+N*1.5)%N)*N+(u+N*1.5)%N;
   heights[k]=max(heights[k],y)
  }
 }
 island(-87,-125,292,292,414);
 for(const [i,args] of [
  [-321,-142,169,124],[132,-236,176,185],[-104,-407,200,112],
  [-400,203,157,109],[383,69,142,173],[284,399,116,52],
  [-275,498,110,65],[-154,686,55,21],[187,642,63,17],
  [-463,870,161,178],[522,874,192,116],[86,1342,196,151],
  [-819,267,218,235],[824,468,213,161],[660,-621,245,288]
 ].entries())island(...args,141+i);
 for(let i=0;i<420;i++){
  const x=PERIOD*(rng(i+931)-.5),z=PERIOD*(rng(i+507)-.5),r=54+168*rng(i+611);
  if(hypot(x,z)<1060||islands.some(o=>hypot(localAxis(o.x-x),localAxis(o.z-z))<r+o.r+50))continue;
  island(x,z,r,r*(.29+1.07*rng(i+714)),850+i)
 }
 const bed=new G.DataTexture(Uint8Array.from(heights,y=>Math.round(255*clamp((y+48)/64))),N,N,G.RedFormat);
 bed.wrapS=bed.wrapT=G.RepeatWrapping;bed.magFilter=bed.minFilter=G.LinearFilter;
 bed.needsUpdate=true;reefU.value=bed;
 const oceanFloor=new G.DataTexture(heights,N,N,G.RedFormat,G.FloatType);
 oceanFloor.wrapS=oceanFloor.wrapT=G.RepeatWrapping;oceanFloor.needsUpdate=true;
 const shoreMat=shader(landVS,commonFS+noiseGL+dischargeGL+`
 uniform sampler2D rockMap;
 void main(){
  vec3 normal=normalize(n);
  float sun=max(0.,dot(normal,normalize(vec3(.53,.66,-.71))));
  float grain=fb(w.xz*.16+w.y*.058),blade=noise(w.xz*2.1);
  vec3 rock=mix(texture2D(rockMap,w.xy*.028).rgb,texture2D(rockMap,w.zy*.028).rgb,abs(normal.x));
  vec3 green=mix(vec3(.024,.18,.16),vec3(.36,.59,.22),grain+.27*blade);
  vec3 c=mix(rock*vec3(.74,.91,.92),green,smoothstep(.56,.91,normal.y+.22*(grain-.45)));
  c=mix(vec3(.91,.8,.57)*(.73+.37*grain),c,smoothstep(2.,6.,w.y+blade));
  c*=.71+.52*sun;
  c*=mix(vec3(1.),vec3(.31,.48,.77),night);
  c+=spill(w.xz,blade);
  gl_FragColor=vec4(mix(c,haze,smoothstep(185.,3390.,distance(w,cameraPosition))),1.);
 }`,{rockMap:wallMap,discharge:dischargeU,heightMap:{value:oceanFloor},biomes:biomeU});
 terrainCells(shoreMat,(x,z)=>islands.some(o=>hypot(localAxis(x-o.x),localAxis(z-o.z))<o.r*1.4+340));
 for(const {x,z,r,h,seed} of islands){
  const g=site(x,0,z),b=new Batch(),pines=new Batch();
  for(let i=0;i<r*.88;i++){
   const k=i*31+seed*120,a=rng(k)*TAU,d=r*(.26+.84*rng(k+2));
   const X=d*cos(a),Z=d*sin(a),Y=rawGround(x+X,z+Z),w=2+8*rng(k+5);
   if(Y<5){
    b.put(rockBud,i%2?0x566868:0x938675,X,Y-1,Z,w,w*.62,w*.85);
    continue
   }
   if(i%9===0)cragPine(pines,X,Y-1,Z,1.8*w+3,k);
   b.bar(0x503425,V(X,Y-2,Z),V(X,Y+w,Z),w*.094);
   for(let j=0;j<3;j++){
    const size=w*(.84-.18*j);
    b.put(leafTuft,[0x0c443c,0x16634a,0x497839][j],X+sin(k+j)*w*.44,Y+.43*w+j*w*.32,Z+cos(k+j)*w*.34,size,size*.52,size*.9)
   }
  }
  finer.push({g,mesh:b.finish(g),radius:1210});
  if(pines.v.length)finer.push({g,mesh:pines.finish(g),radius:625});
  if(seed>850&&seed%5===0)temple(g,0,groundAt(x,z)-1,0,min(25,r*.2),2);
  if(h>125)cloudBank(x+46,h*.65,z+42,r*.76,seed)
 }
 starHarbour();starWards();outerIsles();
}
function starHarbour(){
 // Stacked retaining walls, covered galleries and hilltop shrines.
 function terrace(x,z,r,h,levels){
  const g=site(x,0,z),b=new Batch(),base=max(-3,groundAt(x,z)-r*1.52);
  const foundation=surface(64,14,(u,v)=>{
   const a=u*TAU,R=r*(1.32-.39*v+(.09*sin(7*a)+.06*sin(21*a+3*v))*(1-v));
   return [R*sin(a),mix(base,h-3,v),R*cos(a)]
  });
  solid(mesh(g,foundation,cliff));
  // Twin rows of corbels support the upper galleries above the cliff.
  const roof=new G.CylinderGeometry(r,r*1.18,r*.14,32);
  for(const level of [.19,.55]){
   const y=h-r*level;
   b.put(roof,tile,0,y,0);
   b.put(new G.CylinderGeometry(r*1.18,r*1.18,.54,32),gold,0,y-r*.07,0);
   for(let i=0;i<32;i++){
    const a=i*TAU/32,X=sin(a)*r*1.095,Z=cos(a)*r*1.095;
    b.bar(red,V(X,y-.36*r,Z),V(X,y,Z),r*.022);
    b.bar(gold,V(X,y-.2*r,Z),V(X*1.075,y-.066*r,Z*1.075),r*.013);
    if(i%2===0)b.put(ico,0xff9d3a,X*1.052,y-r*.14,Z*1.052,r*.031,r*.065,r*.031)
   }
  }
  for(const [dy,s,c] of [[-3,1.02,0x244556],[-1.3,1.04,ivory],[0,1.06,0x918981]]){
   b.put(new G.CylinderGeometry(r*s,r*s,1.55,32),c,0,h+dy,0)
  }
  for(let j=0;j<32;j++){
   const a=j*TAU/32,point=t=>V(sin(t)*r,h+2.25,cos(t)*r);
   b.bar(0xf2d69e,point(a).addScaledVector(UP,-2),point(a).addScaledVector(UP,.54),.38);
   b.bar(red,point(a),point(a+TAU/32),.22)
  }
  solid(b.finish(g));
  obstacles.push({g,x:0,z:0,y:base,top:h+2.5,r:r*1.13});
  temple(g,0,h+.6,0,r*.74,levels)
 }
 terrace(-87,-125,64,338,5);
 for(const s of [-1,1]){
  terrace(-87+s*84,-123,22,279,4);
  terrace(-87+s*119,-69,19,226,3);
  terrace(185*s,210,26,84,3)
 }
 for(let j=0;j<3;j++){
  const r=[213,158,97][j],count=[16,11,7][j];
  for(let k=0;k<count;k++){
   const a=TAU*k/count+j*.44,x=-87+r*sin(a),z=-125+r*cos(a);
   const h=groundAt(x,z)+8;
   terrace(x,z,17+6*rng(71+k+j*43),h,1+(j+k)%2)
  }
 }
 for(let [x,z,r] of [[-274,495,28],[284,399,33],[-400,203,38],[383,69,38],[-320,-142,32],[520,874,30],[-463,870,33],[86,1342,39]]){
  terrace(x,z,r,groundAt(x,z)+7,3)
 }
 for(let side of [-1,1]){
  crag(side*139,291,51,103,side+24,'pw');
  crag(side*490,536,59,191,side+42,'fpw');
  crag(side*610,-124,73,211,side+64,'pw');
  quay(side*112,368,side);
  cloudBank(side*225,152,128,138,side+167)
 }
 const gate=site(0,0,319);
 temple(gate,0,0,0,57,2,true);
 bridge(0,91,291,278);
 for(const [i,entry] of [[-62,649,1.27,-.7],[83,614,1.48,.77],[-97,535,.86,-.4],[162,493,1.16,-.66],
   [51,425,.77,.36],[-60,223,1.18,.5],[206,230,.91,1.7],[-346,705,1.6,-.73],[390,707,.94,.18],
   [47,1033,1.12,.76],[-156,-831,1.47,.28],[563,102,1.31,.16]].entries()){
  sailingJunk(...entry,i)
 }
 skyDial(-87,451,-125,151);
}
function quay(x,z,side){
 const g=site(x,0,z),b=new Batch(),lamps=new Batch();
 for(let j=-10;j<=10;j++){
  const d=j*6;
  b.box(j%2?wood:0x9c5739,0,4,d,24,1.7,6.02);
  for(let s of [-1,1]){
   b.bar(wood,V(11*s,-2,d),V(11*s,6,d),.58);
   b.bar(gold,V(11*s,5.5,d),V(11*s,6.1,d),.64);
   if(j%4===0){
    b.bar(wood,V(s*11,4,d),V(s*11,12,d),.32);
    lamps.put(ballGeo,0xff762e,s*11,12,d,1.05,1.6,1.05)
   }
  }
 }
 b.box(wood,side*34,3,0,48,2,13);
 solid(b.finish(g));lamps.finish(g,lampMat);
 obstacles.push({g,x:0,z:0,y:0,top:5.4,r:12,depth:63,box:true});
 obstacles.push({g,x:side*34,z:0,y:0,top:4,r:24,depth:7,box:true});
 temple(g,0,5,0,8,1,true)
}
function sailingJunk(x,z,scale,yaw,seed){
 const g=site(x,0,z),hull=root(g),b=new Batch(),lamps=new Batch();
 g.rotation.y=yaw;hull.scale.setScalar(scale);junks.push({hull,phase:seed*2.65});
 // Raised bow and stern, a dark keel and two brass rubbing strakes.
 function rim(t,s,v){
  const breadth=(1-.81*t*t)*(2.3+v*2.4);
  return V(breadth*s,-1.9+v*(5.5+3.1*t**4),t*(14+v*4))
 }
 for(const s of [-1,1]){
  b.put(surface(32,6,(u,v)=>rim(2*u-1,s,v).toArray()),0x572517,0,0,0);
  for(let i=0;i<24;i++){
   const a=i/12-1,c=a+1/12;
   for(const f of [.67,.97,1.18])b.bar(f===.67?red:gold,rim(a,s,f),rim(c,s,f),f===1.18?.075:.135);
   b.bar(wood,rim(a,s,1),rim(a,s,1.2),.093)
  }
  b.bar(gold,rim(s,1,1),rim(s,-1,1),.14)
 }
 b.put(surface(28,2,(u,v)=>rim(u*2-1,2*v-1,1).toArray()),0xab6637,0,0,0);
 b.box(wood,0,6.2,10,6,4.4,6.6);b.box(tile,0,8.6,10,7.9,.7,8.4);
 for(const s of [-1,1])for(let j=0;j<5;j++)lamps.box(0xffb554,3.04*s,6.8,7.8+j*1.1,.16,1.6,.75);
 for(const [mast,H,W] of [[-8,21,8],[2,30,12],[12,16,6]]){
  b.bar(wood,V(0,3,mast),V(0,H+5,mast),.25);
  for(const s of [-1,1])b.bar(0x4e2820,V(0,H+3,mast),rim(mast/20,s,1),.052);
  const panel=(u,v)=>{
   const span=W*(.87+.27*sin(v*3.6)-.29*v**4);
   return V((u-.36)*span-v*v*2.4,6+v*(H-5)+u*(1.9+3.1*v),mast-2.4*sin(u*Math.PI)-.32*sin(v*8*Math.PI)+u*2.7)
  };
  b.put(surface(12,32,(u,v)=>panel(u,v).toArray()),seed%3===1?0xffc37a:0xbf3718,0,0,0);
  for(let j=0;j<=8;j++)for(let k=0;k<8;k++)
   b.bar(j===0||j===8?gold:0x70361c,panel(k/8,j/8),panel((k+1)/8,j/8),.09);
  for(let s of [0,1])for(let j=0;j<8;j++)b.bar(gold,panel(s,j/8),panel(s,(j+1)/8),.083);
  b.put(surface(12,2,(u,v)=>[u*6,H+4.8-v*1.6-u*.6,mast+sin(u*8)*u*.6]),red,0,0,0);
  lamps.put(ico,0xffb238,0,H+5,mast,.42,.68,.42)
 }
 solid(b.finish(hull));lamps.finish(hull,lampMat);
 for(const d of [-10,0,10])obstacles.push({g,x:sin(yaw)*d*scale,z:cos(yaw)*d*scale,y:0,r:5.4*scale,top:(d===0?34:d<0?26:21)*scale})
}
function skyDial(x,y,z,r){
 const g=site(x,y,z);
 for(let i=0;i<3;i++){
  const plane=root(g),dial=root(plane),b=new Batch();
  plane.rotation.set([.1,1.15,1.86][i],[-.15,.39,-.36][i],i*.47);
  const R=r*(1-.125*i);
  orreries.push({dial,rate:[.043,-.077,.108][i]});
  const pt=(a,s=1)=>V(R*s*cos(a),R*s*sin(a),0);
  for(let j=0;j<144;j++){
   const a=j*TAU/144;
   b.bar(0xffd780,pt(a),pt(a,j%12===0?.88:j%3===0?.952:.977),j%12===0?.65:.27);
   if(j%12===0)b.put(ico,0xffefa4,...pt(a).toArray(),3,3,3);
   if(j%24===0)b.bar(0x74ffed,pt(a,.88),pt(a+TAU/6,.88),.32)
  }
  b.finish(dial,lampMat);
  mesh(dial,new G.TorusGeometry(R,.77,8,160),flat(0xffcd60));
  mesh(dial,new G.TorusGeometry(R,3.6,9,128),glowMaterial(i?0x39dfff:0xffbc41,.51));
  mesh(dial,new G.TorusGeometry(R*.958,.32,6,128),flat(0xa7fcff))
 }
}

// Staggered hillside wards. Each ward shares its draw calls, while each
// house keeps its own foundation and collision volume on the slope.
function starWards(){
 const eaves=surface(12,8,(u,v)=>{
  const x=u*2-1,z=v*2-1;
  const h=1-max(abs(z),max(0,abs(x)-.36)/.64);
  return [x,.51*h*h+.21*x**6*z**4,.71*z]
 });
 const ridge=surface(12,1,(u,v)=>{
  const x=2*u-1;
  return [x,.21*x**6-v*.051,.713]
 });
 const back=new G.Quaternion().setFromAxisAngle(UP,Math.PI);
 let seed=411;
 function ward(cx,cz,r,count,size,phase){
  const g=site(cx,0,cz),b=new Batch(),detail=new Batch(),lanterns=new Batch();
  for(let i=0;i<count;i++){
   const k=seed++,a=phase+TAU*i/count,d=r+(rng(k)-.5)*6;
   const x=sin(a)*d,z=cos(a)*d,X=cx+x,Z=cz+z;
   const w=size*(.8+.27*rng(k+108)),q=new G.Quaternion().setFromAxisAngle(UP,a);
   const local=(u,h,v)=>V(u*w,h*w,v*w).applyQuaternion(q);
   const heights=[rawGround(X,Z)];
   for(const s of [-1,1])for(const f of [-1,1]){
    const edge=local(.72*s,0,.49*f);
    heights.push(rawGround(X+edge.x,Z+edge.z))
   }
   if(heights[0]<1.2||obstacles.some(o=>!o.fly&&hypot(X-o.g.position.x-o.x,Z-o.g.position.z-o.z)<w*.98+o.r))continue;
   const base=max(-5,min(...heights)-3),y=max(...heights)+.55;
   const pt=(u,h,v)=>local(u,h,v).add(V(x,y,z));
   const box=(batch,col,u,h,v,s,t,j)=>batch.box(col,...pt(u,h,v).toArray(),w*s,w*t,w*j,q);
   const floors=rng(k+778)>.68?2:1;
   // Terraces step down into the rock with open timber galleries.
   const depth=(y-base)/w;
   box(b,0x344652,0,-depth*.5,-.16,1.42,depth,.72);
   for(let j=0;j<5;j++)box(b,wood,(j-2)*.37,-depth*.5,.46,.074,depth,.082);
   for(let t=-.21;t>-depth;t-=.71){
    box(b,red,0,t,.44,1.65,.11,.18);
    box(b,tile,0,t+.085,.39,1.75,.08,.52);
    box(b,gold,0,t+.11,.65,1.76,.028,.03);
    for(let j=-1;j<=1;j++){
     box(lanterns,0xd79251,j*.39,t-.31,.21,.23,.24,.024);
     detail.bar(wood,pt(.37*j,t-.55,.46),pt(.37*j+.27,t,.46),.03*w)
    }
   }
   box(b,ivory,0,0,0,1.8,.08,1.23);
   for(let f=0;f<floors;f++){
    const h=f*.71,top=h+.66;
    box(b,f?red:wood,0,h+.32,0,1.34,.63,.83);
    b.put(eaves,tile,...pt(0,top,0).toArray(),w,w,w,q);
    for(const s of [-1,1]){
     b.put(ridge,gold,...pt(0,top,0).toArray(),w,w,w,s>0?q:q.clone().multiply(back));
     box(detail,red,0,h+.54,.54*s,1.68,.095,.09);
     box(detail,gold,0,h+.49,.54*s,1.7,.022,.1);
     for(let j=-2;j<=2;j++){
      box(lanterns,j%2?0xffbd66:0xed9549,j*.256,h+.31,.422*s,.18,.31,.019);
      box(detail,wood,j*.256,h+.31,.436*s,.022,.32,.016)
     }
     for(const l of [-1,1]){
      box(detail,red,.717*l,h+.3,.53*s,.062,.59,.063);
      detail.bar(gold,pt(.67*l,top+.032,s*.49),pt(l*1.045,top+.27,.74*s),.022*w);
      lanterns.put(ico,0xff7321,...pt(.871*l,top-.06,.61*s).toArray(),.06*w,.102*w,.06*w)
     }
    }
   }
   box(b,gold,0,floors*.71+.46,0,.85,.069,.079);
   obstacles.push({g,x,z,y:base,top:y+(floors*.71+.48)*w,r:w*.84})
  }
  if(b.v.length){
   solid(b.finish(g));lanterns.finish(g,lampMat);
   finer.push({g,mesh:detail.finish(g),radius:800})
  }
 }
 for(const [d,n,w] of [[264,53,13],[189,40,11],[128,28,10],[76,18,8]])ward(-87,-125,d,n,w,.24*d);
 for(const [x,z,r] of [[-274,495,99],[284,399,106],[-400,203,141],[383,69,133],[-320,-142,125],[132,-236,137]]){
  ward(x,z,r*.53,14,10,.41);
  ward(x,z,r*.81,21,11,.13)
 }
}
function outerIsles(){
 // Alternate high and low silhouettes. Their temples and waterfalls resolve
 // from the moving mist as the player crosses the outer sea.
 for(let i=0;i<20;i++){
  const a=i*2.4,r=i<7?1330+rng(i+891)*425:2500+rng(i+918)*1810;
  const x=sin(a)*r,z=cos(a)*r,w=58+67*rng(28+i);
  const y=max(305+183*rng(i+221),rawGround(x,z)+w*2.6);
  crag(x,z,w,y,424+i,i%3?'fp':'fpw');
  cloudBank(x-w*.38,y-w*.66,z+w*.43,w*1.64,528+i);
  if(!(i%3))crag(x+w*1.54,z+69,w*.42,y-67,686+i,'f')
 }
}

// 乱星海 shares the flight and rendering pipeline, with a separate 9.6 km
// sea cell. Build it on first arrival and retain it across realm changes.
const starSea=worldCells(),junks=[],orreries=[];
// Cross seas. Each wave is periodic across the cell. Deep-water dispersion
// separates crests of different wavelengths. A second harmonic sharpens each
// crest and broadens its trough. The CPU, geometry and shading share phases.
const waveTrain=[
 [.036,.043,1.36,.29],[-.023,.087,.92,.32],[.068,.122,.72,.4],
 [.011,.048,.84,.31],[-.053,.039,.62,.22],[.094,.057,.47,.26],
 [.158,.107,.53,.36],[-.095,.224,.38,.41],[.062,.366,.26,.41],[.38,.35,.16,.37]
].map(([x,z,a,c])=>{
 const period=TAU/PERIOD;
 x=Math.round(x/period)*period;z=Math.round(z/period)*period;
 const k=hypot(x,z);
 return [x,z,a,c,sqrt(9.81*k),k]
});
// Two slow, periodic currents turn long straight crest lines into swells.
// Both coordinates and their gradients are shared by the water passes.
const currents=[[-17,24,15.31,.072],[23,11,13.48,-.053]]
 .map(([x,z,a,w])=>[x*TAU/PERIOD,z*TAU/PERIOD,a,w]);
function seaHeight(x,z){
 if(!oceanU.value)return 0;
 const protection=.54+.46*ramp(400,1530,hypot(localAxis(x),localAxis(z-270)));
 const a=currents[0],b=currents[1],u=x*a[0]+z*a[1]+T*a[3],v=x*b[0]+z*b[1]+T*b[3];
 x+=a[2]*sin(u);z+=b[2]*sin(v);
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
 vec2 home=xz;
 ${currents.map(([x,z,a,w],i)=>`
 vec2 k${i}=vec2(${x},${z});
 float phase${i}=dot(k${i},home)+time*(${w});
 xz[${i}]+=${a}*sin(phase${i});
 vec2 grad${i}=k${i}*${a}*cos(phase${i});
 `).join('')}
 ${waveTrain.map(([x,z,a,c,w,k])=>`{
  vec2 k=vec2(${x},${z});
  float theta=dot(k,xz)-time*${w};
  float s=sin(theta),q=cos(theta);
  float amplitude=${a}*(1.-smoothstep(${37/k},${98/k},range));
  field.x+=amplitude*(s+${c}*(s*s-.5));
  field.yz+=amplitude*q*(1.+${2*c}*s)*k;
  field.w+=amplitude*${k}*(s+${2*c}*(2.*s*s-1.));
 }`).join('\n')}
 field.yz+=grad0*field.y+grad1*field.z;
 return field*exposure(home);
}`;
// Each concentric ring doubles the spacing. Before reaching its edge,
// collapse alternate vertices onto the next grid so both rings share
// exactly the same displaced positions, including during a snap.
function seaGrid(){
 const pos=[],uv=[],index=[],r=64;
 for(let step=1;step<=128;step*=2){
  const base=pos.length/3;
  for(let z=-r;z<=r;z++)for(let x=-r;x<=r;x++){
   pos.push(x*step,0,z*step);uv.push(step,0);
   if(x===r||z===r||step>1&&x>=-32&&x<32&&z>=-32&&z<32)continue;
   const a=base+(z+r)*(2*r+1)+x+r,b=a+2*r+1;
   index.push(a,b,b+1,a,b+1,a+1)
  }
 }
 return geo(pos,index,null,uv)
}
const oceanVertex=`
uniform float ocean,time;
${waveGL}
void displace(inout vec3 pos,inout vec3 norm){
 float cell=uv.x;
 vec2 origin=floor(cameraPosition.xz/cell)*cell;
 vec2 point=origin+position.xz;
 vec2 offset=abs(point-cameraPosition.xz)/cell;
 float join=smoothstep(43.,61.,max(offset.x,offset.y));
 vec2 coarse=floor(point/(2.*cell))*(2.*cell);
 pos.xz=mix(point,coarse,join);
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
 scene.fog.color.set(p.night?0x4269a6:0x9fcddc);scene.fog.far=3140;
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
 starCity.rotate(T);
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
 // Build a single rock shelf through the gate and its flanking walls.
 // Store it in the sea height field for wave breakup, flight, warp and spells.
 for(let j=Math.floor(95/spacing);j<=Math.ceil(455/spacing);j++){
  for(let i=-Math.ceil(306/spacing);i<=Math.ceil(306/spacing);i++){
   const x=i*spacing,z=j*spacing,a=abs(x),k=(j+N/2)*N+i+N/2;
   const rough=topo(x,z,154)-.5;
   const lip=378+8*sin(x*.076)+6*sin(x*.17)+10*rough-29*(1-ramp(15,36,a));
   const side=ramp(152,278,a);
   const out=ramp(lip-56*side,lip+26-37*side,z);
   const inner=ramp(100,260,z+18*sin(.038*x));
   const top=starCity.sill-1+rough*2-(73+37*sin(x*.051))*side;
   const shelf=inner*(1-out)*(1-ramp(177,294,a));
   heights[k]=max(heights[k],mix(-44,top,shelf)+rough*35*waveShelf(shelf))
  }
 }
 function waveShelf(t){return 4*t*(1-t)}
 const bed=new G.DataTexture(Uint8Array.from(heights,y=>Math.round(255*clamp((y+48)/64))),N,N,G.RedFormat);
 bed.wrapS=bed.wrapT=G.RepeatWrapping;bed.magFilter=bed.minFilter=G.LinearFilter;
 bed.needsUpdate=true;reefU.value=bed;
 const oceanFloor=new G.DataTexture(heights,N,N,G.RedFormat,G.FloatType);
 oceanFloor.wrapS=oceanFloor.wrapT=G.RepeatWrapping;oceanFloor.needsUpdate=true;
 const shoreMat=shader(landVS,commonFS+noiseGL+mineralGL+dischargeGL+`
 uniform sampler2D rockMap;
 void main(){
  if(cameraPosition.y<0.&&w.y<0.)discard;
  vec3 normal=normalize(n);
  float sun=max(0.,dot(normal,normalize(vec3(.53,.66,-.71))));
  float grain=fb(w.xz*.16+w.y*.058),blade=noise(w.xz*2.1);
  vec3 rock=outcrop(rockMap,w*.027,normal);
  vec3 green=mix(vec3(.024,.18,.16),vec3(.36,.59,.22),grain+.27*blade);
  vec3 c=mix(rock*vec3(.74,.91,.92),green,smoothstep(.56,.91,normal.y+.22*(grain-.45)));
  c=mix(vec3(.91,.8,.57)*(.73+.37*grain),c,smoothstep(2.,6.,w.y+blade));
  float bed=fb(vec2(w.x*.061+w.z*.033,w.y*.255+grain*1.7));
  float shelf=smoothstep(.4,.85,normal.y+.33*grain);
  c=mix(c,rock*vec3(1.01,.93,.813)*(.64+bed*.59)+.08*green,
    (1.-shelf)*smoothstep(12.,33.,w.y)*.84);
  c*=.71+.52*sun;
  c*=mix(vec3(1.),vec3(.31,.48,.77),night);
  c+=spill(w.xz,blade);
  gl_FragColor=vec4(mix(c,haze,smoothstep(185.,3390.,distance(w,cameraPosition))),1.);
 }`,{pilot:pilotU,rockMap:wallMap,discharge:dischargeU,heightMap:{value:oceanFloor},biomes:biomeU});
 terrainCells(shoreMat,(x,z)=>islands.some(o=>hypot(localAxis(x-o.x),localAxis(z-o.z))<o.r*1.4+340));
 for(const {x,z,r,h,seed} of islands){
  const g=site(x,0,z),b=new Batch(),pines=new Batch();
  for(let i=0;i<r*.88;i++){
   const k=i*31+seed*120,a=rng(k)*TAU,d=r*(.26+.84*rng(k+2));
   const X=d*cos(a),Z=d*sin(a),Y=rawGround(x+X,z+Z),w=2+8*rng(k+5);
   if(Y<5){
    if(Y>=-8)b.put(shorelineStones[(i+seed)%5],0xffffff,X,Y-1,Z,w,w*.62,w*.85);
    continue
   }
   const height=1.79*w+(i%4===1?1.2:3.1);
   if(i%3===0)cragPine(pines,X,Y-1,Z,height,k);
   else grove(pines,X,Y-.91,Z,height,k,i%41===0&&seed<400)
  }
  if(b.v.length)finer.push({g,mesh:b.finish(g,cliff),radius:1120});
  if(pines.plants)finer.push({g,mesh:pines.finish(g),radius:930});
  if(seed>850&&seed%5===0)starCity.tower(g,0,groundAt(x,z)-1,0,min(25,r*.2),2);
  if(h>125)cloudBank(x+46,h*.65,z+42,r*.76,seed)
 }
 starHarbour();starCity.curtain();starWards();outerIsles();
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
  const tile=0xe4e0d2,gold=0xb09464,red=0xf5f4e6,ivory=0xe5e5e0;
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
  solid(b.finish(g,starCity.masonry));
  obstacles.push({g,x:0,z:0,y:base,top:h+2.5,r:r*1.13});
  starCity.tower(g,0,h+.6,0,r*.92,levels)
 }
 terrace(-87,-125,64,338,5);
 for(const s of [-1,1]){
  terrace(-87+s*84,-123,22,279,4);
  terrace(-87+s*119,-69,19,226,3);
  terrace(185*s,210,26,groundAt(185*s,210)+23,3)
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
  // The main gate now rests on the cliff shelf.
  crag(side*490,536,59,191,side+42,'fpw');
  crag(side*610,-124,73,211,side+64,'pw');
  quay(side*111,473,side);
  cloudBank(side*225,152,128,138,side+167)
 }
 starCity.gate();
 for(const [i,entry] of [[-62,649,1.27,-.7],[83,614,1.48,.77],[-97,535,.86,-.4],[162,493,1.16,-.66],
   [51,469,.77,.36],[-184,532,1.18,.5],[256,474,.91,1.7],[-346,705,1.6,-.73],[390,707,.94,.18],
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
 starCity.tower(g,0,5,0,9,1)
}
function sailingJunk(x,z,scale,yaw,seed){
 const g=site(x,0,z),hull=root(g),lod=new G.LOD();
 g.rotation.y=yaw;hull.scale.setScalar(scale);hull.add(lod);
 junks.push({hull,phase:seed*2.65});
 // Bend spars and canvas in the same coordinates. The luff and the
 // shrouds stay anchored. Pennants at the mastheads flutter separately.
 const white=seed%3===1;
 const sheet=atelier.surface('Sea silk '+white,`
  float phase=time*2.83+modelMatrix[3].x*.018;
  float loose=smoothstep(.46,6.6,abs(p.x));
  float flag=step(6.6,finish)*(1.-step(7.4,finish));
  float wave=.23*sin(phase+.42*p.y+p.z*.23)+.092*cos(.65*p.x-1.49*phase);
  p.z+=loose*(wave+flag*.41*sin(p.x*2.3-2.4*phase));
  p.y+=loose*.081*sin(phase+.96*p.x);
  if(abs(finish-11.)<.45){
   ${white?'c*=vec3(1.09,2.7,4.53);':''}
   c*=.99+.072*sin(st.x*12.58+st.y*5.);
   N.x+=.024*cos(st.x*93.+wave*4.);
  }`);
 if(!sheet.userData.silk){
  sheet.userData.silk=true;
  sheet.fragmentShader=sheet.fragmentShader.replace('/* glaze */',`
   if(abs(tile-11.)<.47){
    // Concentric brass astrolabe and eight rays dyed into the sail.
    vec2 uv=(st-.5)*vec2(1.,1.89);
    float d=length(uv),a=atan(uv.x,uv.y);
    float ring=min(abs(d-.332),abs(d-.301));
    float ray=abs(sin(4.*a))*.115*smoothstep(.021,.154,d);
    float arm=(.16+.117*pow(abs(cos(2.*a)),8.))*(1.-smoothstep(.0,.062,ray));
    float aa=max(.0015,fwidth(d));
    float mark=1.-smoothstep(.004-aa,.004+aa,ring);
    mark=max(mark,1.-smoothstep(arm-aa,arm+aa,d));
    mark=max(mark,1.-smoothstep(.012-aa,.012+aa,abs(d-.091)));
    mark=max(mark,(1.-smoothstep(.008-aa,.013+aa,abs(abs(st.x-.5)-.458)))*.77);
    float seam=abs(fract(st.x*8.+.5)-.5);
    float linen=1.-.21*(1.-smoothstep(.0,.032+aa,seam))*(1.-smoothstep(.001,.014,aa));
    vec3 paint=mix(base,vec3(${white?'.47,.079,.031':'.96,.594,.19'}),mark*.834);
    float back=sat(dot(-N,L));
    vec3 sail=paint*(diffuse*.89+vec3(1.,.77,.49)*(.23+back*.55)*mix(1.,.29,night));
    gl_FragColor.rgb=mix(sail*linen,pow(haze,vec3(2.2)),mist());
   }`)
 }
 for(let i=0;i<3;i++){
  const level=root(lod);
  const ship=mesh(level,atelier.geometry('junk','keel',i),atelier.surface('Cedar and brass'));
  const rig=mesh(level,atelier.geometry('junk','rig',i),sheet);
  if(i===2){solid(ship);solid(rig)}
  lod.addLevel(level,[0,96,225][i]*scale,.12)
 }
 for(const d of [-10,0,10])obstacles.push({g,x:sin(yaw)*d*scale,z:cos(yaw)*d*scale,y:0,r:5.4*scale,top:(d===0?36:d<0?27:24)*scale})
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
 const ivory=0xdfdfd6,wood=0xe9e2d1,red=0xbcbfb9,gold=0xab8656,tile=0x455866;
 const eaves=surface(12,8,(u,v)=>{
  const x=u*2-1,z=v*2-1;
  const h=1-max(abs(z),max(0,abs(x)-.36)/.64);
  return [x,.47*h,.71*z]
 });
 const ridge=surface(12,1,(u,v)=>{
  const x=2*u-1;
  return [x,-v*.051,.713]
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
   box(b,0x898780,0,-depth*.5,-.13,1.53,depth,.94);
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
    box(b,f?wood:i%4?0xe6e0cf:0xd5c1a9,0,h+.32,0,1.34,.63,.83);
    if(f===floors-1)b.put(eaves,[tile,0x536776,0x955c40,0x865744,0x647376][k%5],...pt(0,top,0).toArray(),w,w,w,q);
    for(const s of [-1,1]){
     b.put(ridge,gold,...pt(0,top,0).toArray(),w,w,w,s>0?q:q.clone().multiply(back));
     box(detail,red,0,h+.54,.54*s,1.68,.095,.09);
     box(detail,gold,0,h+.49,.54*s,1.7,.022,.1);
     for(let j=-2;j<=2;j++){
      const u=j*.256;
      box(b,0x25364a,u,h+.32,.421*s,.167,.338,.024);
      if((k+j+f)%3!==0)box(lanterns,0xffcd8c,u,h+.31,.438*s,.095,.232,.016);
      box(detail,wood,j*.256,h+.31,.455*s,.022,.32,.016)
     }
     for(const l of [-1,1]){
      box(detail,red,.717*l,h+.3,.53*s,.062,.59,.063);
      detail.bar(gold,pt(.67*l,top+.032,s*.49),pt(l*.932,top+.015,.694*s),.022*w);
      lanterns.put(ico,0xff7321,...pt(.871*l,top-.06,.61*s).toArray(),.06*w,.102*w,.06*w)
     }
    }
   }
   box(b,gold,0,floors*.71+.412,0,.85,.052,.079);
   if(k%3===1)box(b,ivory,.43,floors*.71+.31,.22,.19,.69,.153);
   obstacles.push({g,x,z,y:base,top:y+(floors*.71+.48)*w,r:w*.84})
  }
  if(b.v.length){
   solid(b.finish(g,starCity.masonry));lanterns.finish(g,lampMat);
   finer.push({g,mesh:detail.finish(g,starCity.masonry),radius:2.05*r+16*size})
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

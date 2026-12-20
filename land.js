// One periodic elevation field drives the mesh, collision, plants and altimeter.
const N=1600,spacing=PERIOD/N;
let heights=mainland.heights=new Float32Array(N*N);
const localAxis=x=>x-PERIOD*Math.round(x/PERIOD);
const ramp=(a,b,t)=>ease(clamp((t-a)/(b-a)));
function climate(x,z){
 const desert=desertWeight(x,z);
 x=localAxis(x);z=localAxis(z);
 const bay=ramp(-680,-1340,z)*(1-ramp(-3030,-4060,z))*(1-ramp(430,1050,abs(x+300)));
 const grass=ramp(840,1810,x)*(1-ramp(1490,3050,z))*ramp(-1260,-350,z)*(1-ramp(4250,4800,x));
 const belt=ramp(-1230,-2630,x)*(1-ramp(1360,2600,abs(z)))*(1-ramp(4250,4800,-x));
 z=abs(z);
 let snow=ramp(1030,1590,z)*(1-max(bay,grass,belt));
 const west=ramp(-930,-1520,x)*(1-ramp(3930,4800,-x));
 return [snow*(1-desert),west*(1-snow)*(1-desert),desert]
}
function region(p){
 if(oceanU.value)return 6;
 let [snow,west,sand]=climate(p.x,p.z);
 if(sand>.39)return 5;
 return snow>.38?3:west>.36?2:abs(localAxis(p.x))>1130?4:1
}
function regionName(p){return (p.night?'月夜 · ':'')+['','云阙仙洲','雾隐千峰','玉龙雪岭','锦花原','鸣沙古关','乱星海'][region(p.pos)]}
const noiseSeeds=Float32Array.from({length:65536},(_,i)=>rng(i));
function topo(x,z,cycles){
 cycles*=2; x*=cycles/PERIOD;z*=cycles/PERIOD;
 let u=Math.floor(x),v=Math.floor(z),a=ease(x-u),b=ease(z-v);
 const value=(x,z)=>noiseSeeds[(((z+cycles)%cycles)*743+(x+cycles)%cycles)&65535];
 return mix(mix(value(u,v),value(u+1,v),a),mix(value(u,v+1),value(u+1,v+1),a),b)
}
function elevation(x,z){
 let [s,k,sand]=climate(x,z),r=hypot(x,z);
 if(r<802)return -22;
 let base=topo(x,z,15),grain=topo(x,z,57),f=topo(x,z,117);
 let shore=ramp(825,1230,r+124*(base-.45));
 let plain=17+base*33+grain*5+1.2*f+5*sin(z*TAU/240+x*TAU/480);
 let karst=22+36*base+grain*17+119*pow(topo(x,z,22),3)*(.31+.69*ramp(72,435,abs(x+1660)));
 let y=mix(plain,karst,k);
 if(s>0){
  let peak=0;
  for(let [a,b,h,width] of [[-226,1844,317,253],[185,1780,254,173],[-99,2220,515,422],[238,2136,399,312],[18,2022,262,223],[394,1967,354,295],[-471,2085,469,352]]){
   let dx=localAxis(x-a),dz=localAxis(z-b);
   if(abs(dx)>width*1.65||abs(dz)>width*1.65)continue;
   let angle=atan2(dx,dz),d=hypot(dx,dz);
   d*=1+.185*sin(5*angle+b)+.124*sin(angle*9-a)+.063*sin(angle*17+b);
   peak=max(peak,h*(1-d/width))
  }
  const ridged=n=>1-abs(2*n-1);
  let m=ridged(topo(x,z,19))*.5+ridged(topo(x,z,37))*.27+ridged(grain)*.14+ridged(f)*.09;
  let spine=topo(x,z,8)*375*ramp(270,690,hypot(x,localAxis(z-1780)));
  const outer=ramp(2100,3460,max(abs(x),abs(z)));
  const ridge=1-abs(2*topo(x,z,5)-1);
  let mountain=max(peak,spine,outer*(.33+.67*ridge)*pow(topo(x,z,9),1.4)*635);
  y=mix(y,46+29*base+grain*16+mountain*(.72+.49*m)+(.29+mountain*.005)*(f*22+14*topo(x,z,214)+38*m),s)
 }
 if(sand>0)y=mix(y,duneHeight(x,z),sand);
 const gulf=hypot((x+305+158*sin(z*.0026))/926,(z+1930)/1780);
 return mix(-22,y,min(shore,ramp(.74,1.08,gulf+.15*(base-.5))))
}
function rawGround(x,z){
 x=x/spacing+N/2;z=z/spacing+N/2;
 let u=Math.floor(x),v=Math.floor(z),a=x-u,b=z-v;
 u=(u%N+N)%N;v=(v%N+N)%N;
 let r=(u+1)%N,d=(v+1)%N;
 let low=heights[v*N+u],high=heights[d*N+r],left=heights[d*N+u],right=heights[v*N+r];
 return a+b<1?low+(right-low)*a+(left-low)*b:high+(left-high)*(1-a)+(right-high)*(1-b)
}
function isWater(x,z){return rawGround(x,z)<=seaHeight(x,z)}
function groundAt(x,z){return max(seaHeight(x,z),rawGround(x,z))}
const pilotU={value:V()},windU={value:V()},elevU={value:null};
const floralGL=`
vec3 species(vec2 p){
 // Large stands of a single cultivar, with shared champagne undertones.
 float wind=sin(.011*p.x+.009*p.y+.71*sin(.021*p.y))+.71*sin(.016*p.y-.008*p.x);
 vec3 pearl=vec3(.995,.948,.795),blush=vec3(.958,.689,.623),apricot=vec3(.966,.807,.537);
 vec3 c=mix(blush,pearl,smoothstep(-1.32,.35,wind));
 return mix(c,apricot,smoothstep(.12,1.36,wind));
}`;
// Taper only distant silhouettes into the horizon. Otherwise the edge
// of the last terrain tile draws a flat, haze-coloured wall against the sky.
const biomeU={value:null};
// Shared patches fetch the very same six-metre samples as rawGround. All
// coordinates wrap in texture space, including the normal at a tile seam.
const landVS=`
 uniform sampler2D heightMap,biomes;uniform vec3 pilot;
 attribute vec4 parentA,parentB;
 attribute vec2 transition;
 varying vec3 w,n;varying vec2 st;
 void main(){
  w=(modelMatrix*vec4(position,1.)).xyz;
  vec2 uvh=(w.xz+4803.)/9600.;
  vec2 d=vec2(1./1600.,0.);
  float h=texture2D(heightMap,uvh).r;
  if(transition.y>0.){
   float dist=distance(modelMatrix[3].xz,pilot.xz);
   float morph=smoothstep(transition.x,transition.y,dist);
   if(morph>0.){
    float a=texture2D(heightMap,uvh+parentA.xy/1600.).r;
    float b=texture2D(heightMap,uvh+parentA.zw/1600.).r;
    float c=texture2D(heightMap,uvh+parentB.xy/1600.).r;
    h=mix(h,a+(b-a)*parentB.z+(c-a)*parentB.w,morph);
   }
  }
  n=normalize(vec3(texture2D(heightMap,uvh-d).r-texture2D(heightMap,uvh+d).r,
    12.,texture2D(heightMap,uvh-d.yx).r-texture2D(heightMap,uvh+d.yx).r));
  st=texture2D(biomes,(w.xz+4812.)/9600.).rg;
  float farEdge=smoothstep(3650.,4360.,distance(w.xz,pilot.xz));
  w.y=mix(h,min(h,-2.),farEdge);
  gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
 }`;
const landMat=shader(landVS,commonFS+noiseGL+mineralGL+floralGL+desertGL+dischargeGL+`
 uniform sampler2D cliffTex;uniform vec3 pilot;
 void main(){
  if(cameraPosition.y<0.&&w.y<0.)discard;
  vec3 N=normalize(n);vec2 p=w.xz;
  vec3 facet=normalize(cross(dFdx(w),dFdy(w)));
  float dist=distance(w,cameraPosition);
  N=normalize(mix(N,facet,st.x*mix(.032,.28,smoothstep(38.,271.,dist))));
  float sun=dot(N,normalize(vec3(.61,.46,-.68)));
  float s=st.x,k=st.y;
  float turf=fb(p*.027),grain=noise(p*.6),grain2=noise(p*2.6);
  float drifts=fb(p*.098+w.y*.031);
  vec3 stone=outcrop(cliffTex,w*vec3(.021,.019,.026),N)*(.61+.55*drifts);
  if(dist<184.){
   vec3 veins=mix(texture2D(cliffTex,w.xy*.117).rgb,texture2D(cliffTex,w.zy*.121).rgb,abs(N.x));
   vec3 ground=mineral(cliffTex,w.xz*.096);
   veins=mix(veins,ground,smoothstep(.34,.78,N.y));
   stone=mix(stone,stone*(.67+.61*veins)+.23*veins,1.-smoothstep(35.,183.,dist));
  }
  vec3 meadow=mix(vec3(.125,.302,.185),vec3(.683,.701,.32),smoothstep(.06,.94,turf+.14*(grain-.5)));
  float sweep=sin(p.y*.13+p.x*.04+sin(p.x*.09)+turf*6.-time*1.75);
  float cloudShade=smoothstep(.34,.68,fb(p*.011+vec2(.043,-.009)*time));
  float brushed=noise(vec2(p.x*1.28+p.y*.104,p.y*2.85)+grain*2.);
  meadow+=.038*sweep+.104*(grain2-.48)+.077*(brushed-.47);
  meadow*=mix(vec3(.693,.764,.829),vec3(1.084,1.042,.96),cloudShade);
  // Distant grasses lose chroma before the flowers thin out. Their
  // colour follows the same species field as the instanced petals.
  float farAway=smoothstep(42.,248.,dist);
  float buds=smoothstep(.34,.86,grain2+grain*.27)*smoothstep(.27,.68,drifts);
  float field=fb(p*.012+vec2(.42*turf,.16*turf));
  float cover=mix(buds,smoothstep(.24,.79,field)*(.85+.13*turf),farAway);
  meadow=mix(meadow,species(p),cover*mix(.215,.377,farAway));
  meadow=mix(meadow,vec3(.083,.276,.219)*(.7+turf),k);
  meadow=mix(meadow,stone,smoothstep(.19,.53,1.-N.y+.075*grain));
  float snow=smoothstep(.51,.92,N.y+(drifts-.56)*.53+.14*grain+.00035*w.y+.092*smoothstep(200.,485.,w.y));
  vec3 ice=mix(vec3(.245,.46,.68),vec3(.985,.962,.93),smoothstep(-.44,.84,sun));
  float ridges=fb(vec2(p.x+.6*p.y,w.y*.42)*.19+vec2(grain*.1));
  snow=clamp(snow+.24*(ridges-.5)+.12*(grain2-.5),0.,1.);
  float glitter=pow(grain2,12.)*(1.-smoothstep(23.,115.,dist));
  ice*=.74+.21*drifts+.09*grain+.089*ridges;
  ice+=vec3(.42,.47,.55)*glitter;
  ice=mix(ice,ice*vec3(.63,.77,.92),.41*smoothstep(.52,.78,ridges)*(1.-N.y));
  if(s>.1&&dist<273.){
   // Cross-bedded shale and narrow fracture lines break up the large
   // triplanar rock faces. A softer drift gathers on their upper ledges.
   float blend=1.-smoothstep(41.,272.,dist);
   vec2 shale=vec2(.36*p.x-.28*p.y,w.y*.95+.17*p.x+.19*p.y);
   float crack=fb(shale*vec2(.51,.093));
   float lamina=fb(shale*vec2(.95,1.43)+vec2(drifts,2.7*crack));
   float seam=1.-smoothstep(.007,.084,abs(crack+.11*lamina-.53));
   float layers=(.64+.75*lamina-.31*seam)*(1.+(grain2-.5)*.24);
   stone*=mix(1.,layers,blend);
   snow=mix(snow,smoothstep(.048,.913,snow+.37*(lamina-.5)-.13*seam),blend);
   ice+=.062*blend*(lamina*1.4-.8);
  }
  vec3 alpine=mix(stone*vec3(.535,.67,.87)+.029,ice,snow);
  vec3 col=mix(meadow*(.76+.44*sun),alpine,smoothstep(.11,.85,s));
  col=mix(vec3(.76,.68,.46),col,smoothstep(.0,4.,w.y+grain));
  `+sandShader+`
  col*=mix(vec3(1.),vec3(.38,.50,.78),night);
  col*=1.-.42*exp(-.31*dot(w.xz-pilot.xz,w.xz-pilot.xz)-.13*abs(w.y-pilot.y));
  float fog=smoothstep(155.,3120.,dist);
  fog=max(fog,landSand*.88*smoothstep(180.,2230.,dist));
  fog+=k*.53*exp(-abs(w.y-84.)*.019)*smoothstep(22.,190.,dist);
  vec3 airLight=mix(haze,haze*vec3(.75,.9,1.07),smoothstep(70.,370.,w.y));
  col+=spill(p,grain2)*.63;
  col=mix(col,airLight,min(.78+.13*night,fog));
  gl_FragColor=vec4(mix(col,haze,smoothstep(3080.,4360.,dist)),1.);
 }`,{discharge:dischargeU,cliffTex:wallMap,pilot:pilotU,heightMap:elevU,biomes:biomeU});
function makeLand(){
 for(let j=0;j<N;j++)for(let i=0;i<N;i++)heights[j*N+i]=elevation((i-N/2)*spacing,(j-N/2)*spacing);
 const map=new G.DataTexture(heights,N,N,G.RedFormat,G.FloatType);map.wrapS=map.wrapT=G.RepeatWrapping;map.needsUpdate=true;elevU.value=map;
 const zones=new Uint8Array(400*400*2);
 for(let i=0;i<400*400;i++){
  const [s,k]=climate(i%400*24-4800,Math.floor(i/400)*24-4800);
  zones[i*2]=Math.round(255*s);zones[i*2+1]=Math.round(255*k)
 }
 const biomes=new G.DataTexture(zones,400,400,G.RGFormat);
 biomes.wrapS=biomes.wrapT=G.RepeatWrapping;biomes.magFilter=biomes.minFilter=G.LinearFilter;
 biomes.needsUpdate=true;biomeU.value=biomes;
 terrainCells(landMat,()=>true);
 populate();makeFields();snowWind();makeDesert();winterPass();pasture();outerRanges()
}
function outerRanges(){
 // A winding waterway extends the channel beyond the original lake.
 for(let j=0;j<10;j++){
  const z=-1170-j*201,x=-305-158*sin(z*.0026);
  for(const side of [-1,1]){
   const k=j*13+side,r=53+55*rng(k+124);
   const px=x+side*(234+245*rng(k+91)),pz=z+109*side;
   crag(px,pz,r,148+288*rng(513+k),682+k,j%4===1?'fpw':j%3===0?'p':'w')
  }
  if(j%3===1)cloudBank(x+195,184,z,245,j+945)
 }
 // Western pinnacles line open valleys. Broad gaps let the pilot dive
 // between clusters without losing the horizon behind a wall of stone.
 for(let i=0;i<53;i++){
  const x=-2370-1780*rng(1123+i),z=(rng(2212+i)-.5)*3270;
  if(abs(z-306*sin(x*.004))<135)continue;
  limestone(x,z,51+75*rng(741+i),174+287*rng(481+i),1981+i);
  if(i%3===0)cloudBank(x,151+95*rng(i+71),z,286,i+78)
 }
 for(let i=0;i<55;i++){
  const x=1200+3110*rng(1966+i),z=-1110-2790*rng(3081+i);
  if(desertWeight(x,z)<.89||hypot(x-1640,z+1790)<885)continue;
  mesa(x,z,35+87*rng(215+i),86+217*rng(179+i),i+1042,i%8===0)
 }
 for(let i=0;i<66;i++){
  const x=2330+2040*rng(764+i),z=-474+2220*rng(417+i);
  const g=site(x,0,z),b=new Batch();
  for(let j=0;j<6;j++){
   const X=54*sin(j*2.4+i),Z=72*cos(j*2.4+i),h=groundAt(x+X,z+Z);
   cragPine(b,X,h-.6,Z,9+19*rng(i*6+j),i*6+j)
  }
  if(i%7===0){
   const h=groundAt(x,z);
   grove(b,0,h-1,0,27,i+117,true);trees.push({g,h:h+20,r:16});
  }
  finer.push({g,mesh:b.finish(g),radius:1050})
 }
 for(let i=0;i<28;i++){
  const x=rng(1895+i)*6800-3400,z=2670+1780*rng(941+i);
  if(region({x,z})!==3)continue;
  const y=groundAt(x,z);
  cloudBank(x,y+115,z,293+82*rng(813+i),i+805);
 }
}
// Only three grids are kept in GPU memory for the entire landscape. Every
// fourth sample suffices in the distance, except along the shared edges.
function patchGrid(stride){
 const grid=surface(80,80,(u,v)=>[(u-.5)*480,0,(.5-v)*480]);
 if(stride>1){
  const idx=[];
  for(let y=0;y<80;y+=stride)for(let x=0;x<80;x+=stride){
   const k=y*81+x,center=k+41*stride;
   const side=(from,delta,border)=>{
    const step=border?1:stride;
    for(let i=0;i<stride;i+=step)idx.push(center,from+i*delta,from+(i+step)*delta)
   };
   side(k,1,y===0);side(k+stride,81,x+stride===80);
   side(k+82*stride,-1,y+stride===80);side(k+81*stride,-81,x===0)
  }
  grid.setIndex(idx)
 }
 grid.boundingSphere=new G.Sphere(V(0,402,0),600);
 return grid
}
const terrainNear=patchGrid(1),terrainMiddle=patchGrid(2),terrainFar=patchGrid(4);
// Project every fine vertex onto its actual parent triangle. Edge fans
// keep the full border in all three grids, so adjacent cells never open.
function blendGrid(fine,parent,start,end){
 const n=81*81,A=new Float32Array(4*n),B=new Float32Array(4*n),bounds=new Float32Array(2*n);
 if(parent){
  const idx=parent.index.array;
  for(let i=0;i<idx.length;i+=3){
   const a=idx[i],b=idx[i+1],c=idx[i+2],ax=a%81,ay=a/81|0,bx=b%81,by=b/81|0,cx=c%81,cy=c/81|0;
   const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
   for(let y=min(ay,by,cy);y<=max(ay,by,cy);y++)for(let x=min(ax,bx,cx);x<=max(ax,bx,cx);x++){
    const u=((x-ax)*(cy-ay)-(y-ay)*(cx-ax))/det;
    const v=((bx-ax)*(y-ay)-(by-ay)*(x-ax))/det;
    if(u<0||v<0||u+v>1)continue;
    const k=y*81+x;
    A.set([ax-x,y-ay,bx-x,y-by],4*k);B.set([cx-x,y-cy,u,v],4*k);
    bounds.set([start,end],2*k)
   }
  }
 }
 fine.setAttribute('parentA',new G.BufferAttribute(A,4));
 fine.setAttribute('parentB',new G.BufferAttribute(B,4));
 fine.setAttribute('transition',new G.BufferAttribute(bounds,2))
}
blendGrid(terrainNear,terrainMiddle,1000,1350);
blendGrid(terrainMiddle,terrainFar,2190,2700);
blendGrid(terrainFar);
function terrainCells(material,include){
 for(let j=-10;j<10;j++)for(let i=-10;i<10;i++){
  const x=(i+.5)*480,z=(j+.5)*480;
  if(!include(x,z))continue;
  const g=site(x,0,z);
  g.userData.land=mesh(g,terrainFar,material)
 }
}
function populate(){
 for(let i=0;i<110;i++){
  let x=-1120-rng(890+i)*1040,z=(rng(984+i)-.5)*2430,r=24+53*rng(780+i);
  if(abs(x+1660)<r+69&&abs(z)<655)continue;
  if(i%3===0)cloudBank(x,110+rng(717+i)*103,z,110+rng(92+i)*137,678+i);
  crag(x,z,r,132+rng(i+51)*248,i+317,i%14===0?'p':i%11===0?'w':'')
 }
 for(const [x,z,r,h,flag] of [[-148,208,57,237,'p'],[144,126,46,288,''],[-124,-114,64,321,''],[98,-256,46,187,'p'],[-43,-488,73,379,'p']])crag(x-1660,z,r,h,435+x,flag);
 for(let i=0;i<24;i++){
  const x=(rng(112+i)-.5)*1940,z=1690+rng(354+i)*987;
  cloudBank(x,117+rng(498+i)*146,z,126+rng(511+i)*94,885+i)
 }
 for(let i=0;i<8;i++){
  cloudBank(-1660+sin(i*3.8)*174,135+25*sin(i*4.4),240-i*110,155+i*8,732+i);
 }
 const orchard=(x,z,h,seed,pink)=>{
  const y=groundAt(x,z),g=site(x,y,z),b=new Batch();
  grove(b,0,-1,0,h,seed,pink);b.finish(g);groundShade(g,x,y,z,h);if(pink)trees.push({g,h:y+h*.71,r:h*.69});
 };
 for(const [a,z,h] of [[-37,187,18],[60,122,14],[-90,87,16],[122,-65,24],[-168,-21,32],[16,-219,23],[36,-235,15],[-202,158,19]])orchard(1640+a,z,h,a,true);
 for(let i=0;i<49;i++){
  const x=1190+1150*rng(704+i),z=(rng(583+i)-.5)*2050;
  if(desertWeight(x,z)>.16)continue;
  if(abs(x-1640)>114||abs(z)>300)orchard(x,z,10+rng(499+i)*27,i,i%3!==0)
 }
 for(let i=0;i<63;i++){
  const x=(rng(241+i)-.5)*1340,z=1420+771*rng(i+2),batch=new Batch(),g=site(x,0,z);
  for(let j=0;j<24;j++){
   const k=i*43+j,X=(rng(37+k)-.5)*158,Z=(rng(110+k)-.5)*158,H=groundAt(x+X,z+Z);
   if(H>224||abs(x+X)<22)continue;
   let h=5+rng(k+772)*13;
   if(j%7===0){cragPine(batch,X,H-.45,Z,h,k,true);continue}
   subalpineFir(batch,X,H,Z,h,k)
  }
  if(batch.v.length||batch.plants)batch.finish(g)
 }
}
const fieldMeshes=[];
let flurry;
function snowWind(){
 const g=new G.InstancedBufferGeometry();
 g.setAttribute('position',ico.attributes.position);
 let coords=[];
 for(let j=0;j<1800;j++)coords.push(rng(j*3),rng(j*3+1),rng(j*3+2));
 g.setAttribute('seed',new G.InstancedBufferAttribute(new Float32Array(coords),3));g.instanceCount=coords.length/3;
 flurry=mesh(world,g,shader(`
  attribute vec3 seed;uniform float time;uniform vec3 pilot;varying float light;
  void main(){
   vec3 offset=mod(seed*76.+vec3(time*2.4+sin(seed.x*32.+time),-time*(1.4+seed.y),time*.6)-pilot+38.,76.)-38.;
   float size=(.011+seed.y*.052)*(1.-smoothstep(24.,38.,length(offset)))*smoothstep(0.,2.,length(offset));
   vec3 p=pilot+offset+position*size;
   light=.73+.26*sin(seed.z*11.+time*4.);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,`varying float light;void main(){gl_FragColor=vec4(vec3(.92,.98,1.)*light,1.);}`,{pilot:pilotU}));
 flurry.layers.set(1);flurry.frustumCulled=false;
}
// Strong contacts in the meadow bend living stems for one return stroke.
// The roots remain fixed to the same terrain triangles used for flight.
const fieldBlows={count:{value:0},events:{value:Array.from({length:5},()=>new G.Vector4())}};
function makeFields(){
 // Clumps recycle on a world-locked grid. Plant roots sample the rendered triangle.
 const vs=`
 attribute vec3 seed;attribute float part;attribute vec3 stemColour;
 uniform sampler2D terrain;uniform vec3 pilot,course;uniform float time,reach,nearPatch;
 uniform int hitCount;uniform vec4 hits[5];
 varying vec3 dye;varying float fog;
 `+floralGL+desertGL+`
 float at(vec2 p){return texture2D(terrain,(p+.5)/1600.).r;}
 float sampleY(vec2 p){
  vec2 u=p/6.+800.,i=floor(u),t=fract(u);
  float a=at(i),b=at(i+vec2(1,0)),c=at(i+vec2(0,1)),d=at(i+1.);
  return t.x+t.y<1.?a+t.x*(b-a)+t.y*(c-a):d+(1.-t.x)*(c-d)+(1.-t.y)*(b-d);
 }
 void main(){
  vec2 pos=mod(seed.xy-cameraPosition.xz+reach,reach*2.)-reach;
  vec2 p=pos+cameraPosition.xz;float h=sampleY(p);
  float scale=smoothstep(.0,.24,1.-length(pos)/reach)*smoothstep(3.,8.,h)*(1.-smoothstep(.04,.43,sands(p)));
  // The detailed patch and its neighbouring cells use the same seeds.
  // Swap on a per-stem threshold, keeping height, yaw and bending phase.
  float range=length(pos);
  float switchover=nearPatch*(4.3+1.47*seed.z);
  if(reach<15.){
   if(range>=switchover){gl_Position=vec4(0.,0.,2.,1.);return;}
   scale=smoothstep(3.,8.,h)*(1.-smoothstep(.04,.43,sands(p)));
  }else if(abs(reach-30.)<.5&&range<switchover||reach>90.&&reach<105.&&range<.81*switchover){
   gl_Position=vec4(0.,0.,2.,1.);return;
  }
  float swell=sin(time*1.46-p.x*.173+p.y*.117+.63*sin(.27*p.y+.073*p.x-1.732*time));
  float gust=.89*swell+.36*sin(3.67*time+.69*p.y+seed.z)+.12*sin(6.4*time+seed.z*31.);
  // World-space modulation prevents clusters of the same recycled seed
  // from inheriting the same height, yaw and flowering response.
  vec2 cell=floor(p*.091);
  float vary=fract(sin(dot(cell,vec2(13.1,5.72)))*4176.25);
  float patchLight=.5+.22*sin(p.x*.413+p.y*.17+vary)+.16*cos(.29*p.y-.038*p.x)+.23*(vary-.5);
  vec2 v=p-pilot.xz;
  float back=-dot(course.xz,v);
  vec2 side=vec2(course.z,-course.x);float width=dot(side,v);
  float wake=(1.-smoothstep(0.,3.6,abs(width)))*smoothstep(-2.,1.,back)*(1.-smoothstep(2.,25.,back))*(1.-smoothstep(1.,6.,pilot.y-h));
  float size=(.48+.64*seed.z)*scale*(.89+.192*patchLight);
  // Rotate around the rooted stem, preserving a common wind direction.
  vec3 q=position*size;float t=q.y;
  float theta=seed.z*49.8+mod(seed.y,12.)*.486+vary*6.28;
  float co=cos(theta),si=sin(theta);
  q.xz=mat2(co,si,-si,co)*q.xz;
  q.xz+=t*t*(vec2(.42+.31*gust,.13)+side*sign(width)*wake*1.38);
  q.y*=1.-wake*.63;
  if(hitCount>0){
   vec2 bend=vec2(0.);
   for(int i=0;i<5;i++){
    if(i>=hitCount)break;
    vec2 delta=p-hits[i].xy;
    float d=length(delta),radius=hits[i].z,age=hits[i].w;
    float a=age-d/(radius*3.2);
    float fall=1.-smoothstep(.36,1.,d/radius);
    float push=sin(10.8*clamp(a,0.,.58))*(1.-smoothstep(.04,.58,a));
    bend+=delta/max(.12,d)*push*fall;
   }
   float lean=min(1.,length(bend));
   q.xz+=t*bend/max(1.,length(bend))*.86;
   q.y*=1.-.61*lean;
  }
  vec3 worldPos=vec3(p.x,h-.025,p.y)+q;
  float base=clamp(position.y,0.,1.);
  float shimmer=.101*gust+.074*si+.058*co;
  vec3 grass=mix(vec3(.057,.163,.108),vec3(.613,.737,.293),base)*(.81+.202*seed.z+.16*patchLight+shimmer);
  grass+=vec3(.117,.087,.037)*smoothstep(.19,.93,base)*max(swell,0.);
  dye=part<.5?grass:part<1.5?mix(species(p),vec3(1.,.945,.77),step(.81,seed.z))*(.91+position.x*.9+position.z*.48):part<2.5?vec3(1.,.694,.21):vec3(1.,.92,.67);
  if(reach<15.){
   dye=stemColour;
   if(part>.5&&part<1.5)dye*=mix(species(p),vec3(1.),.44);
   vec3 bent=normal;bent.xz=mat2(co,si,-si,co)*bent.xz;
   float wrap=abs(dot(bent,normalize(vec3(.46,.85,-.49))));
   dye*=.636+shimmer*.65+.163*base+.08*patchLight+.33*wrap;
  }
  // A slight colour difference between the inner and outer petals.
  if(part>0.&&part<2.5)dye*=.916+.151*seed.z+.074*swell;
  float low=1.-smoothstep(2.,7.,pilot.y-h);
  dye*=1.-.32*low*exp(-dot(v,v)*.48);
  fog=smoothstep(88.,358.,length(pos));
  gl_Position=projectionMatrix*viewMatrix*vec4(worldPos,1.);
 }`;
 const nearPatch={value:0};
 for(let kind=0;kind<6;kind++){
  let xyz=[],part=[],indices=[],seeds=[];
  const vertex=(p,id)=>{part.push(id);xyz.push(...p);return part.length-1};
  const strip=(a,b,r,id)=>{
   let i=vertex([a[0]-r,a[1],a[2]],id);
   vertex([a[0]+r,a[1],a[2]],id);vertex([b[0]+r*.68,b[1],b[2]],id);vertex([b[0]-r*.68,b[1],b[2]],id);
   indices.push(i,i+1,i+2,i,i+2,i+3)
  };
  if(kind===0||kind===3){
   for(let j=0;j<6;j++){
    let a=j*2.4,x=.143*sin(a),z=.143*cos(a),r=kind===3?.071:.025;
    const h=.449+.419*rng(j+3),dx=r*cos(a),dz=-r*sin(a);
    const i=vertex([x-dx,0,z-dz],0);vertex([x+dx,0,z+dz],0);
    if(kind===3){
     vertex([x*1.84,h,z*1.89],0);indices.push(i,i+1,i+2)
    }else{
     vertex([x*1.38+.58*dx,h*.64,z*1.33+.58*dz],0);
     vertex([x*1.38-.58*dx,h*.64,z*1.33-.58*dz],0);
     vertex([x*2.41,h,z*2.49],0);
     indices.push(i,i+1,i+2,i,i+2,i+3,i+3,i+2,i+4)
    }
   }
  }else if(kind===5){
   const plant=atelier.geometry('gardens','anemone',0);
   xyz=plant.getAttribute('position').array;indices=plant.index;
   part=Array.from(plant.getAttribute('finish').array,k=>k===14?1:k===4?2:0)
  }else if(kind===4){
   // Folded, veined blossoms near the rider. Petal tips sit above the
   // pollen cup, and opposing leaves cant to either side of the stem.
   strip([0,0,0],[0,1.02,0],.009,0);
   for(let j=0;j<7;j++){
    const a=j*TAU/7,x=.123*cos(a),z=.123*sin(a);
    const c=vertex([.008,1,0],1),mid=vertex([x*.64,1.012,z*.64],1);
    const left=vertex([.74*x-.39*z,1.042,.74*z+.39*x],1);
    const tip=vertex([x,1.069+.021*sin(j*2.81),z],1),right=vertex([.74*x+.39*z,1.042,.74*z-.39*x],1);
    indices.push(c,left,mid,left,tip,mid,tip,right,mid,right,c,mid)
   }
   for(let j=0;j<3;j++){
    const a=2.4*j,x=.19*cos(a),z=.19*sin(a),h=.19+.15*j;
    const c=vertex([0,h,0],0);vertex([.5*x-.4*z,h+.145,.5*z+.4*x],0);
    vertex([x,h+.22,z],0);vertex([.5*x+.4*z,h+.168,.5*z-.4*x],0);
    indices.push(c,c+1,c+2,c,c+2,c+3)
   }
   strip([0,1.013,0],[0,1.054,0],.038,2)
  }else if(kind===1){
   strip([0,0,0],[0,.91,0],.012,0);
   for(let j=0;j<6;j++){
    let a=j*TAU/6,x=.103*cos(a),z=.103*sin(a);
    let i=vertex([0,.91,0],1);vertex([x*.78-z*.5,.93,z*.78+x*.5],1);
    vertex([x,.965,z],1);vertex([x*.78+z*.5,.93,z*.78-x*.5],1);indices.push(i,i+1,i+2,i,i+2,i+3)
   }
   strip([0,.916,0],[0,.95,0],.032,2)
  }else{
   strip([0,0,0],[0,.77,0],.011,0);
   for(let j=0;j<7;j++)strip([0,.72+j*.044,0],[.056+.042*sin(j*4.),.83+j*.047,.05*cos(j*4.)],.024,3)
  }
  const count=[31900,32000,12200,45100,8800,352][kind],reach=[43,91,97,179,30,6][kind];
  for(let j=0;j<count;j++){
   if(kind>=4){
    const i=Math.floor(j/352),k=(j%352)*7+44;
    seeds.push((rng(k)+i%5)*12,(rng(k+1)+Math.floor(i/5))*12,rng(k+2))
   }else{
    const k=j*7+kind*11;seeds.push(rng(k)*2*reach,rng(k+1)*2*reach,rng(k+2))
   }
  }
  const g=new G.InstancedBufferGeometry();g.setIndex(indices);g.setAttribute('position',new G.Float32BufferAttribute(xyz,3));
  g.setAttribute('part',new G.Float32BufferAttribute(part,1));g.setAttribute('seed',new G.InstancedBufferAttribute(new Float32Array(seeds),3));g.instanceCount=count;
  if(kind===5){
   const model=atelier.geometry('gardens','anemone',0);
   g.setAttribute('stemColour',model.getAttribute('pigment'));
   g.setAttribute('normal',model.getAttribute('normal'))
  }
  const vsCode=kind===5?vs:vs.replace('attribute vec3 stemColour;','const vec3 stemColour=vec3(1.);');
  const m=mesh(kind===5?fieldMeshes[4]:world,g,shader(vsCode,`varying vec3 dye;varying float fog;uniform vec3 haze;uniform float night;
    void main(){gl_FragColor=vec4(mix(dye*mix(vec3(1.),vec3(.43,.57,.85),night),haze,fog),1.);}`,
    {pilot:pilotU,course:windU,nearPatch,reach:{value:reach},terrain:elevU,hitCount:fieldBlows.count,hits:fieldBlows.events},{side:G.DoubleSide}));
  m.layers.set(1);cam.layers.enable(1);m.frustumCulled=false;
  if(kind===5)m.name='Anemone';else fieldMeshes.push(m)
 }
}
function landFrame(p){
 pilotU.value.copy(p.pos);windU.value.copy(p.motion);
 if(oceanU.value){gradeRealm(p);seaFrame(p);return}
 desertAir(p);
 flurry.visible=region(p.pos)===3;
 const [snow,west,sand]=climate(p.pos.x,p.pos.z);
 gradeRealm(p,snow,west,sand);
 if(!p.night){
  scene.fog.color.lerp(desertHaze.set(0xa4bec0),west).lerp(desertHaze.set(0xbacfe4),snow);
  haze.value.copy(scene.fog.color).convertLinearToSRGB()
 }
 const meadow=sand<.76&&snow<.56&&west<.65&&p.pos.y-groundAt(p.pos.x,p.pos.z)<188;
 const nearShore=hypot(localAxis(p.pos.x),localAxis(p.pos.z))>810;
 for(const m of fieldMeshes)m.visible=meadow&&nearShore;
 const altitude=p.pos.y-groundAt(p.pos.x,p.pos.z);
 const detailed=fieldMeshes[4].children[0];
 detailed.visible=altitude<17&&quality>.67;
 detailed.material.uniforms.nearPatch.value=detailed.visible?1:0;
}

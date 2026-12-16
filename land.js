// One periodic elevation field drives the mesh, collision, plants and altimeter.
const N=800,spacing=PERIOD/N,heights=new Float32Array(N*N);
const localAxis=x=>x-PERIOD*Math.round(x/PERIOD);
const ramp=(a,b,t)=>ease(clamp((t-a)/(b-a)));
function climate(x,z){
 x=localAxis(x);z=abs(localAxis(z));
 let snow=ramp(1030,1590,z),west=ramp(-930,-1520,x)*(1-ramp(2030,2400,-x));
 return [snow,west*(1-snow)]
}
function region(p){
 let [snow,west]=climate(p.x,p.z);
 return snow>.38?3:west>.36?2:abs(localAxis(p.x))>1130?4:1
}
function regionName(p){return (p.night?'月夜 · ':'')+['','云阙仙洲','雾隐千峰','玉龙雪岭','锦花原'][region(p.pos)]}
const noiseSeeds=Float32Array.from({length:65536},(_,i)=>rng(i));
function topo(x,z,cycles){
 x*=cycles/PERIOD;z*=cycles/PERIOD;
 let u=Math.floor(x),v=Math.floor(z),a=ease(x-u),b=ease(z-v);
 const value=(x,z)=>noiseSeeds[(((z+cycles)%cycles)*743+(x+cycles)%cycles)&65535];
 return mix(mix(value(u,v),value(u+1,v),a),mix(value(u,v+1),value(u+1,v+1),a),b)
}
function elevation(x,z){
 let [s,k]=climate(x,z),r=hypot(x,z);
 if(r<802)return -22;
 let base=topo(x,z,15),grain=topo(x,z,57),f=topo(x,z,117);
 let shore=ramp(825,1230,r+124*(base-.45));
 let plain=17+base*33+grain*5+1.2*f+5*sin(z*TAU/240+x*TAU/480);
 let karst=22+36*base+grain*17+151*pow(topo(x,z,22),3);
 let y=mix(plain,karst,k);
 if(s>0){
  let peak=0;
  for(let [a,b,h,width] of [[-226,1844,317,253],[185,1780,254,173],[-99,2220,515,422],[238,2136,399,312],[18,2022,262,223],[394,1967,354,295],[-471,2085,469,352]]){
   let dx=localAxis(x-a),dz=localAxis(z-b);
   let angle=atan2(dx,dz),d=hypot(dx,dz);
   d*=1+.185*sin(5*angle+b)+.124*sin(angle*9-a)+.063*sin(angle*17+b);
   peak=max(peak,h*(1-d/width))
  }
  const ridged=n=>1-abs(2*n-1);
  let m=ridged(topo(x,z,19))*.5+ridged(topo(x,z,37))*.27+ridged(grain)*.14+ridged(f)*.09;
  let spine=topo(x,z,8)*375*ramp(270,690,hypot(x,localAxis(z-1780)));
  let mountain=max(peak,spine);
  y=mix(y,46+29*base+grain*16+mountain*(.72+.49*m)+(.29+mountain*.005)*(f*22+14*topo(x,z,214)+38*m),s)
 }
 return mix(-22,y,shore)
}
function rawGround(x,z){
 x=x/spacing+N/2;z=z/spacing+N/2;
 let u=Math.floor(x),v=Math.floor(z),a=x-u,b=z-v;
 u=(u%N+N)%N;v=(v%N+N)%N;
 let r=(u+1)%N,d=(v+1)%N;
 let low=heights[v*N+u],high=heights[d*N+r],left=heights[d*N+u],right=heights[v*N+r];
 return a+b<1?low+(right-low)*a+(left-low)*b:high+(left-high)*(1-a)+(right-high)*(1-b)
}
function groundAt(x,z){return max(0,rawGround(x,z))}
const pilotU={value:V()},windU={value:V()},elevU={value:null};
const floralGL=`
vec3 species(vec2 p){
 float s=sin(.053*p.x+.034*p.y+sin(.11*p.y))+sin(.081*p.y-.022*p.x);
 return s<-.52?vec3(.94,.13,.065):s<.14?vec3(.69,.44,.91):s<.95?vec3(1.,.73,.135):vec3(1.,.99,.86);
}`;
// Taper only distant silhouettes into the horizon. Otherwise the edge
// of the last terrain tile draws a flat, haze-coloured wall against the sky.
const landVS=commonVS.replace('n=normalize',`
 float farEdge=smoothstep(1240.,1730.,distance(w.xz,cameraPosition.xz));
 w.y=mix(w.y,min(w.y,-2.),farEdge);
 n=normalize`);
const landMat=shader(landVS,commonFS+noiseGL+floralGL+dischargeGL+`
 uniform sampler2D cliffTex;uniform vec3 pilot;
 void main(){
  vec3 N=normalize(n);vec2 p=w.xz;
  vec3 facet=normalize(cross(dFdx(w),dFdy(w)));
  N=normalize(mix(N,facet,st.x*.33));
  float dist=distance(w,cameraPosition);
  float sun=dot(N,normalize(vec3(.61,.46,-.68)));
  float s=st.x,k=st.y;
  float turf=fb(p*.027),grain=noise(p*.6),grain2=noise(p*2.6);
  float drifts=fb(p*.098+w.y*.031);
  vec3 rockA=texture2D(cliffTex,vec2(w.x*.023+w.z*.014,-w.y*.018+w.x*.005)).rgb;
  vec3 rockB=texture2D(cliffTex,vec2(w.z*.031-w.x*.009,-w.y*.027)).rgb;
  vec3 stone=mix(rockA,rockB,abs(N.x))*(.61+.55*drifts);
  vec3 meadow=mix(vec3(.135,.32,.123),vec3(.86,.757,.275),smoothstep(.06,.94,turf+.14*(grain-.5)));
  float sweep=sin(p.y*.13+p.x*.04+sin(p.x*.09)+turf*6.-time*1.75);
  meadow+=.057*sweep+.15*(grain2-.48);
  meadow=mix(meadow,species(p),smoothstep(.30,.78,grain2+grain*.31)*smoothstep(.27,.68,drifts)*.82);
  meadow=mix(meadow,vec3(.064,.26,.22)*(.52+turf),k);
  meadow=mix(meadow,stone,smoothstep(.19,.53,1.-N.y+.075*grain));
  float snow=smoothstep(.51,.92,N.y+(drifts-.56)*.53+.14*grain+.00028*w.y);
  vec3 ice=mix(vec3(.245,.46,.68),vec3(.985,.962,.93),smoothstep(-.44,.84,sun));
  ice*=.78+.24*drifts+.08*grain;
  vec3 alpine=mix(stone*vec3(.565,.69,.88)+.032,ice,snow);
  vec3 col=mix(meadow*(.76+.44*sun),alpine,smoothstep(.11,.85,s));
  col=mix(vec3(.76,.68,.46),col,smoothstep(.0,4.,w.y+grain));
  col*=mix(vec3(1.),vec3(.38,.50,.78),night);
  col*=1.-.42*exp(-.31*dot(w.xz-pilot.xz,w.xz-pilot.xz)-.13*abs(w.y-pilot.y));
  float fog=smoothstep(120.,1710.,dist);
  fog+=k*.53*exp(-abs(w.y-84.)*.019)*smoothstep(22.,190.,dist);
  vec3 airLight=mix(haze,haze*vec3(.75,.9,1.07),smoothstep(70.,370.,w.y));
  col+=spill(p,grain2)*.63;
  col=mix(col,airLight,min(.78+.13*night,fog));
  gl_FragColor=vec4(mix(col,haze,smoothstep(1410.,1770.,dist)),1.);
 }`,{discharge:dischargeU,cliffTex:wallMap,pilot:pilotU});
function makeLand(){
 for(let j=0;j<N;j++)for(let i=0;i<N;i++)heights[j*N+i]=elevation((i-N/2)*spacing,(j-N/2)*spacing);
 const map=new G.DataTexture(heights,N,N,G.RedFormat,G.FloatType);map.wrapS=map.wrapT=G.RepeatWrapping;map.needsUpdate=true;elevU.value=map;
 for(let j=-10;j<10;j++)for(let i=-10;i<10;i++){
  let x=(i+.5)*240,z=(j+.5)*240;if(hypot(x,z)<630)continue;
  const grid=surface(40,40,(u,v)=>[(u-.5)*240,rawGround(x+(u-.5)*240,z+(.5-v)*240),(.5-v)*240]);
  const a=grid.attributes.position,b=grid.attributes.normal;
  for(let k=0;k<a.count;k++){
   const X=x+a.getX(k),Z=z+a.getZ(k);
   grid.attributes.uv.setXY(k,...climate(X,Z));
   const normal=V(rawGround(X-6,Z)-rawGround(X+6,Z),12,rawGround(X,Z-6)-rawGround(X,Z+6)).normalize();
   b.setXYZ(k,normal.x,normal.y,normal.z)
  }
  let g=site(x,0,z);g.userData.land=true;mesh(g,grid,landMat)
 }
 populate();makeFields();snowWind()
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
  grove(b,0,-1,0,h,seed,pink);b.finish(g);if(pink)trees.push({g,h:y+h*.71,r:h*.69});
 };
 for(const [a,z,h] of [[-37,187,18],[60,122,14],[-90,87,16],[122,-65,24],[-168,-21,32],[16,-219,23],[36,-235,15],[-202,158,19]])orchard(1640+a,z,h,a,true);
 for(let i=0;i<49;i++){
  const x=1190+1150*rng(704+i),z=(rng(583+i)-.5)*2050;
  if(abs(x-1640)>114||abs(z)>300)orchard(x,z,10+rng(499+i)*27,i,i%3!==0)
 }
 for(let i=0;i<63;i++){
  const x=(rng(241+i)-.5)*1340,z=1420+771*rng(i+2),batch=new Batch(),g=site(x,0,z);
  for(let j=0;j<34;j++){
   const k=i*43+j,X=(rng(37+k)-.5)*158,Z=(rng(110+k)-.5)*158,H=groundAt(x+X,z+Z);
   if(H>224||abs(x+X)<22)continue;
   let h=5+rng(k+772)*13;
   batch.put(beamGeo,0x45302b,X,H+.33*h,Z,.019*h,h,.019*h);
   for(let a=0;a<5;a++){
    const y=H+h*(.34+.13*a),r=h*(.224-.032*a);
    batch.put(coneGeo,0x17353d,X,y,Z,r,h*.39,r);
    batch.put(coneGeo,0xe4efff,X,y+.052*h,Z,r*.91,h*.32,r*.91)
   }
  }
  if(batch.v.length)batch.finish(g)
 }
 for(let [x,z,h] of [[-1660,-36,179],[-1680,-334,216],[0,1860,158],[65,2034,292],[1640,-71,63],[1500,-483,100]]){
  makeGate(x,max(h,groundAt(x,z)+18),z,0)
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
function makeFields(){
 // Clumps recycle on a world-locked grid. Plant roots sample the rendered triangle.
 const vs=`
 attribute vec3 seed;attribute float part;
 uniform sampler2D terrain;uniform vec3 pilot,course;uniform float time,reach;
 varying vec3 dye;varying float fog;
 `+floralGL+`
 float at(vec2 p){return texture2D(terrain,(p+.5)/800.).r;}
 float sampleY(vec2 p){
  vec2 u=p/6.+400.,i=floor(u),t=fract(u);
  float a=at(i),b=at(i+vec2(1,0)),c=at(i+vec2(0,1)),d=at(i+1.);
  return t.x+t.y<1.?a+t.x*(b-a)+t.y*(c-a):d+(1.-t.x)*(c-d)+(1.-t.y)*(b-d);
 }
 void main(){
  vec2 pos=mod(seed.xy-cameraPosition.xz+reach,reach*2.)-reach;
  vec2 p=pos+cameraPosition.xz;float h=sampleY(p);
  float scale=smoothstep(.0,.24,1.-length(pos)/reach)*smoothstep(3.,8.,h);
  float gust=sin(time*2.-p.x*.25+p.y*.1)+.37*sin(4.*time+.69*p.y);
  vec2 v=p-pilot.xz;
  float back=-dot(course.xz,v);
  vec2 side=vec2(course.z,-course.x);float width=dot(side,v);
  float wake=(1.-smoothstep(0.,3.6,abs(width)))*smoothstep(-2.,1.,back)*(1.-smoothstep(2.,25.,back))*(1.-smoothstep(1.,6.,pilot.y-h));
  float size=(.48+.63*seed.z)*scale;
  vec3 q=position*size;float t=q.y;
  q.xz+=t*t*(vec2(.42+.31*gust,.13)+side*sign(width)*wake*1.38);
  q.y*=1.-wake*.63;
  vec3 worldPos=vec3(p.x,h-.025,p.y)+q;
  vec3 grass=mix(vec3(.12,.21,.046),vec3(.78,.78,.27),min(1.,position.y))*(.74+.34*seed.z+.1*gust);
  dye=part<.5?grass:part<1.5?mix(species(p),vec3(1.,.945,.77),step(.81,seed.z))*(.91+position.x*.9+position.z*.48):part<2.5?vec3(1.,.61,.045):vec3(1.,.92,.67);
  fog=smoothstep(79.,332.,length(pos));
  gl_Position=projectionMatrix*viewMatrix*vec4(worldPos,1.);
 }`;
 for(let kind=0;kind<4;kind++){
  let xyz=[],part=[],indices=[],seeds=[];
  const vertex=(p,id)=>{part.push(id);xyz.push(...p);return part.length-1};
  const strip=(a,b,r,id)=>{
   let i=vertex([a[0]-r,a[1],a[2]],id);
   vertex([a[0]+r,a[1],a[2]],id);vertex([b[0]+r*.68,b[1],b[2]],id);vertex([b[0]-r*.68,b[1],b[2]],id);
   indices.push(i,i+1,i+2,i,i+2,i+3)
  };
  if(kind===0||kind===3){
   for(let j=0;j<6;j++){
    let a=j*2.4,x=.18*sin(a),z=.18*cos(a),r=kind===3?.089:.032;
    let i=vertex([x-r,0,z],0);vertex([x+r,0,z],0);vertex([x*1.95,.38+.46*rng(j+3),z*2.4],0);
    indices.push(i,i+1,i+2)
   }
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
  const count=[50500,39400,12800,49000][kind],reach=[51,80,87,176][kind];
  for(let j=0;j<count;j++){let k=j*7+kind*11;seeds.push(rng(k)*2*reach,rng(k+1)*2*reach,rng(k+2))}
  const g=new G.InstancedBufferGeometry();g.setIndex(indices);g.setAttribute('position',new G.Float32BufferAttribute(xyz,3));
  g.setAttribute('part',new G.Float32BufferAttribute(part,1));g.setAttribute('seed',new G.InstancedBufferAttribute(new Float32Array(seeds),3));g.instanceCount=count;
  const m=mesh(world,g,shader(vs,`varying vec3 dye;varying float fog;uniform vec3 haze;uniform float night;
    void main(){gl_FragColor=vec4(mix(dye*mix(vec3(1.),vec3(.43,.57,.85),night),haze,fog),1.);}`,
    {pilot:pilotU,course:windU,reach:{value:reach},terrain:elevU},{side:G.DoubleSide}));
  m.layers.set(1);cam.layers.enable(1);m.frustumCulled=false;fieldMeshes.push(m)
 }
}
function landFrame(p){
 pilotU.value.copy(p.pos);windU.value.copy(p.motion);
 flurry.visible=region(p.pos)===3;
 const [snow,west]=climate(p.pos.x,p.pos.z);
 const meadow=snow<.56&&west<.65&&p.pos.y-groundAt(p.pos.x,p.pos.z)<188;
 const nearShore=hypot(localAxis(p.pos.x),localAxis(p.pos.z))>810;
 for(const m of fieldMeshes)m.visible=meadow&&nearShore;
}

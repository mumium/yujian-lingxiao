// Landmarks and close-range detail. Each cell supplies scenery in a
// single local frame, the same one used by wrapping and collision.
// Loaded only after the Blender archives are ready. Reuse all seven
// fracture patterns on different scales in the highlands and on the coast.
const shorelineStones=[];
function prepareTalus(){
 for(let i=0;i<7;i++)shorelineStones.push(atelier.geometry('karst','talus'+i,2))
}
// A weathered limestone group. Instead of a circular cap, several tapering
// ridges join the main cliff at different elevations along a tilted fault.
function limestone(x,z,r,h,seed){
 const g=site(x,0,z),cliffs=new Batch(),groves=new Batch(),sprigs=new Batch();
 const phi=TAU*rng(seed+417),rise=r*(.67+rng(seed)*.75),H=h+rise;
 function ridge(x,z,width,base,height,key,main){
  // The same sculpted summit supplies the render mesh, tree anchors and
  // flight envelope. Alpine flutes and bedding planes are in the Blender mesh.
  const variant=Math.floor(rng(key+57)*6),yaw=TAU*rng(key+4);
  const src=atelier.geometry('karst','fault'+variant,main?0:2);
  const field=src.clone(),P=field.attributes.position;
  const c=cos(yaw),s=sin(yaw),skew=.82+.32*rng(key+82);
  const dx=.27*width*(rng(key+9)-.5),dz=.27*width*(rng(key+71)-.5);
  const grade=.19*(rng(key+88)-.5);
  let top=0;
  for(let i=0;i<P.count;i++){
   const X=P.getX(i)*width,Z=P.getZ(i)*width*skew,t=P.getY(i)*.25;
   const Y=base+t*height+grade*(X+.45*Z)*t*t;
   P.setXYZ(i,x+c*X-s*Z+t*dx,Y,z+s*X+c*Z+t*dz);
   top=max(top,Y)
  }
  cliffs.put(field,0xffffff,0,0,0);
  const radii=new Float32Array(25);
  for(let i=0;i<P.count;i++){
   const k=clamp(Math.floor(24*(P.getY(i)-base)/(top-base)),0,24);
   radii[k]=max(radii[k],hypot(P.getX(i)-x,P.getZ(i)-z))
  }
  for(let k=23;k>=0;k--)radii[k]=max(radii[k],radii[k+1]);
  obstacles.push({g,x,z,y:base,top,r:width,spire:radii});
  const cols=main?52:22,rows=main?36:16;
  const wall=(a,v)=>V().fromBufferAttribute(P,Math.round(v*rows)*(cols+1)+Math.round(cols*(a/TAU%1)));
  const count=main?13:4;
  for(let j=0;j<count;j++){
   const a=yaw+j*2.4,v=j<4?.81+.136*rng(key+j*13):.32+.5*rng(key+j*811);
   const p=wall(a,v),R=width*(.069+.088*rng(key+823*j));
   cliffs.put(shorelineStones[(j+Math.floor(key))%7],0xffffff,p.x,p.y,p.z,R,R*.48,R*.84);
   if(j%2===0){
    const size=min(14,R*1.67);
    cragPine(groves,p.x,p.y+.18*R,p.z,size,key+j);
    for(let k=0;k<7;k++){
     const b=wall(a+.032*(k-3),v+.008*rng(k+j));
     const l=(.32+.78*rng(k*31+j))*R;
     sprigs.bar(k%3?0x295b41:0x638248,b,b.clone().add(V(0,-l,0)),R*.036,true)
    }
   }
  }
 }
 ridge(0,0,r,-8,H+5,seed,true);
 for(let i=0;i<4;i++){
  const a=phi+2.37*i;
  const w=r*(.37+.29*rng(seed*3+i));
  const v=r*(.46+.18*rng(seed*31+i));
  const height=H*(.46+.46*rng(seed*31.71+i*16));
  ridge(v*sin(a),v*cos(a),w,-11,height+8,seed*7+101*i,false)
 }
 solid(cliffs.finish(g,cliff));
 finer.push({g,mesh:groves.finish(g),radius:816},{g,mesh:sprigs.finish(g),radius:382})
}
// Lower silhouettes, rim stones and ledges for both the lake crags and
// the garden islands. Standalone boulders merge the trees into the bank.
function cliffGarden(g,r,h,seed,garden,fly){
 const rockwork=new Batch(),pines=new Batch();
 const count=garden?21:17;
 for(let i=0;i<count;i++){
  const k=seed*241+i*41,a=i*2.4+seed;
  const d=r*(garden?.825:(fly?.72:.58))*(.85+.27*rng(k*3));
  const size=r*(.105+.12*rng(k));
  let H=garden?h*.41:h-r*(.06+.12*rng(k+28));
  if(!garden&&i%3){
   H=h*(.36+.54*rng(k+13));
   if(fly)H=max(h-r*1.24,H);
  }
  const t=(H+6)/(h+6);
  const radius=garden?d:fly?r*(.68+.12*t):d+r*.84*(1-t);
  const x=radius*sin(a),z=radius*cos(a);
  rockwork.put(shorelineStones[i%7],0xffffff,x,H,z,size*1.16,size*(garden?.56:1.29),size*1.36);
  if(i%4===0&&!garden){
   cragPine(pines,x,H+size*.76,z,size*1.43,k)
  }
 }
 rockwork.finish(g,cliff);
 if(pines.v.length||pines.plants)finer.push({g,mesh:pines.finish(g),radius:720})
}

// Lotus leaves, buds, reed heads and the bleached shoreline. The broad
// rippled leaves have a cupped centre and a cut along one radial seam.
function waterGarden(g,r,seed){
 const b=new Batch();
 const lily=surface(15,4,(u,v)=>{
  const a=(u*.947+.026)*TAU;
  return [v*sin(a),.145*v*v+.064*sin(a*5)*v**3,v*cos(a)]
 });
 const petal=surface(4,5,(u,v)=>{
  const q=(u-.5)*2;
  return [q*.25*sin(Math.PI*v)**.68,.47*v*v+q*q*.04,v*.58]
 });
 for(let j=0;j<9;j++){
  const phi=seed+j*2.39,width=r*(1.39+.36*rng(seed+21*j));
  const x=width*sin(phi),z=width*cos(phi);
  for(let k=0;k<13;k++){
   const id=seed*716+j*22+k,a=2.4*k+phi,len=sqrt(rng(id))*4.8;
   const px=x+cos(a)*len,pz=z+sin(a)*len,size=.23+.52*rng(id+14);
   const q=new G.Quaternion().setFromAxisAngle(UP,a);
   b.put(lily,k%3?0x267252:0x568046,px,.052,pz,size,size,size,q);
   if(k%4===1){
    const h=.374+.35*rng(id+3);
    b.bar(0x41774b,V(px,-.17,pz),V(px,h,pz),.022);
    b.put(ico,0xe4ac2c,px,h+.06,pz,.09,.09,.09);
    for(let i=0;i<12;i++){
     const f=i>5?.32:.57;
     q.setFromAxisAngle(UP,i*2.4);
     b.put(petal,i>5?0xffded3:0xf27888,px,h,pz,f,.53,f,q)
    }
   }
  }
  if(j%3===0)for(let i=0;i<48;i++){
   const id=j+seed*87+i*31;
   const p=V(.85*x+rng(id+18)*3.4,-.16,.85*z+rng(id)*3.7),h=.65+1.39*rng(id+6);
   const tip=p.clone().add(V(.59*rng(id+17),h,.23*sin(id)));
   b.bar(i%2?0x548028:0x538148,p,tip,.043,true);
   if(i%4===0)b.bar(0xe4c996,tip,tip.clone().add(V(.116,.36,.02)),.049,true)
  }
 }
 finer.push({g,mesh:b.finish(g),radius:329})
}
// Wind-swept white water and fine spray at the base of each fall.
const fallMist=shader(commonVS,commonFS+noiseGL+`
 void main(){
  vec3 d=normalize(cameraPosition-w);
  float f=fb(w.xz*.26+vec2(w.y*.51-time*.77,w.y*.14+time*.26));
  float rim=abs(dot(normalize(n),d));
  float edge=smoothstep(.09,.91,rim+.67*f-.17);
  vec3 c=mix(vec3(.84,.976,1.),vec3(.36,.62,1.),night);
  gl_FragColor=vec4(mix(c,haze,mist()),edge*.475*(1.-mist()));
 }
`,{},{transparent:true,side:G.DoubleSide,forceSinglePass:true,depthWrite:false});
function sprayBed(g,r,d){
 const b=new Batch();
 for(let i=0;i<19;i++){
  const a=i*2.4,size=.028+.071*rng(i*9+56);
  b.put(new G.SphereGeometry(1,10,6),0xffffff,r*.18*sin(a),r*.017,r*(d+.06*cos(a)),r*size,r*size*.96,r*size*1.62)
 }
 finer.push({g,mesh:b.finish(g,fallMist),radius:535})
}

// Rime in the high cols is oriented by the local slope. The narrow top
// edge of the drifting snow follows the ridge, breaking up in the wind.
function winterPass(){
 const spindrift=shader(`
  uniform float time;varying vec2 st;varying vec3 w;
  void main(){
   st=uv;vec3 p=position;
   float curl=sin(7.*uv.x+uv.y*5.-2.2*time+modelMatrix[3].x);
   p.x+=(12.+7.*curl)*uv.y;
   p.y+=uv.y*(5.2*curl+2.3*sin(13.*uv.x-time*1.71));
   w=(modelMatrix*vec4(p,1.)).xyz;
   gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
  }
 `,noiseGL+`
  varying vec2 st;varying vec3 w;uniform float time,night;uniform vec3 haze;
  void main(){
   float f=fb(vec2(w.x*.047-time*.55,w.y*.068)+.09*w.z);
   float strips=fb(vec2(w.x*.062,w.y*.113+f)-vec2(time*.68,.0));
   float mist=smoothstep(.19,.81,.71*f+.41*strips);
   float edge=smoothstep(0.,.14,st.y)*(1.-smoothstep(.16,.98,st.y));
   float a=mist*edge*smoothstep(0.,.19,min(st.x,1.-st.x));
   vec3 col=mix(vec3(.97,.987,1.),vec3(.54,.73,.98),night);
   gl_FragColor=vec4(col,a*.71*(1.-smoothstep(518.,1181.,distance(cameraPosition,w))));
  }
 `,{},{transparent:true,side:G.DoubleSide,forceSinglePass:true,depthWrite:false});
 const frost=shader(commonVS,commonFS+noiseGL+`
  void main(){
   vec3 n=normalize(cross(dFdx(w),dFdy(w)));
   float light=dot(n,normalize(vec3(.31,.64,-.76)));
   vec2 uv=vec2(w.x*.43+w.z*.29,w.y*.19);
   float blue=fb(uv);
   float strata=fb(vec2(uv.x*.5,uv.y*6.+.41*blue));
   float glaze=smoothstep(-.91,.94,light)*.49+.54*blue+.23*strata;
   vec3 col=mix(vec3(.079,.157,.229),vec3(.506,.646,.748),glaze);
   float top=smoothstep(.16,.78,n.y+.23*blue+.4*strata);
   col=mix(col,vec3(.86,.938,.997),top*.91);
   float rim=pow(1.-min(1.,abs(dot(normalize(cameraPosition-w),n))),4.);
   float seam=abs(fb(uv*vec2(1.1,.67)+.1*strata)-.43);
   col+=vec3(.164,.201,.27)*(rim+.67*(1.-smoothstep(.0,.029,seam)));
   col*=mix(vec3(1.),vec3(.43,.56,.95),night);
   gl_FragColor=vec4(mix(col,haze,mist()),1.);
  }
 `,{},{side:G.DoubleSide});
 for(const [x,z,w] of [[-226,1844,149],[185,1780,97],[-99,2220,220],[238,2136,118],[18,2022,135],[394,1967,163],[-471,2085,167]]){
  const h=groundAt(x,z),g=site(x,h,z,air);
  const plume=surface(47,14,(u,v)=>{
   const dx=(u-.5)*w;
   return [dx+v*(w*.62),groundAt(x+dx,z)-h-5+v*(35+.12*w),v*(18+.11*w)]
  });
  mesh(g,plume,spindrift)
 }
 // Jagged ice terraces are clustered along the local contour. Sink their
 // bases into the slope, with split faces and a shallow snow-covered crown.
 const seracs=Array.from({length:12},(_,j)=>surface(7,5,(u,v,i,k)=>{
  const a=u*TAU+.15*sin(j+u*TAU*3);
  const cut=rng((k%7)*21+j*137);
  const radius=[.48,.99,.94,.72,.65,.001][i]*(.76+.35*cut);
  const height=[-1.32,-.35,.34,.78,.9,.915][i]+(cut-.5)*.25;
  return [radius*sin(a)+.13*v,height,radius*cos(a)-.24*v]
 }));
 for(let j=0;j<23;j++){
  const x=(j%2?1:-1)*(54+481*rng(431+j*3)),z=1560+528*rng(j+25);
  const blocks=new Batch(),shale=new Batch(),g=site(x,0,z);
  for(let cluster=0;cluster<3;cluster++){
   const seed=j*51+cluster*122;
   let p=(cluster-1)*(13+10*rng(seed+1)),q=(rng(seed)-.5)*19;
   const h0=groundAt(x+p,z+q);
   const dx=groundAt(x+p-3,z+q)-groundAt(x+p+3,z+q);
   const dz=groundAt(x+p,z+q-3)-groundAt(x+p,z+q+3);
   const yaw=atan2(dx,dz),drop=hypot(dx,dz)/6;
   const width=3.65+4.6*rng(seed+23);
   for(let i=0;i<13;i++){
    const id=i*117+seed,across=(rng(id+42)-.5)*width*2.7,out=(rng(id+55)-.5)*width*.68;
    const px=p+cos(yaw)*across+sin(yaw)*out,pz=q-sin(yaw)*across+cos(yaw)*out;
    const h=groundAt(x+px,z+pz);
    if(abs(h-h0)>width*1.19)continue;
    const r=width*(.27+.45*rng(id+3)),ht=r*(.67+.88*rng(id+18)+.28*min(drop,1.86));
    const angle=new G.Quaternion().setFromEuler(new G.Euler(.12+.21*rng(id),yaw-.48+.93*rng(id+23),.21*sin(id),'YXZ'));
    blocks.put(seracs[(13*j+i)%12],0xffffff,px,h-.19*ht,pz,r,ht,r*.77,angle);
    if(i%2===0)shale.put(seracs[(3*j+i+3)%12],i%3?0x5c6d7c:0x89989f,
      px-.29*r*sin(yaw),h-.52*ht,pz-.29*r*cos(yaw),r*1.46,.84*ht,r*1.27,angle);
    if(ht>3.2)obstacles.push({g,x:px,z:pz,r:r*.84,y:h-ht*1.25,top:h+.95*ht})
   }
  }
  if(blocks.v.length)solid(blocks.finish(g,frost));
  if(shale.v.length)solid(shale.finish(g))
 }
}
// Bent seed heads and fine fluted petals are complemented by meadow
// boulders, butter-coloured grasses and conformed contact shadows.
const copseShade=shader(commonVS,commonFS+noiseGL+`
 void main(){
  float d=length(st-.5)*2.;
  float f=fb(w.xz*.62);
  gl_FragColor=vec4(.032,.126,.079,.41*(1.-smoothstep(.33,.97,d+(f-.5)*.27))*(1.-mist()));
 }
`,{},{transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
function groundShade(g,x,y,z,h){
 const shadow=surface(12,12,(u,v)=>{
  const dx=(u-.49)*h*1.33,dz=(.61-v)*h*1.11;
  return [dx,groundAt(x+dx,z+dz)-y+.081,dz]
 });
 finer.push({g,mesh:mesh(g,shadow,copseShade),radius:423})
}
function pasture(){
 for(let i=0;i<41;i++){
  const x=1220+1007*rng(779+i),z=(rng(412+i)-.5)*1520;
  if(abs(x-1640)<45&&abs(z)<272)continue;
  const g=site(x,0,z),b=new Batch(),wild=new Batch();
  for(let n=0;n<9;n++){
   const j=i*197+n,t=2.4*n+i,d=1.91*n;
   const px=d*sin(t),pz=d*cos(t),h=groundAt(x+px,z+pz);
   const w=(1+2*rng(j))*(1-n*.069);
   b.put(shorelineStones[j%7],0x81906b,px,h-.31*w,pz,w*1.63,w*.98,w);
   for(let k=0;k<7;k++){
    const u=px+1.4*w*cos(k),v=pz+w*sin(k),y=groundAt(x+u,z+v);
    const top=V(u+.26,y+.98+.77*rng(j+k+61),v+.04*sin(k));
    wild.bar(0x66813a,V(u,y-.14,v),top,.024,true);
    wild.bar(0xeec78a,top,top.clone().add(V(.18,.26,.18)),.079,true)
   }
  }
  finer.push({g,mesh:b.finish(g),radius:423},{g,mesh:wild.finish(g),radius:167})
 }
}

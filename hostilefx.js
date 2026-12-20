// All coordinates are in the projectile frame (+Z toward its locked target).
// Bake geometry once per species. Only age, charge and the world matrix change.
function hostileTechniques(){
 const forms=[
  ['碧潮双镰',0x08786e,0x3effbc,0xdafffa,2.6],
  ['绯霜追魂剑',0x7b153e,0xff387b,0xffe1bf,2.9],
  ['赤潮弦月',0x310522,0xff2549,0xffd579,5.16],
  ['千棘寒螯',0x14316c,0x4ca1ff,0xcffaff,2.22],
  ['流霞飞翎',0xcf4027,0xffab20,0xfff4ad,2.7],
  ['星海潮汐',0x104d8c,0x20ebff,0xe7feff,14],
  ['六芒霜矛',0x2c69bc,0x81eaff,0xffffff,6.85],
  ['焚空龙息',0xa42009,0xff6614,0xffef64,8.2],
  ['紫霆贯空',0x4f19ba,0xb464ff,0xf5eeff,7.4],
  ['镇岳崩岩',0x503022,0xf9952b,0xffed95,9.6]
 ];
 const formsData=[],cache=[],impacts=[],forward=V(0,0,1),direction=V();
 const radial=(a,r,z)=>V(cos(a)*r,sin(a)*r,z);
 const vertex=`
 attribute vec3 params;
 uniform float age,species,mode;
 varying vec3 v,normalW,worldPos,style;
 void main(){
  vec3 p=position;
  v=p;style=params;
  float k=params.z;
  if(k>1.5&&k<2.5){
   float t=fract(age*(.86+.58*params.x)+params.y);
   if(mode<.5)t=1.-t;
   p.xy*=.52+t*.76;
   p.z-=t*5.4;
   style.y=sin(t*3.14159);
  }else if(k>.5&&k<1.5){
   float u=clamp(-p.z*.18,0.,1.);
   p.xy+=vec2(sin(age*11.+p.z*4.),cos(9.*age+p.z*5.))*u*.14;
   if(species==7.||species==2.)p.xy*=1.+.19*sin(p.z*6.-age*15.+p.x*7.);
   if(species==5.)p.xy*=1.+.107*sin(p.z*2.+age*6.);
  }
  if(mode>1.5){
   float f=1.-pow(1.-clamp(age,0.,1.),3.);
   float spread=species==5.?4.9:(species==9.?2.2:3.2);
   vec2 spoke=p.xy/max(.079,length(p.xy));
   float z=p.z;
   p.xy=p.xy*(.39+f*.89)+spoke*spread*f*(.63+.36*sin(z*1.13));
   p.z=z*(.21+.18*f)+f*.25;
   if(k>1.5){
    float h=6.283185*params.y;
    p.xy=position.xy*.4+vec2(cos(h),sin(h))*spread*(.37+params.x)*f;
    p.z=position.z+sin(h*13.)*f*1.67;
    style.y=.94;
   }
  }
  if(species==7.&&k<1.5){
   float swirl=.16*sin(4.3*p.z+15.*age+3.7*p.y)+.081*sin(17.*p.z+11.*p.x-22.*age);
   p.xy*=1.+swirl;
   p.z+=.31*swirl;
  }
  if(species==2.&&k<1.5){
   float curl=smoothstep(.3,5.,-v.z);
   p.y+=.19*curl*sin(4.3*v.x+2.*v.z+age*9.);
   p.x*=.96+.04*sin(age*6.);
  }
  if(species==9.&&k<.5){
   float a=age*2.46;
   p.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.yz;
  }
  if(mode<.5)p.z*=.46;
  vec4 w=modelMatrix*vec4(p,1.);
  worldPos=w.xyz;normalW=normalize(mat3(modelMatrix)*normal);
  gl_Position=projectionMatrix*viewMatrix*w;
 }`;
 const fragment=`
 uniform vec3 dark,tint,hot;
 uniform float age,species,strength,emissive,mode;
 varying vec3 v,normalW,worldPos,style;
 void main(){
  vec3 N=normalize(normalW),eyeDir=normalize(cameraPosition-worldPos);
  float edge=pow(1.-min(1.,abs(dot(N,eyeDir))),2.);
  float vein=.5+.5*sin(v.z*8.+v.x*4.-age*14.+sin(v.y*5.+v.z*1.6));
  float value=style.x;
  float fade=strength;
  // A passing crescent should not mask the shoulder camera.
  if(species==2.)fade*=smoothstep(2.,16.,-(viewMatrix*vec4(worldPos,1.)).z);
  vec3 col;
  if(emissive>.5){
   col=mix(tint,hot,value);
   fade*=style.y*(.64+.36*vein);
   if(species==7.&&style.z>.5){
    float tongues=sin(v.z*4.2+age*13.+v.y*7.+sin(v.x*12.+v.z*8.-age*11.));
    col=mix(vec3(1.,.024,.001),hot,smoothstep(-.76,1.,tongues)*(.44+.4*value));
    fade*=.14+.78*smoothstep(-.69,.82,tongues);
   }
   if(style.z<1.5)fade*=.74+.26*edge;
   fade*=smoothstep(.55,2.8,distance(worldPos,cameraPosition));
  }else{
   if(mode>1.5)fade*=1.-smoothstep(.02,.64,age);
   float lambert=.53+.37*dot(N,normalize(vec3(.4,.76,-.55)));
   col=mix(dark,tint,clamp(value*lambert+.38*edge+.127*vein,0.,1.));
   col+=hot*(.16*pow(vein,9.)+.27*edge)*value;
   if(species==7.){
    float heat=sin(5.6*v.z-age*16.+3.*sin(5.*v.y+v.z*3.)+sin(11.*v.x+13.*v.y));
    col=mix(vec3(1.,.041,.001),vec3(1.,.92,.32),smoothstep(-.91,.83,heat+.73*edge));
   }
   if(species==2.){
    float wave=.5+.5*sin(9.*v.x+6.*v.z+age*12.);
    col=mix(dark,tint,clamp(value*.88+wave*.21,0.,1.));
    col=mix(col,hot,smoothstep(.79,1.,value));
   }
   if(species==9.){
    float crack=abs(sin(v.y*8.7+v.z*4.1+sin(v.x*11.+sin(v.y*16.))));
    col=mix(col*.52,hot,(1.-smoothstep(.018,.121,crack))*(.54+.46*vein));
    col*=.52+.63*abs(dot(normalize(cross(dFdx(v),dFdy(v))),normalize(vec3(.6,1.,.2))));
   }
  }
  gl_FragColor=vec4(col,fade);
 }`;
 function forge(id){
  const layers=Array.from({length:2},()=>({pos:[],index:[],style:[]}));
  function strip(glow,n,m,point,value,alpha=1,anim=0){
   const {pos,index,style}=layers[glow],start=pos.length/3;
   for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
    const t=i/n,u=j/m,p=point(t,u);
    pos.push(p.x,p.y,p.z);
    style.push(typeof value==='function'?value(t,u):value,typeof alpha==='function'?alpha(t,u):alpha,anim);
    if(i&&j){
     const k=start+i*(m+1)+j;
     index.push(k-m-2,k-m-1,k,k-m-2,k,k-1)
    }
   }
  }
  // A tapered swept polygon produces triangular barbs, glass prisms and
  // metal blades. The frame is perpendicular to the actual 3D shaft.
  function spike(a,b,r,value=.83,sides=5,glow=0,phase=1,anim=0){
   const dir=b.clone().sub(a).normalize();
   const x=V().crossVectors(dir,abs(dir.y)>.94?EAST:UP).normalize();
   const y=V().crossVectors(dir,x);
   strip(glow,2,sides,(t,u)=>{
    const p=a.clone().lerp(b,t===.5?.29:t),h=t===.5?r:.0002;
    return p.addScaledVector(x,h*cos(TAU*u)).addScaledVector(y,h*sin(TAU*u))
   },value,phase,anim)
  }
  function ray(a,b,r,c=1,k=.85){spike(a,b,r,c,4,1,k)}
  function ring(z,r,w,turn=0,span=TAU,tilt=0,light=.7,wobble=0){
   strip(1,Math.ceil(56*span/TAU),2,(t,u)=>{
    const a=turn+span*t;
    return radial(a,r+w*(u-.5)+wobble*sin(7*a+z),z+tilt*sin(a+turn)+w*.5*cos(u*Math.PI))
   },light,(t,u)=>(u===.5?.97:.14)*(span<TAU?sin(Math.PI*t):1),1)
  }
  function stream(a,r,end,w,spin,light,spread=.42,from=.35){
   strip(1,36,4,(t,u)=>{
    const h=(r+spread*t)*(.46+.54*sin(1.5+t*2.))+w*(u-.5)*sin(t*Math.PI);
    return radial(a+spin*t+.18*sin(t*7.+a),h,from-t*end)
   },light,(t,u)=>sin(Math.PI*t)**.58*(.08+.92*sin(u*Math.PI)),1)
  }
  function fan(n,fn){for(let i=0;i<n;i++)fn(i*TAU/n,i)}
  if(id===0){
   // Two jade sickles, each with a split tip and an engraved cutting edge.
   fan(2,a=>{
    const wing=(t,u)=>radial(a+.74*(t-.5)+.18*u,.05+1.34*sin(t*2.09)+.24*u*sin(Math.PI*t),1.2-t*2.7-.62*t*t);
    strip(0,32,4,wing,(t,u)=>.32+.6*u);
    strip(1,32,3,(t,u)=>wing(t,1.42*u-.21),.36,.64);
    spike(radial(a,.54,-.24),radial(a+.49,1.26,.96),.145,.76);
    strip(1,32,2,(t,u)=>wing(t,1.+.17*u),.76,.92);
    stream(a,1.12,6,.34,4.6,.25);stream(a+.17,.92,4,.09,4.1,.91)
   })
  }else if(id===1){
   // A central blade, gilt crossguard, and two orbiting flying daggers.
   fan(3,(a,i)=>{
    const r=i?.65:0,z=i?.48:2.08,h=i?1.82:3.41;
    const from=radial(a,r,z-h);
    spike(from,radial(a,r,z),i?.105:.198,.84,4);
    ray(radial(a,r+.085,z-h*.92),radial(a,r,z+.13),.044);
    spike(radial(a+Math.PI,r?-.33:.41,z-h),radial(a,r+.43,z-h),.112,1,5);
    ray(radial(a,r,z-h-.7),from,.082,.53);
    stream(a,r+.1,4.74,.23,i?1.41:-.69,i?.56:.21,.49,z-h)
   })
  }else if(id===2){
   // One swept, hollow-ground moon blade. Both ridges join at the
   // same two hooked points, visible even when seen from the target.
   function moon(t,u,side){
    const x=t*2-1,w=sin(Math.PI*t)**.72;
    return V(x*2.33,.85-1.45*x*x-.56*u*w+side*.17*w*sin(Math.PI*u),
      1.32-2.39*x*x-1.14*u*w)
   }
   for(const side of [-1,1]){
    strip(0,64,8,(t,u)=>moon(t,u,side),(t,u)=>.19+.81*(1-u)**2);
    strip(1,64,5,(t,u)=>moon(t,u*.21-.07,side),.93,(t,u)=>sin(t*Math.PI)**.4*(1-u));
    strip(1,64,3,(t,u)=>moon(t,.72+.058*u,side),.29,.88)
   }
   for(let j=0;j<21;j++){
    const a=(j+.5)/21,p=moon(a,.84,1),k=rng(j+467);
    strip(1,36,4,(t,u)=>{
     const trail=sin(Math.PI*t),x=(2*a-1);
     return V(p.x*(1+.46*t)+.14*t*sin(j+8*t),
        p.y+t*(.5-x*x)+(.44+.55*k)*(u-.5)*trail+.31*t*sin(7*t+j*.39),
        p.z-t*(2.7+3.9*k))
    },j%5?.04:.53,(t,u)=>(1-t)**1.7*(.08+.57*sin(Math.PI*u)),1);
    const tip=moon(a,.01,1);
    ray(tip,tip.clone().add(V(.38*(a-.5),-.072,-.37-.31*k)),.034,.89)
   }
  }else if(id===3){
   spike(V(0,0,-1.6),V(0,0,2.14),.32,.66,6);
   for(let j=0;j<7;j++){
    const z=.61-j*.361,r=.66-.054*j;
    ring(z,r*.638,.12,j*.39,TAU,.033,.81);
    for(const s of [-1,1])spike(V(0,0,z),V(s*r,.19*sin(j),z-.53),.113,.94)
   }
   fan(3,a=>stream(a,.44,5,.186,6.28,.5))
  }else if(id===4){
   // Slender feather barbs meet a bright central rachis.
   for(const a of [0,2.2,4.4]){
    const center=t=>radial(a,.105+.92*t*t,1.64-4.4*t);
    const vane=(t,u)=>center(t).add(radial(a+1.57,(u-.5)*.79*sin(t*Math.PI),-.38*abs(u-.5)));
    strip(0,28,4,vane,(t,u)=>.28+.59*sin(Math.PI*u));
    for(let k=1;k<17;k++){
     const t=k/17;ray(center(t),vane(t+.052,k%2),.037,.38+.44*t)
    }
    ray(center(0),center(.78),.054);stream(a,.34,5.64,.427,.41,.38,1.6)
   }
  }else if(id===5){
   // Pressure fronts widen into a hollow tidal bore around a stellar axis.
   for(let j=0;j<7;j++){
    const r=.46+j*.236;
    ring(.82-j*.617,r,.193,j*.45,TAU,.17,.49,.072);
    ring(.76-j*.617,r+.117,.034,j*.45,TAU,.17,.95,.072)
   }
   fan(9,(a,i)=>{
    stream(a,.58,6.45,.29,3.52,.15,2.36);
    ray(radial(a,.14,.81),radial(a,1.28,-1.73),.068,.91);
    spike(radial(a,1.52,-2.37),radial(a+.21,1.,-.92),.095,.96)
   })
  }else if(id===6){
   spike(V(0,0,-2.2),V(0,0,2.57),.431,1,6);
   fan(6,a=>{
    spike(radial(a,.22,-1.06),radial(a,1.23,-1.71),.147,1,4);
    spike(radial(a,.62,-2.),radial(a,.18,1.46),.211,.78,5);
    for(const s of [-1,1])ray(radial(a,.67,-1.32),radial(a+s*.32,.94,-1.51),.059);
    stream(a,.51,5.4,.181,.67,.88,.71)
   })
  }else if(id===7){
   strip(0,36,28,(t,u)=>{
    const a=TAU*u,r=.79*sin(Math.PI*t)**.72*(1.+.16*sin(5*a+11*t));
    return radial(a+.63*t,r,1.27-t*3.18)
   },.91);
   fan(16,(a,i)=>{
    const k=rng(i+342);
    stream(a,.32+.514*k,3.3+k*4.5,.551+.46*k,2.6+k*2.3,i%4?.12:.81,.43,1.14);
    stream(a+.64,.39+k*.85,2.58+k*3.6,.33,3.5,.18,.54,1.19);
    ray(radial(a,.31,-1.75),radial(a,.079,1.34),.284,.73)
   })
  }else if(id===8){
   fan(4,(a,i)=>{
    let prev=V(0,0,1.75);
    for(let j=1;j<=14;j++){
     const next=radial(a+sin(j*2.1),(.13+.72*rng(67+i*111+j))*sin(j*.2),1.75-j*.56);
     ray(prev,next,.104,.87);prev=next
    }
    stream(a,.42,6,.22,6.1,.38)
   })
  }else{
   function boulder(center,size,seed){
    strip(0,7,11,(t,u)=>{
     const a=TAU*u,h=t*Math.PI;
     const r=size*(.74+.36*rng(seed+Math.round(7*t)*11+Math.round(11*u)%11));
     return radial(a+.46*t,sin(h)*r,cos(h)*size*1.19).add(center)
    },.29)
   }
   boulder(V(),1.23,184);
   ring(0,1.54,.09,0,TAU,.51,.72);
   ring(-.16,1.66,.038,0,TAU,.51,.97);
   fan(10,(a,i)=>{
    const z=.51-2.4*rng(i+54),r=1.2+.38*sin(i*2.3);
    boulder(radial(a,r+.14,z),.195+.21*rng(i+81),33*i);
    ring(z,r,.061,a,.51,.45,.73)
   });
   fan(5,a=>stream(a,1.11,4.48,.31,2.61,.1,1.6))
  }
  fan(id>=5?94:43,(a,i)=>{
   const s=rng(77+i*33),r=(id===5?1.93:1.12)*(.27+1.02*s),p=radial(a,r,.38);
   spike(p,p.clone().add(V(0,0,-(.07+.51*rng(i+85)))),.012+.035*s,.2+.72*s,4,1,rng(i+234),2)
  });
  return layers.map(({pos,index,style})=>{
   if(!pos.length)return null;
   const g=geo(pos,index);
   g.setAttribute('params',new G.Float32BufferAttribute(style,3));
   return g
  })
 }
 function acquire(kind,mode){
  const [name,a,b,c,size]=forms[kind];
  const pool=cache[kind]??=[];
  const m=pool.pop()||root(dynamic);
  if(!m.userData.uniforms){
   m.name=name;
   const u=m.userData.uniforms={species:{value:kind},strength:{value:1},age:{value:0},mode:{value:0},
    dark:{value:C(a)},tint:{value:C(b)},hot:{value:C(c)}};
   const parts=formsData[kind]??=forge(kind);
   parts.forEach((g,j)=>{
    if(!g)return;
    const mat=new G.ShaderMaterial({uniforms:{...u,emissive:{value:j}},vertexShader:vertex,fragmentShader:fragment,
     side:G.DoubleSide,transparent:true,depthWrite:false,blending:j?G.AdditiveBlending:G.NormalBlending});
    mat.forceSinglePass=true;
    const shape=mesh(m,g,mat);shape.frustumCulled=false;shape.renderOrder=5+j
   })
  }
  m.userData.uniforms.mode.value=mode;m.userData.size=size;m.userData.born=T;
  for(const layer of m.children)layer.material.depthWrite=mode===1&&!layer.material.uniforms.emissive.value;
  m.visible=true;m.scale.setScalar(size);m.quaternion.identity();
  return m
 }
 function release(m){
  if(!m||m.userData.pooled)return;
  m.userData.pooled=true;m.visible=false;
  cache[m.userData.uniforms.species.value].push(m)
 }
 function launch(kind,mode=1){
  const m=acquire(kind,mode);m.userData.pooled=false;return m
 }
 function orient(m,axis,t,level=1){
  const u=m.userData.uniforms,id=u.species.value;
  u.age.value=t;u.strength.value=level;
  m.quaternion.setFromUnitVectors(forward,axis);
  m.rotateZ(t*[4.9,.84,1.21,1.84,.61,-1.7,1.68,2.3,3.75,.85][id]);
  if(id===8&&level>.15){
   const r=m.userData.size;
   const p=m.position;
   thunder.restrike([p,p.clone().addScaledVector(axis,-r*2.72),p.clone().addScaledVector(axis,-r*7.68)],
    r*.052,r*1.35,t,719+m.id,1.64*level,0,4,7)
  }
 }
 function source(e,target){
  const distance=e.point.distanceTo(e.goal);
  target.copy(e.point);
  if(e.muzzle&&distance>e.size*1.57){
   e.muzzle.getWorldPosition(target);
   if(target.distanceTo(e.point)>min(e.size*(e.kind===5?3.61:2.9),distance*.72))target.copy(e.point)
  }
  return target
 }
 function tell(e){
  if(!e.group.visible||!e.hp||!e.wind){
   if(e.tell){release(e.tell);e.tell=null}
   return
  }
  const m=e.tell??=launch(e.kind,0);
  source(e,m.position);
  e.muzzle.visible=false;
  const u=e.wind,r=m.userData.size;
  direction.subVectors(e.goal,m.position).normalize();
  m.position.addScaledVector(direction,u*r*.47);
  m.scale.setScalar(r*(.12+.54*u));
  orient(m,direction,u*1.7,u)
 }
 function fly(b){
  const m=b.mesh,t=T-m.userData.born;
  orient(m,b.dir,t);
  const r=m.userData.size;
  m.scale.set(r,r,r*clamp(.24+t*b.speed/(r*5.7),.24,1))
 }
 function burst(b){
  if(impacts.length>=18)release(impacts.shift().mesh);
  const m=launch(b.source,2);
  m.position.copy(b.mesh.position);
  impacts.push({mesh:m,dir:b.dir,duration:b.source>=5?.83:.51})
 }
 function aftermath(active){
  for(let i=impacts.length-1;i>=0;i--){
   const {mesh:m,dir,duration}=impacts[i],age=(T-m.userData.born)/duration;
   if(age>=1||!active){release(m);impacts.splice(i,1);continue}
   const r=m.userData.size;
   orient(m,dir,age,1-ramp(.07,1,age));
   m.scale.set(r,r,r)
  }
 }
 return {launch,release,source,tell,fly,burst,aftermath}
}

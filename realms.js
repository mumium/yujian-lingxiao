// Periodic world cells keep terrain continuous in every horizontal direction.
const PERIOD=9600;
// Switch the collision, vegetation, trial and LOD lists together with the terrain.
function worldCells(){return {lods:[],finer:[],sites:[],obstacles:[],trees:[],clouds:[],gates:[],spellSolids:[]}}
const mainland=worldCells();
let {lods,finer,sites,obstacles,trees,clouds,gates,spellSolids}=mainland;
function solid(object){spellSolids.push(object);return object}
function site(x,y,z,parent=world){
 const g=root(parent,x,y,z);g.userData.origin=V(x,y,z);sites.push(g);return g
}
function wrapWorld(pos){
 for(let g of sites){
  let o=g.userData.origin;
  g.position.x=o.x+PERIOD*Math.round((pos.x-o.x)/PERIOD);
  g.position.z=o.z+PERIOD*Math.round((pos.z-o.z)/PERIOD);
  const dx=g.position.x-pos.x,dz=g.position.z-pos.z;
  const d2=dx*dx+dz*dz,land=g.userData.land;
  g.visible=d2<(land?4170*4170:2360*2360);
  if(land&&g.visible)land.geometry=d2<1160*1160?terrainNear:terrainFar
 }
 updateLevels(pos,false)
}
function updateLevels(pos,reflectionPass){
 for(let a of lods){
  let dist=a.g.position.distanceToSquared(pos)/(1.44*Math.max(.66,quality));
  a.near.visible=!reflectionPass && dist<a.radius*a.radius;
  a.far.visible=!a.near.visible
 }
 for(const a of finer)a.mesh.visible=!reflectionPass&&a.g.position.distanceToSquared(pos)<a.radius*a.radius*1.44
}
const cliff=shader(commonVS,commonFS+noiseGL+`
uniform sampler2D stone;
void main(){
 if(w.y<0.)discard;
 vec3 N=normalize(n);if(dot(N,cameraPosition-w)<0.)N=-N;
 vec2 p=vec2(w.x+w.z*.67,w.y*.21+w.z*.19);
 float grain=fb(p*.34+fb(p*.1)*1.92);
 float streak=fb(p*vec2(.067,.038)+grain*.19);
 float vein=fb(w.xz*.6+vec2(w.y*.16));
 float sun=max(0.,dot(N,normalize(vec3(.5,.49,-.72))));
 float moss=smoothstep(.64,1.13,N.y+grain*.36+.16*vein);
 vec3 A=mix(vec3(.043,.132,.181),vec3(.31,.51,.54),streak);
 A=mix(A,vec3(.083,.345,.248)+vec3(.29,.20,.09)*vein,moss);
 vec3 col=A*(.46+grain*.88+sun*.83);
 col+=vec3(.77,.48,.19)*smoothstep(.57,.83,grain)*(.21+sun)*(.52+vein);
 col+=vec3(.98,.61,.26)*pow(1.-abs(dot(N,normalize(cameraPosition-w))),3.)*(.07+.58*sun);
 vec3 weight=pow(abs(N),vec3(4.));weight/=dot(weight,vec3(1.));
 vec3 tex=mix(texture2D(stone,w.xy*.017).rgb,texture2D(stone,w.zy*.017).rgb,smoothstep(.18,.76,weight.x));
 tex=mix(tex,texture2D(stone,w.xz*.021).rgb,weight.y*.64);
 vec3 detail=texture2D(stone,vec2(w.x*.079+w.z*.061,w.y*.066)).rgb;
 col=mix(col,tex*vec3(.82,1.06,1.15)*(.61+1.02*sun+grain*.28)+detail*.105,.94);
 col+=.35*smoothstep(.57,.82,tex.r)*vec3(1.,.67,.29);
 col*=mix(vec3(1.),vec3(.41,.58,.95),night);
 float hazeBand=exp(-abs(w.y-143.-37.*sin(w.x*.012))*.013)*smoothstep(30.,210.,distance(cameraPosition,w));
 float valley=smoothstep(1050.,1410.,-mod(cameraPosition.x+4800.,9600.)+4800.);
 col=mix(col,haze,min(.79+.11*night,.21*exp(-max(w.y,0.)*.05)+mist()*.99+valley*hazeBand*(.44+streak*.55)));
 gl_FragColor=vec4(col,1.);
}`,{stone:wallMap},{side:G.DoubleSide});
const falls=shader(commonVS,commonFS+noiseGL+`
 void main(){
 if(w.y<0.)discard;
 float f=fb(vec2(st.x*38.,w.y*.067+time*2.8));
 float stream=fb(vec2(st.x*97.,w.y*.24+time*5.3));
 float fiber=pow(.5+.5*cos(st.x*158.+f*5.),5.);
 float a=(.36+.57*f+.24*stream+.14*fiber)*smoothstep(0.,.16,min(st.x,1.-st.x));
 gl_FragColor=vec4(mix(vec3(.68,.88,.95)+f*.19+fiber*.24+stream*.13,vec3(.34,.73,1.),night),a*(1.-mist()));
 }`,{},{transparent:true,side:G.DoubleSide,depthWrite:false});
const red=0xb62e17,wood=0x681c13,gold=0xf4b753,tile=0x12455a,ivory=0xffdfa1,rock=0x496669;
const lampMat=flat(0xffffff,{vertexColors:true,side:G.DoubleSide});
// Architecture is authored in eave units, so towers with the same number
// of storeys and the same plan share all four immutable geometries.
const palacePlans=new Map();
function temple(g,x,y,z,size,levels,open=false){
 const group=root(g,x,y,z);group.scale.setScalar(size);
 const key=levels*2+Number(open);
 let plan=palacePlans.get(key);
 if(!plan){
 const b=new Batch(),light=new Batch(),details=new Batch(),proxy=new Batch();
 const width=open?1.42:1,depth=open?.55:.86;
 function lantern(x,y,z,s){
  const shell=surface(14,9,(u,v)=>{
   let a=u*TAU,k=sin(v*Math.PI)**.38*(.066-.004*cos(a*12));
   return [k*sin(a),.171*(v-.5),k*cos(a)]
  });
  light.put(shell,0xff8736,x,y,z,s,s,s);
  for(let f of [-1,1]){
   details.put(beamGeo,gold,x,y+s*.084*f,z,s*.047,.014*s,s*.047);
   details.put(beamGeo,wood,x,y+s*.096*f,z,s*.035,.012*s,s*.035)
  }
  for(let j=0;j<8;j++){
   let a=j*TAU/8;
   let last=V(x+.039*s*sin(a),y-.083*s,z+.039*s*cos(a));
   for(let k=1;k<=6;k++){
    let r=s*(.039+.027*sin(Math.PI*k/6)**.71);
    let end=V(x+r*sin(a),y+.166*s*(k/6-.5),z+r*cos(a));
    details.bar(0xffce54,last,end,.0024*s);last=end
   }
  }
  details.bar(gold,V(x,y-.1*s,z),V(x,y-.135*s,z),.006*s);
  details.put(ico,gold,x,y-.134*s,z,.016*s,.014*s,.016*s);
  for(let j=-2;j<=2;j++)details.bar(red,V(x+.005*j*s,y-.137*s,z),V(x+.008*j*s,y-.22*s,z),.005*s,true)
 }
 function roof(base,r,h,cap){
  const end=cap?.035:.54;
  function point(u,v,j){
   let s=1-v*(1-end), xx=(2*u-1)*s*r,zz=s*r;
   let yy=base+h*(.21*v+.79*v*v)+r*(.13*pow(abs(2*u-1),3)+.04)*pow(1-v,2);
   return V((xx*cos(j)+zz*sin(j))*width,yy,(-xx*sin(j)+zz*cos(j))*depth)
  }
  for(let j=0;j<4;j++){
   const a=j*TAU/4;
   const roofGeo=surface(32,12,(u,v)=>point(u,v,a).toArray());
   b.put(roofGeo,tile,0,0,0);
   proxy.put(surface(7,3,(u,v)=>point(u,v,a).toArray()),tile,0,0,0);
   for(let k=0;k<6;k++)proxy.bar(gold,point(k/6,0,a),point((k+1)/6,0,a),.023);
   // Raised hip ridges, tile ends and layered dougong brackets.
   for(let k=0;k<32;k++){
    let v=point((k+.5)/32,0,a);
    details.put(ico,0xf5bb54,v.x,v.y-.024,v.z,.018,.024,.018);
    if(k%2===0){
     let e=v.clone().multiply(V(.73,1,.73));e.y=base-.095;
     details.bar(0x942811,e,v,.016);
     details.box(0xe9ac4e,e.x,e.y,e.z,.066,.033,.066)
    }
   }
   for(let k=0;k<12;k++){
    let start=point(k/12,0,a),finish=point((k+1)/12,0,a);
    b.bar(gold,start,finish,.021);
    b.bar(red,start.clone().add(V(0,-.045,0)),finish.clone().add(V(0,-.045,0)),.028);
   }
   for(let k=0;k<=8;k++){
    let last=point(k/8,0,a);
    for(let l=1;l<=4;l++){
     let next=point(k/8,l/4,a);
     b.bar(k%8?0x398384:gold,last,next,k%8?.006:.021);
     last=next
    }
   }
   // Curling ridge ends, ceramic finials and gilded trim beneath the tiles.
   const corner=point(0,0,a);
   const snout=V(corner.x*1.084,corner.y+.123*r,corner.z*1.084);
   const horn=snout.clone().multiply(V(.971,1,.971)).add(V(0,.094*r,0));
   details.bar(0x4a7466,corner,snout,.034*r);details.bar(gold,snout,horn,.021*r,true);
   details.put(ico,0xffca6b,snout.x,snout.y,snout.z,.041*r,.035*r,.041*r);
   for(let t=1;t<7;t++){
    const rider=point(0,t/22,a),d=.009*(1+t*.27);
    details.bar(0xe7b04a,rider,rider.clone().add(V(0,.064,0)),d);
    details.put(ico,0xffda89,rider.x,rider.y+.063,rider.z,.021,.026,.021)
   }
   for(let n=0;n<6;n++){
    const lo=point(n/6,0,a),hi=point((n+1)/6,0,a);
    const low=lo.clone().lerp(hi,.5).add(V(0,-.098,0));
    details.bar(gold,lo,low,.007);details.bar(gold,low,hi,.007);
    details.bar(0x18a69a,low,low.clone().add(V(0,-.05,0)),.012)
   }
   let p=point(0,0,a);b.bar(gold,p,V(p.x*1.07,p.y+.16*r,p.z*1.07),.039,true);
   b.bar(gold,p,p.clone().add(V(0,-.21,0)),.007);
   lantern(p.x,p.y-.211,p.z,.79)
  }
 }
 let start=0;
 for(let l=0;l<levels;l++){
  const k=1-.08*l,H=(open&&l===0)?1.37:.61;
  const w=.68*width*k,d=.68*depth*k;
  if(!(open&&l===0)){
   b.box(rock,0,start,0,w*2.39,.09,d*2.36);
   b.box(ivory,0,start+.061,0,w*2.44,.028,d*2.42);
   b.box(wood,0,start+H*.46,0,w*1.52,H*.92,d*1.48);
   proxy.box(wood,0,start+H*.46,0,w*1.49,H*.92,d*1.46);
   proxy.box(red,0,start,0,w*2.39,.097,d*2.36);
   for(let s of [-1,1]){
    for(let j=-2;j<=2;j++){
     light.box(0xffb546,j*w*.26,start+.33,s*d*.75,w*.202,.29,.016);
     light.box(0xffb546,s*w*.77,start+.33,j*d*.26,.016,.29,d*.19)
    }
    for(let j=-15;j<=15;j++){
     details.box(wood,j*w*.046,start+.33,s*d*.768,.009,.32,.012);
     details.box(wood,s*w*.787,start+.33,j*d*.046,.014,.32,.009)
    }
    for(let j=-8;j<=8;j++){
     details.box(red,w*j*.135,start+.135,d*s*1.115,.02,.134,.023)
    }
    details.box(gold,0,start+.198,d*s*1.115,w*2.22,.018,.026);
    for(let y of [.21,.39]){
     b.box(red,0,start+y,s*d*.782,w*1.54,.015,.018);
     b.box(red,s*w*.80,start+y,0,.018,.015,d*1.5)
    }
   }
  }
  for(let s of [-1,1]){
   const count=open&&l===0?1:4;
   for(let j=0;j<=count;j++){
    const xx=w*(2*j/count-1),zz=d*s;
    proxy.bar(red,V(xx,start,zz),V(xx,start+H,zz),open&&l===0?.067:.034);
    b.bar(red,V(xx,start,zz),V(xx,start+H,zz),open&&l===0?.067:.034);
    for(let f of [.037,.87,.95])b.bar(gold,V(xx,start+H*f,zz),V(xx,start+H*f+.033,zz),open&&l===0?.078:.042)
   }
   b.box(red,0,start+H,s*d,w*2.33,.112,.085);proxy.box(red,0,start+H,s*d,w*2.33,.112,.085);
   b.box(gold,0,start+H-.076,s*d,w*2.35,.023,.088);
   b.box(red,s*w,start+H,0,.1,.11,d*2.28);
  }
  if(open&&l===0){
   b.box(wood,0,start+H,0,2.2,.086,.89);
   for(let j of [-1,1]){
    for(let s of [-1,1]){
     let xx=w*j,zz=d*s;
     b.box(rock,xx,start,zz,.26,.23,.26);
     for(let p of [.06,.11,.148]){
      details.box(p===.11?0xe4c084:0x27404a,xx,start+p,zz,.273-p*.62,.022,.273-p*.62)
     }
     b.bar(red,V(xx,.86,zz),V(xx*.7,1.36,zz),.042);
     b.bar(gold,V(xx*.71,H,zz),V(xx*.71,H-.32,zz),.009);
     lantern(xx*.71,H-.34,zz,1.04)
    }
   }
  }
  start+=H;roof(start,k,l===levels-1?.51:.34,l===levels-1);start+=.31
 }
 b.bar(gold,V(0,start+.13,0),V(0,start+.62,0),.049,true);
 b.put(ico,gold,0,start+.39,0,.064,.064,.064);
 plan={near:b.finish(group),far:proxy.finish(group),lamps:light.finish(group,lampMat),trim:details.finish(group),height:start+.6};
 palacePlans.set(key,plan)
 }else{
  const {near,far,lamps,trim,height}=plan;
  plan={near:near.clone(),far:far.clone(),lamps:lamps.clone(),trim:trim.clone(),height};
  group.add(plan.near,plan.far,plan.lamps,plan.trim)
 }
 solid(plan.far);
 lods.push({g,near:plan.near,far:plan.far,radius:645+size*3});
 finer.push({g,mesh:plan.trim,radius:355+size*4});
 if(open){
  for(let i of [-1,1])for(let j of [-1,1])obstacles.push({g,x:x+i*size*.966,z:z+j*size*.374,r:size*.088,y,top:y+1.44*size});
 }
 obstacles.push({g,x,z,r:size*(open?.94:.78),y:y+(open?1.24*size:0),top:y+plan.height*size,box:open,depth:.49*size})
}
function grove(b,x,y,z,h,seed,pink){
 const bark=0x412629;
 let base=V(x,y,z),bend=V(x+.115*h,y+h*.34,z-.056*h),fork=V(x-.053*h,y+h*.56,z+h*.04);
 b.bar(bark,base,bend,h*.043);b.bar(bark,bend,fork,h*.032);
 // Individually forked branches and three-dimensional flower sprays.
 for(let j=0;j<7;j++){
  let a=j*2.4+seed,k=seed*46+j*21;
  let e=V(x+h*cos(a)*(.39-j*.034),y+h*(.48+.069*j),z+h*sin(a)*(.35-j*.029));
  let m=e.clone().lerp(j<2?bend:fork,.47).add(V(0,-.067*h,0));
  b.bar(bark,j<2?bend:fork,m,.021*h);b.bar(bark,m,e,.014*h,true);
  for(let t=0;t<5;t++){
   let b1=k+t*37,pt=e.clone().add(V(cos(t*2.51)*h*.138,h*rng(b1)*.122,sin(t*2.51)*h*.121));
   b.bar(0x683129,m,pt,.008*h,true);
   let r=(.094+.057*rng(b1+11))*h;
   b.put(ico,pink?0xb8425c:0x0b4535,pt.x,pt.y,pt.z,r,r*(pink?.52:.32),r);
   for(let i=0;i<(pink?66:16);i++){
    const q=b1*301+i*7,c=rng(q)*TAU,f=r*sqrt(rng(q+1))*1.32;
    const u=pt.x+f*sin(c),v=pt.y+r*(.72*rng(q+3)+.28-.52*f/r),w=pt.z+f*cos(c);
    const sz=r*(.079+.249*rng(q+2));
    const color=pink?[0xffa98e,0xe65e74,0xf68986,0xffada8,0xffd6b9,0xeb7169][i%6]:[0x295531,0x659154,0x36715c,0x25966d][i%4];
    b.put(pink?flowerBud:budGeo,color,u,v,w,sz,sz*(pink?.84:.51),sz,new G.Quaternion().setFromEuler(new G.Euler(q*.235,c,1.3*q)))
   }
  }
 }
}
const budGeo=new G.TetrahedronGeometry(1,0);
const flowerBud=(()=>{let p=[0,-.32,0],f=[];
 for(let i=0;i<15;i++){
  let a=i*TAU/15,r=i%3===0?.46:1;
  p.push(r*cos(a),i%3===0?-.06:.75,r*sin(a));f.push(0,1+i,1+(i+1)%15)
 }
 return geo(p,f)
})();
function crag(x,z,r,h,seed,flags=''){
 if(!flags&&x<-1020)return limestone(x,z,r,h,seed);
 const fly=flags.includes('f'),palace=flags.includes('p'),garden=flags.includes('t'),waterfall=flags.includes('w');
 let g=site(x,0,z),bottom=fly?h-r*1.83:-6,phase=rng(seed)*TAU;
 let N=flags?76:39,M=flags?38:16;
 function radius(t,a){
  let fl=fly?.13+.87*pow(t,.52):1.22-.51*t+.21*exp(-8*t);
  let ridge=.084*sin(a*5+phase+t)+.059*sin(a*11+t*1.2)+.034*sin(a*21+t*1.65)+.052*sin(a*3+phase);
  return r*fl*(1+ridge+.028*sin(t*16+a*2)+.024*sin(32*a+t*3))*(1-.25*pow(t,13))
 }
 let body=surface(N,M,(u,t,i,j)=>{
  let a=u*TAU,d=radius(t,a)*(1+.045*(rng(i*77+j%N+seed)-.5));
  return [d*sin(a),mix(bottom,h,t)+sin(t*Math.PI)*.046*r*sin(a*6+t*8),d*cos(a)]
 });
 solid(mesh(g,body,cliff));
 const b=new Batch(),low=new Batch();
 solid(mesh(g,new G.CylinderGeometry(r*.52,r*(fly?.76:.57),r*.108,27),cliff,0,h-.038*r,0));
 for(let j=0;j<(garden?4:12);j++){
  let a=phase+j*2.4,d=r*(.44+.115*rng(j+seed));
  const crown=r*(garden?.225:.109)*(.69+.58*rng(seed+j));
  const y=h+(garden?.46:.027)*r;
  low.put(rockBud,garden?0xef8889:j%2?0x305f3c:0x194839,d*sin(a),y,d*cos(a),crown,r*(garden?.128:.085),crown);
  low.put(ico,garden?0xf7b09d:0x497950,d*sin(a)+.33*crown,y+.51*crown,d*cos(a),.75*crown,.42*crown,crown*.71);
  if(garden)low.bar(0x431b28,V(d*sin(a),h,d*cos(a)),V(d*sin(a),h+.48*r,d*cos(a)),.033*r);
  if(garden||j%4===0)grove(b,d*sin(a),h-r*.086,d*cos(a),r*(garden?(.54+.68*rng(j+seed+13)):.39),seed+j,garden||j===3);
  else { for(let k=0;k<68;k++){let v=seed*3+j*122+k,dx=d*sin(a)+(.5-rng(v))*.3*r,dz=d*cos(a)+(.5-rng(v+97))*.27*r; b.put(budGeo,[0x9e2c17,0xb94a22,0xd9772a,0x324736,0x375340][(k+j)%5],dx,h+r*(rng(v+54)*.147-.053),dz,r*.065,r*.033,r*.061)}}
 }
 cliffGarden(g,r,h,seed,garden,fly);
 if(garden)waterGarden(g,r,seed);
 if(garden)trees.push({g,h:h+.39*r,r:r});
 lods.push({g,near:b.finish(g),far:low.finish(g),radius:garden?395:264});
 if(palace)temple(g,0,h,0,r*(fly?.48:.49),seed%2===0?3:2);
 if(fly){
  const spike=new G.ConeGeometry(r*.28,r*.56,11);spike.rotateX(Math.PI);solid(mesh(g,spike,cliff,0,bottom-r*.18,0))
 }
 if(waterfall){
  const span=h;
  const geoFalls=surface(42,49,(u,v)=>{
   const a=(u-.5)*.45,d=r*((fly?.68:.48)+.67*sqrt(v));
   return [sin(a)*r*(1+.19*v),h-v*span+.25,cos(a)*d+.024*r*sin(a*34+v*2.3)]
  });
  mesh(g,geoFalls,falls);sprayBed(g,r,fly?1.35:1.15)
 }
 obstacles.push({g,x:0,z:0,r,y:bottom,top:h,mountain:true,fly});
}
function bridge(x,y,z,L){
 let g=site(x,y,z),b=new Batch();
 const deck=(u,d)=>V(u*L/2,9*(1-u*u),d);
 for(let i=-12;i<12;i++){
  let u=i/12,v=(i+1)/12,k=L/24;
  let a=deck(u,0),e=deck(v,0);
  b.box(wood,(a.x+e.x)/2,(a.y+e.y)/2,0,k+.6,1.5,10,new G.Quaternion().setFromAxisAngle(V(0,0,1),atan2(e.y-a.y,k)));
  for(let s of [-1,1]){
   let p=deck(u,s*4.8),q=deck(v,s*4.8);
   b.bar(red,p,p.clone().add(V(0,3,0)),.27);b.bar(gold,p.add(V(0,2.7,0)),q.add(V(0,2.7,0)),.24);
   if(i%6===0&&i!==0){b.box(red,u*L/2,(p.y-y)/2,s*4,2,y+p.y,2);b.bar(red,deck(u,s*4).add(V(0,-16,0)),deck(u+.19,s*4),1)}
  }
  obstacles.push({g,x:a.x+k/2,z:0,r:k*.56,y:a.y-1.8,top:a.y+2,box:true,depth:5})
 }
 solid(b.finish(g))
}

const vapor=shader(commonVS,commonFS+noiseGL+`
 void main(){
  vec3 d=normalize(cameraPosition-w);
  float f=fb(w.xz*.038+vec2(w.y*.097,time*.048));
  float rim=abs(dot(normalize(n),d));
  float alpha=smoothstep(.06,.88,rim+f*.69-.36);
  float dist=length(cameraPosition-w);
  vec3 col=mix(vec3(.50,.63,.71),vec3(1.,.90,.72),smoothstep(.24,.9,.47+.37*n.y+.54*(f-.5)));
  col+=.17*smoothstep(.59,.78,f);
  col*=mix(vec3(1.),vec3(.47,.61,.96),night);
  gl_FragColor=vec4(mix(col,haze,mist()),alpha*.22*smoothstep(.03,.48,rim)*smoothstep(0.,28.,dist)*(1.-mist()));
 }`,{},{transparent:true,depthWrite:false,side:G.DoubleSide,forceSinglePass:true});
function cloudBank(x,y,z,s,k){
 let g=site(x,y,z,air),b=new Batch();
 for(let i=0;i<8;i++){
  const j=k*12+i;
  b.put(new G.SphereGeometry(1,11,8),0xffffff,(rng(j)-.5)*1.4*s,(rng(j+8)-.5)*s*.27,(rng(j+18)-.5)*s*.66,s*.56,s*(.11+.15*rng(j+31)),s*.4)
 }
 b.finish(g,vapor);clouds.push({g,s,seed:k})
}
function makeWorld(){
 // A broad channel through the south gate, surrounded by four distinct clusters.
 const landmarks=[
 [-131,6,47,51,'pw'],[173,-99,57,102,'p'],[-173,-156,58,126,'p'],
 [84,64,24,7,'t'],[-57,103,17,4,'t'],[48,-39,15,3,'t'],
 [174,204,73,96,'pw'],[-189,262,58,123,'p'],[4,412,84,176,'pw'],
 [-252,-242,93,211,'pw'],[286,-254,88,164,'p'],[-244,-339,64,198,'fpw'],
 [125,-360,58,55,'p'],[-125,-360,58,55,'p'],[-170,-530,46,24,'t'],[60,-621,79,188,'pw'],
 [394,100,110,138,'p'],[527,-65,115,237,'fpw'],[-442,72,106,135,'pw'],
 [-490,-400,78,305,'fpw'],[-463,475,91,194,'fp'],[263,516,62,222,'fpw'],
 [399,388,54,25,'t'],[217,455,54,25,'t'],[640,519,88,221,'p'],
 [-23,772,88,109,'p'],[486,-605,105,136,'pw'],[26,-872,72,257,'fpw']
 ];
 let list=[];
 for(let i=0;i<landmarks.length;i++){
  const [x,z,r,h,f]=landmarks[i];crag(x,z,r,h,10+i,f);list.push([x,z,r])
 }
 for(let i=0;i<1280;i++){
  let x=(rng(i+343)-.5)*PERIOD,z=(rng(i+563)-.5)*PERIOD,r=27+78*rng(i+879);
  if(hypot(x,z)>954||hypot(x,z)<580||list.some(([a,b,s])=>hypot(a-x,b-z)<(r+s)*1.04+32))continue;
  list.push([x,z,r]);let h=r*(1.24+2.54*rng(i+979));
  crag(x,z,r,h,i+101,i%7===0?'pw':i%5===0?'fp':i%3===0?'w':'')
 }
 for(let [x,y,z,size] of [[0,0,-144,36],[311,26,449,42],[-617,102,231,54],[695,0,-415,46]]){
  const g=site(x,y,z);temple(g,0,0,0,size,2,true);
  if(y>0)for(let s of [-1,1])crag(x+s*size*.97,z,size*.4,y,27,'')
 }
 bridge(0,56,-360,250);bridge(307,27,420,196);
 for(let i=1;i<=152;i++){
  const x=(rng(i+295)-.5)*PERIOD,z=(rng(i+673)-.5)*PERIOD;
  if(hypot(x,z-82)>465&&hypot(x,z)<1320)cloudBank(x,102+163*rng(i+177),z,91+85*rng(i+914),i)
 }
 cloudBank(216,104,-242,77,233);cloudBank(-198,98,-133,73,567);
 cloudBank(238,185,109,94,637);cloudBank(-115,214,235,82,638);
 for(let a of [[0,36,54,0],[0,33,-144,0],[0,30,-228,0],[0,37,-367,0],[0,62,-515,0],
  [254,72,208,1.13],[301,55,430,3.14],[-212,65,90,-1.57],[-295,90,-149,.45],[-360,129,-372,1.2],
  [511,106,-323,2.7],[699,23,-412,0],[87,184,262,2.2],[-137,148,528,1.4],[-42,204,-521,2.9]]){
  makeGate(...a)
 }
 for(let i=0;i<140;i++){
  let x=(rng(i+3004)-.5)*PERIOD,z=(rng(i+1355)-.5)*PERIOD;
  if(hypot(x,z)>681&&!list.some(([a,b,r])=>hypot(a-x,b-z)<r+26))makeGate(x,groundAt(x,z)+58+rng(i+118)*148,z,i*4.61)
 }
}
function avoidTerrain(pos){
 for(const o of obstacles){
  const a=o.g.position;
  let height=pos.y-a.y;if(height>o.top+1.4||height<o.y-3)continue;
  let x=pos.x-a.x-o.x,z=pos.z-a.z-o.z;
  let r=o.r;
  if(o.spire){
   const u=clamp((height-o.y)/(o.top-o.y));
   r*=max(.095,(1.04+.35*(1-u)**4-.3*u)*(1-.91*ramp(.67,1,u)))
  }
  if(o.mountain){
   let t=clamp((height-o.y)/(o.top-o.y));
   r*=o.fly?.22+1.02*sqrt(t):1.42-.56*t+.23*exp(-t*8);
  }
  r+=2.1;
  if(abs(x)>r||abs(z)>(o.box?o.depth+2:r))continue;
  let d=hypot(x,z);
  if(!o.box&&d>=r)continue;
  const edge=o.box?min(r-abs(x),o.depth+2-abs(z)):r-d;
  if(o.top+1.42-height<edge){pos.y=a.y+o.top+1.43;continue}
  if(height-o.y+3<edge&&o.y+a.y>4){pos.y=a.y+o.y-3.1;continue}
  if(o.box){
   if(r-abs(x)<o.depth+2-abs(z))pos.x+=Math.sign(x||1)*edge;
   else pos.z+=Math.sign(z||1)*edge
  }else{
   pos.x+=edge*(d?x/d:1);pos.z+=edge*(d?z/d:0)
  }
 }
}

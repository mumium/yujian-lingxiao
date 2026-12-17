// Reusable animated silhouettes. Enemy instances share geometry and materials.
// Bake one rig per species. Articulation stays local to each pooled enemy.
const drakeRigs=new Map();
function drakeHide(){
 const sheet=document.createElement('canvas');sheet.width=1024;sheet.height=512;
 const ctx=sheet.getContext('2d');
 ctx.fillStyle='#82786a';ctx.fillRect(0,0,1024,512);
 for(let j=-2;j<12;j++)for(let i=-1;i<17;i++){
  const x=(i+.5*(j&1))*64,y=j*48;
  const grad=ctx.createLinearGradient(x,y,x+6,y+77);
  grad.addColorStop(0,'#ada89d');grad.addColorStop(.4,'#fffbf4');
  grad.addColorStop(.75,'#cdccc5');grad.addColorStop(.92,'#fff5da');grad.addColorStop(1,'#706557');
  ctx.beginPath();ctx.moveTo(x-32,y);ctx.lineTo(x+32,y);
  ctx.quadraticCurveTo(x+33,y+51,x,y+75);
  ctx.quadraticCurveTo(x-33,y+51,x-32,y);
  ctx.fillStyle=grad;ctx.fill();
  ctx.strokeStyle='#716861';ctx.lineWidth=2;ctx.stroke();
  ctx.strokeStyle='#fff4cf';ctx.beginPath();ctx.moveTo(x-2,y+31);ctx.lineTo(x,y+67);ctx.stroke()
 }
 const map=new G.CanvasTexture(sheet);map.anisotropy=4;
 return new G.MeshStandardMaterial({map,bumpMap:map,bumpScale:.085,vertexColors:true,side:G.DoubleSide,roughness:.39,metalness:.18})
}
function drakeRig(kind){
 const group=new G.Group(),body=root(group),jaw=root(body,0,-.22,.69);
 const bone=0xf5dfb6,ink=0x182236,red=kind===2,shell=red?0xb1371e:0x15878c;
 const magic=red?0xff8525:0x48ffdb,crest=red?0x631224:0x073553;
 const bronze=0xd49344,hide=drakeHide();
 const metal=gloss(0xffffff,{vertexColors:true,side:G.DoubleSide,shininess:42,specular:0x988365});
 const b=new Batch(),eyes=new Batch(),scales=new Batch(),lower=new Batch();
 // Changing cross sections give antlers, spines and barbels sharp tips.
 function tine(batch,col,r,...points){
  const curve=new G.CatmullRomCurve3(points),n=points.length*4;
  const path=curve.getSpacedPoints(n),frame=curve.computeFrenetFrames(n,false);
  batch.put(surface(8,n,(u,v,i)=>{
   const a=TAU*u,d=r*pow(1-v,.72)*(1+.082*sin(49*v));
   return path[i].clone().addScaledVector(frame.normals[i],d*cos(a)).addScaledVector(frame.binormals[i],d*sin(a)).toArray()
  }),col,0,0,0)
 }
 function profile(batch,col,rows){
  const p=new G.CatmullRomCurve3(rows.map(([z,r,y])=>V(z,r,y)));
  const h=new G.CatmullRomCurve3(rows.map(([z,r,y,height])=>V(z,height,0)));
  batch.put(surface(48,36,(u,v)=>{
   const q=p.getPoint(v),a=TAU*u;
   return [sin(a)*q.y,q.z+cos(a)*h.getPoint(v).y,q.x]
  }),col,0,0,0)
 }
 profile(scales,shell,[[-1.61,.04,.1,.04],[-1,1.02,.09,.88],[0,1.36,.09,1.15],[.83,1.21,.17,.93],
  [1.42,.94,.29,.54],[2.16,.72,.24,.34],[2.77,.78,.29,.41],[3.09,.47,.28,.28],[3.14,.005,.3,.005]]);
 profile(lower,crest,[[-.39,.17,-.17,.09],[.28,1,-.26,.57],[1,.79,-.43,.39],[1.84,.64,-.57,.26],[2.27,.47,-.51,.17],[2.37,.01,-.51,.01]]);
 lower.put(ballGeo,0x772137,0,-.386,1.35,.556,.176,.88);
 b.put(ballGeo,0x420f20,0,-.065,1.93,.698,.164,.964);
 b.put(ballGeo,crest,0,.22,2.976,.575,.264,.215);
 for(let i=0;i<5;i++){
  const x=(i-2)*.176;
  tine(b,bone,.073,V(x,.028,2.879),V(x,-.14,2.886),V(x*.935,-.224,2.844))
 }
 for(const s of [-1,1]){
  const P=(x,y,z)=>V(s*x,y,z);
  b.put(ballGeo,ink,s*.958,.488,1.29,.275,.295,.4);
  eyes.put(ballGeo,magic,s*1.038,.471,1.42,.194,.184,.271);
  b.put(ballGeo,0x180f1c,s*1.155,.48,1.605,.044,.178,.061);
  eyes.put(ballGeo,0xfff7ce,s*1.133,.56,1.645,.032,.034,.034);
  b.put(ballGeo,crest,s*.412,.528,2.856,.215,.162,.211);
  b.put(ballGeo,0x170f1d,s*.424,.581,2.952,.134,.105,.135);
  tine(b,crest,.138,P(.64,.42,1.83),P(1.07,.622,1.61),P(1.32,.712,1.12),P(1.78,1.16,.31));
  tine(b,bronze,.051,P(.69,.353,1.78),P(1.07,.268,1.59),P(1.28,.318,1.073),P(1.57,.49,.851));
  tine(b,bronze,.158,P(.65,.51,1.81),P(1.02,.707,1.45),P(1.38,.925,.83),P(1.68,1.34,.28));
  tine(b,bone,.243,P(.65,.83,.27),P(.95,1.46,-.37),P(1.38,1.57,-1.22),P(1.59,2.41,-2.05));
  tine(b,bone,.144,P(1.08,1.466,-.59),P(.91,1.89,-.82),P(.78,2.39,-1.36));
  tine(b,bronze,.132,P(1.23,1.57,-1.12),P(1.72,1.67,-1.37),P(2.09,1.93,-1.67));
  for(let j=0;j<9;j++){
   const z=1.29+j*.19,x=.82-.028*j;
   const l=j===5?.604:.24+.129*(j%2);
   tine(b,bone,.093,P(x,.06,z),P(x,-.19,z+.024),P(x*.94,-l,z-.075));
   tine(lower,bone,.067,P(x*.896,-.337-.015*j,z-.61),P(x*.921,-.11-.015*j,z-.61),P(x*.938,-.048-.011*j,z-.63))
  }
  for(let j=0;j<8;j++){
   const y=.62-j*.172;
   tine(scales,j%2?shell:crest,.24,P(.99,y,1.06),P(1.45,y+.06,.45),P(1.73,y*1.36,-.23),P(2.14-.079*j,2.17*y,-1.63));
   tine(b,j%2?crest:bronze,.054,P(1.14,y+.021,1.1),P(1.64,y+.1,.42),P(1.87,1.53*y,-.22),P(2.12-.074*j,2.14*y,-1.4))
  }
  for(let j=0;j<3;j++)tine(lower,bronze,.063,P(.16*j,-.56,2.12),P(.236*j,-.9,1.93),P(.35*j,-1.46,1.18));
  tine(b,bronze,.074,P(.59,.07,2.79),P(1.43,-.63,2.95),P(2.54,-1.02,1.8),P(3.45,.02,.46),P(3.75,.14,-1.62),P(3.46,-.11,-2.76))
 }
 for(let i=0;i<6;i++)tine(b,i%2?bronze:bone,.17,V(0,1.07,.64-.29*i),V(0,1.46,.32-.3*i),V(0,1.65+.1*i,-.18-.38*i));
 scales.finish(body,hide);b.finish(body,metal);eyes.finish(body,lampMat);lower.finish(jaw,metal);
 const wing=root(group,.84,0,-1),web=new Batch();
 const spar=(u,v)=>V((.1+6.74*u)*(1-.48*v)+.22*v,.12+sin(3.07*u)*1.41+.24*sin(v*Math.PI)-.64*v,
  .54-u*u*2.04-v*(4.13-1.11*u-.79*sin(Math.PI*u*6)**2));
 web.put(surface(72,15,(u,v)=>spar(u,v).toArray()),red?0xa22c22:0x187885,0,0,0);
 for(let j=0;j<=12;j++)tine(web,j%2?bronze:ink,j%2?.05:.12,...[0,.3,.65,1].map(t=>spar(j/12,t)));
 tine(web,crest,.217,...Array.from({length:10},(_,i)=>spar(i/9,0)));
 for(let i=1;i<6;i++){
  const p=spar(i/6,0);
  tine(web,bone,.118,p,p.clone().add(V(.12,.14,.14)),p.clone().add(V(.24,.43,.13)))
 }
 web.finish(wing,hide);const mirror=wing.clone();mirror.scale.x=-1;mirror.position.x=-.84;group.add(mirror);
 for(let j=0;j<13;j++){
  const t=j/13,r=(1-t*.92)*1.35,part=new Batch();
  part.put(ballGeo,shell,0,0,0,r,r*.88,max(.76,r*1.16));
  for(const s of [-1,1])tine(part,crest,.211*r,V(.71*s*r,.2*r,0),V(1.23*s*r,.08*r,-.36),V(1.39*s*r,-.23*r,-1.1));
  tine(part,bone,.21*r,V(0,.64*r,0),V(0,1.25*r,-.24),V(0,1.83*r,-.95));
  part.finish(group,hide)
 }
 return group
}
function makeAdversary(kind){
 if(kind===1)return makeRaider();
 if(!drakeRigs.has(kind))drakeRigs.set(kind,drakeRig(kind));
 const group=drakeRigs.get(kind).clone(),[body,left,right,...parts]=group.children;
 const jaw=body.children[0],magic=kind===2?0xff642c:0x47fad6;
 const charge=mesh(body,ballGeo,flat(magic),0,-.58,3.14);
 const flare=mesh(group,ballGeo,glowMaterial(magic,.54));
 return {group,animate(t,wind,flash){
  for(let i=0;i<parts.length;i++){
   const a=t*2.47-i*.35;
   parts[i].position.set((.28+i*.1)*sin(a),.41*cos(a*.85),-1.23-i*.83)
  }
  left.rotation.z=.56*sin(t*2.77)+.11;
  right.rotation.z=-left.rotation.z;
  jaw.rotation.x=.042*sin(t*3.5)+.274*wind;
  body.rotation.x=-.09+.08*sin(t*2)-.24*wind;
  charge.visible=wind>0;charge.scale.setScalar(.23+wind*.86);
  flare.visible=flash>0||wind>0;
  if(flash>0)flare.position.copy(body.position);
  else flare.position.copy(charge.position).applyQuaternion(body.quaternion);
  flare.scale.setScalar(flash>0?2.98:1.94*wind)
 }}
}

// Frost centipede and a long-tailed sky bird use separate articulated rigs.
function wildSpirit(kind){
 const group=new G.Group(),q=new G.Quaternion(),joints=[],fans=[],plumes=[];
 const ice=kind===3;
 const pearl=ice?0xc4eeee:0xffebc6,blue=ice?0x5087bf:0x1c988c;
 const glow=ice?0x88ecff:0xffad45;
 const head=new Batch(),light=new Batch();
 if(ice){
  head.put(ballGeo,0x19334a,0,0,.7,1.12,.83,1.24);
  for(let s of [-1,1]){
   for(let j=0;j<3;j++){
    light.put(ballGeo,0xff4545,s*(.44+.18*j),.39,1.76-j*.18,.148,.145,.21);
    head.bar(0x2a3945,V(s*.79,-.32,1.2),V(s*(1.04-.14*j),-.3-j*.16,2.43),.18);
    head.bar(pearl,V(s*(1.04-.14*j),-.3-j*.16,2.43),V(s*.14,-.3-j*.16,2.92),.16,true)
   }
   const antenna=u=>V(s*(.6+1.9*u),.53+1.12*sin(3*u),1.11+3*u);
   for(let j=0;j<11;j++)head.bar(blue,antenna(j/11),antenna((j+1)/11),.065-j*.004)
  }
  for(let j=0;j<18;j++){
   const b=new Batch(),r=1.1-j*.042;
   b.put(ballGeo,0x162943,0,0,0,r,.72*r,.83);
   b.put(ballGeo,pearl,0,.21,0,r*1.04,.57*r,.69);
   for(let s of [-1,1]){
    const h=V(s*1.75*r,.43,0),e=V(s*2.13*r,-.57,-.46);
    b.bar(blue,V(.6*s*r,.1,0),h,.15*r);
    b.bar(0x263854,h,e,.108*r);b.bar(pearl,e,V(1.85*s*r,-1.21,-.94),.098*r,true);
    b.bar(blue,V(.7*s*r,.48,0),V(s*r,1.11,-.58),.129*r,true)
   }
   joints.push(b.finish(group))
  }
 }else{
  head.put(ballGeo,0xf6e6ce,0,.08,-.34,1.1,.97,2.08);
  head.put(ballGeo,blue,0,.52,-.49,1.21,.85,1.71);
  head.put(ballGeo,pearl,0,.96,1.14,.71,.81,1.11);
  head.bar(gold,V(0,1,1.77),V(0,.81,3.05),.32,true);
  for(let s of [-1,1]){
   light.put(ballGeo,0xff7431,s*.49,1.16,1.83,.13,.12,.17);
   for(let j=0;j<6;j++)head.bar(j%2?blue:gold,V(s*.2,1.4,1.3),V(s*(.88-j*.09),1.7+.26*j,-.6),.18,true)
  }
  for(let j=-4;j<=4;j++){
   const b=new Batch(),L=11.4-abs(j)*1.43;
   b.put(surface(4,22,(u,v)=>[.46*(u-.5)*sin(Math.PI*v)**.54+.71*sin(v*5),.76*sin(6*v+j*.46),-v*L]),j%2?blue:pearl,0,0,0);
   b.put(ballGeo,gold,-.68,.76*sin(6+j*.46),-L,.22,.11,.56);
   plumes.push(b.finish(group))
  }
 }
 for(let s of [-1,1])for(let k=0;k<(ice?3:1);k++){
  const wing=root(group,s*.48,.36,-.35-k*2.2),b=new Batch();
  wing.scale.x=s;
  if(ice){
   const L=6.34-.93*k;
   for(let i=0;i<9;i++){
    const end=V(L-i*.14,.5+sin(i*.35),1.23-i*.42);
    b.bar(i%2?blue:pearl,V(),end,.065,true)
   }
   const sheet=surface(20,6,(u,v)=>[u*(L-v*1.12),sin(u*1.8)*(.5+sin(v*2.8)),u*(1.23-v*3.36)]);
   mesh(wing,sheet,flat(0x94eeff,{transparent:true,opacity:.54,side:G.DoubleSide,depthWrite:false}))
  }else{
   for(let row=0;row<3;row++)for(let i=0;i<17;i++){
    const u=i/16,l=4.32-row*1.04+2.38*sin(u*2.4);
    const feather=surface(6,16,(a,v)=>[(a-.5)*(.1+.85*sin(Math.PI*v)**.65),.32*sin(v*3.14),-l*v]);
    q.setFromAxisAngle(UP,-.1-u*1.12);
    b.put(feather,[i%3?0x157d92:0x70dad0,pearl,0x329c87][row],u*4,.1+sin(u*2)+row*.18,.79-.29*u,1,1,1,q);
    b.bar(gold,V(4*u,.39+sin(u*2)+row*.18,.79-.29*u),V(4*u,.39+sin(u*2)+row*.18,.79-.29*u).add(V(0,.17,-l*.96).applyQuaternion(q)),.032,true)
   }
  }
  b.finish(wing);fans.push({wing,k})
 }
 head.finish(group);light.finish(group,lampMat);
 const aura=mesh(group,ballGeo,glowMaterial(glow,.76),0,.36,2);
 return {group,animate(t,wind,flash){
  joints.forEach((p,j)=>{
   p.position.set(1.76*sin(j*.43-t*3)*min(1,j/6),.42*sin(j*.73+t*4.3),-j*.93);
   p.rotation.x=sin(j*.7+t*6)*.25;p.rotation.z=.21*cos(t*4+j*.44)
  });
  fans.forEach(({wing,k})=>wing.rotation.z=.23+sin(t*(ice?6.5:2.38)+k*.83)*.62);
  plumes.forEach((p,j)=>{p.position.z=-1.5;p.rotation.set(-.31+.18*sin(t*2+j*.36),.17*(j-4)+.12*sin(t*1.4+j*.25),0)});
  aura.visible=wind+flash>0;aura.scale.setScalar(flash?2.6:wind*1.47)
 }}
}

// A full-size pelagic spirit, 500 m from rostrum to tail. UV along its
// flank controls pigmentation, throat grooves and the star field.
function starWhale(){
 const group=new G.Group(),fins=[];
 const profile=[[0,.01],[.024,.41],[.08,.82],[.2,1],[.36,.96],[.54,.72],[.7,.45],[.87,.16],[.96,.11],[1,.04]];
 function radius(u){
  const j=max(1,profile.findIndex(p=>u<=p[0])),a=profile[j-1],b=profile[j];
  return Math.sqrt(mix(a[1]**2,b[1]**2,clamp((u-a[0])/(b[0]-a[0]))))
 }
 function skin(u,a,extra=0){
  const r=radius(u);
  return V((73*r+extra)*sin(a),(.5+.5*cos(a))*6+(61*r+extra)*cos(a)+u*u*28,221-u*471)
 }
 const coat=shader(commonVS,commonFS+noiseGL+`
 void main(){
  float u=st.y,a=st.x*6.283185;
  float belly=1.-smoothstep(-.56,-.28,cos(a)+.07*sin(u*14.)+.048*sin(44.*u));
  float ripples=fb(vec2(st.x*38.,u*14.));
  vec3 jade=mix(vec3(.024,.063,.164),vec3(.049,.43,.61),ripples);
  float pleat=pow(.5+.5*cos(a*62.+sin(u*13.)*2.8),6.);
  vec3 ivory=mix(vec3(.14,.47,.62),vec3(.76,.84,.79),.36+.54*ripples-.21*pleat);
  ivory+=.12*sin(u*32.+a*8.)*ripples;
  vec3 col=mix(jade,ivory,belly);
  vec2 scales=vec2(st.x*116.,u*104.);
  scales.x+=.5*mod(floor(scales.y),2.);
  float d=length(fract(scales)-.5);
  col+=vec3(.14,.53,.54)*(1.-belly)*smoothstep(.47,.57,d)*.29;
  col*=.65+.37*max(0.,dot(normalize(n),normalize(vec3(.47,.81,-.58))));
  float vein=abs(cos(a)+.27+.054*sin(21.*u));
  col+=vec3(.98,.69,.26)*(1.-smoothstep(.003,.018,vein));
  float star=step(.941,hash(floor(scales)));
  col+=vec3(.47,1.16,1.57)*star*(1.-smoothstep(.045,.32,d))*(1.-belly)*(.73+.41*sin(2.*time+u*69.));
  float streams=cos(a*32.+u*18.+3.1*sin(18.*u+cos(8.*a)));
  col+=vec3(.12,.68,.84)*smoothstep(.93,1.,streams)*(.3+.57*ripples)*(1.-belly);
  col+=vec3(.08,.56,.76)*pow(max(0.,1.-abs(dot(normalize(n),normalize(cameraPosition-w)))),3.);
  gl_FragColor=vec4(mix(col,haze,.65*mist()),1.);
 }`,{},{side:G.DoubleSide});
 mesh(group,surface(112,128,(u,v)=>skin(v,TAU*u).toArray()),coat);
 const b=new Batch(),jewels=new Batch();
 for(let s of [-1,1]){
  const eye=skin(.111,s*1.68,1.3);
  b.put(ballGeo,0x122537,...eye.toArray(),5,4,7);
  jewels.put(ballGeo,0xe9dc8b,eye.x+3.8*s,eye.y,eye.z,2.9,2.7,4);
  for(let k=0;k<25;k++){
   const jaw=t=>skin(.001+.186*t,s*(1.84+.17*sin(t*3.14)),1.6);
   b.bar(0x153240,jaw(k/25),jaw((k+1)/25),1.11)
  }
  for(let k=0;k<4;k++){
   const curve=Array.from({length:18},(_,i)=>skin(.08+i*.028,s*(.46+k*.25+.085*sin(i*.63)),.81));
   tube(group,flat(k%2?0xf8d181:0x6bdedf),curve,.43,58,5);
   for(let j=2;j<17;j+=4)jewels.put(ico,0xffdf99,...curve[j].toArray(),1,1,1)
  }
  for(let j=0;j<3;j++){
   const tail=j===2,fin=root(group,s*[48,24,0][j],[-9,9,22][j],[98,-65,-214][j]);
   fin.scale.x=s;
   const L=[168,95,114][j],W=[88,54,87][j];
   const pt=(u,v)=>V(L*u,14*sin(4*u)+6*sin(v*Math.PI)-10*u,(-.68*u-.5*u*u)*L*(tail?.47:1)+W*(.48-v)*pow(max(.001,1-u),.59));
   const sheet=surface(48,20,(u,v)=>pt(u,v).toArray());
   mesh(fin,sheet,coat);
   const ribs=new Batch();
   for(let k=0;k<=9;k++)for(let i=0;i<22;i++)ribs.bar(k%3?0x54bdca:gold,pt(i/22,k/9),pt((i+1)/22,k/9),k%3?.38:.88);
   ribs.finish(fin,lampMat);fins.push({fin,j})
  }
 }
 for(let i=0;i<23;i++){
  const p=skin(.24+.025*i,0),h=12+31*Math.sin(i/23*Math.PI);
  b.bar(0x3994ac,p,p.clone().add(V(0,h,-31)),7-i*.19,true)
 }
 b.finish(group);jewels.finish(group,lampMat);
 const aura=mesh(group,ballGeo,glowMaterial(0xa9eaff,.85),0,-11,218);
 return {group,animate(t,wind,flash){
  for(const {fin,j} of fins){
   fin.rotation.z=(j===2?.16:.35)*sin(t*.79-j*.8);
   fin.rotation.x=.13*sin(t*.9-j)
  }
  aura.visible=wind+flash>0;aura.scale.setScalar(3+wind*14+flash*18)
 }}
}

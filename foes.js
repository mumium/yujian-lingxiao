// Reusable animated silhouettes. Enemy instances share geometry and materials.
function makeAdversary(kind){
 const group=new G.Group(),body=root(group),bone=0xf4d5a0,ink=0x142439;
 const magic=kind===2?0xff642c:kind===1?0xff68af:0x47fad6;
 const shell=kind===2?0x793026:0x0a555b;
 const lit=flat(magic),parts=[],swords=[],wings=[];
 if(kind===1){
  // A masked swordsman, layered robe, long sleeves and orbiting blades.
  const b=new Batch(),trim=new Batch();
  function garment(y,top,foot,length,color){
   b.put(surface(36,12,(u,v)=>{
    const a=u*TAU,r=mix(top,foot,v)*(1+.085*cos(a*12)*v);
    return [r*sin(a),y-v*length+.12*v*v*sin(a*5),r*.79*cos(a)-v*v*.45]
   }),color,0,0,0)
  }
  garment(1.02,.48,1.22,3.01,0x352542);garment(.86,.52,1.14,2.67,0x86253e);
  garment(1.44,.64,.53,1.36,ink);garment(.27,.64,.68,.26,gold);
  b.put(ballGeo,ink,0,1.94,0,.52,.69,.51);
  b.put(ballGeo,bone,0,1.93,.28,.39,.49,.35);
  b.put(ballGeo,ink,0,2.61,-.2,.29,.4,.29);
  b.bar(gold,V(-.65,2.54,-.16),V(.65,2.62,-.16),.052);
  for(const side of [-1,1]){
   trim.bar(magic,V(side*.06,1.94,.62),V(side*.29,2.03,.54),.041);
   b.bar(gold,V(side*.48,1.55,.25),V(-side*.09,.31,.465),.048);
   b.bar(0x58192c,V(side*.4,1.17,0),V(side*1.38,.63,.18),.35);
   b.bar(ink,V(side*1.4,.61,.17),V(side*1.7,-.74,-.53),.47,true);
   b.bar(gold,V(side*.54,1.48,0),V(side*1.28,1.55,-.41),.18,true);
   b.bar(0xece0c2,V(side*1.19,.69,.2),V(side*1.51,.89,.86),.15);
   b.bar(ink,V(side*.41,-1.6,-.25),V(side*.41,-2.13,.14),.21);
  }
  b.bar(0xbfdaf1,V(0,-2.35,-2),V(0,-2.35,3.1),.22,true);
  b.finish(body);trim.finish(body,lampMat);
  for(let i=0;i<5;i++){
   const blade=new Batch();
   blade.bar(0xece4f3,V(0,-.74,0),V(0,1.92,0),.126,true);
   blade.bar(gold,V(-.43,-.64,0),V(.43,-.64,0),.067);
   blade.bar(red,V(0,-1.23,0),V(0,-.7,0),.081);
   blade.bar(magic,V(0,-1.22,0),V(0,-2.46,0),.049,true);
   swords.push(blade.finish(group,lampMat))
  }
 }else{
  // A horned sea drake with fluted scale plates and ribbed membrane wings.
  const b=new Batch(),eyes=new Batch();
  b.put(ballGeo,shell,0,.08,.24,1.44,1.15,1.84);
  b.put(ballGeo,ink,0,-.42,1.51,.93,.69,1.27);
  b.put(ballGeo,shell,0,.05,1.69,1.01,.55,1.26);
  for(const s of [-1,1]){
   eyes.put(ballGeo,magic,s*.86,.34,1.52,.29,.165,.47);
   b.bar(gold,V(s*.55,.53,1.9),V(s*1.51,.97,.47),.19,true);
   b.bar(bone,V(s*.7,.86,0),V(s*1.5,1.89,-1.25),.235,true);
   b.bar(bone,V(s*1.13,1.42,-.61),V(s*.93,2.21,-.99),.108,true);
   for(let i=0;i<6;i++){
    const z=1.28+i*.238;
    b.bar(bone,V(.91*s,-.12,z),V(.87*s,-.58+(i%2)*.19,z),.077,true);
    b.bar(shell,V(s*1.05,.47-i*.17,.2),V(s*(2.1-.14*i),1.19-i*.33,-1.74),.27,true)
   }
   for(let j=0;j<18;j++){
    const whisker=u=>V(s*(.7+3*u),-.21-.96*sin(u*3.5),2.47-3.2*u*u);
    b.bar(gold,whisker(j/18),whisker((j+1)/18),.052-j*.002)
   }
   const wing=root(group,s*.84,0,-1),web=new Batch();
   const spar=(u,v)=>V((1.42+5.16*u)*(1-.57*v)+.6*v,1.06+sin(3.5*u)*.69-.59*v,
    .41-u*u*1.78-v*(3.08-1.48*u-.51*sin(Math.PI*u*5)**2));
   web.put(surface(32,9,(u,v)=>spar(u,v).toArray()),kind===2?0xc13d24:0x177488,0,0,0);
   for(let j=0;j<=10;j++){
    web.bar(j%2?gold:bone,V(),spar(j/10,1),.071,true);
    if(j)web.bar(ink,spar((j-1)/10,0),spar(j/10,0),.113)
   }
   web.bar(gold,V(),spar(0,0),.18);web.finish(wing);
   wing.scale.x=s;wings.push(wing)
  }
  b.finish(body);eyes.finish(body,lampMat);
  for(let j=0;j<13;j++){
   const t=j/13,r=(1-t*.92)*1.37,part=new Batch();
   part.put(ballGeo,shell,0,0,0,r,r*.88,r*1.18);
   for(const s of [-1,1]){
    part.bar(gold,V(0,.88*r,.06),V(s*r,.14*r,-.28),.069*r);
    part.bar(ink,V(.8*s*r,0,0),V(s*1.34*r,-.2,-1.3*r),.22*r,true)
   }
   part.bar(bone,V(0,.57*r,0),V(0,1.72*r,-.84*r),.23*r,true);
   parts.push(part.finish(group))
  }
 }
 const charge=mesh(group,ballGeo,lit,0,.16,kind===1?1.2:3);
 const flare=mesh(group,ballGeo,glowMaterial(magic,.54));
 return {group,animate(t,wind,flash){
  for(let i=0;i<parts.length;i++){
   const a=t*2.47-i*.46;
   parts[i].position.set((.37+i*.13)*sin(a),.56*cos(a*.85),-1.23-i*.83)
  }
  for(const wing of wings)wing.rotation.z=.59*sin(t*2.77)+.14;
  for(let j=0;j<swords.length;j++){
   const a=t*.96+j*TAU/5;
   swords[j].position.set(2.29*sin(a),.45+2.05*cos(a),-.55);
   swords[j].rotation.set(.29,.04,-.38*sin(a))
  }
  body.rotation.x=-.09+.08*sin(t*2)-.32*wind;
  charge.visible=wind>0;charge.scale.setScalar(.23+wind*.86);
  flare.visible=flash>0||wind>0;flare.position.copy(flash>0?body.position:charge.position);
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

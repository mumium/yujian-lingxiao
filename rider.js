function joint(parent,x=0,y=0,z=0){const b=new G.Bone();if(parent)parent.add(b);b.position.set(x,y,z);return b}
const flight=root(dynamic),body=root(flight),hips=joint(),torso=joint(hips,0,.94,0),head=joint(torso,0,.605,0),forearms=[];
const ink=gloss(0x101733),jade=gloss(0x117074),trim=gloss(0xe9ac56,{shininess:68,specular:0xffdeb0,emissive:0x4f2705}),
 silk=gloss(0xe9f4db),hair=gloss(0x100d1a,{specular:0x313342,shininess:42}),skin=gloss(0xf6bc93),sash=gloss(0xc42b21),boot=gloss(0x19152b);
const swordRig=root(flight),arms=[],legs=[],wings=[],cloth=[],strands=[];
const aura=flat(0x7effef,{transparent:true,blending:G.AdditiveBlending,depthWrite:false,opacity:.49,side:G.DoubleSide});
let brocade;
const textile=gloss(0xffffff,{side:G.DoubleSide,vertexColors:true,shininess:48});
// Comb highlights along each hair ribbon. Fade fine fibres below a pixel.
const combedHair=gloss(0xffffff,{vertexColors:true,side:G.DoubleSide,specular:0x272531,shininess:48});
combedHair.onBeforeCompile=s=>{
 s.vertexShader='varying vec2 combUV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncombUV=uv;');
 s.fragmentShader='varying vec2 combUV;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  float x=combUV.x*11.+.14*sin(combUV.y*12.+combUV.x);
  float strand=sin(6.283*x)*.45+.36*sin(11.3*x)+.19*cos(17.1*x);
  float fibre=strand*(1.-smoothstep(.06,.56,fwidth(x)));
  float glint=sin(13.1*combUV.y+.27*combUV.x+.16*fibre);
  diffuseColor.rgb*=.93+.38*fibre;
  diffuseColor.rgb+=vec3(.014,.013,.023)*pow(max(0.,glint),6.)*(.8+.67*fibre);
 `)
};
function clothStrip(group,kind,side,j,width,length,base,phase){
 const gown=kind==='coat',lock=kind==='hair',nx=gown?38:8,ny=gown?34:26;
 const fabric=surface(nx,ny,(u,v,i,k)=>{
  const t=abs(u-.5)*2;
  let col=base;
  if(gown){
   if(k===0||k===nx||i===ny||i===ny-2&&k%2===1||i>10&&abs((k-10)*.33)<.36&&i%2===0)col=0xe2af53;
   else if(t>.82||i>=ny-1)col=0x106b78
  }else if(!lock){
   if(t>.967||i===ny-2||i===ny-4&&k%3===1)col=0xe3ac5b;
   else if(t>.68)col=0x852210
  }
  return [u,v,0,C(gown?0xffffff:col)]
 });
 let m=mesh(group,fabric,gown?brocade:lock?combedHair:textile);m.frustumCulled=false;
 cloth.push({fabric,kind,side,j,width,length,nx,ny,phase});
}
function flutter(p,t){
 const b=p.boost,f=p.spread,wind=.30+.16*p.coast+.32*b+.11*f+.18*p.warp;
 for(let {fabric,kind,side,j,width,length,nx,ny,phase} of cloth){
  let a=fabric.attributes.position;
  for(let i=0;i<=ny;i++){
   let v=i/ny,d=v*length,w=sin(v*6-t*7+phase)*v;
   for(let k=0;k<=nx;k++){
    let u=k/nx-.5,x,y,z;
    if(kind==='coat'){
     let theta=(side*j+u*1.98),r=.175+v*.29;
     x=sin(theta)*r*(1+.052*sin(u*17+phase))+side*v*v*.17+v*.082*w-p.bank*v*v*.32-.185*v*v;
     y=-.02-d*(.94-.37*wind-.09*f)+.139*w*v+.046*sin(theta*4)*v;
     z=(.147+v*.11)*cos(theta)+d*wind*(.61+.6*v)+.082*sin(u*19+phase)*v
    }else if(kind==='hair'){
     x=side*j*.006+u*width*(1-v*.992)+.087*w*v+side*d*(.032+.007*j)-p.bank*v*.19-.322*v*v-.149*sin(v*5-t*4)*v+.051*v*sin(phase+t*4)+v*.039*sin(t*5-v*8+phase);
     y=.087-d*(.67-.31*wind)+v*v*.073*w+.012*cos(u*5)*(1-v*.99)+.068*v*sin(v*5-t*3+j*.11);
     z=.082+d*(.64+.31*wind)+.024*cos(u*4)*(1-v*.983)+.022*w+.027*v*sin(t*3+j)
    }else{
     x=.02+side*(.037+.212*d)+.19*w*v-p.bank*v*.45-.43*v*v;
     const twist=d*4+t*3.48+phase*.3;
     const edge=width*u*(1-.45*v**4);
     x+=edge*sin(twist)*.67;
     y=.092+edge*(.77+.23*cos(twist))+.128*w-.075*v;
     z=.1+.95*d+edge*sin(twist)+.025*ramp(.93,1,v)*abs(u*2)
    }
    a.setXYZ(i*(nx+1)+k,x,y,z)
   }
  }
  a.needsUpdate=true;fabric.computeVertexNormals()
 }
}
function modelRider(){
 brocade=gloss(0xd5e6ed,{map:suitMaps[0],side:G.DoubleSide,bumpMap:suitMaps[0],bumpScale:.008,shininess:28,specular:0x86735e});
 for(let s of [-1,1]){
  clothStrip(torso,'coat',s,.78,.23,1.14,0x144055,s*1.9);
  clothStrip(head,'ribbon',s,1,.035,s===1?1.28:1.55,0xb9291d,s*2);
  for(let j=0;j<12;j++)clothStrip(head,'hair',s,j,.012+rng(j+5)*.036,.83+.22*rng(j+18),[0x100e1a,0x241c27,0x171424][j%3],j*.35+s*1.61);
 }
 ell(head,trim,0,.082,.093,.069,.016,.034);
 ell(head,jade,0,.081,.12,.019,.016,.012);
 const buckle=root(torso,0,.103,-.169);
 ell(buckle,trim,0,0,0,.061,.041,.013);
 ell(buckle,jade,0,0,-.011,.042,.033,.011);
 for(let s of [-1,1]){
  const arm=arms[s===1?1:0],details=new Batch();
  for(let j=0;j<3;j++){
   let panel=surface(32,8,(u,v)=>{
    let a=(u-.5)*3.62;
    let radius=.098-.021*v+.014*sin(Math.PI*v);
    let y=.012-.045*j-.063*v-.025*cos(a)+.01*cos(a*5)*(1-v);
    return [s*(radius*cos(a)+.036+.022*j),y,-.028+.118*sin(a),C(v>.88||u<.032||u>.968?0xe3b165:v<.14?0xb17936:j===1?0x125260:0x092c38)]
   });
   mesh(arm,panel,textile);
   for(let i=0;i<9;i++){
    let a=(i-4)*.38;
    details.put(ico,0xf0be79,s*(.102*cos(a)+.036+.022*j),-.018-.045*j-.025*cos(a),-.028+.118*sin(a),.005,.006,.005)
   }
  }
  details.finish(arm);
  for(let j=0;j<3;j++){
   let pts=[V(s*.037,0,0),V(s*.085,-.05-.028*j,.003),V(s*.17,-.038-.018*j,.047),V(s*.19,0,.107)];
   tube(buckle,trim,pts,.0026,21,5)
  }
  ell(buckle,jade,s*.094,-.13,.014,.015,.028,.01);
 }
 // A faceted jade flying blade, luminous edges and swept gold fittings.
 let blade=surface(8,8,(u,v,i,k)=>{
  let r=[.003,.078,.132,.142,.153,.148,.155,.18,.138][i];
  return [sin(u*TAU)*r,-.04+cos(u*TAU)*.043,-2.47+v*3.38,C(k%4===0?0xfafaea:k%2?0x36dccc:0x136577)]
 });
 mesh(swordRig,blade,textile);
 for(let s of [-1,1]){
  tube(swordRig,flat(0x99fff7),[V(0,-.042,-2.47),V(s*.132,-.042,-1.6),V(s*.162,-.042,.85)],.016);
  tube(swordRig,trim,[V(0,-.05,.99),V(s*.195,-.026,.91),V(s*.33,.019,.69)],.038);
  rod(swordRig,trim,V(.15*s,-.04,.91),V(.33*s,.019,.69),.065,.004)
 }
 rod(swordRig,ink,V(0,-.04,.9),V(0,-.04,1.55),.064);
 for(let j=0;j<7;j++)ell(swordRig,trim,0,-.04,.99+j*.09,.069,.069,.019);
 ell(swordRig,trim,0,-.04,1.58,.087,.081,.143);ell(swordRig,jade,0,.009,.913,.092,.05,.091);
 ell(swordRig,aura,0,-.056,-.44,.196,.075,2.07)
 dressRider();
 for(let s of [-1,1])modelWing(s)
}

function modelWing(s){
 const shoulder=root(torso,s*.14,.331,.105),elbow=root(shoulder,.77,.48,.16);
 shoulder.scale.x=s;
 const pinions=[],wind=s<0;
 const dark=wind?0x0b4958:0x241f6c,mid=wind?0x15af9e:0x596dde;
 const pearl=wind?0xf0fff2:0xe5f2ff,gold=0xf8ca76;
 const quill=shader(`
  varying vec3 N,eye,tint;varying vec2 st;
  void main(){
   vec4 p=modelMatrix*vec4(position,1.);st=uv;tint=color;
   eye=cameraPosition-p.xyz;N=mat3(modelMatrix)*normal;
   gl_Position=projectionMatrix*viewMatrix*p;
  }`,noiseGL+`
  varying vec3 N,eye,tint;varying vec2 st;
  uniform float time,windSide;
  uniform sampler2D silk;
  void main(){
   vec3 n=normalize(N),v=normalize(eye);
   float h=st.y,x=abs(2.*st.x-1.);
   float rim=pow(1.-abs(dot(v,n)),2.);
   vec3 fiber=texture2D(silk,st).rgb;
   float vein=h*54.-x*3.26+x*x*.67;
   float part=sin(vein*6.2832+noise(st*84.)*.61);
   float fine=1.-smoothstep(.13,.76,fwidth(vein));
   float shaft=(1.-smoothstep(.018,.041+min(.076,.21*fwidth(x)),x))*(1.-smoothstep(.55,.99,h));
   float light=.87+.13*sin(h*12.+time*1.93+st.x*.45);
   vec3 c=pow(tint,vec3(.45455))*(.84+fiber.g*.32+part*fine*.074)*light;
   vec3 jewel=mix(vec3(.15,.28,.91),vec3(.018,.72,.61),windSide);
   c=mix(c,jewel+.09*light,.36*(1.-smoothstep(.57,1.,h)));
   c+=mix(vec3(.08,.14,.33),vec3(.02,.29,.23),windSide)*smoothstep(.21,.96,h);
   c+=vec3(.09,.17,.22)*rim;
   vec3 gild=vec3(1.,.824,.476);
   float chevron=abs(fract(h*4.-x*.35)-.5);
   float scroll=abs(x-.51-.23*sin(h*24.+x*1.5));
   float band=mix(chevron,scroll,windSide);
   float inlay=(1.-smoothstep(.007,.019+min(.05,fwidth(band)*.38),band))*smoothstep(.0,.24,h)*(1.-smoothstep(.46,.71,h));
   float trim=smoothstep(.92,.995,x)*(1.-smoothstep(.46,.89,h));
   c=mix(c,gild,clamp(shaft+inlay*.71+trim*.32,0.,1.));
   c+=vec3(.25,.33,.39)*pow(max(0.,sin(h*7.1-time*2.24)),6.)*smoothstep(.53,.96,h);
   gl_FragColor=vec4(c,1.);
  }`,{silk:{value:suitMaps[3]},windSide:{value:+wind}},{vertexColors:true,side:G.DoubleSide});
 // Separate primaries, secondaries and overlapping coverts. The raised
 // rachis and notches affect the silhouette even in the water reflection.
 function feather(parent,i,j,base,tip,width,primary){
  const a=atan2(tip.y-base.y,tip.x-base.x),segments=primary?44:27;
  const cutout=.49+.38*rng(i*77+j);
  const geometry=surface(14,segments,(u,v,k)=>{
   const h=v**.81,f=abs(2*u-1),b=sin(h*Math.PI)**.78*width;
   const p=base.clone().lerp(tip,v);
   const notch=(k+i*3+j*2+(u<.5?0:3))%9===1&&v>.22&&v<.97;
   const vane=(u-.5)*2*b*(f>.96&&notch?cutout:1)*(u<.5?.95:1.07);
   const bow=sin(v*Math.PI);
   p.x+=sin(a)*vane-.046*bow;
   p.y-=(primary?.194:.061)*bow+cos(a)*vane;
   p.z+=b*(.42*(1-f*f)+.107*exp(-f*29))+.057*bow+.018*sin(2*v+i*.57)+.018*(u-.5);
   const c=C(dark).lerp(C(mid),clamp(.12+(j?.63:.9)*v+.23*f));
   const t=clamp((pow(v,1.22)+f*.19)*(j===2?.69:j===1?.87:1));
   c.lerp(C(pearl),pow(t,2));
   if(f<.09)c.lerp(C(gold),.56);
   if(v>.923)c.lerp(C(0xf6fffb),.76);
   return [p.x,p.y,p.z,c]
  });
  const m=mesh(parent,geometry,quill);pinions.push(m)
 }
 for(let j=0;j<3;j++)for(let i=0;i<15;i++){
  const t=i/14;
  const base=V(.02+t*.89,.019+.26*t,.048+.126*t+.064*j);
  const tip=V(.29+t*2.15,-1.19+t*1.43+t*t*1.1,.96+.37*t);
  tip.lerp(base,[0,.173,.415][j]);
  tip.y+=sin(t*Math.PI)*(.08*sin(j+t*8.7)+.037*cos(i*3.13));
  tip.z+=j*.139;
  feather(elbow,i,j,base,tip,[.145,.131,.109][j],true)
 }
 for(let j=0;j<2;j++)for(let i=0;i<12;i++){
  const u=i/11;
  const base=V(.04+.77*u,.023+.436*u,.116+.139*u+.074*j);
  const tip=V(.238+.97*u,-.314+.49*u-.17*sin(u*Math.PI),.485+.41*u);
  tip.lerp(base,j*.23);tip.z+=.157*j;
  feather(shoulder,i,j+1,base,tip,.091-j*.011,false)
 }
 const joint=new Batch(),crest=new Batch();
 const metal=gloss(0xffffff,{side:G.DoubleSide,vertexColors:true,shininess:65,specular:0xdbd3b6});
 const tourmaline=wind?0x1a9f8f:0x6462c5;
 const vein=(b,p,r,c=gold)=>b.put(new G.TubeGeometry(new G.CatmullRomCurve3(p),26,r,6,false),c,0,0,0);
 const rail=(u,y,z)=>V(.79*u,.435*u+y+.037*sin(Math.PI*u),.202+.137*u+z);
 for(let j=0;j<5;j++){
  const q=Array.from({length:9},(_,i)=>rail(i/8,(j-2)*.035,.032-.009*abs(j-2)));
  vein(joint,q,j%2?.034:.013,j%2===0?gold:dark)
 }
 for(let i=0;i<14;i++){
  const t=(i+.5)/14,o=rail(t,0,.067);
  joint.put(ico,i%3?gold:tourmaline,o.x,o.y,o.z,.024,.032,.021);
  vein(joint,[rail(t-.034,.061,.022),rail(t,-.003,.075),rail(t+.021,-.066,.027)],.0053,pearl)
 }
 for(let j=0;j<3;j++)vein(crest,[V(-.12,.046,.36+j*.016),V(.31,.24-j*.037,.325),V(.98,.39-j*.036,.412),V(1.41,.66,.62)],.022-j*.004,j%2?tourmaline:gold);
 // Concentric metal and jade fittings with wind scrolls or angular spurs.
 for(let j=0;j<10;j++){
  const a=TAU*j/10;
  const point=(phi,r,h)=>V(.009+r*cos(a+phi),.024+r*sin(a+phi),.39+h);
  const tip=point(.47,.26+.037*sin(3*a),.013);
  for(const side of [-1,1]){
   const p=[point(0,.087,.043),point(.13*side,.157,.032),point(.26+.101*side,.205,.021),tip];
   if(wind)vein(crest,p,.0067);
   else for(let k=1;k<p.length;k++)crest.bar(gold,p[k-1],p[k],.0063)
  }
  const gem=point(.14,.147,.055);
  crest.put(ico,pearl,gem.x,gem.y,gem.z,.016,.016,.019)
 }
 for(const [r,h,z,color] of [[.149,.053,.359,dark],[.131,.043,.391,gold],[.106,.041,.42,tourmaline],[.067,.038,.445,gold]]){
  crest.put(ballGeo,color,.009,.024,z,r,r,h)
 }
 ell(elbow,flat(wind?0xbdffe3:0xd7dbff),.009,.024,.481,.046,.057,.032);
 joint.finish(shoulder,metal);crest.finish(elbow,metal);
 const tip=root(elbow,2.436,1.32,1.3);
 wings.push({s,shoulder,elbow,pinions,tip});
}
function pose(p,t){
 flight.position.copy(p.pos);flight.quaternion.copy(p.avatar);
 flight.rotateZ(p.bank+p.roll);
 body.position.y=p.spread*.235+.022*sin(t*4);
 body.rotation.x=-.12*p.spread;
 torso.rotation.x=-.09-.22*p.boost-.16*p.spread+.039*sin(t*3.5);
 const {hand,lift,seal,slice}=swordArts.gesture;
 torso.rotation.y=.24*(1-p.spread)+p.bank*.38+.21*hand-.53*lift+.62*slice;
 torso.rotation.x+=.17*lift-.27*slice;
 head.rotation.x=-torso.rotation.x*.65+.025*sin(t*1.7);
 head.rotation.y=-torso.rotation.y*.88-p.lookSide;
 swordRig.scale.setScalar(max(.001,1-p.spread));swordRig.visible=p.spread<.99;
 for(let i=0;i<2;i++){
  let s=i*2-1;
  arms[i].rotation.z=s*(-.17+.23*p.boost+.52*p.spread+.055*sin(t*3+s))+p.bank*.29;
  arms[i].rotation.x=-.14-.48*p.spread+s*.18;
  forearms[i].rotation.x=.41-.3*p.spread+s*.21+.035*sin(t*3.2);
  forearms[i].rotation.z=-s*(.14+.12*p.boost);
  legs[i].rotation.x=-.015-.37*p.spread+s*.18*p.spread;legs[i].rotation.z=s*.006;
  const send=i?max(hand,slice):0;
  const rise=i?lift:.32*lift;
  const acting=max(send,rise,seal);
  arms[i].rotation.x=mix(arms[i].rotation.x,1.14+rise*1.13-.25*seal-(i?.19*slice:0),acting);
  arms[i].rotation.z=mix(arms[i].rotation.z,s*(-.53+.32*rise+.075*seal),acting);
  forearms[i].rotation.x=mix(forearms[i].rotation.x,.33+seal*.66+.12*rise,acting);
  forearms[i].rotation.z=mix(forearms[i].rotation.z,-s*(.29+.47*seal),acting);
  let {shoulder,elbow,pinions}=wings[i];
  shoulder.visible=p.spread>.02;
  if(!shoulder.visible)continue;
  const w=p.wingBeat,spread=p.spread,force=p.wingEffort,stroke=1+.22*force;
  shoulder.scale.set(s*spread,spread,spread);
  shoulder.rotation.z=s*(.165*stroke*sin(w)-.12+.097*force)+p.bank*.24;
  shoulder.rotation.y=-s*((1-spread)*1.45+.152*force+.086*stroke*cos(w));
  elbow.rotation.z=.194*stroke*sin(w-.86)-.094;
  elbow.rotation.y=-.154*force+.126*stroke*sin(w-.28);
  pinions.forEach((m,j)=>{m.rotation.z=.055*stroke*sin(w-1.4-j%15*.053)-.17*(1-spread);m.rotation.y=.06*stroke*cos(w-(j%15)*.069)-force*.081});
 }
 gesturePose(swordArts.gesture,t);portraitPose(p,t);flutter(p,t);flight.updateMatrixWorld(true)
}

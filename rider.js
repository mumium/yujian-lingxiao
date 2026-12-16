function joint(parent,x=0,y=0,z=0){const b=new G.Bone();if(parent)parent.add(b);b.position.set(x,y,z);return b}
const flight=root(dynamic),body=root(flight),hips=joint(),torso=joint(hips,0,.94,0),head=joint(torso,0,.605,0),forearms=[];
const ink=gloss(0x101733),jade=gloss(0x117074),trim=gloss(0xe9ac56,{shininess:68,specular:0xffdeb0,emissive:0x4f2705}),
 silk=gloss(0xe9f4db),hair=gloss(0x100d1a,{specular:0x313342,shininess:42}),skin=gloss(0xf6bc93),sash=gloss(0xc42b21),boot=gloss(0x19152b);
const swordRig=root(flight),arms=[],legs=[],wings=[],cloth=[],strands=[];
const aura=flat(0x7effef,{transparent:true,blending:G.AdditiveBlending,depthWrite:false,opacity:.49,side:G.DoubleSide});
let brocade,plume;
const textile=gloss(0xffffff,{side:G.DoubleSide,vertexColors:true,shininess:48});
function clothStrip(group,kind,side,j,width,length,base,phase){
 const gown=kind==='coat',lock=kind==='hair',nx=gown?38:8,ny=gown?34:26;
 const fabric=surface(nx,ny,(u,v,i,k)=>{
  const t=abs(u-.5)*2;
  let col=base;
  if(gown){
   if(k===0||k===nx||i===ny||i===ny-2&&k%2===1||i>10&&abs((k-10)*.33)<.36&&i%2===0)col=0xe2af53;
   else if(t>.82||i>=ny-1)col=0x106b78
  }else if(!lock&&t>.97)col=0xffcf76;
  return [u,v,0,C(gown?0xffffff:col)]
 });
 let m=mesh(group,fabric,gown?brocade:textile);m.frustumCulled=false;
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
     y=.092+width*u*(.68+.32*cos(d*4+t*5))+.128*w-.075*v;z=.1+.95*d+u*width*sin(d*4+t*5)
    }
    a.setXYZ(i*(nx+1)+k,x,y,z)
   }
  }
  a.needsUpdate=true;fabric.computeVertexNormals()
 }
}
function modelRider(){
 plume=gloss(0xffffff,{map:suitMaps[3],vertexColors:true,side:G.DoubleSide,bumpMap:suitMaps[3],bumpScale:.018,shininess:50,specular:0x8bbade});
 brocade=gloss(0xd5e6ed,{map:suitMaps[0],side:G.DoubleSide,bumpMap:suitMaps[0],bumpScale:.008,shininess:28,specular:0x86735e});
 for(let s of [-1,1]){
  for(let j=0;j<9;j++){
   const path=[V(s*(.001+j*.002),.194,-.117),V(s*(.059+j*.001),.163,-.119),V(s*(.071+j*.001),.088,-.091),V(s*.081,.035,-.054),V(s*(.077+j*.002),-.018,.033),V(s*(.083+j*.005),-.087,.13+j*.013)];
   tube(head,j%3?hair:ink,path,.0035+j*.0004,22,6)
  }
  clothStrip(torso,'coat',s,.78,.23,1.14,0x144055,s*1.9);
  clothStrip(head,'ribbon',s,1,.029,s===1?1.28:1.55,0xd72d16,s*2);
  for(let j=0;j<12;j++)clothStrip(head,'hair',s,j,.012+rng(j+5)*.036,.83+.22*rng(j+18),[0x100e1a,0x241c27,0x171424][j%3],j*.35+s*1.61);
 }
 // The lining covers the gap below the hat, with a jade cord at the nape.
 ell(head,hair,0,.186,-.026,.092,.067,.102);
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
    let radius=.112-.021*v+.021*sin(Math.PI*v);
    let y=.078-.045*j-.065*v-.052*cos(a)+.017*cos(a*5)*(1-v);
    return [s*(radius*cos(a)+.047+.025*j),y,.132*sin(a),C(v>.88||u<.032||u>.968?0xe3b165:v<.14?0xb17936:j===1?0x125260:0x092c38)]
   });
   mesh(arm,panel,textile);
   for(let i=0;i<9;i++){
    let a=(i-4)*.38;
    details.put(ico,0xf0be79,s*(.116*cos(a)+.046+.025*j),.045-.045*j-.052*cos(a),.134*sin(a),.007,.009,.007)
   }
  }
  details.finish(arm);
  for(let j=0;j<3;j++){
   let pts=[V(s*.037,0,0),V(s*.085,-.05-.028*j,.003),V(s*.17,-.038-.018*j,.047),V(s*.19,0,.107)];
   tube(buckle,trim,pts,.0026,21,5)
  }
  ell(buckle,jade,s*.094,-.13,.014,.015,.028,.01);
 }
 const brim=mesh(head,new G.TorusGeometry(.247,.0026,7,90),trim,0,.171,-.024);brim.rotation.x=Math.PI/2;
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
 for(let s of [-1,1])modelWing(s)
}

function modelWing(s){
 const shoulder=root(torso,s*.14,.331,.105),elbow=root(shoulder,.77,.48,.16);
 shoulder.scale.x=s;
 const pinions=[];
 for(let j=0;j<3;j++){
  const dark=j===2;
  for(let i=0;i<15;i++){
   let t=i/14;
   let base=V(.032+t*.89,.024+.26*t,.048+.12*t+.045*j);
   let tip=V(.37+t*2.08,-1.17+t*1.4+t*t*1.14,.95+.38*t);
   tip.lerp(base,.244*j);
   const geoFeather=surface(14,33,(u,v)=>{
    let f=abs(2*u-1),b=sin(v**.72*Math.PI)**.74*(.141-.021*j);
    let pt=base.clone().lerp(tip,v);
    let a=atan2(tip.y-base.y,tip.x-base.x);
    let notch=(Math.floor(v*33+i*3)%7===1&&v>.25)?.68:1;
    let width=(u-.5)*2*b*(f>.97?notch:1);
    pt.x+=sin(a)*width;pt.y+=-.19*sin(v*Math.PI)-cos(a)*width;
    pt.z+=b*(1-f)*.34+.046*sin(v*Math.PI)+.046*t;
    const from=s<0?(dark?0x0c504e:0x188072):(dark?0x281856:0x3b42ae);
    const to=s<0?(dark?0x71f9c4:0xd2ffec):(dark?0x9caaff:0xc6e8ff);
    let col=C(from).lerp(C(to),clamp(pow(v,.98)+.14*f));
    if(f<.1||f>.98)col=C(dark?0xffd97c:0xd7fbff);
    if(v>.87)col.lerp(C(0xffffff),.79);
    return [pt.x,pt.y,pt.z,col]
   });
   let m=mesh(elbow,geoFeather,plume);pinions.push(m)
  }
 }
 const points=[V(-.06,-.057,.042),V(.28,.143,.135),V(.77,.458,.17)];
 tube(shoulder,trim,points,.075);
 tube(shoulder,jade,points.map(p=>p.clone().add(V(0,.018,.032))),.066);
 for(let i=0;i<7;i++)ell(shoulder,trim,.108*i,.064*i,.136+i*.015,.086,.043,.054).rotation.z=.69;
 for(let i=0;i<3;i++){
  let base=V(-.09,.018,.21+i*.036);
  tube(elbow,i%2?jade:trim,[base,V(.34,.139+i*.026,.26),V(.98,.337,.33),V(1.45,.69,.5)],.031-i*.008)
 }
 ell(elbow,trim,.04,.014,.238,.127,.141,.071);ell(elbow,flat(s<0?0x9bffcd:0xc4aeff),.045,.018,.293,.063,.093,.042);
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
 torso.rotation.y=.24*(1-p.spread)+p.bank*.38+.21*hand-.38*lift+.46*slice;
 torso.rotation.x+=.12*lift-.21*slice;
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
  arms[i].rotation.x=mix(arms[i].rotation.x,1.14+rise*.92-.25*seal,acting);
  arms[i].rotation.z=mix(arms[i].rotation.z,s*(-.53+.32*rise+.075*seal),acting);
  forearms[i].rotation.x=mix(forearms[i].rotation.x,.33+seal*.66+.12*rise,acting);
  forearms[i].rotation.z=mix(forearms[i].rotation.z,-s*(.29+.47*seal),acting);
  let {shoulder,elbow,pinions}=wings[i];
  shoulder.visible=p.spread>.02;
  if(!shoulder.visible)continue;
  let w=t*(4.7+p.boost*1.3),spread=p.spread;
  shoulder.scale.set(s*spread,spread,spread);
  shoulder.rotation.z=s*(.18*sin(w)-.12+.31*p.boost)+p.bank*.24;
  shoulder.rotation.y=-s*((1-spread)*1.45+.24*p.boost+.08*cos(w));
  elbow.rotation.z=.21*sin(w-.86)-.094;
  elbow.rotation.y=-.27*p.boost+.147*sin(w-.28);
  pinions.forEach((m,j)=>{m.rotation.z=.055*sin(w-1.4-j%15*.053)-.17*(1-spread);m.rotation.y=.06*cos(w-j*.14)-p.boost*.12});
 }
 flutter(p,t);flight.updateMatrixWorld(true)
}

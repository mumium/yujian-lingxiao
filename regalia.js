// Tailored pieces attach to the same skeleton as the woven robe. Baked
// ornaments share draw calls. Only the cuffs, hands and hanging silk move.
function dressRider(){
 const damask=new G.MeshStandardMaterial({map:suitMaps[0],side:G.DoubleSide,roughness:.71,metalness:.19,
  color:0xc4e1e6,bumpMap:suitMaps[0],bumpScale:.007});
 const satin=gloss(0x123e4b,{side:G.DoubleSide,shininess:43,specular:0x486982});
 const lacquer=gloss(0x101e2e,{side:G.DoubleSide,shininess:42,specular:0x455774});
 const golden=0xe0ae63,light=0xfce3a2;
 const batchMat=gloss(0xffffff,{side:G.DoubleSide,vertexColors:true,shininess:56,specular:0xafa174});
 function cord(batch,curve,r,color=golden,n=24){
  const g=new G.TubeGeometry(new G.CatmullRomCurve3(curve),n,r,6,false);
  batch.put(g,color,0,0,0)
 }
 function loop(n,point){return Array.from({length:n+1},(_,j)=>point(j*TAU/n))}
 function line(n,point){return Array.from({length:n+1},(_,j)=>point(j/n))}
 function collar(a,v){
  const h=cos(a);
  const r=.071+.07*v+.01*v*v;
  return V(r*sin(a),.608-.072*v-.012*h-(.023+.07*v)*max(0,1-abs(sin(a))*.92)*max(h,0),-.018-(r-.018+.012*v)*h)
 }
 const trimwork=new Batch();
 mesh(torso,surface(74,18,(u,v)=>collar(TAU*u,v).toArray()),satin);
 for(const [t,r,col] of [[0,.0032,0xeaced3],[.09,.003,0xd1ac6f],[.84,.004,light],[.91,.002,golden],[1,.005,0x0b242a]]){
  cord(trimwork,loop(44,a=>collar(a,t)),r,col,60)
 }
 for(let s of [-1,1]){
  for(let j=0;j<6;j++){
   const a=.197+j*.315;
   cord(trimwork,line(10,u=>collar((a+.22*u+.054*sin(Math.PI*u*2))*s,.16+.62*u)),.0015,j%2?0xc69448:0x57a59d)
  }
  for(let j=0;j<3;j++){
   const pt=line(26,u=>V(s*(.117+.109*u+.021*j),.537-.047*u-.021*j-.026*sin(u*Math.PI),
    -.109+.216*u-.053*sin(u*Math.PI)));
   cord(trimwork,pt,.004,j===1?light:golden)
  }
 }
 // Overlapping brocade yoke. Raised cloud scrolls follow the folds over both shoulders.
 const yoke=(a,v)=>{
  const r=.099+.151*v,front=max(0,cos(a));
  const scallop=.007*cos(12*a)*v*v;
  return V(r*sin(a),.574-.077*v-.027*v*v-.098*front**5+scallop,
   -.011-(.076+.077*v)*cos(a))
 };
 mesh(torso,surface(96,14,(u,v)=>yoke(u*TAU,v).toArray()),damask);
 for(const v of [.38,.43,.93,1])cord(trimwork,loop(96,a=>yoke(a,v)),v===1?.0036:.0019,v===.43?light:golden,112);
 for(let j=0;j<24;j++){
  const base=TAU*j/24;
  cord(trimwork,line(24,u=>{
   const a=u*TAU*1.09;
   return yoke(base+.16*u+.062*u*sin(a),.71-.202*u*cos(a))
  }),.00145,j%2?light:golden,24)
 }
 // A recessed jade disc set in a pierced sunburst clasp.
 for(const [rx,ry,z,r,col] of [[.055,.037,-.176,.0027,light],[.044,.032,-.182,.0022,golden],
  [.029,.025,-.188,.002,light],[.012,.012,-.191,.0016,golden]]){
  cord(trimwork,loop(36,a=>V(rx*cos(a),.103+ry*sin(a),z)),r,col,44)
 }
 for(let j=0;j<12;j++){
  const a=j*TAU/12;
  cord(trimwork,line(18,u=>{
   const angle=a+.21*sin(u*TAU),r=.012+.017*sin(Math.PI*u);
   return V(r*cos(angle),.103+.86*r*sin(angle),-.192+.003*u)
  }),.0012,light,19);
  trimwork.put(ico,0x69d9be,.05*cos(a),.103+.035*sin(a),-.18,.0036,.0036,.0036)
 }
 trimwork.put(ico,0x79ebd2,0,.103,-.192,.009,.009,.005);
 for(const s of [-1,1]){
  const strand=line(24,t=>V(s*(.127+.081*t+.009*sin(t*TAU)),.117-.25*t,-.121-.074*t*t));
  cord(trimwork,strand,.0023,golden);
  for(let j=0;j<6;j++)trimwork.put(ballGeo,j%2?light:0x158477,...strand[4*j+2].toArray(),.006,.007,.006);
  const p=strand[24];
  trimwork.put(ico,0x22877a,...p.toArray(),.018,.036,.014);
  for(let j=-3;j<=3;j++)cord(trimwork,line(8,u=>p.clone().add(V(.009*sin(2.7*u)+j*.005*u,-.032-.113*u,.025*u*u))),.0025,j===0?golden:0x7b1f28,10)
 }
 trimwork.finish(torso,batchMat);
 // Overlapping fluted panels extend the split robe past the knee. They
 // swing independently on the thigh bones, leaving space for the feet.
 for(let i=0;i<2;i++){
  const side=i*2-1,leg=legs[i],ornaments=new Batch();
  const panel=(a,v)=>{
   const fold=sin(a*9+v*v*2.4)*.012+.007*cos(a*5);
   const radius=.094+.056*v+fold*v;
   const y=.054-v*(.672+.046*cos(a*3+.9)+.054*sin(a*.5));
   const x=side*(-.038+sin(a)*radius+.069*v);
   const z=-.021+side*v*v*.15-(radius+.037)*cos(a)+.072*v*v;
   return V(x,y,z)
  };
  mesh(leg,surface(65,26,(u,v)=>panel(TAU*u,v).toArray()),damask);
  for(const v of [.87,.923,.984,1]){
   cord(ornaments,loop(66,a=>panel(a,v)),v===.923?.006:.003,v===.923?0x1e8885:golden,80)
  }
  for(let j=0;j<16;j++){
   const a=j*TAU/16;
   cord(ornaments,[panel(a,.889),panel(a+.17,.954),panel(a+.36,.889)],.0027,light,12)
  }
  const shin=root(leg,-side*.023,-.646,side*.16);
  const shaft=(a,v)=>V(sin(a)*(.064+.018*v),-.147+v*.263,cos(a)*(.069+.017*v)-.021);
  mesh(shin,surface(36,12,(u,v)=>shaft(TAU*u,v).toArray()),lacquer);
  for(let j=0;j<6;j++){
   const y=.126+j*.132;
   const band=loop(22,a=>shaft(a,y+.045*sin(a*2)));
   tube(shin,j===0||j===5?trim:jade,band,.0033,32)
  }
  ornaments.finish(leg,batchMat);
  const arm=arms[i],fore=forearms[i],metal=new Batch();
  // A shaped mantle covers the shoulder joint, including the skin
  // between the torso and the raised arm when the rider makes a seal.
  const mantle=new Batch();
  const mantlePoint=(a,v,bias=0)=>{
   const cs=cos(a),sn=sin(a),t=.021+v*(1.93+.12*cos(4*a)-.24*sn);
   const flute=.0024*cos(a*14-.53*v)*v+bias;
   const depth=.124+flute,wide=.122+flute;
   return V(side*(.004+wide*sn*sin(t)-.022*(1-v)),
    .036+.123*cos(t)-.016*sn-.016*v*v*max(0,cs)**12,
    -.018-depth*cs*sin(t))
  };
  const surfacePiece=surface(84,25,(u,v)=>{
   const a=TAU*u,p=mantlePoint(a,v);
   const hue=v>.93?0x0b2833:v>.83?0x154857:cos(a*14-.53*v)>.46?0x1d5862:0x103543;
   return [p.x,p.y,p.z,C(hue)]
  });
  mesh(arm,surfacePiece,textile);
  for(const [v,w,col] of [[.25,.0023,light],[.77,.0018,golden],[.86,.0024,0x51a398],[.99,.0043,golden]]){
   cord(mantle,loop(76,a=>mantlePoint(a,v,.0015)),w,col,90)
  }
  for(let j=0;j<14;j++){
   const a=j*TAU/14;
   for(const sign of [-1,1]){
    const leaf=line(11,u=>mantlePoint(a+.041*u+sign*.18*sin(u*Math.PI)*(.71+.25*u),.22+.55*u,.002));
    cord(mantle,leaf,.00161,j%2?0xcc9a4c:light,16);
   }
   const base=mantlePoint(a+.024,.491,.003);
   mantle.put(ico,0x87ddbc,base.x,base.y,base.z,.0069,.0108,.0069);
   const stud=mantlePoint(a,.934,.0015);
   mantle.put(ico,golden,stud.x,stud.y,stud.z,.0049,.0049,.0049)
  }
  mantle.finish(arm,batchMat);
  // Sliding elbow sleeves and flared cuffs, hemmed in gold-thread piping.
  const jointAt=(a,v)=>{
   const r=.08+.026*sin(v*2.64)+.005*cos(a*6+v);
   return V(side*(.069+.106*v)+r*sin(a),-.082-.229*v,-.006+r*cos(a))
  };
  mesh(arm,surface(42,18,(u,v)=>jointAt(u*TAU,v).toArray()),satin);
  const cuff=(a,v)=>{
   const r=.088-.031*v+.019*sin(v*2.8)+.006*cos(a*9+v);
   return V(side*(.018+v*.104)+sin(a)*r,.044-.248*v-.036*cos(a)*v,-.018-.107*v+cos(a)*r)
  };
  mesh(fore,surface(54,24,(u,v)=>cuff(u*TAU,v).toArray()),damask);
  for(let v of [.07,.16,.73,.795,.922,1]){
   cord(metal,loop(42,a=>cuff(a,v)),v===.795?.012:.0037,v===.795?0x174c57:golden,52)
  }
  for(let j=0;j<12;j++){
   const a=j*TAU/12,q=cuff(a,.804);
   metal.put(ico,j%2?0xeab277:0x53d1c9,q.x,q.y,q.z,.009,.011,.009);
   cord(metal,[cuff(a,.63),cuff(a+.24,.747),cuff(a+.5,.63)],.0023,light,12)
  }
  metal.finish(fore,batchMat);
  handRig(fore,side,cuff(0,1).lerp(cuff(Math.PI,1),.5))
 }
 // A narrow front stole with scalloped edging and a carnelian drop.
 const sashDetail=new Batch();
 const stole=(u,v)=>{
  const x=.112*(u-.5)*(.86+.14*cos(v*6))+.039*sin(v*4);
  const y=.049-.675*v+.074*abs(u-.5)*v;
  return V(x,y,-.191-.101*v+.011*sin(u*9-v*4))
 };
 mesh(hips,surface(18,44,(u,v)=>stole(u,v).addScaledVector(UP,.921).toArray()),damask);
 for(const u of [0,.065,.935,1])cord(sashDetail,line(27,v=>stole(u,v).addScaledVector(UP,.921)),.003,golden);
 sashDetail.finish(hips,batchMat)
}
function handRig(parent,side,wrist){
 const palm=root(parent,wrist.x,wrist.y,wrist.z);
 const bronzed=gloss(0xc79570,{emissive:0x251411,specular:0x433b35,shininess:23,vertexColors:true});
 const flesh=new Batch(),tint=0xfff9ec;
 flesh.put(ballGeo,tint,0,-.035,0,.024,.061,.047);
 flesh.put(ballGeo,tint,0,.013,0,.031,.054,.034);
 flesh.put(ballGeo,0xd5a580,0,.007,0,.033,.007,.037);
 const thumb=new G.Quaternion().setFromAxisAngle(EAST,.66);
 flesh.put(ballGeo,tint,-side*.013,-.038,-.036,.018,.042,.017,thumb);
 flesh.put(ballGeo,tint,-side*.028,-.065,-.054,.013,.025,.013,thumb);
 flesh.finish(palm,bronzed);
 const fingers=[];
 for(let i=0;i<4;i++){
  const knuckle=root(palm,-side*.003,-.07+(i===3?.011:0),(i-1.5)*.021);
  const length=[.084,.092,.085,.069][i];
  const joint=root(knuckle,0,-.48*length,0);
  const base=new Batch(),end=new Batch();
  base.put(ballGeo,tint,0,-.231*length,0,.0108,.329*length,.0105);
  base.finish(knuckle,bronzed);
  end.put(ballGeo,tint,0,-.179*length,0,.01,.293*length,.0097);
  end.put(ballGeo,tint,-.0016*side,-.377*length,0,.0091,.177*length,.0094);
  end.put(ballGeo,0xffefe5,.0056*side,-.392*length,0,.0022,.011,.0064);
  end.finish(joint,bronzed);
  fingers.push({knuckle,joint})
 }
 const flare=ell(palm,flat(0xb4ffec,{blending:G.AdditiveBlending,transparent:true,depthWrite:false}),0,-.161,-.017,.017,.032,.015);
 sleeveHands.push({palm,side,fingers,flare})
}
function gesturePose(gesture,t){
 for(const {palm,side,fingers,flare} of sleeveHands){
  const sign=max(gesture.seal,side>0?gesture.hand:0);
  const direct=side>0?max(gesture.hand,gesture.slice):0;
  palm.rotation.set(.31+.95*sign-.97*direct,-side*(.05+.79*sign),side*(.18+.36*sign));
  flare.visible=sign>.045;
  flare.material.opacity=sign*(.68+.18*sin(16*t));
  for(let i=0;i<4;i++){
   const {knuckle,joint}=fingers[i];
   knuckle.rotation.x=(1.5-i)*(.061-.047*sign);
   knuckle.rotation.z=-side*(.109+.036*i+.026*sin(1.9*t+i*.47)+sign*(i<2?-.114:1.18));
   joint.rotation.z=-side*(.18+.021*i+sign*(i<2?-.18:1.43))
  }
 }
}

const gateGold=flat(0xffd17a),gateWhite=flat(0xfffbd6);
const gateGeo=new G.TorusGeometry(12,.155,7,96),ringGeo=new G.TorusGeometry(12.8,.052,6,80);
const glowMaterial=(color,power=.74)=>shader(commonVS,commonFS+`
 uniform vec3 hue;uniform float power;
 void main(){
 float f=abs(dot(normalize(n),normalize(w-cameraPosition)));
 gl_FragColor=vec4(hue,power*f*f*(1.-mist()));
 }`,{hue:{value:C(color).convertLinearToSRGB()},power:{value:power}},{blending:G.AdditiveBlending,transparent:true,depthWrite:false});
const ringMist=glowMaterial(0xff982f,.5);
function makeGate(x,y,z,yaw){
 let g=site(x,y,z);
 g.rotation.y=-yaw;
 mesh(g,gateGeo,gateWhite);mesh(g,ringGeo,gateGold);
 mesh(g,new G.TorusGeometry(12,1.04,9,80),ringMist);
 let b=new Batch();
 for(let i=0;i<48;i++){
  let a=i*TAU/48,m=i%6===0?1:.26;
  let pos=V(12.37*sin(a),12.37*cos(a),0);
  b.put(ico,0xffbf44,pos.x,pos.y,0,.56*m,1.62*m,.44*m,new G.Quaternion().setFromAxisAngle(V(0,0,1),-a))
 }
 b.finish(g,lampMat);
 gates.push({g,normal:V(-sin(yaw),0,cos(yaw)),cool:0})
}
const streams=[];
function pipe(group,N,sides,material){
 const geom=surface(sides,N,()=>[0,0,0]),m=mesh(group,geom,material);
 m.frustumCulled=false;
 const att=geom.attributes.position,norm=geom.attributes.normal;
 att.setUsage(G.DynamicDrawUsage);norm.setUsage(G.DynamicDrawUsage);
 const tangent=V(),A=V(),B=V(),axis=V();
 function update(curve,radius){
  for(let i=0;i<=N;i++){
   let v=curve[i];
   tangent.subVectors(curve[min(N,i+1)],curve[max(i-1,0)]).normalize();
   if(!i)axis.copy(abs(tangent.y)>.875?EAST:UP);
   A.crossVectors(tangent,axis).normalize();
   B.crossVectors(A,tangent).normalize();axis.copy(B);
   let r=radius(i/N);
   for(let j=0;j<=sides;j++){
    let a=j*TAU/sides,x=cos(a)*r,y=sin(a)*r;
    const at=i*(sides+1)+j;
    att.setXYZ(at,v.x+A.x*x+B.x*y,v.y+A.y*x+B.y*y,v.z+A.z*x+B.z*y);
    norm.setXYZ(at,A.x*cos(a)+B.x*sin(a),A.y*cos(a)+B.y*sin(a),A.z*cos(a)+B.z*sin(a))
   }
  }
  att.needsUpdate=norm.needsUpdate=true
 }
 return {m,update}
}
const streamVS=`
 varying vec2 st;varying vec3 axis,eye;
 void main(){
  st=uv;axis=normal;eye=cameraPosition-position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`;
function lightStream(color,idx){
 return shader(streamVS,noiseGL+`
 varying vec2 st;varying vec3 axis,eye;
 uniform float time,opacity,role;
 uniform vec3 hue;
 void main(){
  float t=st.y;
  float facing=abs(dot(normalize(axis),normalize(eye)));
  float a=st.x*6.283+st.y*7.-time*3.;
  float wave=.76+.24*sin(42.*t-time*13.+a);
  float take=1.-smoothstep(.48,.96,t);
  float mask=smoothstep(.35,1.9,length(eye));
  vec3 c=hue;
  if(role<2.||role>10.){
   float plume=fb(vec2(cos(a)+sin(2.*a)*.32,t*8.-time*6.)+vec2(role,2.));
   float current=smoothstep(.14,.95,plume);
   wave*=.19+1.22*current;
   wave*=smoothstep(.03,.86,facing);
   c=mix(c,vec3(.97,1.,1.),.43*current*current);
  }
  gl_FragColor=vec4(c,opacity*pow(1.-t,1.19)*wave*mask*take);
 }`,{hue:{value:C(color).convertLinearToSRGB()},opacity:{value:1},role:{value:idx}},
 {side:G.DoubleSide,depthWrite:false,transparent:true,blending:G.AdditiveBlending,forceSinglePass:true})
}
// Streamlines follow the left elbow and the vortex shed at the feather tips.
const windCurls=Array.from({length:11},(_,i)=>{
 const mat=lightStream(i%3===0?0x60ffd0:0xe2fff5,4);
 return {...pipe(dynamic,54,6,mat),mat,points:Array.from({length:55},()=>V())}
});
function wingWind(p,t,tip,side,up){
 const open=ramp(.31,.87,p.spread),speed=clamp(p.speed/130);
 const swell=max(1-ramp(.05,.7,t-p.wingAt),p.warp?1-ramp(.04,.62,rift.age(p)):0);
 const back=V(0,0,1).applyQuaternion(flight.quaternion);
 const joint=wings[0].elbow.localToWorld(V(.01,.16,.26));
 for(let i=0;i<windCurls.length;i++){
  const {m,points,mat,update}=windCurls[i];
  m.visible=open>.01;
  if(!m.visible)continue;
  const main=i<3,wisp=i>=7;
  const cycle=t*(.71+.46*speed+rng(i+34)*.33)+i*.267;
  const u=cycle%1,phase=i*2.4-t*(2.9+.66*speed);
  const strength=open*(main?.9:.97*sin(Math.PI*u));
  mat.uniforms.opacity.value=strength*(wisp?.94:.86);
  for(let j=0;j<=54;j++){
   const q=j/54,v=main?q:u*.71+q*(wisp?.15:.42);
   const a=phase+v*(6.6+2.1*rng(i+3));
   const d=(.22+.33*v+.18*sin(v*3.14))*(1+i*.046+.46*swell);
   const h=clamp(v*1.8);
   const lat=(.72+speed*.56+1.52*swell)*v*v;
   points[j].lerpVectors(joint,tip,1-(1-h)**2)
     .addScaledVector(side,-lat-.37*d*cos(a))
     .addScaledVector(up,d*.82*sin(a)-v*v*.34)
     .addScaledVector(back,d*cos(a)+v*v*(1.58+speed*3.52+swell*1.1))
  }
  update(points,v=>(wisp?.027:main?.039:.023)*(1+.37*swell)*strength*pow(max(0,sin(v*Math.PI)),.72))
 }
}
function forgeEffects(){
 for(let i=0;i<13;i++){
  let wing=i>10;
  let color=wing?0xabcaff:[0x0bffd0,0x37fcea,0xa4fffb,0x20f6fc,0xffdd93][i%5];
  let mat=lightStream(color,i);
  streams.push({...pipe(dynamic,84,7,mat),mat,wing,i,history:[],curve:Array.from({length:85},()=>V())})
 }
}
const tmpV=V(),tmpA=V();
function clearTrails(){for(let o of streams)o.history=[]}
function flow(p,t,dt){
 lake.material.uniforms.pilot.value.copy(p.pos);
 lake.material.uniforms.course.value.copy(p.motion);
 lake.material.uniforms.intensity.value=clamp(p.speed/52);
 let tips=wings.map(wing=>wing.tip.getWorldPosition(V()));
 let fwd=p.motion,side=EAST.clone().applyQuaternion(flight.quaternion),up=UP.clone().applyQuaternion(flight.quaternion);
 wingWind(p,t,tips[0],side,up);
 let power=clamp(p.speed/23),charge=p.boost+p.hit*.41;
 for(const o of streams){
  let {i,curve,history,mat,wing}=o,s=i%2?1:-1;
  let amp=wing?p.spread:1;
  o.m.visible=amp*power>.03;
  if(!o.m.visible){history.length=0;continue}
  let origin=wing?tips[i%2].clone():p.pos.clone().addScaledVector(fwd,-.51).addScaledVector(side,s*(.023*i)).addScaledVector(up,.03+p.spread*.41+i*.018);
  // A slow frame at full boost can cover more than 12 m. It remains
  // one continuous wake; cuts and area changes clear it explicitly.
  if(history.length&&origin.distanceToSquared(history[0])>max(144,(p.speed*dt*1.6+5)**2))history.length=0;
  if(!history.length)history.push(origin.clone().addScaledVector(fwd,-.32));
  let lead=origin.distanceTo(history[0]);
  if(lead>.18){
   const tail=history[0],pieces=Math.ceil(lead/.38);
   for(let j=1;j<=pieces;j++)history.unshift(tail.clone().lerp(origin,j/pieces));
  }
  if(history.length>80)history.length=80;
  const drawn=min(1,(history.length-1)/12);
  const radius=wing?.12:i===0?.23:i===1?.11:i<5?.02:.009;
  mat.uniforms.opacity.value=(wing?.28:i<2?.48:.67)*amp*power;
  mat.uniforms.hue.value.copy(C(wing?(s<0?0x64ffca:0x9884ff):p.wing?(i%3?0xad83ff:0x4abfff):[0x0affad,0x14ffc6,0xb6fff8,0x08dffc,0xffe39c][i%5])).convertLinearToSRGB();
  for(let j=0;j<=84;j++){
   let u=j/84,k=pow(u,1.38)*min(wing?34:74,history.length-1);
   let d=curve[j],last=history.length-1;
   if(k>=last)d.copy(history[last]).addScaledVector(fwd,-(k-last)*.334);
   else d.lerpVectors(history[Math.floor(k)],history[Math.ceil(k)],k%1);
   let a=u*9.6+t*5+i*2.41;
   let off=(wing?.34:i<2?.26:.26+i*.152)*(1+charge*.36)*u*drawn;
   d.addScaledVector(side,off*(sin(a)*.63+s*.72)).addScaledVector(up,off*(cos(a)*.57+.08));
   d.y=max(.04,d.y)
  }
  o.update(curve,v=>radius*(1-v*.91)*(1+charge*.47)*(wing?min(1,v*14)*(.78+.57*sin(v*8)):1));
  if(wing&&s>0&&history.length>9)thunder.wake(curve,t,i,amp*power*(.44+.64*charge))
 }
 thunder.step(p,t,tips);
 rift.render(p,t);
}
const scratch=new G.Object3D();
const motes=[],sparks=[],petals=[];
function batchParticles(mat,g,count){
 let m=new G.InstancedMesh(g,mat,count);m.frustumCulled=false;m.instanceMatrix.setUsage(G.DynamicDrawUsage);
 dynamic.add(m);return m
}
const dust=batchParticles(flat(0xffedac),ico,440),spray=batchParticles(flat(0xc6f7ff,{transparent:true,opacity:.83}),ico,410);
const flower=batchParticles(gloss(0xff899c,{side:G.DoubleSide}),surface(4,4,(u,v)=>[(u-.5)*sin(v*Math.PI)**.5,v*v*.25,2*v-1]),400);
const rush=batchParticles(flat(0xc2ffff,{transparent:true,opacity:.48,blending:G.AdditiveBlending,depthWrite:false}),ico,156);
let id=0;
function emit(arr,origin,velocity,life,size){
 arr.push({place:origin.clone(),velocity,life,span:life,size,seed:id++})
}
function burst(pos){
 for(let i=0;i<126;i++){
  emit(motes,pos,V().randomDirection().multiplyScalar(6+Math.random()*31),.8,.027+Math.random()*.072)
 }
}
function drawParticles(arr,m,dt,style){
 let n=0;
 for(let i=arr.length-1;i>=0;i--){
  let q=arr[i];q.life-=dt;
  if(q.life<=0||q.place.y<0){arr.splice(i,1);continue}
  if(n>=m.instanceMatrix.count)continue;
  q.place.addScaledVector(q.velocity,dt);
  let k=q.size*clamp(q.life/q.span*3);
  if(style===1)q.velocity.y-=27*dt;
  if(style===2){
   q.velocity.x+=dt*6*sin(T*6+q.seed);
   q.velocity.y-=dt*3.9;
   scratch.rotation.set(q.seed+T*4,T*7+q.seed,T*2);
   scratch.scale.set(k,k,k)
  }else{
   scratch.quaternion.setFromUnitVectors(UP,tmpV.copy(q.velocity).normalize());
   scratch.scale.set(k,k*(style===1?3.9:1.7),k)
  }
  scratch.position.copy(q.place);scratch.updateMatrix();m.setMatrixAt(n++,scratch.matrix)
 }
 m.count=n;m.instanceMatrix.needsUpdate=true
}
function particles(p,t,dt){
 const f=p.motion,x=EAST.clone().applyQuaternion(p.avatar),up=UP.clone().applyQuaternion(p.avatar);
 let close=region(p.pos)===4?.73*clamp(1-(p.pos.y-groundAt(p.pos.x,p.pos.z))/9)*clamp(p.speed/27):0;
 for(let {g,r,h} of trees){
  let d=tmpA.copy(g.position);d.y=h;
  close=max(close,clamp(1-d.distanceTo(p.pos)/(r+57)))
 }
 const wet=rawGround(p.pos.x,p.pos.z)>0?0:clamp(1-(p.pos.y-.6)/4.4),speed=clamp(p.speed/27);
 for(let j=0;j<dt*min(240,p.speed*2.8);j++){
  let vel=V().randomDirection().multiplyScalar(2+Math.random()*6);
  emit(motes,p.pos,vel.addScaledVector(f,p.speed*.58),.61,.005+rng(id)*.016)
 }
 if(wet*speed>0)for(let j=0;j<dt*740*speed*wet;j++){
  let s=j%2?1:-1;const org=p.pos.clone().addScaledVector(x,s*.38);
  org.y=.05;
  emit(sparks,org,x.clone().multiplyScalar(s*(4+Math.random()*13)).addScaledVector(UP,4+Math.random()*12).addScaledVector(f,p.speed*(.45+.48*Math.random())),.71,.016+rng(id)*.048)
 }
 if(close>.03)for(let i=0;i<dt*235*close;i++){
  let org=p.pos.clone().addScaledVector(f,14+rng(id+405)*19).addScaledVector(x,(rng(id+5)-.5)*23).addScaledVector(up,(rng(id+55)-.64)*12);
  emit(petals,org,x.clone().multiplyScalar((rng(id+4)-.5)*8).addScaledVector(UP,rng(id+36)*7).addScaledVector(f,p.speed*.27),2,.108+rng(id)*.14)
 }
 for(let q of petals){
  let d=tmpV.subVectors(q.place,p.pos),force=clamp(1-d.length()/9);
  if(force>0)q.velocity.addScaledVector(d.cross(f),force*dt*19)
 }
 drawParticles(motes,dust,dt,0);drawParticles(sparks,spray,dt,1);drawParticles(petals,flower,dt,2);
 let amount=clamp(p.boost+.42*p.hit+p.dive*.6)*(p.warp>0?.14:1);
 rush.count=Math.floor(156*amount);
 for(let j=0;j<rush.count;j++){
  let a=j*2.4,r=4+rng(j+310)*22,d=65-(rng(j)*66+p.distance)%68;
  scratch.position.copy(p.pos).addScaledVector(x,r*sin(a)).addScaledVector(up,r*cos(a)).addScaledVector(f,d);
  scratch.quaternion.setFromUnitVectors(UP,f);
  let k=.009+.023*rng(j+773);scratch.scale.set(k,amount*(.5+rng(j+98)*4),k);
  scratch.updateMatrix();rush.setMatrixAt(j,scratch.matrix)
 }
 rush.instanceMatrix.needsUpdate=true;
 for(const {g,s,seed} of clouds){
  let delta=tmpV.subVectors(g.position,p.pos),d=hypot(delta.x,delta.y*3,delta.z);
  let split=clamp(1-d/(s*.91));g.scale.y=1-.61*split;
  g.position.y=g.userData.origin.y+sin(t*.13+seed)*2-split*13;
  g.rotation.y=.07*sin(t*.12+seed)+split*.16
 }
}

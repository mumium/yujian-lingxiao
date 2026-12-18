// Flowing ion filaments wrap the tell, leaving gaps where the
// silhouette of the jaws and the direction of the gaze stay readable.
function breathCore(tint){
 return shader(commonVS,commonFS+noiseGL+`
  uniform vec3 hue;
  void main(){
   vec3 d=normalize(n);
   float rim=max(.0,dot(d,normalize(cameraPosition-w)));
   vec2 q=vec2(d.x+.53*d.z,d.y-.4*d.z)*3.;
   float t=time*2.5;
   float vortex=fb(q+vec2(t,-t*.37)+1.5*fb(q-t*.46));
   float plasma=pow(1.-abs(sin(vortex*9.34+t+d.z*6.)),1.7);
   float center=pow(rim,12.);
   vec3 c=hue*(.62+.38*vortex+plasma)+vec3(.7,.56,.32)*center;
   gl_FragColor=vec4(c,(.12+.95*plasma+.83*center)*smoothstep(.0,.4,rim)*(1.-mist()));
  }`,{hue:{value:C(tint).convertLinearToSRGB()}},{blending:G.AdditiveBlending,transparent:true,depthWrite:false})
}
// Winged drakes share sculpted geometry and use separate joint transforms.
// The jaw, soft web, helm and tendrils all anticipate the projectile.
function makeAdversary(kind){
 if(kind===1)return makeRaider();
 const group=new G.Group(),king=kind===2;
 const dye=king?'':`
   if(finish<2.5||finish==5.||finish>9.5){
    float r=dot(c,vec3(.56,.31,.13));
    c=mix(vec3(.022,.065,.132),vec3(.058,.68,.653),r*1.25);
    c+=vec3(.34,.33,.21)*smoothstep(.42,.84,r);
   }
   if(finish==3.&&c.b<c.r*.51)c=vec3(.43,.84,.93)*c.r;
   if(finish==6.)c=c.r*vec3(.21,1.,.858);
  `;
 const {part,detail}=atelier.rig('drake',atelier.surface('drake'+kind,dye));
 const trunk=part(group,'spine',0,0,0,atelier.surface('trunk'+kind,dye+`
    float k=clamp(-p.z/12.,0.,1.),a=time*2.49+1.047*p.z;
    p.x+=k*k*1.92*sin(a);p.y+=k*.55*cos(.86*a);
    N.z-=N.x*k*k*1.97*cos(a)-N.y*k*.48*sin(.86*a);
  `));
 trunk.frustumCulled=false;
 const head=part(group,'skull'),jaw=part(head,'jaw',0,-.233,.708);
 const crown=part(head,'crown'),limbs=[];
 if(!king)crown.scale.set(.93,.842,.81);
 const web=atelier.surface('web'+kind,dye+`
   float v=smoothstep(1.,5.1,-p.z);
   p.y+=.54*v*cos(time*2.77-p.x*.21);
   p.z+=.24*v*sin(time*2.77-p.x*.21);
   N.z+=.16*v*cos(time*2.77-p.x*.21)*N.y;
  `);
 for(const s of [-1,1]){
  const whisker=part(head,'tendril',.584*s,.165,2.824);
  const fore=part(group,'claw',1.03*s,-.412,-1.71);
  const rear=part(group,'claw',.809*s,-.412,-5.246);
  const wing=part(group,'wing',.718*s,.095,-1.6,web);
  whisker.scale.x=fore.scale.x=wing.scale.x=s;rear.scale.set(s*.845,.845,.845);
  limbs.push({s,whisker,fore,rear,wing})
 }
 const magic=king?0xff8932:0x64ffdd;
 const charge=mesh(head,ballGeo,breathCore(magic),0,-.58,3.04);
 const flare=mesh(group,ballGeo,glowMaterial(magic,.54));
 return {group,muzzle:charge,animate(t,wind,flash,lod=0){
  detail(lod);
  const beat=sin(t*2.77);
  for(const {s,whisker,fore,rear,wing} of limbs){
   wing.rotation.z=s*(.433*beat+.014-.079*wind);
   wing.rotation.y=s*(.071*cos(t*2.77)-.094*wind);
   fore.rotation.x=.41+.139*sin(t*2.77+s)+.397*wind;
   rear.rotation.x=.88+.122*cos(t*2.77+s)+.081*wind;
   rear.position.x=.809*s+.367*sin(T*2.49-5.496);
   rear.position.y=-.412+.24*cos(.86*(T*2.49-5.496));
   whisker.rotation.set(.104*sin(t*2.2+s*.49)+.092*wind,s*.096*cos(t*2.41),s*.061*beat)
  }
  head.rotation.x=-.023+.046*sin(t*2.77-.64)-.121*wind;
  head.rotation.y=.053*cos(t*1.43)*(1-wind);
  jaw.rotation.x=.006+.034*sin(t*3.46)+.327*wind;
  charge.visible=wind>0;charge.scale.setScalar(.02+.56*wind);
  flare.visible=flash>0||wind>0;
  if(flash>0)flare.position.set(0,0,0);
  else flare.position.copy(charge.position).applyQuaternion(head.quaternion);
  flare.scale.setScalar(flash>0?2.92:2*wind)
 }}
}


// Frost centipede and a long-tailed sky bird use separate articulated rigs.
function sunsetBird(){
 const group=new G.Group();
 const {part,detail}=atelier.rig('phoenix');
 const body=part(group,'bird'),head=part(body,'head',0,1.28,1.6);
 const wings=[],streamers=[];
 const vanes=atelier.surface('quills',`
  float flex=smoothstep(1.17,7.11,p.x);
  p.y+=.37*flex*sin(time*2.38-.61*p.x);
  p.z+=.21*flex*cos(time*2.38-.31*p.x);
 `);
 const tail=atelier.surface('train',`
  float f=smoothstep(.1,8.,-p.z);
  float phi=2.322*time+p.z*.837+modelMatrix[2].x*.913;
  p.y+=f*.655*sin(phi);
  p.x+=f*.28*cos(phi*.631);
  N.z-=N.y*f*.55*cos(phi)-N.x*f*.151*sin(phi*.631);
 `);
 for(const s of [-1,1]){
  const inner=part(body,'inner',.54*s,.295,.09);inner.scale.x=s;
  const outer=part(inner,'outer',2.421,.806,.251,vanes);
  wings.push({s,inner,outer});
  for(let i=0;i<3;i++){
   const ribbon=part(body,'ribbon',s*.32,.08,-1.92,tail);
   ribbon.scale.setScalar(1.53-.107*i);streamers.push({item:ribbon,a:-s*(.338-.111*i),k:i*.71+.49*s})
  }
 }
 for(let i=-4;i<=4;i++){
  const fan=part(body,'tail',.08*i,.12,-1.876,tail);
  fan.scale.setScalar(1.07-.058*abs(i));streamers.push({item:fan,a:-i*.131,k:.383*i})
 }
 const muzzle=mesh(head,ballGeo,breathCore(0xffc475),0,-.216,1.411);
 const flare=mesh(group,ballGeo,glowMaterial(0xffbd54,.59));
 return {group,muzzle,animate(t,wind,flash,lod=0){
  detail(lod);
  const w=t*2.38;
  body.rotation.x=.073*cos(w)-wind*.08;
  head.rotation.set(-.08*cos(w)+wind*.164,.164*sin(t*1.83)*(1-wind),.125*sin(t*1.077));
  for(const {s,inner,outer} of wings){
   inner.rotation.z=s*(.416*sin(w)+.21*wind);
   inner.rotation.y=s*(.124*cos(w)-.124*wind);
   outer.rotation.z=.386*sin(w-1.32)+.162*wind;
   outer.rotation.y=.164*cos(w-.77)
  }
  for(const {item,a,k} of streamers){
   item.rotation.set(-.21+.177*sin(w*.696+k),a*(.856+.192*sin(1.41*t)+.32*wind)+.063*cos(w*.59+k),.17*sin(k+t))
  }
  muzzle.visible=wind>0;muzzle.scale.setScalar(.54*wind);
  flare.visible=flash+wind>0;flare.position.set(0,flash?0:1.07,flash?0:2.92);flare.scale.setScalar(flash?2.63:wind*1.22)
 }}
}


function wildSpirit(kind){
 if(kind===4)return sunsetBird();
 const group=new G.Group(),{part,detail}=atelier.rig('frost');
 const skull=part(group,'head'),jaws=[],chain=[],veils=[];
 const glass=atelier.surface('frost-glass');
 if(!glass.transparent){
  glass.transparent=true;glass.depthWrite=false;
  glass.fragmentShader=glass.fragmentShader.replace('/* glaze */',`
   float iridescence=.5+.5*cos(28.*edge+st.x*17.-st.y*11.+time*2.1);
   gl_FragColor.rgb+=vec3(.07,.39,.54)*iridescence+vec3(.23,.12,.45)*(1.-iridescence);
   gl_FragColor.a=.19+.37*edge+.14*iridescence+.23*grain.a;`);
  glass.forceSinglePass=true
 }
 for(const s of [-1,1]){
  const pincer=part(skull,'pincer',s*.854,-.279,1.259);
  const sensor=part(skull,'sensor',s*.641,.343,1.376);
  pincer.scale.x=sensor.scale.x=s;jaws.push({s,pincer,sensor})
 }
 for(let i=0;i<18;i++){
  const r=1.09-i*.039,link=part(group,'joint',0,0,-.541-i*.884);
  link.scale.set(r,r,1);
  const legs=[];
  for(const s of [-1,1]){
   const leg=part(link,'leg',s*.877,-.106,0);leg.scale.set(s,1,r);legs.push(leg);
   if(i<5&&!(i%2)){
    const wing=part(link,'veins',s*.611,.384,0);wing.scale.set(s,1,1);
    part(wing,'sheet',0,0,0,glass);
    veils.push({s,i,wing})
   }
  }
  if(i===17)part(link,'tail',0,0,-.37).scale.set(1.68,1.68,1);
  chain.push({link,legs})
 }
 const muzzle=mesh(skull,ballGeo,breathCore(0x53d9ff),0,-.28,2.61);
 const flare=mesh(group,ballGeo,glowMaterial(0xb2eeff,.6));
 return {group,muzzle,animate(t,wind,flash,lod=0){
  detail(lod);
  skull.rotation.x=.111*sin(3*t)-.213*wind;
  for(const {s,pincer,sensor} of jaws){
   pincer.rotation.y=s*(.063+.089*cos(t*6.24)+.39*wind);
   sensor.rotation.z=s*(.121*sin(t*5.9+s)-.26*wind)
  }
  for(const {s,i,wing} of veils){
   wing.rotation.order='YXZ';
   wing.rotation.set(.185+.142*cos(t*6.1+i*.511),s*(.16*i-.18),
                  s*(.111+.637*sin(t*6.1+i*.364)+.31*wind))
  }
  chain.forEach(({link,legs},i)=>{
   const a=.444*i-3.017*t,f=min(1,i/8);
   link.position.set(1.297*f*sin(a),.736*f*cos(a*.741),-.541-.884*i);
   link.rotation.set(-.276*f*sin(a*.741),-.49*cos(a)*f,.178*sin(a+.86));
   legs[0].rotation.x=.244*sin(2*a);legs[1].rotation.x=.244*sin(2*a+.48)
  });
  muzzle.visible=wind>0;muzzle.scale.setScalar(.439*wind);
  flare.visible=flash+wind>0;flare.position.set(0,0,flash?0:2.61);
  flare.scale.setScalar(flash?2.6:wind*1.47)
 }}
}


// 星海鲸鲲. The spine drives both the shader and the moving collision
// volumes. Paired fins carry the motion out to their flexible trailing rays.
function starWhale(){
 const group=new G.Group(),swim={value:new G.Vector3()};
 const {part,detail}=atelier.rig('whale');
 const declarations=`
  uniform vec3 swim;
  uniform vec4 mount;
  varying vec3 rest;
  vec2 wake(float z){
   float s=clamp((95.-z)/310.,0.,1.23);
   float a=swim.x*1.16-s*4.17;
   return s*s*vec2(13.2*sin(a*.881+.44),32.8*sin(a));
  }
  mat2 rotateFin(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 `;
 const deform=`
   float t=swim.x;
   float kind=mount.w;
   rest=p;
   if(kind>.5&&kind<1.5){
    float open=smoothstep(107.,172.,p.z);
    float a=open*(.019+.016*sin(.82*t)+.134*swim.y);
    p.yz=rotateFin(a)*(p.yz-vec2(-6.,109.))+vec2(-6.,109.);
    N.yz=rotateFin(a)*N.yz;
   }else if(kind>1.5&&kind<2.5){
    float k=smoothstep(50.,191.,abs(p.x));
    p.y+=k*(9.5*sin(1.38*t+.041*p.z));
    p.x+=sign(p.x)*k*7.8*sin(t*1.48+.061*p.z);
   }else if(kind>2.5){
    float tail=step(4.5,kind);
    float phase=t*1.16-(kind-3.)*1.572;
    float h=smoothstep(0.,.94,length(p.xz)*.0061);
    float a=mix(.32,.104,tail)*sin(phase-.861*h)+.181*tail;
    float b=mix(.086,.268,tail)*cos(phase-.94-.46*h);
    p.xy=rotateFin(a)*p.xy;N.xy=rotateFin(a)*N.xy;
    p.yz=rotateFin(b)*p.yz;N.yz=rotateFin(b)*N.yz;
    p.y+=h*(5.7*sin(phase+.046*p.z)+3.3*cos(.094*p.z-2.*phase));
   }
   float axis=kind>2.5?mount.z:p.z;
   vec2 slope=(wake(axis+1.)-wake(axis-1.))*.5;
   p.z-=dot(slope,p.xy-vec2(0.,kind>2.5?0.:.05*(221.-p.z)));
   p.xy+=wake(axis);
   N.z-=dot(N.xy,slope);
  `;
 function coat(kind,xyz=[0,0,0]){
  const m=atelier.surface('galaxy',deform,declarations,
    {swim,mount:{value:new G.Vector4(...xyz,kind)}},false);
  m.fragmentShader=noiseGL+`
   uniform vec3 swim;
   varying vec3 rest;
  `+m.fragmentShader.replace('/* glaze */',`
    vec3 paint=gl_FragColor.rgb;
    float clear=1.-mist();
    float shell=star+scales*.65;
    paint*=1.-clear*shell*.18;
    if(gem>.5&&rest.z>141.&&rest.z<160.){
     paint+=clear*ink*ink*vec3(.539,.285,.055);
     paint+=clear*.414*pow(sat(dot(reflect(-V,N),normalize(vec3(.47,.682,.52)))),22.);
    }
    float fin=mask(11.);
    float side=rest.z*.033;
    float sheen=sin(1.94*time+side-rest.y*.078);
    float corona=pow(sat(1.-abs(dot(N,V))),3.2);
    if(shell+fin>.01){
      vec2 cell=vec2(rest.z+rest.x*.16,rest.y+rest.x*.67)*.047;
      float marbling=fb(cell+vec2(noise(cell*.54),noise(cell*.83+11.65)));
      float d=sin(marbling*25.+side*1.93+rest.x*.25+rest.y*.47);
      float veins=smoothstep(.837,.981,d)*(.18+.82*marbling);
      paint+=clear*vec3(.007,.097,.177)*(.19+veins*.48+marbling+sheen*.19)*shell;
      paint+=clear*vec3(.024,.233,.281)*fin*(.11+.73*st.y*.24+marbling*.37);
      paint+=clear*vec3(.133,.653,.883)*(.77+.31*marbling)*corona;
    }
    paint+=bone*clear*vec3(.077,.147,.184)*(.44+.56*(1.-sat(dot(N,V))));
    paint+=light*vec3(.31,.75,.83)*(.57+.33*sheen+.65*swim.y)*clear;
    paint+=vec3(.55,.53,.36)*metal*(.18+.14*sheen)*clear;
    paint+=clear*vec3(.033,.112,.169)*swim.y*star;
    paint+=clear*vec3(.97,.394,.205)*swim.z;
    gl_FragColor.rgb=paint;
  `);
  return m
 }
 const skin=coat(0);
 for(const key of ['mantle','gaze','crown','constellation'])part(group,key,0,0,0,skin);
 part(group,'pouch',0,0,0,coat(1));
 part(group,'barbels',0,0,0,coat(2));
 for(const [kind,k,x,y,z] of [[3,'pectoral',51,-16,73],[4,'ventral',19,2,-97],[5,'fluke',0,21,-204]]){
  const mat=coat(kind,[x,y,z]);
  for(const s of [-1,1]){
   const m=part(group,k,x*s,y,z,mat);
   m.scale.x=s;m.frustumCulled=false
  }
 }
 const muzzle=root(group,0,-10,224);
 const tell=mesh(muzzle,ballGeo,breathCore(0x7ee9ff));
 const volumes=[[181,37,0],[129,59,2],[75,64,1],[19,52,2],[-33,41,7],
  [-78,28,10],[-114,21,12],[-147,15,16],[-175,13,18],[-201,11,20],[-224,10,22]]
  .map(([offset,size,up])=>({offset,size,up,point:V()}));
 const align=new G.Quaternion(),spin=new G.Quaternion(),temp=new G.Matrix4(),origin=V(),rollAxis=V(0,0,1);
 return {group,muzzle,volumes,swimAt(t,axis,bank){
   align.setFromRotationMatrix(temp.lookAt(axis,origin,UP));
   align.multiply(spin.setFromAxisAngle(rollAxis,bank));
   for(const v of volumes){
    const s=clamp((95-v.offset)/310,0,1.23),a=t*1.16-s*4.17;
    v.point.set(13.2*s*s*sin(a*.881+.44),v.up+32.8*s*s*sin(a),v.offset);
    v.point.applyQuaternion(align).add(group.position)
   }
  },animate(t,wind,flash,lod=0){
   detail(lod);
   swim.value.set(t,wind,min(1,flash*6));
   muzzle.position.y=-10-6.43*wind;
   tell.visible=wind+flash>0;
   tell.scale.setScalar(2.4+15.2*wind+17.6*flash)
  }}
}

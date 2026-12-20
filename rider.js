function joint(parent,x=0,y=0,z=0){const b=new G.Bone();if(parent)parent.add(b);b.position.set(x,y,z);return b}
const flight=root(dynamic),body=root(flight),hips=joint(),torso=joint(hips,0,.981,0),head=joint(torso,0,.548,0),forearms=[];
const swordRig=root(flight),arms=[],legs=[],wings=[];
const relics={phase:{value:new G.Vector4()},wind:{value:new G.Vector4()}};
function modelRider(){
 dressRider();
 const {part,detail}=atelier.rig('relics');
 const jian=atelier.surface('bamboo',`
   section=p;`,'varying vec3 section;',{wind:relics.wind});
 jian.fragmentShader='varying vec3 section;uniform vec4 wind;\n'+jian.fragmentShader.replace('/* glaze */',`
   float steel=smoothstep(-.25,-.189,section.y);
   float wake=sin(section.y*27.-time*(3.97+wind.y*2.16));
   float pulse=pow(.5+.5*wake,7.);
   if(steel>.001){
    float vein=exp(-390.*abs(abs(section.x)-.009));
    gl_FragColor.rgb+=steel*(.46+.54*jade)*vec3(.036,.86,.602)*(.24+.21*wind.x+.27*pulse+vein*.51);
   }
   gl_FragColor.rgb+=vec3(.126,.489,.361)*light*(.53+.27*pulse+.44*wind.z);
  `);
 const blade=part(swordRig,'jian',0,-.041,-.234,jian);
 blade.scale.setScalar(4.139);blade.rotation.x=-Math.PI*.5;
 relics.blade=blade;relics.detail=detail;
 for(const side of [-1,1])modelWing(side)
}
function modelWing(s){
 const shoulder=root(torso,s*.131,.341,.111),elbow=root(shoulder,.77,.48,.16);
 const wind=s<0;
 const {part,detail}=atelier.rig('relics');
 const mat=atelier.surface(wind?'west-wind':'east-storm',`
    float span=length(p.xy);
    float reach=smoothstep(.22,2.83,span);
    float ang=phase.x-1.27-.51*reach;
    float a=reach*(.123*sin(ang)-.068*phase.y);
    mat2 tilt=mat2(cos(a),sin(a),-sin(a),cos(a));
    p.xy=tilt*p.xy;N.xy=tilt*N.xy;
    p.z+=reach*(.196*phase.y+.118*cos(phase.x-.42-reach*.67));
    float leaflet=1.-step(.5,abs(finish-7.));
    float windward=waveSide;
    if(leaflet>.5){
     p.z+=.0119*sin(phase.x*2.1+st.y*4.27-5.*p.x)*st.y;
     p.y+=.013*sin(phase.x*1.93+5.43*span)*st.y;
    }
    float frost=smoothstep(.02,.22,c.g-c.r);
    vec3 lapis=vec3(.279*c.g+.478*c.r,.47*c.g+.377*c.r,1.04*c.g+.143*c.b);
    vec3 violet=vec3(.583*c.g+.31*c.r,.312*c.g+.36*c.r,.428*c.g+.754*c.b);
    if(windward<.5){
     c=mix(c,mix(lapis,violet,.23+.223*sin(3.1*p.x+st.y)),max(frost,leaflet)*.94);
     if(abs(finish-6.)<.5)c=vec3(.511,.832,1.);
    }
    tipPhase=vec3(reach,span,p.z);
   `,`uniform vec4 phase;uniform float waveSide;varying vec3 tipPhase;`,
   {phase:relics.phase,waveSide:{value:+wind}});
 mat.fragmentShader=`uniform vec4 phase;uniform float waveSide;varying vec3 tipPhase;
  `+mat.fragmentShader.replace('/* glaze */',`
    vec3 hue=mix(vec3(.354,.52,1.),vec3(.117,1.,.64),waveSide);
    float glow=smoothstep(.36,.94,st.y);
    float band=.5+.5*sin(tipPhase.y*6.41-time*4.71+tipPhase.z*3.7);
    float sweep=band*band*band*band;
    float fibre=sin((st.y-abs(st.x-.5)*.21)*356.3);
    float barbs=(.64+.36*fibre*(1.-smoothstep(.002,.031,fwidth(st.y))));
    float vane=pow(1.-smoothstep(.006,.28,abs(st.x-.5)),3.);
    vec3 pearl=mix(hue,vec3(.95,1.,.93),.44*glow);
    float bright=.071+.224*glow+.159*sweep+.159*phase.y;
    gl_FragColor.rgb+=pearl*feather*(bright*barbs+.125*glow+vane*.168);
    gl_FragColor.rgb+=hue*(jade*.12+light*(.44+.27*sweep));
   `);
 part(shoulder,'primaries',0,0,0,mat);
 part(elbow,'span',0,0,0,mat);
 part(elbow,'spar',0,0,0,mat);
 const hub=part(elbow,'hinge',0,0,0,mat);
 const tip=root(elbow,2.436,1.32,1.3);
 wings.push({s,shoulder,elbow,tip,hub,detail})
}
function posePlumage(p,t){
 const w=p.wingBeat,f=p.wingEffort,d=cam.position.distanceTo(flight.position);
 const level=orbit.portrait||d<3.7?0:d<12.3?1:2;
 relics.detail(level);
 relics.phase.value.set(w,f,p.spread,swordPose.lean);
 relics.wind.value.set(p.boost,p.coast,p.warp,p.spread);
 for(const {tip,hub,detail} of wings){
  if(p.spread<=.02)continue;
  detail(level);
  hub.rotation.z=.104*sin(w-.77)+.046*sin(t*1.87);
  const a=.123*sin(w-1.78)-.068*f;
  tip.position.set(2.436*cos(a)-1.32*sin(a),2.436*sin(a)+1.32*cos(a),1.3+.196*f+.118*cos(w-1.09))
 }
}

// Two-bone reach, solved in chest space. The wrist specifies the end
// of the sleeve, the pole steers the elbow and the palm has its own aim.
// No mesh is scaled when a casting hand approaches full extension.
const swordPose={t:-1,hand:0,seal:0,lift:0,slice:0,wind:0,lean:0,trail:0,glide:0};
function attitude(p,t){
 const m=swordPose,g=swordArts.gesture;
 const dt=t-m.t,cut=m.t<0||dt<0||t===0;
 m.t=t;
 function lag(k,target,rate){
  m[k]=cut?target:smooth(m[k],target,rate,dt)
 }
 lag('lift',g.lift,23);lag('slice',g.slice,38);
 lag('seal',g.seal,25);lag('hand',g.hand,30);
 lag('wind',clamp(.43*p.coast+.58*p.boost+.17*p.spread+.41*p.warp),5.71);
 lag('glide',clamp(.68*p.coast+1.14*p.spread+.52*p.boost+p.warp),5.4);
 lag('lean',p.bank,6.31);lag('trail',m.lean,4.51);
 return m
}
function reach(i,p,t,g){
 const s=i*2-1,arm=arms[i],fore=forearms[i];
 const rig=sleeveHands[i],palm=rig.palm;
 const {hand,seal,lift,slice}=g;
 const q=t*2.23+s;
 const length=fore.position.length(),radius=palm.position.length();
 // The leading wrist holds the sword sign. The other stays behind the
 // belt throughout a turn or a wing stroke, until a cast calls it forward.
 const turn=clamp(-2*p.bank,-1,1);
 const wrist=i?V(.122+.09*turn,.236+p.spread*.092,-.317+.012*sin(q)):V(-.093,.13+.008*sin(q),.216);
 const pole=i?V(.17,-.85,.33):V(-.82,-.52,.63);
 let up=i?2.86:-.17,yaw=i?-.67:-.62,roll=i?.11:1.21;
 function key(amount,x,y,z,ax,ay,az,py=-1,pz=.36,px=.44*s){
  if(amount===0)return;
  wrist.lerp(V(x,y,z),amount);pole.lerp(V(px,py,pz),amount);
  up=mix(up,ax,amount);yaw=mix(yaw,ay,amount);roll=mix(roll,az,amount)
 }
 // The rear arm travels around the robe on the way into a hand seal.
 const cross=clamp(max(seal,lift,hand,slice));
 const arc=sin(Math.PI*cross);
 if(i){
  key(seal,.034,.283,-.339,2.83,-.78,.14,-.87,.13,.56);
  key(lift,.367,.892,-.103,2.83,-.59,.36,-.2,1.,.86);
  key(slice,.038,.205,-.498,1.05,-.42,-.24);
  key(hand,.221,.398,-.593,1.56,-.41,.04,-.65,.22,.3)
 }else{
  key(seal,-.108,.173,-.323,1.82,-1.23,-.16);
  key(lift,-.369,.311,-.316,1.45,1.16,-.3);
  key(slice,-.628,.154,.182,-.48,.56,-.87);
  key(hand,-.152,.218,-.316,2.72,1.11,-.22);
  wrist.x-=arc*.236;
  wrist.y-=arc*.06
 }
 const line=wrist.sub(arm.position);
 const d=clamp(line.length(),abs(length-radius)+.002,length+radius-.007);
 line.normalize();
 const axial=(length*length-radius*radius+d*d)/max(.001,2*d);
 pole.addScaledVector(line,-line.dot(pole)).normalize();
 const elbow=line.clone().multiplyScalar(axial).addScaledVector(pole,sqrt(max(0,length*length-axial*axial)));
 const low=line.multiplyScalar(d).sub(elbow).normalize();
 const high=arm.quaternion.setFromUnitVectors(fore.position.clone().normalize(),elbow.normalize());
 const worldFore=new G.Quaternion().setFromUnitVectors(palm.position.clone().normalize(),low);
 fore.quaternion.copy(high).invert().multiply(worldFore);
 const worldHand=new G.Quaternion().setFromEuler(new G.Euler(up,yaw,roll,'ZXY'));
 palm.quaternion.copy(worldFore).invert().multiply(worldHand);
 rig.guard.quaternion.copy(high).invert().slerp(new G.Quaternion(),.62);
 const drape=rig.follow;
 const rot=high.clone().invert().slerp(new G.Quaternion(),.48);
 const flip=new G.Matrix4().makeScale(s,1,-1);
 drape.value.setFromMatrix4(flip.clone().multiply(new G.Matrix4().makeRotationFromQuaternion(rot)).multiply(flip))
}


function pose(p,t){
 flight.position.copy(p.pos);flight.quaternion.copy(p.avatar);
 flight.rotateZ(p.bank+p.roll);
 swordRig.position.y=.012*sin(t*2.33);
 body.position.y=p.spread*.235+swordRig.position.y;
 body.rotation.x=-.12*p.spread;
 const g=attitude(p,t);
 const {hand,lift,seal,slice}=g;
 const cast=clamp(max(hand,lift,seal,slice));
 torso.rotation.x=mix(-.014-.092*p.boost-.071*p.spread+.011*sin(2*t),
   -.053-.198*p.boost-.13*p.spread+.013*sin(t*2.48),cast)+.17*lift-.27*slice;
 torso.rotation.z=mix(-.41*p.bank,(.027+.012*sin(t*1.73))*(1-p.spread)-.06*p.bank,cast);
 torso.rotation.y=mix(.42-.21*p.spread+.127*p.bank,
   .311*(1-p.spread)+p.bank*.31+.035*sin(t*1.73),cast)+.166*hand-.62*lift+.45*slice;
 head.rotation.x=-torso.rotation.x*.53-.063+.017*sin(t*1.7)+.068*lift-.087*slice;
 head.rotation.z=-.64*torso.rotation.z-.043*p.bank+.014*sin(t*1.15);
 head.rotation.y=-torso.rotation.y*.88-p.lookSide;
 swordRig.scale.setScalar(max(.001,1-p.spread));swordRig.visible=p.spread<.99;
 for(let i=0;i<2;i++){
  let s=i*2-1;
  reach(i,p,t,g);
  legs[i].rotation.x=(-.195+s*.074)*p.spread;
  legs[i].rotation.z=s*.018*p.spread;
  let {shoulder,elbow}=wings[i];
  shoulder.visible=p.spread>.02;
  if(!shoulder.visible)continue;
  const w=p.wingBeat,spread=p.spread,force=p.wingEffort,stroke=1+.22*force;
  shoulder.scale.set(s*spread,spread,spread);
  shoulder.rotation.z=s*(.165*stroke*sin(w)-.12+.097*force)+p.bank*.24;
  shoulder.rotation.y=-s*((1-spread)*1.45+.152*force+.086*stroke*cos(w));
  elbow.rotation.z=.194*stroke*sin(w-.86)-.094;
  elbow.rotation.y=-.154*force+.126*stroke*sin(w-.28);
 }
 posePlumage(p,t);
 gesturePose(g,t);portraitPose(p,t);flutter(p,t);flight.updateMatrixWorld(true)
}

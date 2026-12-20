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
const swordPose={t:-1,hand:0,seal:0,lift:0,slice:0,wind:0,lean:0,trail:0,glide:0,turn:0,climb:0,drive:0,brake:0,speed:0};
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
 // Head and leading hand anticipate the shoulders. Sleeves, hips and
 // cloth follow at different rates, and braking briefly shifts weight back.
 lag('turn',clamp(-1.58*p.bank,-1,1),11);
 lag('climb',clamp(p.tilt*1.13,-1,1)*p.coast,5.1);
 lag('drive',p.boost*p.coast,4.9);
 lag('speed',p.coast,2.85);
 lag('brake',clamp((m.speed-p.coast)*2.65),10);
 return m
}
function reach(i,p,t,g){
 const s=i*2-1,arm=arms[i],fore=forearms[i];
 const rig=sleeveHands[i],palm=rig.palm;
 const {hand,seal,lift,slice}=g;
 const b=p.boost,f=p.spread,w=p.wingBeat,q=t*2.23+s;
 const length=fore.position.length(),radius=palm.position.length();
 const wrist=V(s*(.234+.009*s+b*.105+f*(.123+.029*sin(w-.6))+.009*sin(q)),
  -.106+.164*f+.136*b+.011*sin(q*.83),-.039-.092*s+.239*b+.281*f+.027*sin(q*.79));
 const pole=V(s*.107,-.39,1.);
 // Idle palms roll slightly inward. The sword fingers are vertical
 // during the seal, then align with the forward axis on release.
 let up=.212+.159*s-.49*b-.57*f+.072*sin(q*.81),yaw=-s*.224,roll=.039*s;
 function key(amount,x,y,z,ax,ay,az,py=-1,pz=.36,px=.44*s){
  if(amount===0)return;
  wrist.lerp(V(x,y,z),amount);pole.lerp(V(px,py,pz),amount);
  up=mix(up,ax,amount);yaw=mix(yaw,ay,amount);roll=mix(roll,az,amount)
 }
 // When hovering on the blade the rear arm folds behind the waist.
 // Lead the wrist around the outside of the robe before a hand seal.
 const rest=1-g.glide;
 const cross=clamp(max(seal,lift,hand,slice));
 const arc=sin(Math.PI*cross);
 const inner=max(0,g.turn*s),outer=max(0,-g.turn*s);
 const dip=max(0,-g.climb),rise=max(0,g.climb);
 // The inside arm draws across the ribs, the outside arm counterbalances.
 key(g.drive,s*(.32+.063*f),.12+.02*s,.486+.055*f,-.84,-s*.21,s*.16);
 key(dip,s*.516,.28,.37,-.38,-s*.44,.43*s);
 key(rise,s*.39,.028,.239,-.27,-s*.19,.08*s);
 key(g.brake,s*.504,.217,-.21,.42,-s*.53,.36*s);
 key(inner,s*.264,.142+.052*f,-.281,.69,-s*.52,s*.42,-1,.48,s*.82);
 key(outer,s*(.64-.04*f),.366+.043*f+.031*sin(q),.206+.103*b,-.36,-s*.28,s*.81,-.41,.53,s);
 if(i){
  key(rest,.231+.008*sin(q),-.087+.006*cos(q),-.187+.012*sin(q*.64),.284,-.269,-.036,-.57,1,.23);
  key(seal,.034,.283,-.339,2.83,-.78,.14,-.87,.13,.56);
  key(lift,.367,.892,-.103,2.83,-.59,.36,-.2,1.,.86);
  key(slice,.038,.205,-.498,1.05,-.42,-.24);
  key(hand,.221,.398,-.593,1.56,-.41,.04,-.65,.22,.3)
 }else{
  key(rest,-.087-.011*cos(q*.64),.076+.006*sin(q),.192+.007*cos(q*.83),-.042,-.38,1.107,-.47,.42,-1);
  key(seal,-.108,.173,-.323,1.82,-1.23,-.16);
  key(lift,-.369,.311,-.316,1.45,1.16,-.3);
  key(slice,-.628,.154,.182,-.48,.56,-.87);
  key(hand,-.152,.218,-.316,2.72,1.11,-.22);
  wrist.x-=rest*arc*.236;
  wrist.y-=rest*arc*.06;
  wrist.x-=sin(g.glide*Math.PI)*.076*(1-cross)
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
 const g=attitude(p,t);
 const turn=g.turn,drive=g.drive,brake=g.brake,wing=p.spread;
 const beat=sin(p.wingBeat-.82),tilt=abs(turn);
 const free=1-max(g.seal,g.hand,g.lift,g.slice);
 body.position.y+=wing*(.029*beat+.017*sin(t*2.68))-.019*tilt*(1-wing);
 body.rotation.x=wing*(-.12-.104*drive+.032*beat+.058*brake);
 body.rotation.z=wing*(-.093*turn+.021*sin(t*1.61));
 body.position.x=wing*.084*turn;
 body.rotation.y=wing*(.071*turn+.036*sin(t*1.92));
 torso.rotation.x=-.053-.198*p.boost-.13*p.spread+.013*sin(t*2.48);
 torso.rotation.z=(.027+.012*sin(t*1.73))*(1-p.spread)-.06*p.bank;
 const {hand,lift,seal,slice}=g;
 torso.rotation.x+=free*(.16*brake-.118*tilt-.073*drive+.061*g.climb-.041*p.coast);
 torso.rotation.z+=free*(-.219*turn+.09*g.trail+.018*sin(t*2.14));
 torso.rotation.y=.311*(1-p.spread)+p.bank*.31+.166*hand-.62*lift+.45*slice+.035*sin(t*1.73);
 torso.rotation.x+=.17*lift-.27*slice;
 torso.rotation.y+=free*(-.174*turn+.072*drive+.043*sin(t*1.42)*p.coast);
 head.rotation.x=-torso.rotation.x*.53-.063+.017*sin(t*1.7)+.068*lift-.087*slice;
 head.rotation.z=-.64*torso.rotation.z-.043*p.bank+.014*sin(t*1.15);
 head.rotation.y=-torso.rotation.y*.88-p.lookSide-.327*turn*free;
 head.rotation.z+=.175*turn*free;
 head.rotation.x+=.048*g.climb-.051*brake;
 swordRig.scale.setScalar(max(.001,1-p.spread));swordRig.visible=p.spread<.99;
 for(let i=0;i<2;i++){
  let s=i*2-1;
  reach(i,p,t,g);
  // Keep both soles planted in sword mode. In wing mode the right knee
  // leads while the left heel tucks up and trails the downstroke.
  const step=sin(p.wingBeat-.97+i*.74);
  const bend=wing*(i?.39+.09*drive+.048*step:.752+.075*drive+.068*step);
  legs[i].rotation.x=wing*((i?.282:-.158)-.198*drive+.067*g.climb+.044*step+s*.076*turn);
  legs[i].rotation.z=wing*(s*(.087+.017*step)-.058*turn);
  legs[i].rotation.y=wing*(s*.054-.092*turn);
  knees[i].flex.value=bend;knees[i].knee.rotation.x=-bend;
  let {shoulder,elbow}=wings[i];
  shoulder.visible=p.spread>.02;
  if(!shoulder.visible)continue;
  const w=p.wingBeat,spread=p.spread,force=p.wingEffort,stroke=1+.22*force;
  shoulder.scale.set(s*spread,spread,spread);
  shoulder.rotation.z=s*(.165*stroke*sin(w)-.12+.097*force)+p.bank*.24;
  shoulder.rotation.y=-s*((1-spread)*1.45+.152*force+.086*stroke*cos(w)+.108*max(0,s*turn));
  shoulder.rotation.x=.064*turn*s-.048*g.climb;
  elbow.rotation.z=.194*stroke*sin(w-.86)-.094;
  elbow.rotation.y=-.154*force+.126*stroke*sin(w-.28);
 }
 posePlumage(p,t);
 gesturePose(g,t);portraitPose(p,t);flutter(p,t);flight.updateMatrixWorld(true)
}

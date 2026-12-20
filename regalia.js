// Rig from the same rest pivots as tools/atelier/robes.py. Dynamic panels
// share one velocity field and use their own attachment and drape constraints.
const vestments={},knees=[];
function silkSurface(name,pose='',defs='',uniforms={}){
 const m=atelier.surface(name,pose,defs,{yunhe,...uniforms});
 if(m.userData.woven)return m;
 m.userData.woven=true;
 m.fragmentShader=m.fragmentShader.replace('uniform sampler2D relief;',`
   uniform sampler2D relief,yunhe;`)
 .replace('float surface=.08',`
   vec3 woven=texture2D(yunhe,st).rgb;
   float thread=smoothstep(.28,.54,woven.r)*smoothstep(.08,.37,woven.r-woven.b);
   vec3 silkColour=pow(max(vec3(.001),woven*ink*vec3(1.011,1.045,1.07)),vec3(2.2));
   base=mix(base,silkColour*(.853+.22*grain.b),silk);
   // Metallic weft, with broad highlights following the warp of the robe.
   metal+=thread*silk*.68;
   base*=1.+silk*.09*(grain.b-.5);

   float surface=.08`).replace('gl_FragColor=vec4(mix',`
   vec3 leather=mix(vec3(.51,.342,.269),vec3(.991,.89,.785),sat(.68+dot(L,N)*.44));
   if(skin>.5)c=mix(c,pow(ink,vec3(2.2))*leather,.27);
   gl_FragColor=vec4(mix`);
 return m
}
// Same wrap and cool bounce used for the face. Fingernails receive
// a narrower highlight than the knuckles or finger pads.
function handSurface(){
 const mat=atelier.surface('fingers');
 mat.fragmentShader=mat.fragmentShader.replace('/* glaze */',`
   vec3 handN=normalize(n)*(gl_FrontFacing?1.:-1.);
   float wrap=smoothstep(-.8,.92,dot(handN,L));
   vec3 tintHand=mix(vec3(.732,.629,.614),vec3(.94,.914,.891),wrap);
   tintHand+=vec3(.083,.103,.139)*sat(dot(handN,K));
   vec3 handC=ink*tintHand+vec3(.053,.041,.039)*pow(sat(dot(handN,normalize(L+V))),26.+gem*59.);
   gl_FragColor.rgb=handC*mix(vec3(1.02,1.,.991),vec3(.77,.832,1.),night);
 `);
 return mat
}
function dressRider(){
 const skin=handSurface();
 const silk=silkSurface('cloud-crane');
 const {part,detail}=atelier.rig('robes',silk);
 const pendants=[],wind={value:new G.Vector4()},breath={value:new G.Matrix3()};
 const phase={value:new G.Vector4()};
 Object.assign(vestments,{pendants,wind,breath,phase,detail,lag:0});
 const def=`uniform vec4 wind,phase;uniform mat3 breath;`;
 function shape(name,deformation,extra={}){
  return silkSurface(name,deformation,def,{wind,breath,phase,...extra})
 }
 const skirts=shape('hem',`
   float t=clamp((1.048-p.y)*1.19,0.,1.1);
   float rear=1.-smoothstep(-.244,.194,p.z);
   float free=.049+.951*rear;
   float air=wind.x,side=wind.y;
   vec3 pivot=vec3(0.,.981,0.);
   float a=p.x*8.7-p.z*6.2-t*7.2+phase.x;
   float r=(.062+air*.76)*t*free;
   float curl=t*t*(.52+.38*air);
   p.y+=t*(1.-cos(r))*.86+.045*sin(a+1.72)*curl;
   p.z-=t*sin(r)*.86+(.019+.048*rear)*sin(a-.8)*curl;
   p.x+=curl*(.32+.68*rear)*(side*.22+.053*sin(a));
   // Open the side vents around the lifted shin on a wing stroke.
   float tuck=wind.z*t*t;
   p.y+=tuck*(.065+.054*rear);
   p.z-=tuck*(.064+.126*rear);
   p.x*=1.+.127*air*t+.24*tuck;
   float k=1.-smoothstep(.019,.43,t);
   p=mix(p,breath*(p-pivot)+pivot,k);N=mix(N,breath*N,k);
   N.yz=mat2(cos(r),sin(r),-sin(r),cos(r))*N.yz;
 `);
 const ribbons=shape('stoles',`
   float t=smoothstep(0.,.76,1.061-p.y);
   float rear=1.-smoothstep(-.15,.18,p.z);
   float a=phase.x*1.14+p.x*7.4-8.*t+p.z;
   float k=1.-smoothstep(.01,.44,t);
   vec3 pivot=vec3(0.,.981,0.);
   p=mix(p,breath*(p-pivot)+pivot,k);N=mix(N,breath*N,k);
   p.y+=t*t*(rear*(.041+.34*wind.x)+.053*sin(a)+.074*wind.x);
   p.z-=t*(rear*(.06+.57*wind.x)+.024*sin(a+2.)-.006);
   p.x+=t*t*(.043*sin(a*.69)+wind.y*.192+sign(p.x)*.088*wind.x);
 `);
 body.add(hips);
 function add(parent,name,material=silk,x=0,y=0,z=0){
  const m=part(parent,name,x,y,z,material);m.scale.z=-1;
  return m
 }
 add(torso,'tunic');add(torso,'waist');
 add(hips,'mantle',skirts);add(hips,'skirt',skirts);add(hips,'stole',ribbons);
 for(let i=0;i<2;i++){
  const s=2*i-1;
  const arm=joint(torso,s*.173,.435,0),fore=joint(arm,s*.085,-.301,0);
  const leg=joint(hips,s*.081,.881,-s*.123);
  arms.push(arm);legs.push(leg);forearms.push(fore);
  const jewel=add(torso,'pendant',silk,.116*s,.059,-.118);
  jewel.rotation.y=-s*.74;pendants.push(jewel);
  function mirrored(parent,name,mat=silk,x=0,y=0,z=0){
   const m=add(parent,name,mat,x,y,z);m.scale.x=s;return m
  }
  mirrored(arm,'sleeve');
  const guard=mirrored(arm,'shoulder');
  mirrored(fore,'wrist');
  // Pants are continuous across the knee. Mirror the joint pivot into
  // the imported mesh's forward-Z convention, and rotate the boot rigidly.
  const knee=joint(leg,0,-.424,s*.043),flex={value:0};
  knees.push({knee,flex});
  const pants=silkSurface('trousers-'+i,`
   vec2 center=vec2(-.424,`+(-s*.043)+`);
   float bend=flex*(1.-smoothstep(-.492,-.352,p.y));
   mat2 turn=mat2(cos(bend),sin(bend),-sin(bend),cos(bend));
   p.yz=center+turn*(p.yz-center);N.yz=turn*N.yz;
  `,'uniform float flex;',{flex});
  mirrored(leg,i?'leadLeg':'rearLeg',pants);
  mirrored(knee,'boot',silk,-s*.014,-.457,-s*.043);
  const follow={value:new G.Matrix3()};
  const drape=shape('sleeve-'+i,`
   float t=smoothstep(.054,.604,-p.y);
   float f=phase.x+`+(i?'1.11':'3.93')+`+p.y*12.;
   p.x+=t*(.014*sin(f)+.067*wind.x);
   p.z-=t*(.046+.186*wind.x+.035*sin(f+.41));
   p.y+=t*t*(.118*wind.x+.047*cos(f));
   p=mix(p,follow*p,t);N=mix(N,follow*N,t);
  `,{follow});
  drape.vertexShader=drape.vertexShader.replace('uniform mat3 breath;','uniform mat3 breath,follow;');
  mirrored(arm,'drape',drape);
  handRig(fore,s,part,skin,follow,guard)
 }
}
function handRig(fore,side,part,silk,follow,guard){
 const palm=root(fore,.025*side,-.261,-.078);
 const inner=root(palm);inner.scale.set(side,1,-1);
 part(inner,'hand',0,0,0,silk);
 const fingers=[];
 for(const [y,z,w] of [[-.081,.032,.962],[-.087,.011,1.032],[-.084,-.01,.956],[-.074,-.029,.81]]){
  const knuckle=part(inner,'proximal',0,y,z,silk);
  knuckle.scale.setScalar(w);
  const joint=part(knuckle,'middle',0,-.039,0,silk);
  const end=part(joint,'distal',0,-.026,0,silk);
  fingers.push({knuckle,joint,end})
 }
 const flare=ell(palm,flat(0xb4ffec,{blending:G.AdditiveBlending,transparent:true,depthWrite:false}),0,-.173,-.024,.012,.019,.012);
 sleeveHands.push({palm,side,fingers,flare,follow,guard})
}
function gesturePose(g,t){
 for(const {palm,side,fingers,flare} of sleeveHands){
  const sign=max(g.seal,side>0?max(g.hand,g.lift,g.slice):.93*g.hand);
  flare.visible=sign>.068;flare.material.opacity=sign*(.54+.16*sin(16*t));
  for(let i=0;i<4;i++){
   const {knuckle,joint,end}=fingers[i];
   const stretch=i<2,flex=stretch?.03:1.26;
   knuckle.rotation.x=(1.5-i)*(.064-.037*sign);
   knuckle.rotation.z=-mix(.173+.056*i+.044*sin(1.9*t+i*.49),flex*.81,sign);
   joint.rotation.z=-mix(.287+.056*i,flex*1.068,sign);
   end.rotation.z=-mix(.153+.061*i,flex*.62,sign)
  }
 }
}
function flutter(p,t){
 const {detail,pendants,wind,phase,breath}=vestments;
 const gust=swordPose.wind;
 wind.value.set(gust,-swordPose.trail-.22*swordPose.turn,p.spread,p.warp);
 phase.value.set(t*4.37,t,t*.5,p.speed);
 const flip=new G.Matrix4().makeScale(1,1,-1);
 breath.value.setFromMatrix4(flip.clone().multiply(new G.Matrix4().makeRotationFromQuaternion(torso.quaternion)).multiply(flip));
 pendants.forEach((m,j)=>{
  m.rotation.x=-.096+.163*sin(t*3.19+j*2)+gust*.55;
  m.rotation.z=(2*j-1)*(.24+.12*sin(t*2.54+j)+.34*gust)+p.bank*.46;
 });
 const distance=cam.position.distanceTo(flight.position);
 detail(orbit.portrait||distance<3?0:distance<14?1:2);
}

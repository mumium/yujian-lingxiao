// Reuse the licensed swordman's rest mesh and texture atlas. Each opponent
// owns its bones, while the mask, armour, cloth and blades share geometry.
const raiderParts=new Map();
function makeRaider(){
 const group=new G.Group(),frame=root(group,0,-2.37,0);
 frame.scale.setScalar(2.63);frame.rotation.y=Math.PI;
 const source=hips.parent;
 let robe=raiderParts.get('robe');
 if(!robe){
  robe=source.material.clone();
  robe.emissive.set(0xcf4860);
  robe.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    vec3 texel=diffuseColor.rgb;
    float value=dot(texel,vec3(.24,.59,.17));
    vec3 brocade=mix(vec3(.032,.014,.043),vec3(.56,.062,.082),smoothstep(.022,.22,value));
    diffuseColor.rgb=mix(brocade*(.37+value*2.4),texel*vec3(1.43,.95,.82),smoothstep(.027,.12,texel.r-texel.b));
   `)
  };
  raiderParts.set('robe',robe)
 }
 const suit=new G.SkinnedMesh(source.geometry,robe);
 suit.name='玄衣剑修 · xiamilisite 改编';suit.frustumCulled=false;
 const ref=source.skeleton.bones,bones=ref.map(b=>joint(null,...b.position.toArray()));
 ref.forEach((b,i)=>(i?bones[ref.indexOf(b.parent)]:suit).add(bones[i]));
 suit.bind(new G.Skeleton(bones,source.skeleton.boneInverses),source.bindMatrix);
 frame.add(suit);
 const [,chest,skull]=bones;
 const brass=0xd7a56a,bronze=0x8b5136,midnight=0x201931,iron=0x33344c,redSilk=0x851b31;
 function part(parent,key,build,mat=stoneMat){
  if(!raiderParts.has(key)){
   const b=new Batch();build(b);
   raiderParts.set(key,b.finish(new G.Group(),mat))
  }
  const m=raiderParts.get(key).clone();parent.add(m);return m
 }
 function curve(b,c,r,...p){
  b.put(new G.TubeGeometry(new G.CatmullRomCurve3(p),16,r,6,false),c,0,0,0)
 }
 const mask=(u,v)=>{
  const width=.092*(.4+.6*sin(v*2.14)**.68);
  const x=u*width,y=.005+.212*v+.042*u*u*(1-v);
  const z=-.027-(.086+.016*sin(v*3.14))*sqrt(max(0,1-u*u))-.026*exp(-u*u*33-((v-.34)**2)*21);
  return V(x,y,z)
 };
 part(skull,'mask',b=>{
  b.put(ballGeo,midnight,0,.126,.009,.097,.127,.115);
  b.put(ballGeo,midnight,0,.254,.044,.055,.065,.061);
  b.put(surface(56,34,(u,v)=>mask(2*u-1,v).toArray()),iron,0,0,0);
  for(const s of [-1,1]){
   const P=(x,y)=>mask(s*x,y).add(V(0,0,-.0035));
   curve(b,brass,.004,P(.02,.04),P(.16,.43),P(.066,.71),P(.34,.95),P(.36,1));
   for(let i=0;i<3;i++){
    const k=i*.044;
    curve(b,i===1?bronze:brass,.0012,P(.18+k,.74),P(.33+k,.83),P(.47+k,.911),P(.69+k,.943));
    curve(b,bronze,.0013,P(.19,.484-k*.42),P(.48,.469-k*.42),P(.88,.608-k*.42))
   }
   for(let i=0;i<7;i++)b.put(ico,brass,...P(.26+i*.084,.66+.025*sin(i*.63)).toArray(),.002,.002,.002);
   curve(b,brass,.006,P(.05,.61),P(.33,.69),P(.76,.71),P(.975,.89));
   for(let j=0;j<4;j++)curve(b,j===0?brass:bronze,.0023,
    P(.1,.43-.084*j),P(.42,.404-.086*j),P(.86,.54-.089*j),P(.987,.64-.1*j));
   for(let j=0;j<7;j++){
    const a=.64+j*.36;
    curve(b,0x111020,.012,V(s*.065,.176,.003),V(.094*s,.136,.037+.008*j),
     V(s*(.112+.019*sin(a)),.014,.081+.012*j),V(s*.112,-.074,.189+.022*j))
   }
   for(let j=0;j<3;j++){
    const p=V(s*(.067-.012*j),.169+j*.019,-.037);
    b.bar(j===1?brass:midnight,p,V(s*(.146-.025*j),.269+j*.044,.069),.026-j*.003,true)
   }
   curve(b,brass,.0034,V(0,.194,-.125),V(s*.07,.227,-.059),V(s*.083,.236,.043),V(0,.235,.093))
  }
  b.put(ico,0xbc183d,0,.182,-.116,.014,.023,.009);
  b.bar(brass,V(-.115,.252,.046),V(.114,.275,.036),.004)
 });
 part(skull,'eyes',b=>{
  for(const s of [-1,1])b.put(surface(18,4,(u,v)=>{
   const y=.52+.115*u+.067*(v-.5)*sin(Math.PI*u);
   return mask(s*(.155+.62*u),y).add(V(0,0,-.004)).toArray()
  }),0xff6773,0,0,0)
 },lampMat);
 part(chest,'gorget',b=>{
  b.put(ballGeo,midnight,0,.578,-.012,.127,.096,.108);
  b.put(ballGeo,iron,0,.48,.005,.235,.085,.114);
  for(let j=0;j<4;j++){
   const r=.123+j*.027;
   b.put(surface(56,7,(u,v)=>{
    const a=u*TAU,R=r+.044*v;
    return [R*sin(a),.647-.038*j-.068*v-.078*max(cos(a),0)**6,-.013-R*.82*cos(a)]
   }),j%2?midnight:redSilk,0,0,0);
   const ring=Array.from({length:49},(_,i)=>{
    const a=i*TAU/48;return V((r+.044)*sin(a),.579-.038*j-.078*max(cos(a),0)**6,-.013-(r+.044)*.82*cos(a))
   });
   b.put(new G.TubeGeometry(new G.CatmullRomCurve3(ring),54,.0036,5,false),brass,0,0,0)
  }
  b.put(ico,brass,0,.334,-.197,.04,.064,.02);
  b.put(ico,0xb60d35,0,.334,-.211,.026,.044,.017)
 });
 const hems=[];
 for(let i=0;i<2;i++){
  const side=2*i-1,arm=bones[3+i*3],fore=bones[4+i*3];
  const plate=part(arm,'shoulder',b=>{
   for(let j=0;j<4;j++){
    const panel=(a,v)=>{
     const R=.159-.014*j-.037*v+.012*sin(3.14*v);
     return V(.032+j*.029+cos(a)*R,.101-j*.055-.093*v-.051*sin(a)**2,-.013+.136*sin(a))
    };
    b.put(surface(32,7,(u,v)=>panel((u-.5)*4,v).toArray()),j%2?iron:midnight,0,0,0);
    const hem=Array.from({length:25},(_,k)=>panel((k-12)/6,1));
    b.put(new G.TubeGeometry(new G.CatmullRomCurve3(hem),26,.0043,5,false),brass,0,0,0);
    for(let k=-4;k<=4;k++)b.put(ico,brass,...panel(k*.41,.69).toArray(),.006,.006,.006)
   }
   for(let j=0;j<4;j++)b.bar(j%2?bronze:iron,V(.032,.052,.008*j),V(.211+.025*j,.104+.031*j,.118+.024*j),.046,true)
  });
  plate.scale.x=side;
  const gauntlet=part(fore,'sleeve',b=>{
   const sleeve=(u,v,bias=0)=>{
    const a=TAU*u,r=bias+.097-.036*v+.012*cos(a*9)*sin(Math.PI*v);
    return [.14*v+r*sin(a),.023-.257*v,-.117*v+r*cos(a)]
   };
   b.put(surface(44,20,(u,v)=>sleeve(u,v)),iron,0,0,0);
   for(let j=0;j<5;j++)b.put(surface(44,2,(u,v)=>sleeve(u,.047+.219*j+v*.05,.003)),brass,0,0,0);
   b.put(ballGeo,midnight,.144,-.276,-.125,.039,.071,.051);
   for(let j=0;j<5;j++){
    const end=V(.116+.006*j,-.382+.013*abs(j-2),-.188+.026*j);
    b.bar(iron,V(.14,-.289,-.169+j*.021),end,.012);
    b.bar(brass,end,end.clone().add(V(-.023,-.032,-.007)),.011,true)
   }
  });
  gauntlet.scale.x=side;
  const cape=part(chest,'mantle',b=>{
   const edge=(u,v)=>[.17+(.23+v*.25)*(u-.5)+v*v*.22,
     .45-1.36*v+.082*sin(7*u)*v**4,.11+v*v*.59+.038*sin(u*19-v*4)];
   b.put(surface(36,38,edge),redSilk,0,0,0);
   for(let j=0;j<4;j++)b.put(surface(2,35,(u,v)=>{
    const p=edge(j%2?.94+.044*(j>>1)+u*.011:.02+.042*(j>>1)+u*.011,v);
    p[2]+=.006;return p
   }),brass,0,0,0)
  });
  cape.scale.x=side;hems.push(cape)
 }
 function sword(b){
  b.put(surface(8,24,(u,v)=>{
   const r=(.048+.019*(1-v))*(1-ramp(.79,1,v));
   return [r*sin(u*TAU),-1.11+v*3.42,.021*cos(u*TAU)]
  }),0xe0dcef,0,0,0);
  b.bar(redSilk,V(0,-1.78,0),V(0,-1.09,0),.039);
  b.bar(0xfa316d,V(0,-1.03,.021),V(0,2,.015),.012,true);
  for(const s of [-1,1])curve(b,brass,.047,V(0,-1.07,0),V(.23*s,-1.1,0),V(.49*s,-.92,0));
  b.put(ico,brass,0,-1.81,0,.087,.162,.083)
 }
 const ride=part(group,'sword',sword);ride.position.y=-2.37;ride.rotation.set(Math.PI/2,.56,0,'YXZ');
 ride.scale.set(2.96,1.32,1.14);
 const blades=Array.from({length:5},()=>part(group,'sword',sword));
 const flame=mesh(group,ballGeo,glowMaterial(0xff3067,.85),0,.06,1.6);
 return {group,animate(t,wind,flash){
  chest.rotation.set(-.14+.053*sin(t*2)-.22*wind,.32+.18*wind,.04*sin(t*2));
  skull.rotation.set(.12,-.31,0);
  for(let i=0;i<2;i++){
   const s=i*2-1,spell=i?wind:0;
   bones[3+3*i].rotation.set(-.18+.13*s+1.21*spell,0,s*(.14+.1*sin(t*1.7)-.49*spell));
   bones[4+3*i].rotation.set(.58+.52*spell,0,-.23*s);
   bones[5+3*i].rotation.x=-.09+s*.09;
   hems[i].rotation.set(-.074*sin(t*2.4+s)-.135*wind,s*.126*sin(t*1.87),s*.062*cos(t))
  }
  blades.forEach((m,i)=>{
   const a=t*.64+TAU*i/5;
   m.position.set((2.42+.49*wind)*sin(a),.26+2.17*cos(a),-1.06+.24*sin(a*2)+1.33*wind);
   m.rotation.set(.7+wind*.87,.16*sin(a),-.46*sin(a));
   m.scale.setScalar(.67+.11*wind)
  });
  flame.visible=flash+wind>0;flame.scale.setScalar(flash?3.17:.31+wind*1.12)
 }}
}

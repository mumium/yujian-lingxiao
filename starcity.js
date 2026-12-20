// The island city uses its own dressed limestone, bronze and lapis.
// Houses, palaces and curtain walls all share the same masonry scale.
const starCity=(()=>{
 const chalk=0xf2eee0,ash=0xb2babe,cream=0xe2dac6,grey=0x83919d,
       bronze=0xc29251,blue=0x344b5b,deep=0x203444,glass=0x467185;
 const masonry=gloss(0xffffff,{vertexColors:true,side:G.DoubleSide,shininess:6,specular:0x171411});
 const stone=`
  float joint(vec3 w,vec3 n){
   vec2 uv=vec2((abs(n.x)>abs(n.z)?w.z:w.x)*.354,w.y*.722);
   uv.x+=.5*mod(floor(uv.y),2.);
   vec2 edge=abs(fract(uv)-.5),a=max(vec2(.00001),fwidth(uv));
   vec2 line=smoothstep(.471-a,.494+a,edge)*(1.-smoothstep(.04,.56,a));
   float brick=fract(sin(dot(mod(floor(uv),511.),vec2(.41,2.1)))*327.87);
   return 1.-.25*max(line.x,line.y)-.094*(1.-brick)*(1.-smoothstep(.25,2.,max(a.x,a.y)));
  }
 `;
 masonry.onBeforeCompile=m=>{
  m.uniforms.quarry=wallMap;
  m.vertexShader='varying vec3 ashlar;\n'+m.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   ashlar=(modelMatrix*vec4(position,1.)).xyz;`);
  m.fragmentShader='varying vec3 ashlar;uniform sampler2D quarry;\n'+mineralGL+stone+m.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 normalStone=normalize(cross(dFdx(ashlar),dFdy(ashlar)));
   float mortar=joint(ashlar,normalStone);
   vec2 cut=vec2(dot(ashlar.xz,vec2(.68,.72)),ashlar.y+ashlar.x*.125);
   float grit=mineral(quarry,cut*.064).g;
   float weather=.872+.235*grit;
   float tide=smoothstep(.2,18.,ashlar.y+grit*3.);
   diffuseColor.rgb*=weather*mortar*mix(vec3(.23,.414,.53),vec3(1.),tide);
  `)
 };
 function arch(b,c,x,y,z,w,h,a=0){
  // Recess with a semicircular head, local +Z towards the promenade.
  const q=new G.Quaternion().setFromAxisAngle(UP,a);
  b.box(c,x,y-.23*w,z,w,h-.46*w,.095,q);
  b.put(archHead,c,x,y+h*.5-.49*w,z,w,w,.093,q)
 }
 const archHead=surface(10,1,(u,v)=>[(u-.5),sqrt(max(0,.25-(u-.5)**2))*v,0]);
 const disc=new G.CylinderGeometry(1,1,1,32);
 const drum=new G.CylinderGeometry(.97,1,1,16);
 const hip=surface(8,2,(u,v)=>{
  const a=u*TAU+Math.PI/8;
  return [cos(a)*(1-v*.921),v*(.93+.07*v),sin(a)*(1-v*.921)]
 });
 function hall(base,details,lights,height,seed){
  const h=height*.79;
  for(let f=0;f<2;f++){
   const w=f?.537:.715,r=f?.57:.69,y=f?h*.61:0,k=f?h*.41:h*.61;
   base.box(f?cream:chalk,0,y+k*.5,0,w*2,k,r*2);
   for(const [u,v,t,c] of [[.08,.136,1.09,ash],[.19,.055,1.13,chalk],[.80,.028,1.073,bronze],[.886,.11,1.134,chalk],[.99,.078,1.174,blue]]){
    base.box(c,0,y+u*k,0,2*w*t,v*k,2*r*t)
   }
   for(let j=0;j<4;j++){
    const a=j*Math.PI/2,q=new G.Quaternion().setFromAxisAngle(UP,a),n=j%2?w:r,l=j%2?r:w;
    for(let i=-2;i<=2;i++){
     const p=V(i*l*.38,y+k*.51,n+.014).applyQuaternion(q);
     arch(base,deep,...p.toArray(),.265*l,.546*k,a);
     const m=p.clone().add(V(.023*sin(a),0,.023*cos(a)));
     arch(lights,0xffcd85,...m.toArray(),.147*l,.38*k,a);
     const z=V((i-.5)*l*.38,y+k*.51,n+.052).applyQuaternion(q);
     details.box(chalk,...z.toArray(),.057,.59*k,.091,q);
     details.box(ash,z.x,y+.77*k,z.z,.091,.062,.105,q)
    }
   }
  }
  for(let d of [-1,1]){
   const x=.643*d,H=(d<0&&seed===1?1.34:1.05)*h;
   base.box(chalk,x,.5*H,0,.39,H,.645);
   for(const [k,w,c] of [[.131,.48,ash],[.754,.454,cream],[.842,.474,blue],[.985,.44,bronze],[1,.49,deep]]){
    base.box(c,x,k*H,0,w,.065,w*1.63)
   }
   for(const j of [-1,1]){
    arch(base,blue,x,.49*H,j*.339,.162,.42*H,j<0?Math.PI:0);
    details.box(bronze,x,.49*H,j*.366,.033,.457*H,.035);
    lights.box(0xeeb16d,x,.918*H,j*.336,.23,.117*H,.024)
   }
   base.put(hip,blue,x,H+.027,0,.346,.283,.519);
   base.bar(bronze,V(x,H+.21,0),V(x,H+.512,0),.021,true)
  }
  base.put(hip,seed?glass:blue,0,h+.018,0,.84,.27,.93);
 }
 const sill=228;
 function headland(g){
  const rocks=new Batch(),pines=new Batch();
  for(const d of [-1,1]){
   // Vertical jointed buttresses overlap the land mesh. Keep the spillway
   // recessed at the centre and carry a few low ledges down to the harbour.
   for(let i=0;i<14;i++){
    const key=31*i+d*47,x=d*(39+i*13.1),z=45+7*cos(i*.56+d);
    const h=i===0?sill+4:sill-1-92*ramp(8,14,i)-25*rng(key);
    const r=i===0?21:18+10*rng(key+1);
    const part=atelier.geometry('karst','fault'+(i+(d<0?2:0))%6,1);
    rocks.put(part,0xffffff,x,-8,z,r,(h+8)*.25,36);
    obstacles.push({g,x,z,r:r*.81,depth:26,box:true,y:-6,top:h-2});
    for(let j=0;j<4;j++){
     const y=h*(.24+.19*j)+9*sin(key+j);
     const p=x+d*7*sin(i*2+j);
     rocks.put(shorelineStones[(i+j)%5],0xffffff,p,y,z+21,r*.58,7,9);
     if(rng(key+67*j)>.29)cragPine(pines,p,y+3.9,z+22,5+10*rng(key+j),key+j)
    }
    cragPine(pines,x,h-2,z,6+8*rng(i),key)
   }
  }
  solid(rocks.finish(g,cliff));pines.finish(g);
  const torrent=shader(commonVS,commonFS+noiseGL+`
   void main(){
    float t=sqrt(max(0.,1.-st.y)),u=st.x;
    float timeFlow=t*17.-time*2.64;
    float plumes=fb(vec2(u*11.,timeFlow*.39));
    float flow=fb(vec2(u*32.+1.7*plumes,timeFlow));
    float threads=fb(vec2(123.*u+plumes*4.,timeFlow*2.18));
    float fringe=smoothstep(.03,.23,min(u,1.-u)+.142*(flow-.48));
    float foam=smoothstep(.26,.93,plumes*.32+flow*.66+threads*.21+t*t*.17);
    vec3 rgb=mix(vec3(.24,.476,.566),vec3(.898,.953,.968),foam);
    rgb*=mix(vec3(1.),vec3(.36,.61,.94),night);
    gl_FragColor=vec4(mix(rgb,haze,mist()),fringe*(.37+.51*foam)*(1.-mist()));
   }`,{},{side:G.DoubleSide,transparent:true,forceSinglePass:true,depthWrite:false});
  // Soft depth through spray. The fading edges of overlapping lobes
  // must never turn into a solid white mound at the base of a fall.
  const drift=shader(commonVS,commonFS+noiseGL+`
   void main(){
    vec3 V=normalize(cameraPosition-w);
    float rim=max(0.,dot(normalize(n),V));
    float swirl=fb(w.xz*.054+vec2(w.y*.087-time*.32,w.y*.106+time*.17));
    float air=pow(rim,1.54)*smoothstep(.16,.8,swirl);
    vec3 fog=mix(vec3(.758,.862,.901),vec3(.21,.385,.65),night);
    gl_FragColor=vec4(mix(fog,haze,mist()),.39*air*(1.-mist()));
   }`,{},{transparent:true,depthWrite:false});
  function cascade(x,z,y,width,run){
   for(let layer=0;layer<2;layer++){
    const ribbon=surface(31,42,(u,v)=>{
     const drop=1-v;
     const X=(u-.5)*width*(1+.38*drop+.081*cos(9*v+layer));
     return [x+X+2*sin(15*u+v*7+layer)*drop,(y+5)*v-4,
      z+run*sqrt(drop)+layer*3+sin(24*u+3*v)*1.74+2*cos(u*9+layer)]
    });
    mesh(g,ribbon,torrent)
   }
   sprayBed(root(g,x,0,z+run),width*1.84,0);
   const mistBank=new Batch();
   for(let i=0;i<11;i++){
    const f=width*(.23+.44*rng(i+881));
    mistBank.put(ballGeo,0xffffff,x+sin(i*2.4)*width*.68,f*.52,
      z+run+14*cos(i*2.4),f*1.55,f*(.6+1.1*rng(i)),f)
   }
   mistBank.finish(g,drift)
  }
  cascade(0,39,sill,46,54);
  for(const d of [-1,1]){
   cascade(d*156,42,sill-13,19,63);
   cascade(d*195,32,sill-66,12,69)
  }
 }
 function tower(g,x,y,z,r,count){
  const variant=count===5?0:Math.floor(rng(31*g.position.x+g.position.z+411)*3);
  const key=3*count+variant;
  let plan=plans.get(key);
  if(!plan){
   const base=new Batch(),details=new Batch(),lights=new Batch();
   const height=1.34+.592*count;
   function shaft(X,Y,Z,rise,W,n,main){
    const band=(a,b,width,c,form=disc)=>base.put(form,c,X,Y+a*rise,Z,W*width,b*rise,W*width);
    band(.454,.91,1,chalk,drum);
    band(.09,.156,1.074,ash);band(.172,.026,1.137,cream);
    band(.762,.032,1.049,grey);band(.798,.023,1.118,cream);
    band(.928,.142,.892,cream);
    band(.882,.033,1.133,deep);band(.912,.018,1.17,bronze);
    band(.977,.033,1.025,ash);band(1,.023,1.107,chalk);
    const roof=main&&count>2?.95:main?.57:.84;
    base.put(hip,main?blue:glass,X,Y+rise,Z,1.18*W,W*roof,1.18*W);
    base.bar(bronze,V(X,Y+rise+.65*W*roof,Z),V(X,Y+rise+W*(roof+.75),Z),W*.069,true);
    lights.put(ico,0xffdc91,X,Y+rise+W*(roof+.19),Z,W*.085,W*.117,W*.085);
    for(let j=0;j<n;j++){
     const a=TAU*j/n,s=sin(a),c=cos(a),q=new G.Quaternion().setFromAxisAngle(UP,a);
     const box=(b,t,rad,h,wide,tall,deep)=>b.box(t,X+s*W*rad,Y+rise*h,Z+c*W*rad,W*wide,rise*tall,W*deep,q);
     box(base,chalk,1,.511,.145,.696,.14);
     box(base,grey,1.041,.72,.183,.056,.13);
     box(details,bronze,1.071,.722,.192,.014,.14);
     box(details,ash,1.042,.266,.236,.116,.17);
     const u=a+Math.PI/n,tx=sin(u),tz=cos(u);
     const window=(b,t,rad,h,w,H)=>arch(b,t,X+tx*rad*W,Y+h*rise,Z+tz*rad*W,W*w,rise*H,u);
     window(base,deep,.994,.542,.261,.34);
     window(lights,0xfac47d,1.003,.537,.129,.247);
     window(base,deep,.894,.945,.239,.055);
     if(main){
      window(details,bronze,1.008,.537,.032,.316);
      window(details,glass,1.028,.245,.174,.088);
      const p=V(X+tx*W*1.08,Y+rise,Z+tz*W*1.08);
      details.bar(bronze,p,V(X,Y+rise+W*roof,Z),W*.018)
     }
    }
   }
   base.put(disc,cream,0,.195,0,.92,.42,.92);
   base.put(disc,grey,0,.33,0,.983,.071,.983);
   base.put(disc,chalk,0,.404,0,1,.072,1);
   if(variant)hall(base,details,lights,height,variant-1);else{
   shaft(0,.255,0,height,.606,12,true);
   for(let j=0;j<4;j++){
    const a=TAU*j/4+.656;
    shaft(.684*sin(a),.28,.684*cos(a),height*(j%2?.57:.423),.239,8,false)
   }
   }
   const scratch=new G.Group();
   plan={a:base.finish(scratch,masonry),b:details.finish(scratch,masonry),c:lights.finish(scratch,lampMat),height};
   plans.set(key,plan)
  }
  const frame=root(g,x,y,z);frame.scale.setScalar(r);
  frame.rotation.y=.47+g.position.z*.034;
  frame.scale.y*=count<5?.72+.33*rng(g.position.z*16+357):1;
  const a=plan.a.clone(),b=plan.b.clone(),c=plan.c.clone();
  frame.add(a,b,c);solid(a);
  finer.push({g,mesh:b,radius:92+r*8});
  obstacles.push({g,x,z,r:r*.938,y,top:y+frame.scale.y*(plan.height*(variant===2?1.076:variant?.81:1)+.66)})
 }
 const plans=new Map();
 function curtain(){
  // Sea wall centred on the mountain. Openings at the south gate and
  // either side of the harbour admit small craft and low-flying players.
  const R=453,offset=Math.asin(87/R);
  const dir=a=>V(sin(a),0,cos(a));
  for(let i=0;i<64;i++){
   const t=(i+.5)*TAU/64,angle=t+offset;
   if(min(i,63-i)<3||i===15||i===48)continue;
   const x=-87+R*sin(angle),z=-125+R*cos(angle),g=site(x,0,z);
   const lift=(sill-32)*(1-ramp(3,10,min(i,63-i)));
   const high=99+13*cos(3*t)+7*cos(t*7)+lift,foot=32+8*cos(t*3)+lift;
   const b=new Batch(),detail=new Batch(),lit=new Batch();
   const point=(u,v=0)=>dir(angle+u/R).multiplyScalar(R+v).sub(dir(angle).multiplyScalar(R));
   const box=(batch,c,u,r,y,w,h,d)=>{
    const p=point(u,r),q=new G.Quaternion().setFromAxisAngle(UP,angle+u/R);
    batch.box(c,p.x,y,p.z,w,h,d,q)
   };
   const bluff=surface(18,14,(u,v)=>{
    const j=TAU*u;
    const length=(.76+.48*(1-v)**1.7)*(.95+.105*sin(8*j+t*24+v*.91)+.06*sin(3*j-v*4)+.045*cos(v*12+j*2));
    const a=angle+j;
    const p=dir(a).multiplyScalar(length*31);
    return [p.x,-9+(foot+14)*v,p.z]
   });
   solid(mesh(g,bluff,cliff));
   const H=high-foot;
   for(const [y,h,d,c] of [[foot,11,37,grey],[foot+H*.49,H,26,chalk],[foot+8,5,32,ash],[high-6,3,31,grey],[high-3,3,32,chalk],[high,.94,32.6,bronze]]){
    box(b,c,0,0,y,48.2,h,d)
   }
   for(let k=-2;k<=2;k++){
    const u=k*8.82;
    box(b,ash,u,13,foot+.474*H,1.18,.842*H,3.7);
    box(detail,cream,u,15,foot+.48*H,.83,.811*H,1.9);
    box(detail,bronze,u,16,high-12,1.74,1,1.63);
    for(let d of [-1,1]){
     box(b,chalk,u+2*d,13,high+2.2,2.9,4.42,3.16);
     box(detail,blue,u+2*d,13,high+4.419,3.36,.62,3.78)
    }
    const p=point(u,16.6);
    obstacles.push({g,x:p.x*.66,z:p.z*.66,y:-8,r:19,top:high+4})
   }
   if(i%2===0){
    for(const [y,w,h,d,c] of [[high-13,18,59,25,cream],[high+12,22,4,30,ash],[high+19,15,12,22,deep],[high+25,20,2,27,blue],[high+27,15,2,21,chalk]]){
     box(b,c,0,12,y,w,h,d)
    }
    for(let k=-1;k<=1;k++){
     box(lit,0xffd697,4.33*k,23.83,high+19,2.61,6.72,.77);
     box(b,ash,k*6,25,high-13,2.14,41,1.76)
    }
    const p=point(0,12);
    obstacles.push({g,x:p.x,z:p.z,r:15,top:high+28,y:foot})
   }
   solid(b.finish(g,masonry));
   finer.push({g,mesh:detail.finish(g,masonry),radius:367});
   if(lit.v.length)lit.finish(g,lampMat)
  }
 }


 function gate(){
  const g=site(0,sill,319);
  headland(site(0,0,319));
  const marble=atelier.surface('Sea gate | dressed limestone');
  marble.fragmentShader=stone+marble.fragmentShader.replace('/* glaze */',`
   if(rock>.5){
    float dry=smoothstep(-2.,37.,w.y);
    float mortar=joint(w,N);
    float rim=pow(1.-abs(dot(V,N)),2.);
    vec3 pearl=ink*ink*vec3(1.12,1.22,1.34);
    vec3 diffuseRock=pearl*(.532+.48*sat(dot(N,K))+.42*sat(dot(N,L)));
    diffuseRock*=mix(vec3(1.),vec3(.249,.42,.677),night);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,diffuseRock,.54)*mortar*(.55+.45*dry);
   }
  `);
  for(const d of [-1,1]){
   const wing=root(g);
   wing.scale.x=d;
   const pier=mesh(wing,atelier.geometry('harbour','pier'),marble);
   solid(pier);
   for(let s of [-1,1]){
    const star=mesh(wing,atelier.geometry('harbour','astrolabe'),marble,94,124,28*s);
    star.rotation.y=s===1?0:Math.PI;
    stars.push(star)
   }
   for(const [x,r,top,depth] of [[51,12,223,28],[74,11,183,21],[98,15,161,24],[128,16,174,26]]){
    obstacles.push({g,x:d*x,z:0,y:-1,top,r,depth,box:true})
   }

   // Curved reveal on the two upper corners of the portal.
   for(let j=0;j<5;j++){
    const x=39-18*j/4,y=151+24*sqrt(1-((x-20)/22)**2);
    obstacles.push({g,x:d*x,z:0,r:2.62,box:true,depth:21,y:y-3,top:y+4})
   }
  }
  const veil=shader(commonVS,commonFS+noiseGL+`
   uniform vec3 pilot;uniform float gateY;
   void main(){
    float dist=distance(w,cameraPosition);
    float x=abs(st.x*2.-1.);
    float swell=fb(vec2(w.x*.08,w.y*.061+time*.43));
    float hair=fb(vec2(w.x*.72,w.y*.051+time*.71)+swell*.57);
    float spume=fb(vec2(w.x*.198,w.y*.149+time*.91)+hair*.37);
    float edge=smoothstep(.73,.99,x);
    float tail=1.-smoothstep(2.,9.,w.y-gateY+3.*swell);
    vec3 lake=mix(vec3(.056,.247,.567),vec3(.29,.781,.986),swell*.74+hair*.3);
    lake+=vec3(.296,.657,.883)*edge*hair;
    float crest=exp(-abs(w.y-gateY-4.-2.61*swell)*.28);
    vec3 foam=mix(vec3(.30,.674,.825),vec3(.99,.987,1.),.91*hair+.31*spume);
    vec3 tint=mix(lake,foam,tail)+vec3(.19,.29,.38)*crest;
    float reach=length((w-pilot)*vec3(1.,1.,.56));
    float pulse=exp(-reach*.076);
    tint+=pulse*vec3(.21,.69,1.)*pow(.5+.5*cos(reach*1.58-time*8.4),3.);
    float alpha=(.36+.29*swell+.12*hair+edge*.14+.149*tail)*smoothstep(2.,24.,dist)*smoothstep(1.,8.,reach);
    gl_FragColor=vec4(mix(tint*(1.-.36*night),haze,mist()),alpha*(1.-mist()));
   }`,{pilot:pilotU,gateY:{value:sill}},{side:G.DoubleSide,transparent:true,forceSinglePass:true,depthWrite:false});
  const portal=surface(60,58,(u,v)=>{
   const y=v*176,k=max(0,(y-151)/25);
   return [(2*u-1)*(19.96+21.33*sqrt(max(.0,1-k*k))),y,4+36*(1-ramp(.0,48,y))**.92+3.31*sin(Math.PI*u)]
  });
  mesh(g,portal,veil);

 }
 const stars=[];
 function rotate(t){stars.forEach((m,i)=>m.rotation.z=(i%2?1:-1)*t*.068)}
 return {sill,masonry,arch,tower,curtain,gate,rotate}
})();

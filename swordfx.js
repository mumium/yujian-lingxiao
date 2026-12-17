// World-space effects, shared by the four spells. All meshes are reused between casts.
// During an array the camera can be inside the formation. Fade only
// fragments between the lens and the rider, leaving distant ranks intact.
const riderDepth={value:0};
function spellShader(vertex,fragment,uniforms={},options={}){
 const shaded='uniform float riderDepth;\n'+fragment.replace(/}\s*$/, `
  if(riderDepth>.01){
   float z=1./gl_FragCoord.w;
   gl_FragColor.a*=smoothstep(riderDepth*.64,riderDepth+.55,z);
   if(gl_FragColor.a<.003)discard;
  }
 }`);
 return shader(vertex,shaded,{...uniforms,riderDepth},options)
}
function makeSwordFX(){
 const group=root(scene);
 group.name='青竹剑光';
 group.visible=false;

 // One master mesh. The blade is a lenticular jade crystal with a bright bevel,
 // engraved lozenges, bamboo nodes, curled wing guards and a suspended jewel.
 function carveSword(fittings=false){
  const vertices=[],indices=[],pigment=[];
  function point(x,y,z,c){
   vertices.push(x,y,z);pigment.push(c);return pigment.length-1
  }
  function strip(rows){
   let last;
   for(const line of rows){
    if(last)for(let j=1;j<line.length;j++)indices.push(last[j-1],last[j],line[j],last[j-1],line[j],line[j-1]);
    last=line
   }
  }
  function facet(x,y,z,dx,dy,dz,id){
   const n=point(x,y+dy,z,id);
   point(x+dx,y,z,id);point(x,y,z+dz,id+.33);point(x-dx,y,z,id);point(x,y,z-dz,id+.33);point(x,y-dy,z,id);
   for(let j=0;j<4;j++)indices.push(n,n+j+1,n+1+(j+1)%4,n+5,n+1+(j+1)%4,n+j+1);
  }
  function turn(rows,sides=10){
   strip(rows.map(([y,r,shade])=>Array.from({length:sides+1},(_,i)=>{
    const phi=TAU*i/sides;return point(r*cos(phi),y,r*sin(phi),shade)
   })))
  }
  function finish(){
   const g=geo(vertices,indices);
   g.setAttribute('metal',new G.Float32BufferAttribute(pigment,1));return g
  }
  // Only the two large blades get this second draw. On the smaller ranks
  // the pommel occupies less than a pixel and the extra edges would shimmer.
  const feathers=Array.from({length:3},(_,i)=>{
   const ys=[0,.031,.049,.044,.021,.020,.061];
   return [0,.044,.074,.093,.112,.131,.16].map((x,j)=>({
    x:x*(1-.105*i),y:-.294+ys[j]+i*(.018-j*.008),r:[.032,.018,.015,.014,.012,.007,.001][j]*(1-.19*i)
   }))
  });
  if(fittings){
   // A recessed jade cabochon surrounded by a scalloped bronze setting.
   // Its small facets face the camera during the axial cast.
   turn([[-.449,.015,6],[-.453,.025,6],[-.46,.026,5],[-.466,.024,6],[-.468,.022,6],
    [-.466,.019,5],[-.467,.018,6],[-.467,.015,6]],28);
   turn([[-.466,.016,4],[-.471,.012,4],[-.473,.006,4],[-.474,.0001,4]],12);
   for(let k=0;k<12;k++){
    const a=k*TAU/12;
    strip([[.005,-.474,.008],[.016,-.47,.075],[.024,-.468,.064],[.028,-.459,.001]].map(([r,y,w])=>
     [-1,0,1].map(s=>point(cos(a+s*w)*r,y+(s?.001:-.001),sin(a+s*w)*r,s?5:6))));
   }
   for(const sign of [-1,1]){
    // Chase the raised centre line of each feather. Use the very same
    // contours as the guard so the inlay cannot float free at the tip.
    for(const face of [-1,1]){
     feathers.forEach((feather,j)=>{
      strip(feather.map(({x,y,r})=>[-1,0,1].map(s=>
       point(sign*x,y+s*.31*r,face*r*((face>0?1.33:1.12)+(s?-.19:.17)),s?5:j===1?4:6))))
     });
     for(const {x,y,r} of feathers[0].slice(1,-1)){
      facet(sign*x,y,face*r*1.35,.39*r,.31*r,.39*r,6)
     }
    }
   }
   return finish()
  }
  const profile=[[-.282,.025],[-.241,.045],[-.181,.037],[-.154,.042],[-.13,.036],
    [.16,.031],[.355,.026],[.436,.015],[.54,.00015]];
  const bevel=[[-1,0,3],[-.9,.36,2],[-.72,.6,.35],[-.18,.94,.76],[-.09,1,2],[0,1.08,3],
   [.09,1,2],[.18,.94,.76],[.72,.6,.53],[.9,.36,2],[1,0,3]];
  for(const s of [-1,1]){
   strip(profile.map(([y,r])=>bevel.map(([x,d,id])=>point(r*x*s,y,s*d*r*.33,id))));
   // Raised golden bamboo leaves stand clear of both surfaces.
   for(let j=0;j<7;j++){
    const sign=j%2?1:-1,y=-.19+j*.076,r=(.04-.002*j);
    strip([[0,.003,0],[.022,.011,.26],[.061,.0005,.65]].map(([dy,w,x])=>
     [-1,0,1].map(k=>point(x*sign*r+k*w*.38,y+dy,s*(r*(.37-x*.07)+(k?0:.001)),k?1.15:1.85))));
   }
   feathers.forEach((feather,i)=>{
    strip(feather.map(({x,y,r})=>
     [[1,0,1.85],[.7,.8,1.08],[0,1.3,i===1?.45:1.51],[-.75,.65,1.04],[-1,0,1.85],[0,-1.1,1.23],[1,0,1.85]].map(([h,d,m])=>
      point(s*x,y+h*r,d*r,m))))
   })
  }
  turn([[-.46,.001,1],[-.433,.017,1.8],[-.42,.021,1.3],[-.412,.014,1.74],[-.397,.012,.45],
   [-.338,.014,.42],[-.326,.021,1.68],[-.313,.02,1.29],[-.302,.03,1.85],[-.279,.025,1.02]]);
  for(let y=-.404;y<-.338;y+=.013)turn([[y,.013,1.1],[y+.002,.015,1.83],[y+.005,.013,1.03]],8);
  facet(0,-.454,0,.023,.043,.021,.55);
  facet(0,-.267,0,.053,.087,.029,1.45);
  for(const s of [-1,1]){
   facet(0,-.266,.025*s,.021,.045,.014,.54);
   facet(0,-.265,.037*s,.007,.018,.005,3);
   facet(s*.105,-.261,0,.013,.024,.011,1.45)
  }
  return finish()
 }
 const bladeMat=spellShader(`
  attribute float metal;
  varying vec3 local,style,normalV,eye;
  varying float part;
  void main(){
   vec3 p=position;
   // With a forward-facing giant the grip is closest to the camera.
   // Shorten it as the blade grows, keeping both endpoints and the roll
   // axis fixed. The detached echoes use the same proportions.
   bool thrown=instanceColor.z>=5.;
   float giant=thrown?smoothstep(2.,33.,length(instanceMatrix[1].xyz)):0.;
   if(instanceColor.z>=3.){
    float grip=1.-smoothstep(-.242,-.19,p.y);
    p.xz*=mix(.84,.45-.065*giant,grip);
   }
   if(thrown){
    float lever=min(p.y+.46,(.54-p.y)*(.23/.77));
    p.y-=.69*giant*max(0.,lever);
    if(metal<3.8)p.y=max(p.y,mix(-.497,-.464,giant));
   }
   vec4 world=modelMatrix*instanceMatrix*vec4(p,1.);
   local=position;part=metal;style=instanceColor;
   if(thrown){
    style.z-=2.;
    if(position.y<-.417&&metal<3.8)part=1.44;
   }
   normalV=normalize(mat3(instanceMatrix)*normal);eye=cameraPosition-world.xyz;
   gl_Position=projectionMatrix*viewMatrix*world;
  }`,`
  uniform float time;
  varying vec3 local,style,normalV,eye;
  varying float part;
  void main(){
   vec3 N=normalize(normalV),V=normalize(eye);
   float gold=style.x, y=local.y;
   float flicker=.5+.5*sin(y*54.-time*9.+local.x*104.);
   float glint=pow(.5+.5*cos(time*9.-y*16.+local.x*28.),13.);
   float light=.65+.36*dot(N,normalize(vec3(.4,.87,.29)));
   float edge=pow(1.-abs(dot(N,V)),2.);
   float inlay=1.-smoothstep(.032,.08,abs(abs(fract(y*10.-.03)-.5)+abs(local.x*16.)-.43));
   vec3 jade=mix(vec3(.005,.16,.17),vec3(.10,1.,.72),smoothstep(.22,.93,part));
   jade=mix(jade,mix(vec3(.53,.148,.012),vec3(1.,.77,.165),smoothstep(.18,.9,part)),gold);
   jade=jade*(light+.15*flicker)+vec3(.25,.35,.26)*glint+.13*edge;
   if(y>-.225)jade+=inlay*vec3(.26,.25,.105);
   vec3 bronze=mix(vec3(.37,.105,.01),vec3(1.,.87,.39),smoothstep(.98,1.78,part))*light+glint*.36;
   vec3 c=part<.99?jade:part<1.93?bronze:mix(vec3(.25,1.,.87),vec3(1.,.84,.32),gold);
   if(part>2.51)c=vec3(1.,1.,.92);
   if(style.z>=3.){
    // Reflect a cool overhead sky and a warm horizon. The bevels and
    // chased brass change brightness as the actual mesh rolls past the eye.
    float charge=clamp(style.z-3.,0.,1.);
    vec3 faceNormal=normalize(cross(dFdx(eye),dFdy(eye)));
    if(dot(N,V)<0.)N=-N;
    if(dot(faceNormal,V)<0.)faceNormal=-faceNormal;
    vec3 facet=normalize(mix(N,faceNormal,.67));
    vec3 refl=reflect(-V,facet);
    float sky=smoothstep(-.15,.72,refl.y);
    float strip=exp(-abs(refl.y-.19-.13*refl.x)*12.);
    float specular=pow(max(0.,dot(refl,normalize(vec3(-.42,.74,.61)))),21.);
    float glimmer=pow(max(0.,dot(refl,normalize(vec3(.37,.51,-.84)))),48.);
    float polish=strip*.56+specular*.84+.86*glimmer;
    float wave=fract(time*1.58-y*1.14-abs(local.x)*1.93)-.5;
    float sweep=exp(-abs(wave)*27.);
    // A central channel divides the two fields of translucent nephrite.
    // The vein, chased leaves and the two bright edges have distinct finishes.
    float breadth=.037-.012*max(0.,y+.08)-.017*smoothstep(.34,.51,y);
    float u=abs(local.x)/breadth;
    float rib=1.-smoothstep(.033,.055,u);
    float reed=exp(-abs(u-.123)*61.);
    float grain=.5+.5*sin(900.*local.x+8.*sin(y*12.+u*2.)+y*70.);
    float bevel=smoothstep(.73,.94,u);
    float green=smoothstep(.24,.95,part);
    vec3 stone=mix(vec3(.004,.108,.137),vec3(.022,.67,.52),.46*green+.33*sky+.19*grain);
    stone+=vec3(.07,.27,.27)*(.54*edge+flicker*.29+charge*.42);
    stone+=vec3(.24,.68,.56)*(polish*.73+sweep*.31);
    stone+=vec3(.33,.58,.44)*inlay*.32;
    vec3 silver=mix(vec3(.38,.85,.78),vec3(.97,1.,.91),.47*sky+.34*edge+polish);
    vec3 trim=mix(vec3(.40,.181,.042),vec3(.97,.75,.32),.37*sky+.52*smoothstep(.97,1.82,part)+.1*glint);
    trim+=vec3(1.,.92,.68)*(polish*.85+.36*sweep+.13*edge);
    vec3 channel=mix(vec3(.16,.63,.53),vec3(.99,.99,.78),max(sweep,rib));
    vec3 body=mix(stone,silver,bevel);
    body=mix(body,channel,clamp(rib+.75*reed,0.,1.));
    if(part>=.99&&part<1.93)body=trim;
    if(part>2.52)body=vec3(.97,1.,.91);
    vec3 furniture=part<.99?stone*.69:part<1.93?trim:silver;
    if(part>2.52)furniture=vec3(1.,.98,.82);
    vec3 finished=mix(furniture,body,smoothstep(-.242,-.19,y));
    float aurum=smoothstep(.32,.8,gold);
    c=mix(finished,mix(c,trim,.32)+vec3(.21,.13,.065)*charge,aurum);
    c+=vec3(.113,.138,.094)*charge*(.24+glint+edge*.63);
    if(part>=3.8){
     vec3 opal=vec3(.025,.66,.55)*(.38+.85*sky)+vec3(.34,.63,.63)*polish;
     vec3 enamel=vec3(.043,.16,.152)*(.58+sky)+.15*polish;
     c=part<4.5?opal:part<5.58?enamel:trim;
    }
   }else c+=style.z*mix(vec3(.03,.22,.18),vec3(.28,.16,.05),gold);
   if(style.z>5.){
    float wake=.32+.41*edge+.27*smoothstep(.79,1.93,part);
    vec3 mist=mix(vec3(.023,.59,.68),vec3(.71,1.,.91),wake);
    c=mix(mist,vec3(1.,.9,.55),.38*smoothstep(.6,1.52,part));
    gl_FragColor=vec4(c,style.y*wake*.51);
   }else gl_FragColor=vec4(c,style.y);
  }`,{},{transparent:true,side:G.DoubleSide,forceSinglePass:true});
 function pool(geometry,material,capacity,order){
  const m=new G.InstancedMesh(geometry,material,capacity);
  m.frustumCulled=false;m.count=0;m.renderOrder=order;m.instanceMatrix.setUsage(G.DynamicDrawUsage);
  m.instanceColor=new G.InstancedBufferAttribute(new Float32Array(3*capacity),3).setUsage(G.DynamicDrawUsage);
  group.add(m);return m
 }
 // 144 main and court swords, two overlapping wheels while recasting,
 // their near volleys, and both giant techniques can all coexist.
 const blades=pool(carveSword(),bladeMat,336,1);
 const mounts=pool(carveSword(true),bladeMat,2,1);
 const obj=new G.Object3D(),basis=new G.Matrix4(),X=V(),Y=V(),Z=V(),vec=V();
 function blade(pt,dir,front,size,gold=0,opacity=1,power=0,roll=0,flame=0){
  if(size<=.0001||opacity<.01||blades.count>=blades.instanceMatrix.count)return;
  Y.copy(dir).normalize();X.crossVectors(Y,front);
  if(X.lengthSq()<.00001)X.crossVectors(Y,abs(Y.y)>.9?EAST:UP);
  X.normalize();Z.crossVectors(X,Y);
  obj.position.copy(pt);obj.quaternion.setFromRotationMatrix(basis.makeBasis(X,Y,Z));obj.rotateY(roll);
  obj.scale.setScalar(size);obj.updateMatrix();
  const i=blades.count++;blades.setMatrixAt(i,obj.matrix);blades.instanceColor.setXYZ(i,gold,opacity,power);
  if(flame>.01){
   blueFlame(flame,power>=5);
   if(mounts.count<mounts.instanceMatrix.count){
    const j=mounts.count++;
    mounts.setMatrixAt(j,obj.matrix);mounts.instanceColor.setXYZ(j,gold,opacity,power)
   }
  }
 }

 // Raised seals sit in a shared world-space basis. Their luminous enamel
 // is procedural and turns independently of the raised rings and finials.
 const seals=pool(new G.CircleGeometry(1,112),spellShader(`
  varying vec2 plane;varying vec3 signal;varying float dist;
  void main(){
   vec4 p=instanceMatrix*vec4(position,1.);
   plane=position.xy;signal=instanceColor;dist=distance(cameraPosition,p.xyz);
   gl_Position=projectionMatrix*viewMatrix*p;
  }`,noiseGL+`
  varying vec2 plane;varying vec3 signal;varying float dist;
  float ink(float d,float w){
   float px=clamp(fwidth(d),.001,.034);
   return 1.-smoothstep(w-.37*px,w+.74*px,abs(d));
  }
  void main(){
   float t=signal.y,r=length(plane),theta=atan(plane.y,plane.x);
   float a=theta+t*.28,b=theta-t*.57;
   float outer=ink(r-.946,.003)+ink(r-.864,.003)+ink(r-.851,.002);
   float tooth=fract(a*11.459156)-.5;
   float band=abs(r-.905);
   float script=(ink(band-.019*(.5+.5*cos(a*72.)),.003)*step(.09,abs(tooth))
     +ink(tooth,.042)*step(band,.023)+ink(band-.008,.0025)*step(abs(tooth),.17));
   outer+=script*(1.-smoothstep(.024,.032,band));
   float orbit=ink(r-.565,.004)+ink(r-.594,.0025)+ink(r-.252,.005)+ink(r-.29,.002);
   float rose=.39+.154*cos(b*6.);
   float petal=ink(r-rose,.005)+ink(r-(.78-rose),.004);
   float lotus=ink(r-(.18+.063*cos(8.*a)),.0045);
   float points=abs(sin(b*6.));
   float ray=ink(r*points,.010)*smoothstep(.07,.25,r)*(1.-smoothstep(.77,.83,r));
   float kite=ink(abs(r-.702)+points*.063-.106,.0035)*smoothstep(.55,.63,r);
   float ripple=abs(r-.744-.052*cos(a*18.));
   outer+=.74*ink(ripple,.0035);
   float cloud=fb(plane*3.+vec2(.22*t,-.14*t));
   float fan=pow(.5+.5*cos(theta*36.+sin(theta*12.)*2.-t*.49),5.);
   float glow=exp(-r*3.1)*(.85+1.1*cloud)+fan*.28*(1.-r)+.17*exp(-abs(r-.565)*23.);
   float inner=orbit+petal+lotus+ray+kite;
   vec3 jade=mix(vec3(.11,1.,.73),vec3(.96,1.,.84),min(1.,outer));
   vec3 gold=mix(vec3(1.,.60,.06),vec3(1.,.99,.76),clamp(inner*.69+glow*.4,0.,1.));
   float l=inner+.84*outer;
   vec3 color=mix(gold,jade,smoothstep(.64,.88,r));
   float fog=(1.-smoothstep(.79,1.,r))*(.24+.64*cloud);
   color=mix(mix(vec3(.013,.105,.135),vec3(.28,.14,.045),cloud),color,clamp(glow+l,0.,1.));
   float alpha=clamp(fog+l+glow*.52,0.,1.)*signal.x*smoothstep(.35,3.,dist);
   if(signal.z>.0)alpha*=smoothstep(signal.z-.095,signal.z,r);
   gl_FragColor=vec4(color,alpha);
  }`),16,0);
 Object.assign(seals.material,{side:G.DoubleSide,depthWrite:false,transparent:true,forceSinglePass:true});
 function sealDisc(p,right,deep,r,alpha,clock,opening=0){
  if(r<.001||alpha<.01||seals.count>=seals.instanceMatrix.count)return;
  Z.crossVectors(right,deep).normalize();
  obj.quaternion.setFromRotationMatrix(basis.makeBasis(right,deep,Z));
  obj.position.copy(p);obj.scale.setScalar(r);obj.updateMatrix();
  const i=seals.count++;seals.setMatrixAt(i,obj.matrix);
  seals.instanceColor.setXYZ(i,alpha,clock,opening)
 }
 // A lower-detail twin for every moving reflection. Even small reflections
 // have an actual ridge, two cutting bevels, a curved guard, grip and pommel.
 function reflectionShape(){
  const pts=[],metal=[],tri=[];
  function row(x,y,z,p){pts.push(x,y,z);metal.push(p);return metal.length-1}
  function surface(rows){
   for(let i=1;i<rows.length;i++){
    const a=rows[i-1],b=rows[i];
    for(let j=1;j<b.length;j++)tri.push(a[j-1],b[j-1],b[j],a[j-1],b[j],a[j])
   }
  }
  for(const sign of [-1,1]){
   surface([[-.28,.026],[-.211,.044],[-.12,.035],[.31,.027],[.44,.013],[.54,.0001]].map(([y,w])=>
    [[-1,0,2.36],[-.73,.19,.34],[0,.44,.88],[.73,.19,.41],[1,0,2.64]]
    .map(([x,d,p])=>row(sign*x*w,y,sign*w*d,p))));
   surface([[0,-.268,.049],[.064,-.24,.024],[.105,-.251,.015],[.145,-.207,.001]].map(([x,y,w])=>
    [[-1,0,1.2],[0,.74,1.85],[1,0,1.27],[0,-.74,1.72],[-1,0,1.2]]
    .map(([dy,dz,p])=>row(sign*x,y+dy*w,dz*w,p))));
  }
  surface([[-.46,.003,1.8],[-.428,.024,1.3],[-.401,.015,1.84],[-.339,.015,.31],[-.311,.028,1.74],[-.27,.028,.7]].map(([y,w,p])=>
   [0,1,2,3,4].map(i=>row(w*cos(i*TAU/4),y,w*sin(i*TAU/4),p))));
  const g=geo(pts,tri);g.setAttribute('metal',new G.Float32BufferAttribute(metal,1));return g
 }
 const copies=pool(reflectionShape(),bladeMat,1100,2);
 // The forward cast can leave a ghost a few metres from the lens. Match
 // the actual silhouette, without occluding the next ghost or the thunder.
 const echoes=pool(blades.geometry,new G.ShaderMaterial({
  vertexShader:bladeMat.vertexShader,fragmentShader:bladeMat.fragmentShader,
  uniforms:bladeMat.uniforms,side:G.DoubleSide,forceSinglePass:true,
  transparent:true,depthWrite:false,blending:G.AdditiveBlending
 }),16,2);
 function phantom(p,dir,len,w,alpha,gold=1,front=FRONT,roll=0,charge=.45){
  const echo=charge>=5,target=echo?echoes:copies;
  if(len<.0001||alpha<.016||target.count>=target.instanceMatrix.count)return;
  Y.copy(dir).normalize();X.crossVectors(Y,front);
  if(X.lengthSq()<.0001)X.crossVectors(Y,abs(Y.y)>.9?EAST:UP);
  X.normalize();Z.crossVectors(X,Y);
  obj.quaternion.setFromRotationMatrix(basis.makeBasis(X,Y,Z));obj.rotateY(roll);
  const width=echo?min(len,w*25):w*25;
  obj.position.copy(p);obj.scale.set(width,len,width);obj.updateMatrix();
  const i=target.count++;target.setMatrixAt(i,obj.matrix);
  target.instanceColor.setXYZ(i,gold,alpha,echo?charge+2:charge)
 }

 // A cut is a bowed surface with its own edge, falloff, travelling ignition
 // and a thin second reflection. All marks live in the target's 3D frame.
 const cuts=pool(new G.PlaneGeometry(1,2,42,2),spellShader(`
  varying vec2 uvCut;varying vec3 style;
  void main(){
   vec2 q=position.xy;
   uvCut=q;style=instanceColor;
   float contour=max(.0001,1.-4.*q.x*q.x);
   q.y=q.y*pow(contour,.54)+1.56*contour;
   float twist=uvCut.y*q.x*length(instanceMatrix[1].xyz)*.91*contour;
   vec4 p=instanceMatrix*vec4(q,twist,1.);
   gl_Position=projectionMatrix*viewMatrix*p;
  }`,`
  varying vec2 uvCut;varying vec3 style;
  void main(){
   float x=uvCut.x+.5,y=uvCut.y,t=style.x;
   // The head follows the same easing curve as the spark on the world-space
   // arc. The thin dark seam is left between the hot lip and its reflection.
   float head=smoothstep(0.,.27,t);
   float ahead=x-head;
   float ignite=1.-smoothstep(-.038,.075,ahead);
   float life=(1.-smoothstep(.29,1.,t))*ignite*smoothstep(.0,.14,min(x,1.-x));
   float width=clamp(fwidth(y),.001,.222);
   float line=y-.18;
   float core=1.-smoothstep(.017,.081+width,abs(line));
   float glint=exp(-abs(ahead)*21.)*(1.-smoothstep(.22,.42,t));
   float heat=exp(-abs(line)*5.2);
   float lower=y+.186-.049*sin(11.*x-2.2*t);
   float echo=exp(-abs(lower)*22.);
   float slit=(1.-smoothstep(.024,.095+.42*width,abs(line+.158)))*smoothstep(.008,.34,t);
   float barbs=.5+.5*sin(79.*x+sin(x*37.)*5.-t*7.8);
   float fray=pow(barbs,4.)*exp(-abs(line)*2.6)*(1.-t);
   vec3 tint=mix(vec3(.035,.84,.72),vec3(.99,.51,.047),style.y);
   vec3 c=mix(tint,vec3(1.,.98,.84),clamp(.92*core+.58*glint+.21*echo,0.,1.));
   c=mix(c,vec3(.062,.098,.155),.82*slit*(1.-glint));
   float power=life*(.94*core+heat*(.67+.88*glint)+glint*.47+.43*slit+.40*echo+.35*fray);
   gl_FragColor=vec4(c,style.z*min(1.,power));
  }`,{},{transparent:true,side:G.DoubleSide,depthWrite:false,forceSinglePass:true}),80,4);
 function cut(p,tangent,bend,length,width,age,gold,alpha){
  if(length<.001||age<0||age>=1||alpha<.01||cuts.count>=cuts.instanceMatrix.count)return;
  X.copy(tangent).normalize();Z.crossVectors(X,bend).normalize();Y.crossVectors(Z,X);
  obj.position.copy(p).addScaledVector(Y,-1.74*width);
  obj.quaternion.setFromRotationMatrix(basis.makeBasis(X,Y,Z));obj.scale.set(length,width,1);obj.updateMatrix();
  const i=cuts.count++;cuts.setMatrixAt(i,obj.matrix);cuts.instanceColor.setXYZ(i,age,gold,alpha)
 }

 // A strip sampled along the moving blade, from guard to point. The
 // coordinates share the physical sweep, including its growth and tilt.
 const sweepRows=36;
 const sweepGeo=new G.PlaneGeometry(1,1,sweepRows,1);
 const sweepPoints=sweepGeo.attributes.position;
 sweepPoints.setUsage(G.DynamicDrawUsage);
 const sweep=mesh(group,sweepGeo,spellShader(`
  varying vec2 along;
  void main(){
   along=uv;
   gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
  }`,noiseGL+`
  uniform float time,energy;
  varying vec2 along;
  void main(){
   float age=along.x,r=along.y;
   float edge=1.-smoothstep(0.,.043,1.-r);
   float wake=pow(1.-age,1.38)*smoothstep(0.,.24,r);
   float flow=noise(vec2(age*3.-time*6.,r*29.+age*.63));
   float ribbon=smoothstep(.48,.88,flow);
   float filament=pow(.5+.5*cos(r*97.+flow*2.3-age*3.),10.);
   vec3 aqua=mix(vec3(.018,.29,.44),vec3(.18,1.,.83),flow);
   vec3 c=mix(aqua,vec3(.97,1.,.82),.85*edge+.13*filament);
   gl_FragColor=vec4(c,energy*wake*(.22+.31*ribbon+.24*filament+.52*edge));
  }`,{energy:{value:0}},{transparent:true,side:G.DoubleSide,forceSinglePass:true,depthWrite:false,blending:G.AdditiveBlending}));
 sweep.frustumCulled=false;sweep.renderOrder=2;
 function crescent(sample,energy){
  if(energy<.01)return;
  sweep.visible=true;sweep.material.uniforms.energy.value=energy;
  for(let j=0;j<=sweepRows;j++){
   const {butt,tip}=sample(j/sweepRows);
   sweepPoints.setXYZ(j,tip.x,tip.y,tip.z);
   sweepPoints.setXYZ(j+sweepRows+1,mix(butt.x,tip.x,.24),mix(butt.y,tip.y,.24),mix(butt.z,tip.z,.24))
  }
  sweepPoints.needsUpdate=true
 }

 // The core and the aura share an extruded hexagonal tube. Smooth radial falloff
 // keeps very thin threads readable against both sunlit clouds and dark cliffs.
 // A strand narrower than a pixel can miss the entire sample grid at
 // certain angles. Widen its mesh only to the reconstruction footprint
 // and reduce opacity proportionally. This also works in lake reflections.
 const viewHeight={value:1};
 function measureView(renderer){
  viewHeight.value=renderer.getRenderTarget()?.height||canvas.height
 }
 const tubeMat=spellShader(`
  attribute vec4 dye,course;
  uniform float viewHeight;
  varying vec4 shade;varying vec3 radial,sight,direction;
  void main(){
   shade=dye;radial=normal;sight=cameraPosition-position;direction=course.xyz;
   float scale=max(0.,-(viewMatrix*vec4(position,1.)).z)*2./(viewHeight*projectionMatrix[1][1]);
   float r=max(course.w,scale*1.36);
   vec3 p=position+normal*(r-course.w);
   shade.a*=pow(min(1.,course.w/max(.00001,r)),.84);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,`
  varying vec4 shade;varying vec3 radial,sight,direction;
  void main(){
   vec3 axis=cross(direction,sight);
   float u=dot(radial,axis)/max(length(axis),.00001);
   float dx=clamp(fwidth(u)*.52,.01,.53);
   float d=abs(u);
   float light=1.-smoothstep(.13-dx,.31+dx,d);
   float halo=exp(-3.6*u*u)*(1.-smoothstep(.59,.97,d));
   float alpha=shade.a*(.59*light+.56*halo)*smoothstep(.25,2.,length(sight));
   vec3 col=mix(shade.rgb*.77,min(vec3(1.),shade.rgb*1.23+.128),light);
   gl_FragColor=vec4(col,min(1.,alpha));
  }`,{viewHeight},{transparent:true,side:G.DoubleSide,forceSinglePass:true,depthWrite:false});
 const g=new G.BufferGeometry(),sides=6,capacity=21000;
 function dynamicBuffer(name,width){
  const a=new G.BufferAttribute(new Float32Array(capacity*sides*width),width);
  a.setUsage(G.DynamicDrawUsage);g.setAttribute(name,a);return a
 }
 const pos=dynamicBuffer('position',3),norm=dynamicBuffer('normal',3),dye=dynamicBuffer('dye',4),dir=dynamicBuffer('course',4);
 const elements=new G.BufferAttribute(new Uint32Array(capacity*sides*6),1).setUsage(G.DynamicDrawUsage);
 g.setIndex(elements);g.setDrawRange(0,0);
 const threads=mesh(group,g,tubeMat);threads.frustumCulled=false;threads.renderOrder=3;
 threads.onBeforeRender=measureView;
 const circle=Array.from({length:sides},(_,i)=>[cos(i*TAU/sides),sin(i*TAU/sides)]);
 let count=0,tri=0;
 const u=V(),v=V(),w=V(),normal=V(),temp=V();
 function path(points,radius,color,opacity=1,profile=null){
  const n=points.length;
  if(n<2||opacity<.005||radius<=0||count+n*sides>pos.count)return;
  const red=(color>>16)/255,green=(color>>8&255)/255,blue=(color&255)/255;
  const first=count;
  for(let i=0;i<n;i++){
   const a=points[i];
   w.subVectors(points[min(n-1,i+1)],points[max(0,i-1)]);
   if(w.lengthSq()<1e-10)continue;
   w.normalize();
   if(count===first||abs(w.dot(v))>.998)v.copy(abs(w.y)>.92?EAST:UP);
   u.crossVectors(w,v).normalize();v.crossVectors(u,w);
   const mult=profile?profile(i/(n-1)):1;
   const r=radius*mult;
   const start=count;
   for(let k=0;k<sides;k++){
    normal.copy(u).multiplyScalar(circle[k][0]).addScaledVector(v,circle[k][1]);
    temp.copy(a).addScaledVector(normal,r);
    pos.setXYZ(count,temp.x,temp.y,temp.z);norm.setXYZ(count,normal.x,normal.y,normal.z);
    dye.setXYZW(count,red,green,blue,opacity);dir.setXYZW(count,w.x,w.y,w.z,r);
    if(start!==first){
     const next=start+(k+1)%sides,idx=elements.array;
     idx[tri++]=next-sides;idx[tri++]=count-sides;idx[tri++]=count;
     idx[tri++]=count;idx[tri++]=next;idx[tri++]=next-sides;
    }
    count++
   }
  }
 }
 // Reuse the same particle pool for ripples of splinters, stars and water spray.
 const sparks=pool(new G.OctahedronGeometry(1,0),spellShader(`
  uniform float viewHeight;
  varying vec3 tint;varying float h,d,coverage;
  void main(){
   float z=max(0.,-(viewMatrix*instanceMatrix[3]).z);
   float px=2.*z/(viewHeight*projectionMatrix[1][1]);
   float radius=length(instanceMatrix[0].xyz),len=length(instanceMatrix[1].xyz);
   float width=max(radius,.72*px),extent=max(len,.82*px);
   coverage=min(1.,radius*len/max(.00000001,width*extent));
   vec3 scaled=position*vec3(width/max(.000001,radius),extent/max(.000001,len),width/max(.000001,radius));
   vec4 q=instanceMatrix*vec4(scaled,1.);
   tint=instanceColor;h=position.y;d=length(q.xyz-cameraPosition);
   gl_Position=projectionMatrix*viewMatrix*q;
  }`,`
  varying vec3 tint;varying float h,d,coverage;
  void main(){
   float b=1.-abs(h);
   vec3 col=mix(pow(tint,vec3(.4545)),vec3(1.),b*b*.55);
   gl_FragColor=vec4(col,coverage*smoothstep(.8,6.,d)*(.27+.73*b));
  }`,{viewHeight},{transparent:true,depthWrite:false,blending:G.AdditiveBlending}),4800,4);
 sparks.onBeforeRender=measureView;
 const tint=new G.Color();
 function spark(p,along,r,h,c,brightness=1){
  if(r<=0||h<=0||sparks.count>=sparks.instanceMatrix.count)return;
  obj.position.copy(p);obj.quaternion.setFromUnitVectors(UP,vec.copy(along).normalize());
  obj.scale.set(r,h,r);obj.updateMatrix();
  const i=sparks.count++;sparks.setMatrixAt(i,obj.matrix);sparks.setColorAt(i,tint.set(c).multiplyScalar(brightness))
 }
 // Crystals have a cut quartz core and independently orbiting smaller shards.
 const jewels=pool(new G.OctahedronGeometry(1,0),spellShader(`
  varying vec3 N,P,E;varying float debris;
  void main(){
   vec4 world=instanceMatrix*vec4(position,1.);
   P=position;E=cameraPosition-world.xyz;debris=instanceColor.x;
   N=normalize(mat3(instanceMatrix)*normal);
   gl_Position=projectionMatrix*viewMatrix*world;
  }`,`
  varying vec3 N,P,E;varying float debris;
  uniform float time;
  void main(){
   vec3 V=normalize(E);
   float facet=dot(normalize(N),normalize(vec3(.4,.7,.6)));
   float sheen=pow(.5+.5*sin(facet*6.+time*3.+P.y*3.),4.);
   float seam=min(abs(P.x),min(abs(P.z),abs(P.y)));
   vec3 gem=mix(vec3(.16,.03,.35),vec3(.94,.37,.89),.5+.5*facet);
   gem+=vec3(.23,.28,.48)*sheen;
   gem+=vec3(.25,.05,.35)*(1.-abs(dot(normalize(N),V)));
   gem=mix(gem,vec3(1.,.90,.64),1.-smoothstep(.004,.038,seam));
   if(debris>.5){
    vec3 rock=mix(vec3(.08,.11,.14),vec3(.59,.56,.52),.48+.45*facet);
    gem=mix(rock,vec3(.81,.91,.84),.26*sheen);
   }
   gl_FragColor=vec4(gem,1.);
  }`),352,0);
 function jewel(p,along,r,h,spin,debris=false){
  if(r<=.001||jewels.count>=jewels.instanceMatrix.count)return;
  obj.position.copy(p);obj.quaternion.setFromUnitVectors(UP,vec.copy(along).normalize());
  obj.rotateY(spin);obj.scale.set(r,h,r);obj.updateMatrix();
  const i=jewels.count++;jewels.setMatrixAt(i,obj.matrix);jewels.instanceColor.setXYZ(i,+debris,0,0)
 }
 // A turbulent pulse breaks into a porous shell. Surface position and
 // opacity both use the same direction field, including in lake reflections.
 const pulses=pool(new G.SphereGeometry(1,36,20),spellShader(noiseGL+`
   varying vec3 radial,eye,style;
   void main(){
    radial=position;style=instanceColor;
    float t=style.x;
    float displacement=noise(position.xy*4.1+position.z*3.+style.y-t);
    vec4 q=instanceMatrix*vec4(position*(.81+displacement*.31),1.);
    eye=cameraPosition-q.xyz;
    gl_Position=projectionMatrix*viewMatrix*q;
   }`,noiseGL+`
   varying vec3 radial,eye,style;
   void main(){
    vec3 n=normalize(radial);
    float t=style.x, facing=abs(dot(n,normalize(eye)));
    float swirl=fb(n.xy*3.+n.z*2.8+style.y+vec2(t,-t*1.4));
    float plume=fb(n.zy*4.3+swirl*3.5+n.x*3.8+t*.73);
    float base=swirl*.57+plume*.75;
    float melt=smoothstep(.05,.53,base-.92*t);
    float hot=pow(facing,3.)*(1.-smoothstep(.07,.67,t));
    vec3 glow=style.z>1.5 ? vec3(.89,.34,1.) :
     (style.z>.5 ? vec3(1.,.53,.065) : vec3(.06,.95,.83));
    vec3 tint=mix(glow*.53,glow,smoothstep(.23,.81,base));
    tint=mix(tint,vec3(1.,.99,.88),min(1.,hot+.52*smoothstep(.52,.87,base)));
    float alpha=melt*(.3+.52*base+.31*hot)*(1.-t);
    gl_FragColor=vec4(tint,alpha*smoothstep(.56,4.,length(eye)));
   }`,{},{transparent:true,depthWrite:false}),32,2);
 function pulse(p,r,t,seed,tone){
  if(t>=1||pulses.count>=pulses.instanceMatrix.count)return;
  obj.position.copy(p);obj.quaternion.identity();obj.scale.setScalar(r);obj.updateMatrix();
  const i=pulses.count++;pulses.setMatrixAt(i,obj.matrix);pulses.instanceColor.setXYZ(i,t,rng(seed)*19,tone)
 }
 // A translucent sphere under the seals provides depth and a cool backdrop even at noon.
 const ether=mesh(group,new G.SphereGeometry(1,48,28),spellShader(commonVS,commonFS+noiseGL+`
  uniform float veil;
  void main(){
   vec3 N=normalize(n),eye=normalize(cameraPosition-w);
   float center=abs(dot(N,eye));
   float misty=fb(N.xy*3.+N.z*2.3+time*.09);
   float smoke=fb(N.zy*vec2(4.,13.)+N.x*3.+misty*3.-time*.1);
   float thick=smoothstep(.04,.71,center)*(.77+.32*smoke);
   vec3 color=mix(vec3(.016,.031,.085),vec3(.038,.207,.214),smoke);
   color+=vec3(.44,.23,.03)*pow(smoke,4.);
   gl_FragColor=vec4(color,veil*thick*(.86-.19*night)*smoothstep(.1,4.,distance(cameraPosition,w)));
  }`,{veil:{value:0}},{transparent:true,depthWrite:false,side:G.BackSide}));
 ether.renderOrder=-1;
 function veil(p,r,alpha){
  ether.visible=alpha>.01;
  ether.material.uniforms.veil.value=alpha;
  ether.position.copy(p);ether.scale.setScalar(r)
 }
 // Open, fluted curtains connect the glowing sword tips to the high seal.
 // The two volumes move at different rates and can be viewed from inside.
 const curtains=pool(new G.CylinderGeometry(.96,1.16,1,100,12,true),spellShader(`
  varying vec3 co,style;
  void main(){
   co=position;style=instanceColor;
   vec3 p=position;
   float a=atan(p.z,p.x);
   p.xz*=1.+.027*sin(a*9.+p.y*3.+style.y*2.);
   gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(p,1.);
  }`,noiseGL+`
  varying vec3 co,style;
  void main(){
   float t=style.y,h=co.y+.5;
   vec2 az=normalize(co.xz);
   float f=fb(az*vec2(6.5,8.)+t*.46+vec2(.25,h*.89));
   float shaft=pow(clamp(.5+.5*sin(atan(az.y,az.x)*63.+f*24.+t*.77),0.,1.),7.);
   float vapor=fb(az*12.+vec2(t*.41,h*8.+t*1.24));
   float w=smoothstep(.0,.77,h+vapor*.23-.14)*(1.-smoothstep(.74,1.,h));
   float cloud=smoothstep(.35,.91,f+.32*vapor);
   float light=cloud*(.21+.52*shaft)+pow(vapor,4.)*.57;
   vec3 tint=mix(vec3(.055,.91,.69),vec3(.99,.78,.37),style.z);
   gl_FragColor=vec4(tint,style.x*w*light);
  }`,{},{transparent:true,side:G.DoubleSide,depthWrite:false,forceSinglePass:true,blending:G.AdditiveBlending}),6,0);
 function curtain(p,normal,r,h,amount,t,heat){
  if(amount<.001||curtains.count>=curtains.instanceMatrix.count)return;
  obj.position.copy(p).addScaledVector(normal,-.39*h);
  obj.quaternion.setFromUnitVectors(UP,normal);obj.scale.set(r,h,r);
  obj.updateMatrix();const id=curtains.count++;
  curtains.setMatrixAt(id,obj.matrix);curtains.instanceColor.setXYZ(id,amount,t,heat)
 }
 // A hollow pressure front with a curled lip. Height, radius and direction
 // are in world units, so a side view sees the trailing funnel of vapour.
 const fronts=pool(new G.CylinderGeometry(1,1,1,96,16,true),spellShader(noiseGL+`
   varying vec3 data,local;
   varying float dist;
   void main(){
    data=instanceColor;
    vec2 az=position.xz;
    float v=position.y+.5,t=data.x;
    float curl=sin(v*3.14159);
    float foam=noise(az*5.2+vec2(t*1.91+v*1.6,t*.64-v*2.4));
    float band=noise(az*14.1+v*2.2-t*1.37);
    float radius=.28+.78*v+.103*curl+(.032+.11*t)*(foam-.44);
    float h=.37-.98*v+.15*sin(v*5.4)+(.12*foam+.31*band-.205)*(.31+t);
    vec4 w=instanceMatrix*vec4(az.x*radius,h,az.y*radius,1.);
    local=vec3(az.x,v,az.y);
    dist=length(w.xyz-cameraPosition);
    gl_Position=projectionMatrix*viewMatrix*w;
   }`,noiseGL+`
   varying vec3 data,local;
   varying float dist;
   void main(){
    vec2 az=normalize(local.xz);
    float t=data.x,v=local.y;
    float plume=fb(az*5.13+vec2(1.2,-2.3)*v+vec2(-1.47,.73)*t);
    float hiss=noise(az*35.9+v*.68+t*1.2);
    float outflow=fb(az*15.7+vec2(t-v*1.53,1.42*t+v*.79)+plume*2.47);
    float broken=smoothstep(.18,.73,plume*.67+outflow*.53-.49*t);
    float line=v-.76+.058*(plume-.46);
    float rim=exp(-abs(line)*65.)+.44*exp(-abs(line+.119)*98.);
    float vapor=exp(-abs(line)*6.6)*(.22+.59*outflow+.39*hiss);
    float veil=smoothstep(.0,.31,v)*(1.-smoothstep(.79,1.,v));
    float opacity=data.z*veil*(.97*rim*sqrt(broken)+vapor*broken+.2*hiss*broken);
    vec3 tint=mix(vec3(.17,.83,.86),vec3(1.,.61,.085),data.y);
    vec3 color=mix(tint,vec3(1.,1.,.92),clamp(.34*plume+.73*rim+.28*outflow,0.,1.));
    gl_FragColor=vec4(color,min(1.,opacity)*smoothstep(.6,3.,dist));
   }`,{},{transparent:true,side:G.DoubleSide,depthWrite:false,forceSinglePass:true}),24,3);
 function pressure(p,direction,r,depth,age,gold,energy){
  if(age<0||age>=1||r<=.001||depth<=.001||energy<.01||fronts.count>=fronts.instanceMatrix.count)return;
  obj.position.copy(p);obj.quaternion.setFromUnitVectors(UP,direction);
  obj.scale.set(r,depth,r);obj.updateMatrix();
  const i=fronts.count++;fronts.setMatrixAt(i,obj.matrix);
  fronts.instanceColor.setXYZ(i,age,gold,energy)
 }
 // K and U may overlap. Give each blade its own moving, hollow sheath
 // instead of letting the second pose overwrite the first flame.
 const flames=pool(new G.CylinderGeometry(1,1,1,58,62,true),spellShader(noiseGL+`
   uniform float time;
   varying vec3 loc,eye,normalV;
   varying vec2 heat;
   void main(){
    float h=position.y+.5;
    vec2 axis=position.xz;
    heat=instanceColor.xy;
    float lobe=fb(axis*2.16+vec2(4.3,7.8)*h-time*vec2(.28,1.38));
    float surge=noise(axis*5.1+vec2(-.63,15.)*h-vec2(.24,3.)*time);
    float fire=pow(.37*lobe+.63*surge,2.);
    float scale=(.057+.072*fire)*pow(max(0.,sin(h*3.14159)),.59);
    float y=mix(-.29-.10*heat.y,.567,h)+.039*fire;
    vec3 shape=vec3(axis.x*scale,y,axis.y*scale*.54);
    vec4 p=instanceMatrix*vec4(shape,1.);
    eye=cameraPosition-p.xyz;
    normalV=normalize(mat3(instanceMatrix)*vec3(axis.x,0.,axis.y*1.5));
    loc=vec3(axis.x,h,axis.y);
    gl_Position=projectionMatrix*viewMatrix*p;
   }`,noiseGL+`
   uniform float time;
   varying vec3 loc,eye,normalV;
   varying vec2 heat;
   void main(){
    vec2 uv=vec2(loc.x*2.3+loc.z*1.3,loc.y*5.6-time*1.75);
    float stream=fb(uv+vec2(time*.54,0.));
    float lick=fb(uv*vec2(2.62,1.56)+vec2(stream*1.75,-time+stream*2.5));
    float rim=1.-abs(dot(normalize(eye),normalize(normalV)));
    float tongue=smoothstep(.36,.7,lick+stream*.11);
    vec3 c=mix(vec3(.035,.32,.98),vec3(.54,.97,1.),smoothstep(.27,.9,lick));
    c+=.21*pow(rim,3.);
    float strength=pow(max(0.,sin(3.14159*loc.y)),.4);
    float wisp=.53+.47*pow(max(0.,cos(loc.x*8.+loc.z*4.+loc.y*18.-time*12.+lick*6.)),4.);
    gl_FragColor=vec4(c,heat.x*strength*(.063+.29*tongue+.18*rim)*(.23+.77*rim)*wisp);
   }`,{},{transparent:true,side:G.DoubleSide,forceSinglePass:true,depthWrite:false}),2,2);
 function blueFlame(energy,thrown){
  if(flames.count>=flames.instanceMatrix.count)return;
  const i=flames.count++;
  flames.setMatrixAt(i,obj.matrix);flames.instanceColor.setXYZ(i,energy,thrown?1:0,0)
 }
 // A ring of water is lifted as a broken translucent sheet. The wall
 // folds, tears into droplets and falls as the outer crest travels on.
 const crowns=pool(new G.CylinderGeometry(1,1,1,88,12,true),spellShader(noiseGL+`
  varying vec3 spray,worldPos;
  void main(){
   float a=instanceColor.x,seed=instanceColor.y;
   vec2 n=position.xz;
   float h=position.y+.5;
   float fragment=noise(n*13.+seed);
   float patchy=fb(n*4.+seed);
   float peak=pow(clamp(patchy*.8+fragment*.58,0.,1.),2.);
   float lift=sin(3.14159*pow(a,.64));
   float spread=.06+1.08*sqrt(a);
   float radius=spread*(.63+.34*h*h+.26*patchy+.18*h*fragment);
   float y=h*lift*(.14+.85*peak)*(1.-.56*a)-.03;
   vec4 p=instanceMatrix*vec4(n.x*radius,y,n.y*radius,1.);
   spray=vec3(h,a,seed);
   worldPos=p.xyz;
   gl_Position=projectionMatrix*viewMatrix*p;
  }`,noiseGL+`
  varying vec3 spray,worldPos;
  uniform float night;
  void main(){
   float h=spray.x,t=spray.y;
   vec2 coords=(worldPos.xz*.86+worldPos.y*.23)+spray.z;
   float froth=fb(coords*2.5-t*1.44);
   float mist=noise(coords*8.+t);
   float g=froth*.79+mist*.38+sin(h*26.)*.024;
   float holes=smoothstep(.22,.43,g+.21-h*h*.41-t*.22);
   float edge=smoothstep(.39,.88,g+.5*h);
   vec3 base=mix(vec3(.075,.50,.62),vec3(.075,.31,.58),night);
   vec3 col=mix(base,vec3(.84,.987,1.),edge*.90)+.17*step(.71,g);
   gl_FragColor=vec4(col,holes*(.39+.36*edge)*(1.-smoothstep(.48,1.,t))*smoothstep(0.,.12,h));
  }`,{},{transparent:true,side:G.DoubleSide,forceSinglePass:true,depthWrite:false}),48,2);
 function splash(p,r,t,seed){
  if(t>=1)return;
  const index=swordWaves.count.value;
  if(index<swordWaves.data.value.length){
   swordWaves.data.value[index].set(p.x,p.z,r,t);swordWaves.count.value++
  }
  if(t>.74||crowns.count>=crowns.instanceMatrix.count)return;
  obj.position.copy(p);obj.quaternion.identity();obj.scale.setScalar(r);obj.updateMatrix();
  const i=crowns.count++;crowns.setMatrixAt(i,obj.matrix);crowns.instanceColor.setXYZ(i,t/.75,rng(seed)*54,0)
 }
 const light=new G.PointLight(0x5fffd2,0,6,1.55);
 scene.add(light);
 function illuminate(p,c,power){
  if(power<=light.intensity)return;
  light.position.copy(p);light.color.setHex(c);light.intensity=power
 }
 const ground=makeGroundImpacts(pool);
 const pools=[ground.plumes,ground.fragments,cuts,curtains,seals,copies,blades,sparks,jewels,crowns,pulses,fronts,flames,mounts,echoes];
 function begin(){
  count=0;tri=0;
  for(const m of pools)m.count=0;
  swordWaves.count.value=fieldBlows.count.value=0;
  sweep.visible=ether.visible=false;light.intensity=0
 }
 function publish(a,n){
  if(!n)return;
  if(a.clearUpdateRanges){a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize)}
  a.needsUpdate=true
 }
 function end(){
  threads.visible=tri>0;g.setDrawRange(0,tri);
  if(tri){
   for(let a of [pos,norm,dye,dir])publish(a,count);
   publish(elements,tri)
  }
  for(const m of pools){
   m.visible=m.count>0;
   publish(m.instanceMatrix,m.count);publish(m.instanceColor,m.count)
  }
  group.visible=threads.visible||sweep.visible||ether.visible||swordWaves.count.value>0||pools.some(m=>m.visible)
 }
 function hide(){
  if(!group.visible)return;
  begin();g.setDrawRange(0,0);group.visible=false
 }
 // Allocation of dynamic vertex buffers and instanced attributes can cause a
 // long first frame even after GLSL compilation. Exercise each draw path once
 // in the original 1x1 offscreen target, before the loading screen comes down.
 function prime(){
  const p=V(0,0,-3);
  begin();cut(p,EAST,UP,.88,.1,.2,1,.92);
  crescent(u=>({butt:p,tip:V(u,.5,-3)}),1);
  curtain(p,UP,.7,.65,.4,.1,.7);sealDisc(p,EAST,UP,.8,.5,.01);phantom(p,UP,.6,.03,1);
  blade(p,UP,FRONT,1,0,1,.2,0,1);spark(p,EAST,.2,.6,0xffffff);
  ground.burst(p,.52,.32,3,5);
  pressure(p,FRONT,.7,.3,.12,.33,1);phantom(p,UP,.6,.03,.65,0,FRONT,0,5.5);
  jewel(p,UP,.1,.3,0);pulse(p,.7,.1,9,0);veil(p,.8,.4);splash(p,1,.26,3);
  path([V(-.2,0,-3),V(.2,0,-3)],.05,0xffb83e);
  end();
  renderer.setRenderTarget(mainTarget);
  renderer.render(scene,cam);
  renderer.setRenderTarget(null);
  hide()
 }
 return {begin,end,hide,cut,cuts,crescent,sweep,blade,spark,jewel,curtain,sealDisc,seals,phantom,copies,path,veil,illuminate,splash,pulse,prime,group,blades,threads,sparks,pressure,fronts,flames,echoes,ground}
}

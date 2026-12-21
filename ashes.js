// The erosion front and flakes share the same world-space breakup field.
const ashes=(()=>{
 const field=`
  uniform float ashAge;
  uniform vec4 ashBounds;
  uniform vec3 ashWind;
  float ashHash(vec3 p){
   p=fract(p*vec3(.1031,.11369,.13787));
   p+=dot(p,p.yzx+19.19);
   return fract((p.x+p.y)*p.z);
  }
  float ashNoise(vec3 p){
   vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   vec3 x=vec3(1,0,0),y=x.zxy,z=x.yzx;
   return mix(mix(mix(ashHash(i),ashHash(i+x),f.x),mix(ashHash(i+y),ashHash(i+x+y),f.x),f.y),
              mix(mix(ashHash(i+z),ashHash(i+x+z),f.x),mix(ashHash(i+y+z),ashHash(i+1.),f.x),f.y),f.z);
  }
  float ashBreak(vec3 world){
   vec3 p=(world-ashBounds.xyz)/ashBounds.w;
   float rough=ashNoise(4.1*p)*.58+ashNoise(13.7*p)*.27+ashNoise(46.*p)*.15;
   return clamp(.283+dot(p,ashWind)*.14+.15*p.y+(rough-.5)*.43,.084,.49);
  }`;
 function bind(){
  return {ashAge:{value:-1},ashBounds:{value:new G.Vector4()},ashWind:{value:V()},time:{value:0}}
 }
 function charred(src){
  return field+src.replace(/}\s*$/,`
   if(ashAge>=0.){
    float gap=ashBreak(w)-ashAge;
    if(gap<=0.)discard;
    float soot=smoothstep(.0,.076,ashAge)*(.91+.09*(1.-smoothstep(.03,.16,gap)));
    float grit=ashNoise((w-ashBounds.xyz)*92./ashBounds.w);
    vec3 carbon=vec3(.007,.008,.011)*(.44+1.42*grit)+min(gl_FragColor.rgb,vec3(.61))*.042;
    carbon+=vec3(.054,.047,.042)*(1.-smoothstep(.0,.018,gap))*grit;
    gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(carbon,pow(haze,vec3(2.2)),mist()),soot);
   }
  }`)
 }
 const vert=field+`
  attribute vec3 ashRoot;
  varying vec2 coord;
  varying vec4 stain;
  varying float smoke;
  void main(){
   float id=float(gl_InstanceID);
   vec3 seed=vec3(ashHash(vec3(id,3.,7.)),ashHash(vec3(11.,id,41.)),ashHash(vec3(id,89.,id)));
   float R=ashBounds.w;
   vec3 local=(ashRoot-ashBounds.xyz)/R;
   smoke=step(.933,seed.z);
   float birth=ashBreak(ashRoot)-.018+(seed.z-.5)*.045;
   float life=.24+.255*seed.x;
   float a=ashAge-birth,t=a/life;
   if(t<=0.||t>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
   vec3 across=vec3(-ashWind.z,0.,ashWind.x);
   float eddy=dot(local,across)*6.+local.y*4.+a*14.;
   float roll=eddy+sin(local.x*4.+a*7.)+seed.y*2.6;
   vec3 p=ashRoot+R*a*(
       ashWind*((1.9+seed.x*4.2)*(1.-exp(-a*11.))+.58*sin(eddy))
      +across*(.61*sin(roll)+.88*(seed.z-.5)+.27*cos(a*27.+seed.x*7.))
      +vec3(0.,.38+1.39*seed.y+.54*cos(roll)-a*1.42,0.));
   float turn=seed.z*89.+a*(16.+31.*seed.y);
   vec2 uvp=position.xy;
   float scale=R*(.0025+.011*pow(seed.y,3.))*(1.-.67*t*t);
   vec3 v=(viewMatrix*vec4(p,1.)).xyz;
   float opacity=smoothstep(0.,.082,t)*(1.-smoothstep(.41,1.,t));
   float tone=.007+.03*seed.x+.024*abs(cos(turn));
   if(smoke>.5){
    scale=R*(.034+.096*seed.y+.2*t);
    opacity*=mix(.155,.083,smoothstep(34.,190.,R));turn=roll*.43;tone=.012;
   }else{
    float fold=a*28.+seed.x*16.;
    v.z+=uvp.y*scale*sin(fold);
    uvp.y*=cos(fold)*.72;
    uvp.x+=uvp.y*(seed.z-.5);
   }
   vec2 axis=vec2(cos(turn),sin(turn));
   v.xy+=scale*mat2(axis,vec2(-axis.y,axis.x))*uvp;
   coord=position.xy;
   opacity*=smoothstep(.01,.13,-v.z/R);
   stain=vec4(vec3(.86,.92,1.)*tone,opacity*(1.-smoothstep(320.,2100.,length(v))));
   gl_Position=projectionMatrix*vec4(v,1.);
  }`;
 const frag=`
  varying vec2 coord;
  varying vec4 stain;
  varying float smoke;
  void main(){
   float d=dot(coord,coord);
   float m=smoke>.5?pow(max(0.,1.-d),2.7):1.-smoothstep(.65,.92,
    abs(coord.x+coord.y*.25)+abs(coord.y)*(.85+.45*coord.x)+.14*sin(13.*coord.x+9.*coord.y));
   gl_FragColor=vec4(stain.rgb,stain.a*m);
  }`;
 // Stratified, area-weighted samples from the posed mesh. The budget is
 // independent of vertex density, including the high detail whale and dragons.
 const a=V(),b=V(),c=V(),tmp=V(),cross=V(),matrix=new G.Matrix4();
 const triangles=new Float32Array(4096*10);
 function snapshot(e,roots){
  const parts=[];
  let weight=0;
  e.group.updateMatrixWorld(true);
  e.group.traverseVisible(node=>{
   if(!node.isMesh||!node.geometry.attributes.finish)return;
   const g=node.geometry,n=Math.floor((g.index||g.attributes.position).count/3);
   if(!n)return;
   if(node.isSkinnedMesh)node.skeleton.update();
   const copies=node.isInstancedMesh?node.count:1;
   for(let i=0;i<copies;i++){
    const budget=sqrt(n);
    parts.push({node,g,n,i,budget});weight+=budget
   }
  });
  const box=new G.Box3();
  let total=0,k=0;
  const seed=e.seed*536;
  for(const {node,g,n,i,budget} of parts){
   const count=min(n,Math.ceil(3300*budget/weight));
   if(node.isInstancedMesh){node.getMatrixAt(i,matrix);matrix.premultiply(node.matrixWorld)}
   else matrix.copy(node.matrixWorld);
   const u=node.material.uniforms,joints=u.joints?.value;
   function vertex(idx,q){
    node.getVertexPosition(g.index?g.index.getX(idx):idx,q);
    if(joints){
     const s=clamp(-q.z*32/26,0,32),j=min(31,Math.floor(s));
     q.z+=s*26/32;
     tmp.copy(q).applyMatrix4(joints[j+1]);q.applyMatrix4(joints[j]).lerp(tmp,s-j)
    }else if(u.swim){
     const z=u.mount.value.w>2.5?u.mount.value.z:q.z;
     const s=clamp((95-z)/310,0,1.23),phase=u.swim.value.x*1.16-s*4.17;
     q.x+=13.2*s*s*sin(phase*.881+.44);q.y+=32.8*s*s*sin(phase)
    }
    q.applyMatrix4(matrix)
   }
   for(let j=0;j<count&&k<triangles.length;j++){
    const base=3*Math.floor((j+rng(seed+k))*n/count);
    vertex(base,a);vertex(base+1,b);vertex(base+2,c);
    b.sub(a);c.sub(a);
    const area=cross.crossVectors(b,c).length()*n/count;
    if(!(area>0))continue;
    box.expandByPoint(a);
    total+=area;triangles[k]=total;
    a.toArray(triangles,k+1);b.toArray(triangles,k+4);c.toArray(triangles,k+7);k+=10
   }
  }
  if(!k)return 0;
  const r=box.getSize(tmp).length()*.5;
  box.getCenter(tmp);
  e.ash.ashBounds.value.set(tmp.x,tmp.y,tmp.z,max(.1,r));
  let j=0;
  for(let i=0;i<roots.count;i++){
   const pick=(i+rng(seed+i*7))*total/roots.count;
   while(j+10<k&&triangles[j]<pick)j+=10;
   const u=sqrt(rng(seed+2*i+11)),v=rng(seed+2*i+12);
   a.fromArray(triangles,j+1).addScaledVector(b.fromArray(triangles,j+4),u*(1-v))
    .addScaledVector(c.fromArray(triangles,j+7),u*v);
   a.toArray(roots.array,i*3)
  }
  roots.needsUpdate=true;return roots.count
 }
 function begin(e){
  const count=e.kind>=5?11200:e.kind===2?6100:2900;
  if(!e.cinders){
   const g=new G.InstancedBufferGeometry();
   g.setAttribute('position',new G.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
   g.setIndex([0,1,2,0,2,3]);
   g.setAttribute('ashRoot',new G.InstancedBufferAttribute(new Float32Array(count*3),3));
   const m=new G.ShaderMaterial({vertexShader:vert,fragmentShader:frag,uniforms:e.ash,
    transparent:true,depthWrite:false,side:G.DoubleSide,forceSinglePass:true});
   e.cinders=new G.Mesh(g,m);
   e.cinders.name='风中余灰';e.cinders.frustumCulled=false;
   scene.add(e.cinders)
  }
  const mesh=e.cinders;
  mesh.geometry.instanceCount=snapshot(e,mesh.geometry.attributes.ashRoot);
  const breeze=.32+.44*sin(T*.31);
  e.ash.ashWind.value.set(cos(breeze),0,sin(breeze));
  e.ash.ashAge.value=0;
  mesh.visible=true
 }
 return {bind,charred,begin}
})();

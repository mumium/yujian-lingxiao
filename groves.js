// Group world-cell trees by silhouette and screen size. Each LOD is one
// shared draw even across wrapped islands. The tree anchors still supply
// the old petal, contact and water-reflection tests.
const forest=(()=>{
 const boughs={value:null};
 const ready=loading.texture('assets/arbour.png').then(t=>{
  t.anisotropy=min(4,renderer.capabilities.getMaxAnisotropy());boughs.value=t
 });
 const cells=new Map(),bounds=new G.Sphere(),frustum=new G.Frustum();
 const matrix=new G.Matrix4(),q=new G.Quaternion(),scale=V(),p=V();
 const shade=shader(`
  attribute vec3 pigment;
  attribute float finish;
  uniform vec3 pilot;
  uniform float time;
  varying vec3 tint,twig;
  varying float fog,nearEye;
  void main(){
   mat3 M=mat3(instanceMatrix);
   vec3 N=normalize(M*normal);
   vec3 centre=instanceMatrix[3].xyz;
   vec3 local=position;
   // Slightly different branch habit per crown, including grass-line shrubs.
   float habit=sin(centre.x*.097+centre.z*.371);
   local.x+=habit*.109*local.y*local.y;
   local.z*=1.+.128*cos(centre.z*.246-centre.x*.625);
   float drift=dot(centre.xz,vec2(.061,.031));
   float phase=time*1.42+drift;
   float flex=smoothstep(.16,1.14,local.y);
   float sway=sin(phase)+.49*sin(phase*1.771-3.*local.y);
   local.xz+=vec2(.012,.006)*flex*sway;
   float leaf=step(13.55,finish),snow=1.-step(3.9,finish);
   float spray=1.-step(.45,abs(finish-11.));
   twig=vec3(uv/1024.,spray);
   leaf=max(leaf,spray);
   local.y+=leaf*.0035*sin(phase*2.7+dot(local,vec3(16.,18.,22.)));
   vec3 pos=(instanceMatrix*vec4(local,1.)).xyz;
   vec3 wake=pos-pilot;
   float d=length(wake);
   if(d<12.)pos+=wake*(flex*(1.-smoothstep(0.,12.,d))*.15);
   float dist=length(cameraPosition-pos);
   nearEye=dist;
   vec3 L=normalize(vec3(.48,.75,-.61));
   float up=.5+.5*N.y;
   float lit=.44+.42*max(dot(L,N),0.)+.23*up;
   float sun=.55+.35*up+.36*abs(dot(N,L));
   float k=.5+.5*sin(centre.z*13.7+centre.x*2.012);
   vec3 c=pigment;
   c*=mix(vec3(.92,1.02,1.05),vec3(1.044,.966,.89),k);
   c*=mix(lit,sun,max(leaf,snow));
   c*=.85+.22*smoothstep(.16,.97,local.y);
   c+=vec3(.045,.078,.087)*(.28+up*.41);
   float forward=max(0.,dot(L,normalize(pos-cameraPosition)));
   c+=leaf*(.068+.108*forward*forward)*vec3(1.,.82,.44)*smoothstep(.37,.96,local.y);
   if(spray>.5){
    float lift=max(.37,c.g);
    tint=vec3(.31+.693*lift);
    tint+=vec3(.122,.077,.022)*forward*forward;
    if(twig.x>.5&&twig.y>.5)tint*=vec3(.69,.92,.912);
   }else tint=c;
   fog=smoothstep(175.,2640.,dist);
   gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
  }`,`
  varying vec3 tint,twig;varying float fog,nearEye;uniform sampler2D boughs;
  uniform float night;uniform vec3 haze;
  void main(){
   vec3 c=tint;
   if(twig.z>.5){
    // Fade individual leaflets near the lens when flying through a canopy.
    vec4 f=texture2D(boughs,twig.xy);
    if(nearEye<2.48){
     float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
     if(smoothstep(.89,2.48,nearEye)<dither)discard;
    }
    if(f.a<mix(.397,.237,fog))discard;
    vec3 v=f.rgb;
    if(twig.y<.5&&twig.x<.5)v*=vec3(.77,1.11,1.16);
    if(twig.y>.5&&twig.x>.5)v=vec3(.29*v.r+.37*v.g,.853*v.g,.82*v.b+.47*v.g);
    c=c*v+vec3(.038,.041,.063);
   }
   c*=mix(vec3(1.),vec3(.45,.63,.893),night);
   gl_FragColor=vec4(mix(c,haze,fog),1.);
  }`,{pilot:pilotU,boughs},{side:G.DoubleSide});
 const pools=[];
 function plant(batch,name,x,y,z,h,seed){
  if(!batch.plants)batch.plants=[];
  const yaw=seed*2.39996,wide=.78+.39*rng(seed*541);
  const sx=h*wide,sz=h*(1.79-wide*.76);
  const T=new G.Matrix4().compose(p.set(x,y,z),q.setFromAxisAngle(UP,yaw),scale.set(sx,h,sz));
  batch.plants.push({name,x,y,z,h,T})
 }
 function mount(g,anchor,plants){
  let bed=cells.get(sites);
  if(!bed){bed={trees:[],numbers:{}};cells.set(sites,bed)}
  for(const plant of plants){
   plant.owner=g;plant.anchor=anchor;
   bed.trees.push(plant);
   bed.numbers[plant.name]=(bed.numbers[plant.name]||0)+1
  }
 }
 function prepare(camera,reflection=false,shadow=false){
  const bed=cells.get(sites);
  for(const m of pools){m.count=0;m.visible=false}
  if(!bed)return;
  if(!bed.pools){
   bed.pools={};
   for(const [name,count] of Object.entries(bed.numbers)){
    bed.pools[name]=[0,1,2].map(level=>{
     const m=new G.InstancedMesh(atelier.geometry('gardens',name,level),shade,count);
     m.name=name+' L'+level;m.frustumCulled=false;m.count=0;
     m.instanceMatrix.setUsage(G.DynamicDrawUsage);
     m.visible=false;world.add(m);pools.push(m);return m
    })
   }
  }
  camera.updateMatrixWorld();
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const ratio=Math.sqrt(max(.52,quality));
  for(const t of bed.trees){
   if(!t.owner.visible||!t.anchor.visible)continue;
   const o=t.owner.position,h=t.h;
   const x=o.x+t.x,y=o.y+t.y,z=o.z+t.z;
   bounds.center.set(x,y+.49*h,z);bounds.radius=.974*h;
   if(!frustum.intersectsSphere(bounds))continue;
   // A shadow caster may be outside the eye frustum. Select LOD by viewer distance.
   const range=bounds.center.distanceTo(shadow?cam.position:camera.position);
   if(range>min(2530.,622.+h*70.))continue;
   const dist=range/(h*ratio);
   const level=reflection?2:dist<2.38?0:dist<7.3?1:2;
   const m=bed.pools[t.name][level];
   matrix.copy(t.T).setPosition(x,y,z);
   m.setMatrixAt(m.count++,matrix)
  }
  for(const m of pools)if(m.count){m.visible=true;m.instanceMatrix.needsUpdate=true}
 }
 return {plant,mount,prepare,ready}
})();
function grove(b,x,y,z,h,seed,pink){forest.plant(b,pink?'peach':'camphor',x,y,z,h,seed)}
function cragPine(b,x,y,z,h,id,snow=false){forest.plant(b,snow?'snowPine':'cragPine',x,y,z,h,id)}
function subalpineFir(b,x,y,z,h,seed){forest.plant(b,'fir',x,y,z,h,seed)}

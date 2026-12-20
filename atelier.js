// The authored meshes, UVs, pivots and occlusion live in tools/atelier.
// Decode byte planes once. LOD changes and pooled enemies share their buffers.
const atelier=(()=>{
 const archives=new Map(),materials=new Map();
 const atlas={value:null};
 const dec=new TextDecoder();
 async function unpack(key,url){
  const res=await loading.asset(url);
  const unzip=res.body.pipeThrough(new DecompressionStream('gzip'));
  const data=await new Response(unzip).arrayBuffer();
  if(dec.decode(new Uint8Array(data,0,4))!=='YJ01')throw Error('Invalid geometry '+key);
  const h=new DataView(data).getUint32(4,true),table=JSON.parse(dec.decode(new Uint8Array(data,8,h)));
  const raw=new Uint8Array(data),parts=new Map();
  for(const [name,[offset,count,number,low,step]] of Object.entries(table)){
   let p=8+h+offset;
   function plane(rows,width,bytes,Type){
    const a=new Type(rows*width);
    for(let i=0;i<width;i++){
     let v=0;
     for(let j=0;j<rows;j++){
      let code=raw[p+j];
      if(bytes>=2)code|=raw[p+j+rows]<<8;
      if(bytes===4)code|=raw[p+j+2*rows]<<16|raw[p+j+3*rows]<<24;
      v+=(code>>>1)^-(code&1);
      a[j*width+i]=v
     }
     p+=rows*bytes
    }
    return a
   }
   const xyz=plane(count,3,2,Uint16Array),n=plane(count,3,1,Int8Array);
   const col=plane(count,3,1,Uint8Array),kind=raw.slice(p,p+count);p+=count;
   const uv=plane(count,2,2,Int16Array),pos=new Float32Array(count*3);
   const triangles=plane(number,1,4,count<65536?Uint16Array:Uint32Array);
   for(let i=0;i<pos.length;i++)pos[i]=low[i%3]+step[i%3]*xyz[i];
   const g=new G.BufferGeometry();g.name=key+'/'+name;
   g.setAttribute('position',new G.BufferAttribute(pos,3));
   g.setAttribute('normal',new G.BufferAttribute(n,3,true));
   g.setAttribute('pigment',new G.BufferAttribute(col,3,true));
   g.setAttribute('finish',new G.BufferAttribute(kind,1));
   g.setAttribute('uv',new G.BufferAttribute(uv,2));
   g.setIndex(new G.BufferAttribute(triangles,1));
   g.computeBoundingSphere();parts.set(name,g)
  }
  archives.set(key,parts)
 }
 const ready=Promise.all([
  loading.texture('assets/relief.png').then(t=>{
   t.flipY=false;t.anisotropy=min(8,renderer.capabilities.getMaxAnisotropy());
   atlas.value=t
  }),
  unpack('karst','assets/karst.mesh?v=crag3'),
  unpack('harbour','assets/harbour.mesh?v=crag3'),
  unpack('junk','assets/junk.mesh?v=crag3'),
  unpack('eaves','assets/eaves.mesh?v=crag3'),
  unpack('gardens','assets/gardens.mesh?v=crag3'),
  unpack('whale','assets/whale.mesh?v=crag3'),
  unpack('marauder','assets/marauder.mesh?v=crag3'),
  unpack('guardians','assets/guardians.mesh?v=crag3'),
  unpack('relics','assets/relics.mesh?v=crag3'),
  unpack('robes','assets/robes.mesh?v=crag3'),
  unpack('portrait','assets/portrait.mesh?v=court7'),
  unpack('frost','assets/frost.mesh?v=crag3'),
  unpack('phoenix','assets/phoenix.mesh?v=crag3'),
  unpack('abyss','assets/abyss.mesh?v=court7'),
  unpack('drake','assets/drake.mesh?v=crag3')
 ]);
 const vertex=`
  attribute vec3 pigment;
  attribute float finish;
  uniform float time;
  varying vec3 w,n,ink;
  varying vec2 st;
  varying float tile;
  /* uniforms */
  void main(){
   vec3 p=position,N=normal,c=pigment;
   tile=finish;
   st=uv*(1./1024.);
   /* deform */
   ink=c;
   vec4 worldPoint=modelMatrix*vec4(p,1.);
   w=worldPoint.xyz;
   n=normalize((vec4(normalMatrix*N,0.)*viewMatrix).xyz);
   gl_Position=projectionMatrix*viewMatrix*worldPoint;
  }`;
 const fragment=commonFS+`
  uniform sampler2D relief;
  varying vec3 ink;
  varying float tile;
  const float PI=3.14159265;
  // Derive the tangent frame from the final surface, including feathers
  // flexed by the wind and the sinuous, articulated dragon body.
  vec3 bumped(vec3 N,vec2 slope){
   vec3 a=dFdx(w),b=dFdy(w);vec2 dx=dFdx(st),dy=dFdy(st);
   vec3 tx=cross(b,N),ty=cross(N,a);
   vec3 T=tx*dx.x+ty*dy.x,B=tx*dx.y+ty*dy.y;
   float inv=inversesqrt(max(1.e-21,max(dot(T,T),dot(B,B))));
   return normalize(N+(T*slope.x+B*slope.y)*inv);
  }
  float mask(float d){return 1.-step(.42,abs(d-tile));}
  float sat(float a){return clamp(a,0.,1.);}
  vec3 env(vec3 r,float rough){
   float sky=smoothstep(-.35,.22,r.y);
   vec3 c=mix(vec3(.17,.094,.078),vec3(.36,.53,.78),sky);
   c+=vec3(1.,.895,.69)*pow(1.-sat(abs(r.y-.16)),6.);
   c+=vec3(1.,.775,.49)*3.7*pow(sat(dot(r,normalize(vec3(.48,.5,-.73)))),mix(47.,5.,rough));
   c+=vec3(.74,.91,1.)*1.7*pow(sat(dot(r,normalize(vec3(-.59,.34,.72)))),mix(25.,4.,rough));
   return mix(c,c*vec3(.27,.42,.7),night);
  }
  vec3 specularGGX(vec3 N,vec3 V,vec3 L,float rough,vec3 f0){
   vec3 H=normalize(V+L);
   float NoH=sat(dot(N,H)),NoV=sat(dot(N,V)),NoL=sat(dot(N,L)),VoH=sat(dot(V,H));
   float a=rough*rough,a2=a*a;
   float d=NoH*NoH*(a2-1.)+1.;
   float dist=a2/max(PI*d*d,.00012);
   float k=(rough+1.)*(rough+1.)*.125;
   float vis=1./(4.*mix(NoV,1.,k)*mix(NoL,1.,k)+.001);
   vec3 F=mix(f0,vec3(1.),pow(1.-VoH,5.));
   return F*dist*vis*NoL;
  }
  void main(){
   float k=floor(tile+.5);
   vec2 slot=vec2(mod(k,4.),floor(k*.25));
   vec2 sampleAt=(slot*512.+vec2(8.)+fract(st)*496.)/2048.;
   vec2 dx=dFdx(st),dy=dFdy(st);
   vec4 grain=textureGrad(relief,sampleAt,dx*.2421875,dy*.2421875);
   float sharp=1.-smoothstep(.012,.16,max(length(dx),length(dy)));
   grain=mix(vec4(.5,.5,.62,.23),grain,sharp);
   float metal=mask(4.),jade=mask(5.),light=mask(6.),feather=mask(7.),silk=mask(8.);
   float hair=mask(9.),gem=mask(0.),scales=mask(1.),bone=mask(3.),plate=mask(2.);
   float rock=mask(12.),plant=mask(14.),star=mask(15.),skin=mask(10.);
   vec3 base=pow(max(vec3(.001),ink),vec3(2.2))*(.4+grain.b*.99);
   base+=vec3(.17,.098,.047)*grain.a*(silk*.46+metal*.092+scales*.58+plate*.41);
   float surface=.08+.77*metal+.21*jade+.24*(plate+scales)+.13*feather+.075*silk+.12*gem;
   // Filter highlights on sparkling metal/scale edges below pixel size.
   float rough=.52-.244*metal-.35*jade-.23*gem-.181*scales-.15*plate-.13*hair+.21*rock;
   rough=clamp(rough+.133*(grain.a-.28)+.18*(1.-sharp),.174,.89);
   vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
   N=bumped(N,(grain.rg*2.024-1.)*(.71-.41*gem-.45*jade+.17*feather-.32*hair));
   float variance=dot(fwidth(N),fwidth(N));
   rough=sqrt(rough*rough+min(.146,.041*variance));
   vec3 V=normalize(cameraPosition-w);
   vec3 L=normalize(vec3(.53,.83,-.46)),K=normalize(vec3(-.54,.39,.83));
   float edge=1.-sat(dot(V,N)),fr=pow(edge,4.);
   vec3 f0=mix(vec3(.044),base,surface);
   vec3 tint=mix(vec3(1.18,.963,.76),vec3(.48,.67,1.),night);
   vec3 bounce=mix(vec3(.59,.301,.232),vec3(.65,.866,1.08),N.y*.5+.5);
   bounce*=mix(1.,.43,night);
   vec3 fill=vec3(.69,.84,1.)*mix(.77,.48,night);
   vec3 diffuse=(.49*bounce+tint*1.06*sat(.16+.84*dot(N,L))+fill*.68*sat(dot(N,K)));
   vec3 reflected=env(reflect(-V,N),rough);
   vec3 c=base*diffuse*(1.-surface*.85);
   c+=reflected*(f0+(1.-f0)*fr)*(.81-.77*rough);
   c+=specularGGX(N,V,L,rough,f0)*tint*1.46+specularGGX(N,V,K,rough+.07,f0)*fill;
   c+=base*(.17*bone+.33*plant+.17*silk+.26*feather+.42*jade)*sat(.45-.55*dot(L,N));
   c+=vec3(.12,.237,.28)*edge*edge*edge*(.21+N.y*.43+.86*feather+.56*hair);
   // Dual lobes for polished enamel and scales over their rougher cores.
   {
   float coat=.29*scales+.34*plate+.54*jade+.3*gem+.19*metal;
   vec3 H=normalize(V+L);
   float sheen=silk+.77*feather+.91*hair;
   vec3 shaft=dFdx(w)*dy.x-dFdy(w)*dx.x;
   shaft*=inversesqrt(max(1.e-12,dot(shaft,shaft)));
   float transverse=1.-pow(abs(dot(H,shaft)),2.);
   float lobe=pow(sat(transverse),18.)*pow(sat(dot(N,H)),5.);
   vec3 fibre=mix(sqrt(base),vec3(.92,.98,1.),.38);
   c+=sheen*fibre*(.154*lobe+.114*edge*edge)*tint*sat(.48+.56*dot(N,L));
   c+=coat*specularGGX(N,V,L,max(.21,.76*rough),vec3(.04))*tint;
   c+=coat*reflected*(.028+.123*fr)*(.78+.34*grain.a);
   }
   c+=light*base*(1.35+.34*sin(time*2.+st.y*2.));
   c+=jade*(.13+.53*grain.a)*base+hair*.025*pow(sat(.57+.45*sin(st.y*17.+st.x*.69+grain.a)),4.);
   c+=star*grain.a*grain.a*vec3(.58,1.65,2.15)*(.66+.4*sin(18.*st.y+time*2.+st.x*27.));
   c=c/(1.+.386*max(c-.53,vec3(0.)));
   gl_FragColor=vec4(mix(max(c,vec3(0.)),pow(haze,vec3(2.2)),mist()),1.);
   /* glaze */
  }`;
 function surface(id,deform='',defs='',uniforms={},shared=true){
  if(shared&&materials.has(id))return materials.get(id);
  const m=new G.ShaderMaterial({
   vertexShader:vertex.replace('/* uniforms */',defs).replace('/* deform */',deform),
   fragmentShader:fragment,
   uniforms:{time:clockU,night:nightU,haze,relief:atlas,...uniforms},side:G.DoubleSide
  });
  m.name=id;
  if(shared)materials.set(id,m);
  return m
 }
 function geometry(key,name,level=0){
  const a=archives.get(key);
  return a.get(name+level)||a.get(name+'1')||a.get(name+'0')
 }
 function rig(key,material=surface('default')){
  const items=[];
  let level=0;
  function part(parent,name,x=0,y=0,z=0,mat=material){
   const m=mesh(parent,geometry(key,name,level),mat,x,y,z);
   m.name=name;items.push(m);
   return m
  }
  function detail(next){
   if(next===level)return;
   level=next;
   for(const m of items)m.geometry=geometry(key,m.name,level)
  }
  return {part,items,detail}
 }
 return {ready,geometry,surface,rig}
})();

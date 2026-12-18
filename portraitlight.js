// A small shadow pass for the rider alone. Transform into the light in
// view space, so facial millimetres survive travel across the entire map.
// The very same animated vertex programs drive the depth and beauty passes.
const portraitLight=(()=>{
 const size=1024,target=new G.WebGLRenderTarget(size,size,{depthTexture:new G.DepthTexture(size,size,G.UnsignedIntType)});
 const lamp=new G.OrthographicCamera(-1,1,1,-1,.22,6.22);
 const stage=new G.Scene(),casters=[],depths=new Map(),origin=V();
 stage.matrixWorldAutoUpdate=false;
 const light=V(.48,.71,-.54).normalize();
 const transform={value:new G.Matrix4()},tex={value:target.depthTexture};
 const enabled={value:0};
 const shade=`
  uniform sampler2D localDepth;
  uniform float shadowPower;
  varying vec3 lightPoint;
  float penumbra(){
   vec3 uv=lightPoint*.5+.5;
   if(shadowPower<.01||any(greaterThan(abs(lightPoint),vec3(.995))))return 0.;
   float bias=.00047;
   float result=0.;
   for(int i=0;i<12;i++){
    float j=float(i);
    vec2 delta=vec2(sin(j*2.39996),cos(j*2.39996))*sqrt(.16+j)*.000782;
    float occluder=texture2D(localDepth,uv.xy+delta).r;
    result+=smoothstep(bias,bias+.00157,uv.z-occluder);
   }
   vec2 edge=1.-abs(lightPoint.xy);
   return shadowPower*result*(1./12.)*smoothstep(.0,.12,min(edge.x,edge.y));
  }
 `;
 function register(obj){
  const surface=obj.material;
  if(!surface.isShaderMaterial||surface.transparent)return;
  if(!depths.has(surface)){
   const vert=surface.vertexShader.replace('gl_Position=projectionMatrix*viewMatrix*worldPoint;',
     'gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);');
   if(!vert.includes('vec3 p='))return;
   const depth=new G.ShaderMaterial({side:G.DoubleSide,vertexShader:vert,
    uniforms:{...surface.uniforms},colorWrite:false,
    fragmentShader:'void main(){gl_FragColor=vec4(0.);}'});
   depths.set(surface,depth);
   const face=vert.includes('viewDir');
   const strength=face?'vec3(.264,.309,.327)':'vec3(.536,.522,.48)';
   surface.vertexShader='varying vec3 lightPoint;uniform mat4 shadowFromView;\n'+
    vert.replace(/}\s*$/,` lightPoint=(shadowFromView*modelViewMatrix*vec4(p,1.)).xyz;}`);
   surface.fragmentShader=shade+surface.fragmentShader.replace(/}\s*$/,
     `gl_FragColor.rgb*=1.-penumbra()*`+strength+';}');
   Object.assign(surface.uniforms,{shadowFromView:transform,localDepth:tex,shadowPower:enabled});
   surface.needsUpdate=true
  }
  const proxy=mesh(stage,obj.geometry,depths.get(surface));
  proxy.matrixAutoUpdate=proxy.matrixWorldAutoUpdate=false;
  proxy.frustumCulled=false;casters.push([obj,proxy])
 }
 function init(){
  body.traverse(m=>{if(m.isMesh&&m.geometry.name&&m.geometry.name.includes('/'))register(m)})
 }
 function draw(){
  enabled.value=0;
  if(!flight.visible||!body.visible||!casters.length)return;
  const distance=cam.position.distanceTo(flight.position);
  if(distance>15||quality<.76&&distance>3.6)return;
  for(const [m,proxy] of casters){
   let visible=true;
   for(let parent=m;parent!==body&&parent;parent=parent.parent)if(!parent.visible)visible=false;
   proxy.visible=visible;
   if(!visible)continue;
   proxy.matrix.copy(m.matrixWorld);proxy.matrixWorld.copy(m.matrixWorld);proxy.geometry=m.geometry
  }
  const close=distance<2.61&&orbit.portrait;
  origin.set(0,close?1.316:.963,.023).applyMatrix4(flight.matrixWorld);
  const r=close?.912:1.39;
  lamp.left=lamp.bottom=-r;lamp.top=lamp.right=r;
  lamp.position.copy(origin).addScaledVector(light,3.22);
  lamp.lookAt(origin);lamp.updateProjectionMatrix();lamp.updateMatrixWorld();
  cam.updateMatrixWorld();
  transform.value.multiplyMatrices(lamp.projectionMatrix,lamp.matrixWorldInverse).multiply(cam.matrixWorld);
  enabled.value=1-.31*nightU.value;
  const old=renderer.getRenderTarget();
  renderer.setRenderTarget(target);renderer.render(stage,lamp);renderer.setRenderTarget(old)
 }
 return {init,draw}
})();

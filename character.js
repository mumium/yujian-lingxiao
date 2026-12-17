// xiamilisite, "wuxia chinese swordman", CC BY 4.0. Local GLB, original PBR maps.
// The source is an unrigged A-pose. Build weights in its rest coordinates.
async function loadSwordsman(){
 const file=await (await loading.asset('assets/wuxia.glb')).arrayBuffer();
 const len=new DataView(file).getUint32(12,true);
 const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(file,20,len)));
 const start=v=>28+len+(v.byteOffset||0);
 const prim=doc.meshes[0].primitives[0],g=new G.BufferGeometry();
 function read(i,size,Type=Float32Array){
  let acc=doc.accessors[i],a=new Type(file,start(doc.bufferViews[acc.bufferView])+(acc.byteOffset||0),acc.count*size);
  return new G.BufferAttribute(a,size)
 }
 const pos=read(prim.attributes.POSITION,3);
 g.setAttribute('rest',pos.clone());
 g.setAttribute('position',pos);g.setAttribute('normal',read(prim.attributes.NORMAL,3));
 g.setAttribute('uv',read(prim.attributes.TEXCOORD_0,2));g.setIndex(read(prim.indices,1,Uint32Array));
 const maps=await Promise.all(doc.images.map(async (entry,i)=>{
  const v=doc.bufferViews[entry.bufferView],url=URL.createObjectURL(new Blob([new Uint8Array(file,start(v),v.byteLength)],{type:entry.mimeType}));
  try{
   const tex=await new G.TextureLoader().loadAsync(url);tex.flipY=false;tex.anisotropy=8;
   if(i===0||i===2)tex.colorSpace=G.SRGBColorSpace;return tex
  }finally{URL.revokeObjectURL(url)}
 }));
 const [map,metal,glow,normalMap]=maps;
 const material=new G.MeshStandardMaterial({map,normalMap,roughnessMap:metal,metalnessMap:metal,metalness:.65,roughness:.85,
  emissiveMap:glow,emissive:0x9affff,side:G.DoubleSide});
 // Isolate the licensed robe and limbs. Replace both the original head
 // and its complete brim, including the hair passing down the back.
 const triangles=g.index.array,remaining=[],uv=g.attributes.uv;
 // The source has two detached shoulder pads. Their UV islands and
 // joint bounds distinguish them from the tunic underneath.
 function oldPad(i){
  const x=pos.getX(i),y=pos.getY(i);
  if(abs(x)<20||y<132||y>151)return false;
  const u=uv.getX(i),v=uv.getY(i);
  return x<0?u>.264&&u<.456&&v>.780&&v<.926:u>.021&&u<.175&&v>.677&&v<.878
 }
 for(let i=0;i<triangles.length;i+=3){
  const a=triangles[i],b=triangles[i+1],c=triangles[i+2];
  const y=(pos.getY(a)+pos.getY(b)+pos.getY(c))/3;
  const x=abs(pos.getX(a)+pos.getX(b)+pos.getX(c))/3;
  if(y>(x<13?150:157)||x>33&&y<110&&y>76)continue;
  if(oldPad(a)&&oldPad(b)&&oldPad(c))continue;
  remaining.push(a,b,c)
 }
 g.setIndex(remaining);
 const portrait=await loading.texture('assets/face.png');portrait.colorSpace=G.SRGBColorSpace;portrait.anisotropy=8;
 buildPortrait(portrait);
 material.onBeforeCompile=s=>{
  s.uniforms.embroidery=craftMap;
  s.vertexShader='attribute vec3 rest;varying vec3 local;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocal=rest;');
  s.fragmentShader='uniform sampler2D embroidery;varying vec3 local;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   float x=local.x,y=local.y,z=local.z;
   if(abs(x)<13.&&y>143.&&y<150.&&z>0.){
    float band=abs(y-147.-abs(x)*.16);
    diffuseColor.rgb=band<.37?vec3(.76,.42,.08):vec3(.01,.056,.077);
   }
   if(y>102.&&y<147.&&abs(x)<19.&&z>2.){
    vec3 silk=texture2D(embroidery,vec2(.25+x*.012,.51+(y-102.)*.0106)).rgb;
    diffuseColor.rgb=mix(diffuseColor.rgb,pow(silk,vec3(2.2)),.94*smoothstep(4.,9.,z));
    float hem=abs(x-.44*(y-127.));
    if(y>126.)hem=min(hem,abs(x+.44*(y-127.)));
    if(hem<3.1)diffuseColor.rgb=(hem>2.61?vec3(.64,.34,.081):hem>1.95?vec3(.76,.62,.38):vec3(.01,.061,.086)+.15*silk)*(.6+.52*silk.g);
    if(y<108.)diffuseColor.rgb=vec3(.038,.018,.018)+.23*silk;
   }
  `);
 };
 const bones=[hips,torso,head];
 for(let s of [-1,1]){
  const arm=joint(torso,s*.231,.421,0),elbow=joint(arm,s*.167,-.271,0);
  const leg=joint(hips,s*.123,.89,0);
  arms.push(arm);forearms.push(elbow);legs.push(leg);bones.push(arm,elbow,leg)
 }
 const ids=[],weights=[];
 for(let i=0;i<pos.count;i++){
  const x=-pos.getX(i),a=abs(x),y=pos.getY(i),z=-pos.getZ(i),j=x<0?3:6;
  let upper=ease(clamp((y-76)/36)),neck=ease(clamp((y-146)/10));
  let reach=ease(clamp((a-18.8)/7))*ease(clamp((y-73)/6))*ease(clamp((155-y)/6));
  let elbow=ease(clamp((121-y)/18));
  if(y>=150&&a<11)neck=max(neck,ease(clamp((y-147)/6)));
  if(y<78){
   const leg=ease(clamp((80-y)/44))*ease(clamp((a-2)/10));
   ids.push(0,1,j+2,0);weights.push(1-leg-upper,upper,leg,0)
  }else{
   ids.push(upper<1?0:2,1,j,j+1);
   weights.push((1-reach)*(1-upper+neck),(1-reach)*(upper-neck),reach*(1-elbow),reach*elbow)
  }
  // Narrow the stance and stagger the feet along the blade.
  const foot=ease(clamp((72-y)/62));
  const boot=ease(clamp((55-y)/18)),side=Math.sign(x);
  // Move the centres of the legs, independently of calf and boot width.
  const slim=x*(1-.31*foot),ankle=side*(10.6+(a-19.2)*1.10);
  const thickness=(1+.115*foot);
  // Fold the original high shoulder seams underneath the new mantle.
  const seam=max(0,y-136)*.65*ramp(6,12,a);
  pos.setXYZ(i,mix(slim,ankle,boot)*.0096,(y+7.76-seam)*.0096,((z-6)*thickness)*.0096+side*foot*.165)
 }
 g.attributes.normal.applyNormalMatrix(new G.Matrix3().set(-1,0,0,0,1,0,0,0,-1));
 g.setAttribute('skinIndex',new G.Uint16BufferAttribute(ids,4));g.setAttribute('skinWeight',new G.Float32BufferAttribute(weights,4));
 const man=new G.SkinnedMesh(g,material);man.name='Wuxia · xiamilisite';body.add(man);man.add(hips);man.frustumCulled=false;
 man.updateMatrixWorld(true);man.bind(new G.Skeleton(bones));
}
const swordsmanReady=loadSwordsman();

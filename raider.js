// Black Sun sentries. Bake each LOD into one skinned draw. The joint
// palettes remain independent even when several hunters share a mesh.
const raiderParts=new Map();
const ravenJoints=[
 [-1,0,0,0],[0,0,.981,0],[1,0,.539,.014],
 ...[-1,1].flatMap((s,i)=>[
  [1,.173*s,.435,0],[3+4*i,.085*s,-.301,0],
  [4+4*i,.025*s,-.261,.078],[0,s*.081,.881,s*.123]
 ])
];
function raiderMesh(lod){
 if(raiderParts.has(lod))return raiderParts.get(lod);
 const pivots=ravenJoints.map(([,x,y,z])=>V(x,y,z));
 for(let i=1;i<pivots.length;i++)pivots[i].add(pivots[ravenJoints[i][0]]);
 let count=0,ix=0;
 const pieces=[];
 function link(file,name,joint,scale=1,x=0,y=0,z=0,blend=null){
  const g=atelier.geometry(file,name,lod),at=pivots[joint].clone().add(V(x,y,z));
  pieces.push({name,joint,g,at,scale,blend});
  count+=g.attributes.position.count;ix+=g.index.count
 }
 const neck=y=>[2,1,1-ramp(-.17,.1,y)];
 const hem=y=>[0,1,ramp(.71,1.08,y)];
 for(const key of ['tunic','waist'])link('robes',key,1);
 for(const key of ['skirt','mantle','stole'])link('robes',key,0,1,0,0,0,hem);
 link('marauder','gorget',1);
 link('marauder','obsidian',2);
 link('portrait','fringe',2);
 link('portrait','coronet',2);
 link('portrait','lengths',2,1,0,0,0,neck);
 for(let i=0;i<2;i++){
  const s=i*2-1,j=3+i*4;
  link('marauder','train',1,s,.081*s,.491,-.088);
  link('marauder','quills',j,s,0,-.019,0,()=>[j,1,.42]);
  link('robes','sleeve',j,s);
  link('robes','wrist',j+1,s);
  link('marauder','glove',j+2,s);
  link('robes',i?'leadLeg':'rearLeg',j+3,s);
  link('robes','boot',j+3,s,-s*.014,-.881,0)
 }
 const indices=new (count>65535?Uint32Array:Uint16Array)(ix);
 const pos=new Float32Array(3*count),normal=new Int8Array(3*count),pigment=new Uint8Array(3*count);
 const uv=new Int16Array(2*count),finish=new Uint8Array(count),bones=new Uint8Array(4*count),weights=new Uint8Array(4*count);
 let v=0,k=0;
 for(const {name,joint,g,at,scale,blend} of pieces){
  const a=g.attributes,n=a.position.count,src=a.position.array;
  const nx=a.normal.array;
  finish.set(a.finish.array,v);pigment.set(a.pigment.array,3*v);uv.set(a.uv.array,2*v);
  for(let j=0;j<n;j++){
   const p=3*(v+j),r=j*3,h=4*(v+j);
   pos[p]=src[r]*scale+at.x;pos[p+1]=src[r+1]+at.y;pos[p+2]=src[r+2]+at.z;
   normal[p]=nx[r]*scale;normal[p+1]=nx[r+1];normal[p+2]=nx[r+2];
   if(blend){
    const [i,b,w]=blend(src[r+1]);
    bones[h]=i;bones[h+1]=b;weights[h+1]=Math.round(255*w);weights[h]=255-weights[h+1]
   }else{bones[h]=joint;weights[h]=255}
   if(name==='train'&&finish[v+j]===8)pigment[p+2]=74;
  }
  const tri=g.index.array;
  for(let j=0;j<tri.length;j+=3){
   indices[k++]=tri[j]+v;
   indices[k++]=tri[j+(scale<0?2:1)]+v;
   indices[k++]=tri[j+(scale<0?1:2)]+v
  }
  v+=n
 }
 const mesh=new G.BufferGeometry();
 mesh.setIndex(new G.BufferAttribute(indices,1));
 for(const [name,b,n,norm] of [['position',pos,3],['normal',normal,3,true],['pigment',pigment,3,true],['finish',finish,1],
   ['uv',uv,2],['skinIndex',bones,4],['skinWeight',weights,4,true]]){
  mesh.setAttribute(name,new G.BufferAttribute(b,n,norm))
 }
 mesh.name='玄鸦卫 / '+lod;mesh.computeBoundingSphere();
 raiderParts.set(lod,mesh);
 return mesh
}
function ravenSilk(){
 const m=silkSurface('raven',`
  // The two scarf tails and the ponytail carry the motion through to
  // the free end after the extended arm has already come to rest.
  float hem=smoothstep(.06,.87,1.05-position.y);
  float trail=(1.-smoothstep(-.33,-.048,p.z))*smoothstep(.1,.98,1.63-p.y);
  float k=hem*.18+trail*.89;
  p.x+=k*.077*sin(p.x*9.+time*3.73+p.y*8.6);
  p.z-=k*(.216+.096*cos(time*3.97-p.y*9.9));
  p.y+=k*.042*cos(3.7*time-11.*p.y+6.*p.x);
  mat4 pose=skinWeight.x*getBoneMatrix(skinIndex.x)+skinWeight.y*getBoneMatrix(skinIndex.y);
  mat4 actor=bindMatrixInverse*pose*bindMatrix;
  p=(actor*vec4(p,1.)).xyz;N=mat3(actor)*N;
  if(abs(finish-5.)<.5)c=vec3(.809*c.g,.197*c.b,.247*c.g);
 `,`
  #include <skinning_pars_vertex>
 `);
 if(!m.userData.vermillion){
  m.userData.vermillion=true;
  m.fragmentShader=m.fragmentShader.replace('base=mix(base,silkColour',`
   float lum=dot(woven,vec3(.19,.62,.19));
   float lightSilk=smoothstep(.38,.93,lum);
   vec3 wine=mix(vec3(.041,.026,.052),vec3(.62,.038,.071),lightSilk+.32*(1.-ink.b));
   vec3 goldBraid=vec3(.69,.387,.168)*(.36+.82*lum);
   silkColour=mix(wine*(.29+lum*.77),goldBraid,thread);
   base=mix(base,silkColour`)
 }
 return m
}


function makeRaider(){
 const group=new G.Group(),frame=root(group,0,-2.37,0);
 frame.scale.setScalar(2.63);
 const robe=new G.SkinnedMesh(raiderMesh(2),ravenSilk());
 robe.name='玄鸦卫 · 赤翎';robe.frustumCulled=false;
 const bones=ravenJoints.map(([,x,y,z])=>joint(null,x,y,z));
 ravenJoints.forEach(([up],i)=>(up<0?robe:bones[up]).add(bones[i]));
 robe.bind(new G.Skeleton(bones));
 frame.add(robe);
 const [,chest,skull]=bones;
 const steel=atelier.surface('bloodsteel',`
   if(finish==5.||finish==6.||finish==10.)c=vec3(c.g*1.22,c.b*.216,c.g*.36);
   if(finish==6.)c+=vec3(.311,.05,.052);
 `);
 const {part,detail}=atelier.rig('relics',steel);
 const sword=part(group,'jian',0,-2.462,.48);
 sword.rotation.set(Math.PI/2,.113,0,'YXZ');
 sword.scale.set(9.7,6.4,7.81);
 let ring=raiderParts.get('red-ring');
 if(!ring){
  const unit=atelier.geometry('relics','jian',2);
  const red=unit.attributes.pigment.clone(),f=unit.attributes.finish;
  ring=new G.BufferGeometry();
  for(let i=0;i<f.count;i++)if([5,6,10].includes(f.getX(i))){
   const g=red.getY(i);
   red.setXYZ(i,min(1,g*1.04),g*.184,g*.284)
  }
  for(const [name,a] of Object.entries(unit.attributes))ring.setAttribute(name,name==='pigment'?red:a);
  ring.setIndex(unit.index);
  raiderParts.set('red-ring',ring)
 }
 const small=atelier.surface('raven-steel',`
   p=(instanceMatrix*vec4(p,1.)).xyz;N=mat3(instanceMatrix)*N;
 `);
 // For a distant patrol use the same lean silhouette as the sword
 // wheel. Retain the bevel, guard, gem and correct ring transforms.
 let proxy=raiderParts.get('patrol');
 if(!proxy){
  const g=swordArts.fx.blades.geometry,n=g.attributes.position.count;
  proxy=new G.BufferGeometry().setIndex(g.index);
  for(const attr of ['position','normal'])proxy.setAttribute(attr,g.attributes[attr]);
  const ids=[],hue=[];
  for(let i=0;i<n;i++){
   const a=g.attributes.metal.getX(i),gold=a>.99&&a<1.93;
   ids.push(gold?4:5);
   hue.push(...(gold?[217,155,78]:a>1.95?[244,151,122]:[157,21,46]))
  }
  proxy.setAttribute('finish',new G.Uint8BufferAttribute(ids,1));
  proxy.setAttribute('pigment',new G.Uint8BufferAttribute(hue,3,true));
  proxy.setAttribute('uv',new G.Int16BufferAttribute(new Int16Array(2*n),2));
  raiderParts.set('patrol',proxy)
 }
 const ranks=new G.InstancedMesh(ring,small,5);
 ranks.frustumCulled=false;group.add(ranks);
 const blade=new G.Object3D();
 const muzzle=root(group,0,.817,1.762);
 const contact=mesh(muzzle,ballGeo,breathCore(0xff3050));
 return {group,muzzle,animate(t,wind,flash,lod=0){
  const breath=sin(t*2.1),lift=ease(wind);
  robe.geometry=raiderMesh(lod);detail(min(2,lod+1));
  ranks.geometry=lod===0?ring:proxy;
  chest.rotation.set(.081+.027*breath+.16*lift,-.24+.38*lift,.033*sin(t*2));
  skull.rotation.set(-.029-.18*lift,.224-.35*lift,-.044*cos(t*1.56));
  for(let i=0;i<2;i++){
   const j=3+4*i,s=i*2-1,q=sin(t*1.84+s);
   bones[j].rotation.set(.19+.066*q-(i?1.32:.68)*lift,-s*.077,s*(.1+.05*q+.19*lift));
   bones[j+1].rotation.set(-.33-.19*s-.31*lift,s*.106,-s*(.27+(i?.023:.67)*lift));
   bones[j+2].rotation.set(-.46-(i?.17:1.71)*lift,.23*s,.018*s);
   bones[j+3].rotation.x=.142-.102*s+.04*q
  }
  for(let i=0;i<5;i++){
   const a=t*.64+TAU*i/5;
   blade.position.set((2.417+.48*lift)*sin(a),.34+2.21*cos(a),-1.12+.26*sin(a*2)+1.486*lift);
   blade.rotation.set(.412+lift*1.15,.08*sin(a),-.49*sin(a));
   blade.scale.setScalar(2.416+.226*lift);blade.updateMatrix();
   ranks.setMatrixAt(i,blade.matrix)
  }
  ranks.instanceMatrix.needsUpdate=true;
  contact.visible=flash+wind>0;
  contact.scale.setScalar(flash?2.26:.139+.881*wind)
 }}
}

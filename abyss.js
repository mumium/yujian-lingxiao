// A single swimming tail balances two independently folding gill sails.
function abyssMonarch(){
 const group=new G.Group(),core=root(group);
 const {part,detail}=atelier.rig('abyss');
 part(core,'body');
 const jaw=part(core,'jaw',0,-.268,1.05);
 const membrane=atelier.surface('abyssSail',`
  float tip=smoothstep(.0,6.,p.x);
  float phase=time*2.21+p.z*.69-p.x*.25;
  p.y+=tip*(.56*sin(phase)+.065*sin(p.z*4.+time*4.));
  p.z+=tip*.33*cos(phase);
  N.x+=tip*.14*cos(phase)*N.y;
 `);
 const wake=atelier.surface('abyssRudder',`
  float a=p.z*.58+time*2.31;
  float u=smoothstep(0.,11.,-p.z);
  p.x+=2.1*u*cos(a);p.y+=.76*u*sin(a*.77);
  N.z+=1.218*u*sin(a)*N.x-.34*u*cos(a*.77)*N.y;
 `);
 const tail=part(core,'tail',0,-.34,-4.29,wake);
 const fins=[-1,1].map(s=>{
  const fin=part(core,'sail',s*1.04,.31,-.46,membrane);
  fin.scale.x=s;
  return {s,fin}
 });
 const muzzle=root(core,0,-.11,3.6);
 const flare=mesh(core,ballGeo,glowMaterial(0xff943c,.45));
 return {group,muzzle,animate(t,wind,flash,lod=0){
  detail(lod);
  core.rotation.x=.044*sin(t*2.3)-wind*.073;
  core.position.y=.16*sin(t*2.31-.73);
  jaw.rotation.x=.034+.026*sin(t*2.91)+.36*wind;
  for(const {s,fin} of fins){
   fin.rotation.z=s*(.118*sin(t*2.21)+.112*wind);
   fin.rotation.y=s*(.175*cos(t*2.21)-.279*wind)
  }
  tail.rotation.y=.13*sin(t*2.31);
  tail.rotation.x=.096*cos(t*1.64);
  flare.visible=flash>0;
  flare.scale.setScalar(3.31)
 }}
}

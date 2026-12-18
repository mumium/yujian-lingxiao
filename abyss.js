// Twin whip tails and independent gill fins move behind the broad central disc.
function abyssMonarch(){
 const group=new G.Group(),core=root(group);
 const {part,detail}=atelier.rig('abyss');
 part(core,'body');
 const jaw=part(core,'jaw',0,-.635,.72);
 const membrane=atelier.surface('abyssFin',`
  float tip=smoothstep(.0,8.,p.x);
  p.y+=tip*(.84*sin(time*2.5-p.x*.62+p.z*.43)+.12*sin(p.z*4.+time*5.));
  N.x+=tip*.49*cos(time*2.5-p.x*.62+p.z*.43)*N.y;
 `);
 const whips=atelier.surface('abyssTail',`
  float a=-p.z*.77+time*2.73;
  float u=smoothstep(0.,9.,-p.z);
  p.x+=1.8*u*cos(a);p.y+=u*sin(a*.73);
 `);
 const fins=[];
 for(const s of [-1,1]){
  const wing=part(core,'wing',s*1.031,.21,-.35,membrane);
  const tail=part(core,'streamer',s*.54,.03,-3.58,whips);
  wing.scale.x=tail.scale.x=s;fins.push({s,wing,tail})
 }
 const muzzle=mesh(core,ballGeo,breathCore(0xff7723),0,-.26,2.89);
 const flare=mesh(core,ballGeo,glowMaterial(0xff531a,.58));
 return {group,muzzle,animate(t,wind,flash,lod=0){
  detail(lod);
  core.rotation.x=.044*sin(t*2.5)-wind*.103;
  core.position.y=.125*sin(t*2.5-.84);
  jaw.rotation.x=.033+.055*sin(t*2.91)+.413*wind;
  for(const {s,wing,tail} of fins){
   wing.rotation.z=s*(.246*sin(t*2.5)+.165*wind);
   wing.rotation.y=s*(.067*cos(t*2.5)-.09*wind);
   tail.rotation.y=s*(.098+.136*sin(t*1.31+s*.27));
   tail.rotation.x=.128*cos(t*1.78+s*.45)
  }
  muzzle.visible=wind>0;muzzle.scale.setScalar(.08+.68*wind);
  flare.visible=flash>0||wind>0;
  flare.position.z=flash?0:2.81;
  flare.scale.setScalar(flash>0?3.5:1.87*wind)
 }}
}

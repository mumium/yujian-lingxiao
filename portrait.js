// Sculpt in the head joint's rest frame. The front faces local -Z. The
// portrait provides colour, not the silhouette, nose, jaw or eyelid relief.
const portraitAnchor=V(0,.383,0);
const sleeveHands=[];
let faceMotion=null;
function buildPortrait(texture){
 const face=root(head,0,0,-.018);
 face.name='玉冠 · 发髻与眉眼';
 const skinTint=shader(commonVS,commonFS+`
  void main(){
   vec3 normal=normalize(n);
   float key=dot(normal,normalize(vec3(-.57,.58,-.32)));
   float occlusion=.74+.26*smoothstep(0.,.24,st.y)*(1.-smoothstep(.41,.78,st.y));
   float muscle=sin(st.x*6.283185);
   float soft=.88+.15*smoothstep(-.82,.91,key)+.08*normal.y;
   soft+=.038*cos(13.*abs(muscle)-st.y*1.8)*smoothstep(.08,.29,st.y);
   vec3 shade=vec3(.82,.569,.439)*occlusion*soft;
   gl_FragColor=vec4(shade*mix(vec3(1.05,1.01,1.),vec3(.83,.89,1.09),night),1.);
  }`);
 const neck=surface(68,23,(u,v)=>{
  const a=TAU*u,r=.043+.016*(1-v)**2+.006*v*v;
  const larynx=.0028*exp(-70*(v-.38)**2-23*(1-cos(a)));
  return [-sin(a)*r,mix(-.082,.082,v),-.005-cos(a)*(r-.005)-larynx]
 });
 mesh(face,neck,skinTint);
 // Front, nape and jaw widths are independent profiles. Interpolate the
 // sections with cubic Hermite tangents to keep the silhouette smooth.
 const skull=[
  [.006,.004,.059,.053],[.011,.019,.076,.027],[.019,.032,.084,-.003],
  [.031,.047,.086,-.023],[.046,.057,.086,-.039],[.061,.064,.087,-.051],
  [.083,.068,.087,-.063],[.102,.073,.087,-.075],[.123,.075,.086,-.084],
  [.145,.078,.088,-.09],[.166,.077,.087,-.091],[.188,.074,.082,-.088],
  [.211,.062,.068,-.078],[.228,.044,.046,-.058],[.242,.002,-.005,-.009]
 ];
 function section(y){
  let i=1;
  while(i<skull.length-1&&y>skull[i][0])i++;
  const a=skull[max(0,i-2)],b=skull[i-1],c=skull[i],d=skull[min(skull.length-1,i+1)];
  const h=c[0]-b[0],u=clamp((y-b[0])/h);
  const value=k=>mix(b[k],c[k],ease(u))+h*u*(1-u)*((1-u)*(c[k]-a[k])/(c[0]-a[0])-u*(d[k]-b[k])/(d[0]-b[0]));
  return [value(1),value(2),value(3)]
 }
 const gauss=x=>exp(-x*x);
 function relief(x,y){
  const a=abs(x),mm=(cx,cy,sx,sy)=>gauss((a-cx)/sx)*gauss((y-cy)/sy);
  let shape=.0046*mm(.045,.098,.021,.021)-.0021*mm(.053,.069,.017,.022);
  // Bridge, tip, alar lobes, nostril recesses and philtrum.
  shape+=.0142*mm(0,.101,.0106,.04)+.0138*mm(0,.081,.0108,.0106);
  shape+=.0084*mm(.0116,.078,.0062,.0081)-.0041*mm(.0092,.074,.0037,.0018);
  shape+=.0057*mm(0,.074,.0036,.0064)-.0014*mm(0,.065,.0021,.0058);
  shape+=.0014*mm(.0036,.066,.0021,.0076);
  // Brow arch, orbit, cornea and both lids.
  const eye=.126+.068*(a-.034),curve=gauss((a-.034)/.016);
  shape+=.0062*mm(.033,.142+.18*(a-.034),.0245,.0079);
  shape-=.0064*mm(.034,.127,.021,.012);
  shape+=.0061*mm(.034,eye,.013,.0068);
  shape+=.0016*mm(.034,eye+.0046*curve,.014,.0014);
  shape-=.0012*mm(.034,eye+.0078*curve,.018,.0011);
  shape+=.0013*mm(.034,eye-.0045*curve,.016,.0012);
  // Cupid's bow and the occlusion crease between the lips.
  shape+=.0045*mm(.005,.055,.014,.0033)+.0049*mm(0,.048,.016,.0039);
  shape-=.0023*mm(.004,.0512,.021,.0011)+.0026*mm(.025,.051,.004,.0034);
  shape-=.002*mm(0,.039,.016,.0038);
  shape+=.0042*mm(0,.026,.018,.0104);
  return shape
 }
 function point(x,y){
  const [w,z,back]=section(y),ratio=clamp(abs(x)/w);
  const c=sqrt(max(0,1-ratio*ratio));
  const mid=(z+back)*.5;
  return V(x,y,-mid-(z-mid)*pow(max(0,c),.76)-relief(x,y)*ramp(0,.48,c))
 }
 const sculpture=surface(190,161,(u,v)=>{
  // Concentrate vertices around the nose, eyes and lips.
  const b=(u-.5)*2,a=Math.PI*(b*.49+b*b*b*.51),y=.006+.236*v;
  const [w,z,back]=section(y),mid=(z+back)*.5,x=-w*sin(a),c=cos(a);
  const depth=c<0?mid-(mid-back)*pow(-c,.88):mid+(z-mid)*pow(c,.76)+relief(x,y)*ramp(0,.48,c);
  return [x,y,-depth]
 });
 const blink={value:0},gaze={value:new G.Vector2()};
 faceMotion={blink,gaze,lids:[]};
 // Conform lash roots to the same facial surface in both blink poses.
 for(const side of [-1,1]){
  function lid(u,v,closed){
   const x=.017+.034*u,f=sin(Math.PI*u);
   const y=.126+.078*(x-.034)+f*(closed?-.003:.00415)+v*(.0004+.0006*u);
   const p=point(x*side,y);
   p.z-=(.00034+v*.00077)*f;
   return p.toArray()
  }
  const lash=surface(48,3,(u,v)=>lid(u,v,false));
  lash.morphAttributes.position=[surface(48,3,(u,v)=>lid(u,v,true)).attributes.position];
  faceMotion.lids.push(mesh(face,lash,gloss(0x37232a,{side:G.DoubleSide,specular:0x100b0b})))
 }
 const complexion=shader(`
  varying vec3 local,N,eye;
  void main(){
   local=position;
   vec4 p=modelMatrix*vec4(position,1.);
   N=mat3(modelMatrix)*normal;
   eye=cameraPosition-p.xyz;
   gl_Position=projectionMatrix*viewMatrix*p;
  }`,noiseGL+`
  varying vec3 local,N,eye;
  uniform sampler2D portrait;
  uniform vec2 gaze;
  uniform float blink,night;
  void main(){
   vec3 n=normalize(N),v=normalize(eye);
   float x=local.x,y=local.y;
   vec2 uv=vec2(.5-x/.157,(y-.016)/.157);
   vec2 h=vec2(abs(x)-.034,y-.126-.074*(abs(x)-.034));
   float eyeMask=(1.-smoothstep(.013,.021,abs(h.x)))*(1.-smoothstep(.005,.009,abs(h.y)));
   float iris=1.-smoothstep(.0055,.0073,length(h));
   uv+=gaze*iris;
   uv.y+=blink*eyeMask*.084;
   vec3 tone=pow(max(vec3(0.),texture2D(portrait,clamp(uv,vec2(.012,.006),vec2(.988,.987))).rgb),vec3(.45455));
   float mask=(1.-smoothstep(.065,.076,abs(x)))*(1.-smoothstep(.161,.18,y))*smoothstep(.049,.076,-local.z);
   mask=max(mask,(1.-smoothstep(.056,.073,abs(x)))*smoothstep(.02,.045,-local.z)*(1.-smoothstep(.167,.189,y)));
   vec3 base=mix(vec3(.736,.502,.402),vec3(.896,.701,.588),smoothstep(.012,.083,-local.z));
   tone=mix(base,tone,mask);
   float pores=noise(local.xy*2377.+local.z*1027.);
   float lit=dot(n,normalize(vec3(-.57,.58,-.32)));
   float scatter=.83+.19*smoothstep(-.64,.98,lit)+.047*smoothstep(-.35,.78,n.y);
   vec3 skin=tone*(scatter+(pores-.5)*.026)*mix(vec3(1.07,1.021,.97),vec3(.91,.965,1.13),night);
   float spec=pow(clamp(dot(n,normalize(v+vec3(-.37,.6,-.23))),0.,1.),31.);
   skin+=vec3(.085,.063,.05)*spec;
   float temple=smoothstep(.05,.06,abs(x));
   float roots=smoothstep(.175-.019*temple,.179-.019*temple,y)*smoothstep(.003,.048,-local.z);
   skin=mix(skin,vec3(.086,.072,.104),roots);
   // The corneal reflections follow the iris and fade under the upper lid.
   vec2 cornea=h+vec2(-sign(x),1.)*gaze*.157;
   float glint=length(cornea-vec2(sign(x)*.00177,.00122));
   float lightArc=length((cornea+vec2(.0007,.0029))*vec2(.34,1.));
   float lip=length((vec2(x,y)-vec2(0.,.048))*vec2(.21,1.));
   skin+=vec3(.058,.043,.037)*(1.-smoothstep(.0008,.0037,lip))*(.71+.46*pores)*smoothstep(.07,.08,-local.z);
   skin+=vec3(.123,.114,.092)*(1.-smoothstep(.00025,.0014,lightArc))*(1.-blink);
   skin*=1.-.104*smoothstep(.146,.174,y)*smoothstep(.05,.075,-local.z);
   skin+=.34*vec3(.95,.98,1.)*(1.-smoothstep(.00011,.00071,glint))*(1.-blink);
   float rim=pow(1.-max(0.,dot(v,n)),3.);
   gl_FragColor=vec4(skin+rim*vec3(.122,.093,.08),1.);
  }`,{portrait:{value:texture},blink,gaze});
 mesh(face,sculpture,complexion);
 // Sculpt the rim, antihelix and concha in a single continuous surface.
 const pinna=shader(commonVS,commonFS+`
  void main(){
   float r=st.y;
   float a=6.283185*st.x;
   vec2 p=vec2(cos(a),sin(a))*r;
   float rim=exp(-pow(12.*abs(r-.81),2.));
   float notch=length((p-vec2(-.14,-.03))*vec2(1.26,1.7));
   float ridge=exp(-pow(13.*abs(p.x-.26+.69*(p.y-.12)*(p.y-.12)),2.))*(1.-smoothstep(.23,.66,abs(p.y)));
   float fold=smoothstep(.13,.22,length(p-vec2(-.53,.04)));
   float top=.82+.13*abs(dot(normalize(n),normalize(vec3(.66,.69,-.26))));
   vec3 tint=mix(vec3(.56,.274,.189),vec3(.837,.55,.395),smoothstep(.08,.53,notch));
   tint+=vec3(.071,.084,.07)*(.76*rim+ridge+1.-fold);
   tint-=.102*exp(-pow(14.*abs(r-.62),2.))*smoothstep(-.44,.19,p.y);
   tint*=1.-.17*smoothstep(.86,1.,r);
   gl_FragColor=vec4(tint*top*mix(vec3(1.05,1.01,1.),vec3(.84,.89,1.1),night),1.);
  }`,{},{side:G.DoubleSide});
 for(const s of [-1,1]){
  const ear=surface(54,27,(u,r)=>{
   const a=u*TAU,h=sin(a)*r,z=cos(a)*r;
   const helix=gauss((r-.81)/.13),ridge=gauss((z-.26+.69*(h-.12)**2)/.124)*gauss(h/.53);
   const lobe=gauss((h+.69)/.32);
   const x=.072+.006*(1-r*r)+.0031*z+.0073*helix+.0041*ridge+.003*lobe-.006*ramp(.88,1,r);
   return [s*x,.106+.0312*h,.003+.0168*z*(1+.26*h-.16*lobe)+.0078*h+.001*lobe]
  });
  mesh(face,ear,pinna);
  // A very fine swept brow on top of the skin relief.
  const brow=new Batch();
  for(let i=0;i<56;i++){
   const x=.012+.00092*i,y=.133+.011*sin(i/57*1.4)+.0029*rng(i*4);
   const o=point(x*s,y),tip=point((x+.006)*s,y+.003*(1-.019*i));
   o.z-=.00019;tip.z-=.00038;
   brow.bar(i%3?0x251a1a:0x3c2924,o,tip,.00021,true)
  }
  brow.finish(face)
 }
 // The hair cap follows the temples and opens in a shallow widow's peak.
 // Directional striations follow the combed guides into the high knot.
 const hairMat=shader(`
   varying vec2 st;varying vec3 N,eye;
   void main(){
    vec4 p=modelMatrix*vec4(position,1.);st=uv;
    N=mat3(modelMatrix)*normal;eye=cameraPosition-p.xyz;
    gl_Position=projectionMatrix*viewMatrix*p;
   }`,noiseGL+`
   varying vec2 st;varying vec3 N,eye;
   void main(){
    vec3 n=normalize(N),v=normalize(eye);
    float hairline=st.x*308.+.68*sin(st.y*6.6+st.x*7.);
    float fibre=noise(vec2(hairline,st.y*2.7));
    float lock=noise(vec2(st.x*28.,st.y*2.3));
    float lobe=pow(.5+.5*cos(st.y*14.+lock*.82+st.x*3.),8.);
    float rim=pow(1.-abs(dot(n,v)),2.);
    vec3 c=vec3(.035,.03,.052)+vec3(.11,.103,.123)*(.66*lock+.68*fibre);
    c+=vec3(.084,.109,.145)*(lobe*(.39+fibre)+rim);
    gl_FragColor=vec4(c,1.);
   }`,{},{side:G.DoubleSide});
 function capPoint(a,u,extra=0){
  const front=cos(a),temple=ramp(.35,.87,front),rear=ramp(.06,-.98,front);
  const arch=.047*gauss((abs(a)-1.636)/.217);
  const line=.094+.081*temple-.078*rear+arch+.005*gauss((abs(a)-.59)/.27)-.004*gauss(a/.21)+.00094*sin(a*13.);
  const angle=Math.acos(clamp((line-.144)/.112,-1,1))*(1-u);
  const root=temple*(1-ramp(.0,.34,u));
  const x=(.086+extra-.001*root)*sin(angle),z=(.104+extra-.008*root+.011*rear+.006*(1-temple)*gauss((abs(a)-.87)/.42))*sin(angle);
  return V(-x*sin(a),.144+(.112+extra)*cos(angle),-z*front+.009*u)
 }
 mesh(face,surface(128,58,(u,v)=>capPoint((u-.5)*TAU,v).toArray()),hairMat);
 const locks=new Batch(),detail=new Batch();
 const tangent=V(),lateral=V(),up=V();
 function lock(points,width,depth,col,segments=28,thin=.06){
  const curve=new G.CatmullRomCurve3(points);
  const strip=surface(6,segments,(u,v)=>{
   const p=curve.getPoint(v);
   tangent.copy(curve.getTangent(v));
   up.set(p.x*.93,p.y-.138,p.z).normalize();
   if(abs(tangent.dot(up))>.985)up.copy(EAST);
   lateral.crossVectors(tangent,up).normalize();up.crossVectors(lateral,tangent).normalize();
   const f=2*u-1,sw=thin+(1-thin)*pow(max(.00001,sin(Math.PI*pow(v,.78))),.62);
   return p.addScaledVector(lateral,f*width*sw).addScaledVector(up,depth*(1-f*f)*sw).toArray()
  });
  locks.put(strip,col,0,0,0)
 }
 const inkColors=[0x120e19,0x181321,0x151220,0x211d28,0x201c27];
 for(let s of [-1,1]){
  for(let j=0;j<49;j++){
   const a=(j+.24+.38*rng(j+772))/49*Math.PI;
   const strand=[];
   for(let h=0;h<=8;h++){
    const v=h/8;
    const twist=a+.54*v*sin(a)+.024*sin(9*v+j)*sin(Math.PI*v);
    const p=capPoint(s*twist,v,.00076+.001*rng(71*j));
    if(!h)p.y+=.0031*rng(j+47)-.0018;
    p.z+=v*v*.036;p.y+=v*v*.006;
    strand.push(p)
   }
   lock(strand,.0033+.00177*rng(j+15),.00074,inkColors[j%5],23,.21)
  }
  // Soft wisps break up the silhouette in front of and behind each ear.
  for(let j=0;j<10;j++){
   const w=j*.0021;
   lock([V(s*(.035+w),.193,-.069),V(s*(.059+w*.53),.164,-.058),V(s*(.067+w*.53),.124,-.046),
     V(s*(.069+w*.63),.066,-.029+w*.21),V(s*(.081+w*.7),.02,.004+w),
     V(s*(.102+w),-.082-.037*rng(j+4),.055+w*3)],
     .0012+.0031*rng(j+16),.00094,inkColors[(j+1)%5],25)
  }
  for(let j=0;j<9;j++){
   const h=j*.005;
   lock([V(s*.066,.178,.033),V(s*(.081-h*.53),.124,.035+h),
    V(s*(.078-h*.52),.067,.026+h*1.44),V(s*(.064-h*.3),-.015,.053+h*1.4),V(s*.086,-.181,.246+h)],
    .015,.0031,inkColors[j%5],24,.29)
  }
 }
 // Fine tapered hairs catch the light at the parting.
 for(let j=0;j<63;j++){
  const a=(j-31)*.033;
  const strands=[];
  for(let i=0;i<6;i++){
   const v=i/5,p=capPoint(a+.105*v*sin(a+.72),.16*v,.00037);
   p.y-=.0037*(1-v)*rng(j+84);strands.push(p)
  }
  lock(strands,.00031,.00017,inkColors[j%5],9,.017)
 }
 // A few asymmetrical locks cross the hairline and taper near the cheek.
 for(let j=0;j<14;j++){
  const m=j/14,s=j<10?1:-1;
  lock([V(s*(.007+m*.028),.203,-.071),V(s*(.018+m*.032),.18,-.085+.011*m),
   V(s*(.047+m*.016),.159,-.077+.013*m),V(s*(.061+.011*m),.132,-.062+.017*m),
   V(s*(.068+.006*m),.063+.042*m,-.056+.013*m)],
   .00049+.00179*rng(j*23),.00058,inkColors[j%5],24,.04)
 }
 const knot=root(face,0,.247,.033);
 ell(knot,hair,0,.034,.004,.048,.054,.058);
 ell(knot,hair,0,.037,.048,.038,.036,.042);
 for(let i=0;i<30;i++){
  const a=TAU*i/30;
  lock([V(.026*sin(a),.236,.033+.038*cos(a)),V(.047*sin(a),.276,.04+.059*cos(a)),
   V(.039*sin(a),.314,.04+.054*cos(a)),V(.016*sin(a),.335,.044+.024*cos(a)),
   V(.002*sin(a),.337,.045+.003*cos(a))],.0069,.0027,inkColors[i%5],16,.41)
 }
 const coiffure=locks.finish(face,combedHair);
 coiffure.geometry.setAttribute('uv',pack16(locks.uv,2));
 // Openwork coronet, gold hairpin and translucent kingfisher-coloured stones.
 const gold=0xe9bd72,green=0x1daba0;
 const curveMetal=(pts,r,col=gold)=>detail.put(new G.TubeGeometry(new G.CatmullRomCurve3(pts),18,r,6,false),col,0,0,0);
 for(let j=0;j<3;j++){
  const band=Array.from({length:25},(_,i)=>V((.048-.003*j)*sin(i*TAU/24),.254+j*.009+.003*cos(i*TAU/6),.034+(.061-.003*j)*cos(i*TAU/24)));
  curveMetal(band,j===1?.0048:.0022,j===1?0x155456:gold)
 }
 for(let i=0;i<12;i++){
  const a=i*TAU/12;
  const at=(b,r,y)=>V(sin(a+b)*r,y,.034+cos(a+b)*(r+.012));
  const h=i%3===0?.066:.044;
  for(const sign of [-1,1])curveMetal([at(0,.048,.25),at(.198*sign,.056,.277),at(.131*sign,.054,.254+.77*h),at(0,.045,.253+h)],.0018);
  const gem=at(0,.055,.279);
  detail.put(ballGeo,green,gem.x,gem.y,gem.z,.0043,.009,.0043)
 }
 detail.bar(gold,V(-.098,.279,.034),V(.102,.299,.039),.00271);
 for(const s of [-1,1]){
  const p=V(s*.084,.29+.008*s,.034);
  detail.put(ballGeo,green,p.x,p.y,p.z,.012,.007,.007);
  for(let j=0;j<3;j++)curveMetal([p,V(s*.102,.286+j*.006,.037),V(s*(.11+j*.009),.282+j*.012,.048)],.0016)
 }
 detail.finish(face,gloss(0xffffff,{vertexColors:true,side:G.DoubleSide,shininess:66,specular:0xead099}));
}
function portraitPose(p,t){
 if(!faceMotion)return;
 const phase=t%4.63;
 faceMotion.blink.value=exp(-((phase-3.37)**2)/.0032);
 for(const eyelid of faceMotion.lids)eyelid.morphTargetInfluences[0]=faceMotion.blink.value;
 faceMotion.gaze.value.set(.0016*sin(t*1.5)+.006*p.lookSide,.0009*cos(t*2))
}

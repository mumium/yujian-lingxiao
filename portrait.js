// Qingyan. A shared set of landmarks keeps the brows, lashes, iris and
// two moving eyelid poses aligned to the sculpt.
const portraitAnchor=V(0,.377,0),sleeveHands=[];
let faceMotion;
function buildPortrait(texture){
 const face=root(head,0,0,-.018);
 face.rotation.y=Math.PI;face.name='清砚 · 竹青云鹤袍';
 const blink={value:0},gaze={value:new G.Vector2()},wind={value:new G.Vector4()};
 const follow={value:new G.Matrix3()},flow={value:new G.Vector4()};
 const views=[],expression={value:new G.Vector4()};
 faceMotion={blink,gaze,wind,flow,follow,views,expression};
 function add(name,material){
  const levels=[0,1,2].map(level=>atelier.geometry('portrait',name,level));
  if(name==='lid')levels.forEach((g,i)=>{
   const other=atelier.geometry('portrait','shut',i);
   if(g.attributes.position.count!==other.attributes.position.count)throw Error('Eyelid topology');
   g.setAttribute('closed',other.attributes.position);g.setAttribute('folded',other.attributes.normal)
  });
  if(material.vertexShader.includes('uniform vec4 expression'))material.uniforms.expression=expression;
  const obj=mesh(face,levels[0],material);obj.name=name;
  if(name==='lengths')obj.frustumCulled=false;
  views.push({obj,levels});
  return obj
 }
 const vert=`
  attribute vec3 pigment;
  attribute float finish;
  varying vec3 N,dye,local,viewDir;
  varying vec2 tex;
  varying float layer;
  uniform float blink,time;
  uniform vec4 expression;
  /* declarations */
  void main(){
   vec3 p=position,q=normal;
   /* pose */
   // Displace the cheek, both lid margins, iris, brow hairs and jaw in
   // one common space. Keep expression amplitudes in millimetres.
   vec3 h=p*1000.;
   float a=abs(h.x);
   float mask=smoothstep(37.,66.,h.z)*(1.-smoothstep(54.,68.,a));
   if(mask>.001&&h.y<163.){
    vec2 corner=(vec2(a,h.y)-vec2(21.,57.))/vec2(10.,9.5);
    float mouth=exp(-dot(corner,corner))*mask;
    vec2 plane=(vec2(a,h.y)-vec2(36.,89.))/vec2(17.,17.);
    float cheek=exp(-dot(plane,plane))*mask;
    vec2 arch=(vec2(a,h.y)-vec2(22.,138.))/vec2(16.,9.);
    float brow=exp(-dot(arch,arch))*mask;
    float smile=expression.x,focus=expression.y;
    float inhale=expression.z;
    float low=1.-smoothstep(23.,63.,h.y);
    p.x+=.001*sign(h.x)*(.72*mouth*smile-.81*brow*focus);
    p.y+=.001*(mouth*(1.53*smile-.38*focus)+cheek*.76*smile-brow*(1.83*focus+expression.w)
        -.47*inhale*mask*low);
    p.z+=.001*(.49*cheek*smile+.36*focus*brow-.84*smile*mouth);
   }
   dye=pigment;tex=uv/1024.;layer=finish;
   local=p*1000.;
   vec4 eyePoint=modelViewMatrix*vec4(p,1.);
   N=normalize((vec4(normalMatrix*q,0.)*viewMatrix).xyz);
   viewDir=(-vec4(eyePoint.xyz,0.)*viewMatrix).xyz;
   gl_Position=projectionMatrix*eyePoint;
  }`;
 const fragment=noiseGL+`
  varying vec3 N,dye,local,viewDir;
  varying vec2 tex;
  varying float layer;
  uniform float night,blink;
  float sat(float t){return clamp(t,0.,1.);}
  float sq(float t){return t*t;}
  float bell(float t){return exp(-t*t);}
  float band(float x,float a,float b){return smoothstep(a,b,x);}
  vec3 sunlit(){return normalize(vec3(.48,.68,-.57));}
  vec3 fillLight(){return mix(vec3(1.025,1.,.997),vec3(.769,.845,1.016),night);}
  vec3 ivory(vec3 base){
   // Keep lips, lashes and shaded features intact. Cool just the midtones.
   float w=smoothstep(.33,.8,base.r);
   return base+w*vec3(.022,.037,.052)*(1.-.93*smoothstep(.78,1.,base));
  }
  vec3 soft(vec3 color,vec3 n,vec3 v,float occl,float shine){
   vec3 l=sunlit(),edge=normalize(vec3(-.73,.47,.53));
   float noL=dot(n,l);
   vec3 shade=mix(vec3(.749,.684,.701),vec3(1.034,1.037,1.038),smoothstep(-.81,.9,noL));
   shade+=vec3(.037,.036,.039)*smoothstep(-.6,.86,n.y);
   shade+=vec3(.096,.142,.208)*sat(dot(n,edge));
   vec3 h=normalize(l+v);
   vec3 c=color*shade*occl;
   c+=vec3(.1,.077,.07)*pow(sat(dot(n,h)),35.)*shine;
   float fres=pow(1.-sat(dot(n,v)),3.);
   c+=vec3(.24,.237,.24)*fres*(.29+.99*sat(dot(n,edge)));
   return c*fillLight();
  }
 `;
 const skin=shader(vert,fragment+`
  uniform sampler2D albedo;
  void main(){
   vec3 n=normalize(N),v=normalize(viewDir);
   float x=local.x,y=local.y,z=local.z,a=abs(x);
   vec3 base=texture2D(albedo,tex).rgb;
   float mask=smoothstep(18.,55.,z)*(1.-smoothstep(52.,66.,a))*(1.-smoothstep(162.,181.,y))*smoothstep(4.,19.,y);
   vec3 color=mix(dye,ivory(base),mask*.973);
   float pores=noise(local.xy*2.66+local.z*1.9);
   float lip=bell((y-57.5)/6.61)*bell(x/18.)*smoothstep(50.,80.,z);
   float occl=1.-.193*smoothstep(148.,186.,y)-.072*smoothstep(52.,74.,a);
   occl*=1.-.101*bell((a-61.)/9.)*smoothstep(80.,132.,y);
   float side=smoothstep(47.,78.,a)*(1.-smoothstep(7.,42.,z));
   float jaw=(1.-smoothstep(25.,55.,z))*(1.-smoothstep(38.,83.,y));
   occl=mix(occl,1.-.072*side,jaw*.93);
   float gloss=(.46+.34*bell(x/11.)+.57*lip)*(1.-.68*side);
   // Warm under-lit cartilage, light blood tone over the cheekbones
   // and a softer, broader lobe beneath the outer skin.
   float ear=smoothstep(69.,76.,a)*bell((y-108.)/33.);
   float blood=bell((a-42.)/15.)*bell((y-94.)/17.);
   color+=vec3(.029,-.006,-.005)*blood+vec3(.119,.061,.04)*ear*sat(dot(v,-sunlit())+.6);
   color+=(pores-.5)*.022;
   color+=vec3(.019,.007,.005)*bell(x/19.)*bell((y-83.)/13.);
   color=mix(color,vec3(.375,.19,.179),.34*bell((a-9.1)/3.8)*bell((y-78.52)/1.68)*smoothstep(81.,93.,z));
   vec3 c=soft(color,n,v,occl,gloss*(.84+.32*pores));
   // Occlusion around the jaw and behind the ear is broad and soft.
   float throat=(1.-smoothstep(16.,46.,y))*(1.-smoothstep(41.,63.,z));
   float notch=bell((y-108.)/44.)*side;
   c*=1.-.118*notch-(.117+.105*bell((y-14.)/22.))*throat;
   c+=vec3(.074,.063,.061)*lip*bell((y-52.35)/1.59)*(.28+.69*pores);
   c+=vec3(.022,.011,.008)*bell((dot(n,sunlit())+.02)/.316)*smoothstep(-18.,82.,z);
   c+=vec3(.023,.014,.008)*bell((a-36.)/24.)*bell((y-105.)/12.);
   gl_FragColor=vec4(c,1.);
  }`,{albedo:{value:texture}});
 add('visage',skin);
 const aux=fragment+`
  uniform sampler2D albedo;
  void main(){
   vec3 n=normalize(N),v=normalize(viewDir);
   vec3 pigment=dye;
   if(local.y>98.&&local.z>48.&&layer<4.){
    vec3 base=texture2D(albedo,tex).rgb;
    float rim=exp(-sq((local.y-125.)/6.2))*smoothstep(16.,26.,abs(local.x))*(1.-smoothstep(41.,49.,abs(local.x)));
    pigment=mix(pigment,ivory(base),.973);
    pigment=mix(pigment,vec3(.855,.707,.659),.33*blink*rim);
   }
   vec3 c=soft(pigment,n,v,1.,.34);
   if(layer>8.5)c=dye*fillLight();
   gl_FragColor=vec4(c,1.);
  }`;
  const extra=shader(vert,aux,{albedo:{value:texture}},{side:G.DoubleSide});
  add('brow',extra);
 add('lid',shader(vert.replace('/* declarations */','attribute vec3 closed,folded;')
    .replace('/* pose */','p=mix(p,closed,blink);q=mix(q,folded,blink);'),aux,{blink,albedo:{value:texture}},{side:G.DoubleSide}));

 add('eye',shader(vert,fragment+`
  uniform vec2 gaze;
  uniform sampler2D albedo;
  void main(){
   float side=sign(local.x);
   vec2 center=vec2(side>0.?829.:430.,1254.-461.)/1254.;
   vec2 eye=(tex-center)*20.55-gaze;
   float r=length(eye),width=max(.012,fwidth(r));
   vec2 uv=tex-(gaze/20.55)*(1.-smoothstep(.58,1.36,r));
   vec3 color=texture2D(albedo,uv).rgb;

   vec3 n=normalize(N),v=normalize(viewDir);
   float angle=atan(eye.y,eye.x);
   vec2 glass=eye+vec2(.128,-.131)+n.xy*.067+v.xy*.144;
   float spec=1.-smoothstep(.019,.064+width*.33,length(glass));
   float pupil=1.-smoothstep(.155-width,.184+width,r);
   float fibres=sin(angle*73.+r*6.)*.5+.5*sin(139.*angle-13.*r);
   color*=1.008-.22*blink;
   color*=1.-.152*bell((r-.61)/.075);
   color=mix(color,vec3(.079,.05,.047),pupil*.66);
   color+=vec3(.021,.016,.011)*fibres*bell((r-.419)/.16)*(1.-smoothstep(.024,.112,width));
   color+=vec3(.111,.154,.18)*bell((eye.y-.16)/.115)*bell(eye.x/.5);
   color+=vec3(.093,.091,.081)*bell((local.y-120.57-abs(local.x)*.026)/.52)*smoothstep(.54,.93,r);
   color+=vec3(.869,.921,.993)*(.46*spec+.14*bell(length(glass+vec2(.128,.019))/.041));
   color+=vec3(.127,.098,.074)*bell((r-.478)/.069)*bell((angle+1.44)/.64);
   color+=.047*pow(sat(1.-dot(n,v)),2.);
   gl_FragColor=vec4(color*fillLight(),1.);
  }`,{gaze,blink,albedo:{value:texture}},{side:G.DoubleSide}));
 const hairVert=vert.slice(0,vert.indexOf('// Displace'))+vert.slice(vert.indexOf('dye=pigment;'));
 const hairFS=fragment+`
  void main(){
   vec3 n=normalize(N),v=normalize(viewDir);

   vec3 tx=dFdy(viewDir)*dFdx(tex.x)-dFdx(viewDir)*dFdy(tex.x);
   vec3 T=tx*inversesqrt(max(1.e-22,dot(tx,tx)));
   float x=tex.x*82.+.43*sin(12.*tex.y+8.*tex.x);
   float contrast=1.-smoothstep(.41,2.5,fwidth(x));
   float g=noise(vec2(x,tex.y*4.4));
   float fibril=mix(.5,g*.72+.28*noise(vec2(x*1.82+7.,tex.y*8.)),contrast);
   float L=sat(dot(n,sunlit())*.48+.53);
   vec3 h=normalize(v+sunlit());
   vec3 back=normalize(vec3(-.7,.54,.46));
   vec3 bh=normalize(back+v);
   float k=dot(T,h)+.039*(fibril-.5);
   float highlight=(.172*bell(k/.214)+.246*bell((k-.064)/.081))*L;
   highlight+=.48*bell(dot(T,bh)/.18)*sat(dot(n,back));
   float rim=pow(1.-sat(dot(n,v)),3.);
   vec3 c=dye*(.49+.66*L)*(.24+1.66*fibril);
   c+=vec3(.768,.816,.941)*highlight*(.144+fibril*.78)*sat(6.*dye.r);
   c+=vec3(.878,.9,1.)*rim*(.054+.26*sat(dot(n,back)));
   c+=vec3(.74,.781,.896)*.101*sat(dot(n,back));
   if(layer>12.)c=dye*(.78+.35*sat(abs(dot(n,sunlit()))))+vec3(.112,.134,.129)*rim;
   gl_FragColor=vec4(c*fillLight(),1.);
  }`;
 add('fringe',shader(hairVert.replace('/* declarations */','uniform vec4 wind;').replace('/* pose */',`
   float w=1.-smoothstep(-.05,.124,p.y);
   p.x+=w*(wind.z*.013+.008*sin(5.*time-12.*p.y));
   p.z-=w*.018*wind.x;`),hairFS,{wind}));
 add('lengths',shader(hairVert.replace('/* declarations */',`
   uniform vec4 wind,flow;
   uniform mat3 follow;
  `).replace('/* pose */',`
   float t=clamp((.115-p.y)*1.32,0.,1.);
   float a=time*3.69+12.*p.y+p.x*6.3;
   float w=.54*wind.x+.26*wind.y+.09*wind.w;
   float bend=t*(.13+1.09*w+.082*sin(a*.71))+.12*w;
   vec3 r=p-vec3(0.,.059,-.116);
   float d=min(0.,r.y);
   p.z+=d*sin(bend)-.069*t*t*cos(a)-.037*w*t;
   p.y+=d*(cos(bend)-1.)+.028*t*sin(a-1.34);
   p.x+=flow.x*t*t+t*(.042*sin(a*.7)+.024*sin(a+3.*p.z));
   if(finish>12.){
    p.x+=t*t*.057*sin(1.59*a+sign(p.x));
    p.z-=t*t*(.049+.035*cos(1.21*a));
   }
   float k=smoothstep(.109,.295,.18-p.y);
   p=mix(p,follow*p,k*.94);
   // A folded wrist sits between the sash and the moving hair. Measure
   // the envelope in chest space after head lag, across the full braid.
   float hand=smoothstep(.127,.403,-p.y)*(1.-smoothstep(.64,.814,-p.y));
   float gap=.5*(p.z+.306+sqrt((p.z+.306)*(p.z+.306)+.00122));
   p.z-=gap*hand*flow.y;
   q=mix(q,follow*q,k*.94);
  `),hairFS,{wind,flow,follow},{side:G.DoubleSide}));
 add('coronet',atelier.surface('filigree'));
}
function portraitPose(p,t){
 if(!faceMotion)return;
 const {blink,gaze,wind,flow,follow,views}=faceMotion;
 // Asymmetric closing / reopening and short, fixation-led saccades.
 const tick=t%19.34;
 let closed=0;
 for(const centre of [3.37,7.05,11.83,12.21,16.22]){
  const x=tick-centre;
  closed=max(closed,exp(-x*x/(x<0?.00203:.0056))*(centre===12.21?.72:1))
 }
 blink.value=closed;
 const focus=clamp(max(swordPose.hand,swordPose.lift,swordPose.seal,swordPose.slice,swordPose.wind*.49));
 const life=.5+.5*sin(t*1.27+.4*sin(t*1.56));
 const smile=(.216+.248*life)*(1-focus);
 faceMotion.expression.value.set(smile,focus,.5+.5*sin(2.11*t),.18*cos(1.53*t)+.22*closed);
 const f=Math.tanh(12*cos(t*1.011+.397*sin(t*2.73)));
 const h=Math.tanh(9*sin(t*1.67-.61));
 gaze.value.set(.009*sin(.94*t)+.112*p.lookSide+(.022*f+.009*h)*(1-focus),.011*h-.009*focus+.008*cos(1.87*t));
 wind.value.set(swordPose.wind,p.coast,swordPose.lean,p.warp);flow.value.x=-.19*swordPose.trail;
 flow.value.y=(1-swordPose.glide)*(1-max(swordPose.hand,swordPose.lift,swordPose.seal,swordPose.slice));
 const r=new G.Matrix4().makeRotationFromQuaternion(head.quaternion).transpose();
 const flip=new G.Matrix4().makeRotationY(Math.PI);
 follow.value.setFromMatrix4(flip.clone().multiply(r).multiply(flip));
 const d=cam.position.distanceTo(flight.position);
 const level=orbit.portrait||d<3?0:d<14?1:2;
 for(const {obj,levels} of views)obj.geometry=levels[level];
}

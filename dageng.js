// 大庚剑阵. One locked world coordinate system for the suspended ranks,
// the four projected images of each blade and the final celestial stroke.
const DA_GENG={strike:3.24,end:4.14};
function makeDaGeng(fx,kit){
 const {blade,path,spark,veil,illuminate,sealDisc,phantom,pulse}=fx;
 const {axis,at,radial,curve,arc,flash,swell,taper}=kit;
 const jade=0x48ffcc,ice=0xadfff0,gold=0xffcd45,ivory=0xfff3aa,sun=0xffa934;
 const seeds=Array.from({length:72},(_,i)=>({
  i,row:Math.floor(i/24),slot:i%24,w:rng(13*i+8),k:rng(i+981),s:rng(i*29+41)
 }));
 // The filigree lies on a shallow stepped dome. Its bosses, rays, petals
 // and two separately rotating crowns stand proud of the enamel surface.
 function seal(o,x,z,r,power,t,large){
  if(power<.015||r<.001)return;
  const n=V().crossVectors(x,z).normalize();
  const place=(a,d,y=0)=>o.clone().addScaledVector(radial(x,z,a),r*d).addScaledVector(n,r*y);
  const phi=t*.57;
  sealDisc(o,x,z,r,power,t);
  arc(o,x,z,r*.95,r*(large?.005:.012),ice,power);
  arc(o,x,z,r*.575,r*(large?.008:.018),gold,power);
  const core=o.clone().addScaledVector(n,r*.041);
  arc(core,x,z,r*.145,r*.012,ivory,power);
  flash(core,x,z,r*.136,ivory,power);
  const petals=large?12:6;
  for(let i=0;i<petals;i++){
   const a=i*TAU/petals+phi;
   const q=place(a,.578,.029);
   spark(q,n,r*.021*power,r*.049*power,ivory);
   if(!large){
    path([place(a-.35,.47),place(a,.255,.045),place(a+.35,.47)],r*.016,gold,power);
    continue
   }
   for(const side of [-1,1]){
    const leaf=curve(12,u=>place(a+side*.21*sin(u*Math.PI),.12+.45*u,.09*swell(u)));
    path(leaf,r*.0068,ivory,.94*power,swell)
   }
   const b=i*TAU/12-t*.28,tip=place(b,.977,.024);
   path([place(b-.086,.86),tip,place(b+.086,.86)],r*.007,ice,power);
   arc(o,x,z,r*1.013,r*.006,jade,power,b+.011,TAU/12-.024,swell);
   path([place(b,.597,.018),place(b,.76,.071),tip],r*.0065,ice,power,swell);
   spark(tip,n,r*.018*power,r*.076*power,ice);
   for(let k=0;k<3;k++){
    const d=b+(k+.5)*TAU/36;
    const p=place(d,.851,.021);
    const beam=p.clone().addScaledVector(n,r*(.094+.215*rng(k+i*7)));
    path([p,beam],r*.0046,jade,power*.52,taper)
   }
  }
 }
 // A short stream from the casting hand to the opening seal.
 function invocation(t,f,center,size){
  const strength=ramp(0,.12,t)*(1-ramp(.47,.89,t));
  if(strength<.01)return;
  const hand=at(f,.5,.13,.6);
  illuminate(hand,jade,4.3*strength);
  flash(hand,f.R,f.U,.24*strength,ice,.95);
  for(let i=0;i<5;i++){
   const trail=curve(27,u=>{
    const s=u*ramp(.02,.48,t),angle=i*TAU/5+s*6.1+t*2.9;
    return hand.clone().lerp(center,s).addScaledVector(radial(f.R,f.U,angle),size*.055*swell(s))
   });
   path(trail,.017+size*.0016,i===0?ivory:jade,strength*.9,swell)
  }
 }
 function array(c,t,f){
  const {R:X,U:Y,F:Z}=c.f,H=c.radius,D=c.visualSpan;
  // Thin the converging trails close to the rider, without scaling the array.
  c.strandSpan=min(D,5+c.point.distanceTo(f.o));
  const open=ramp(.12,.71,t),ready=ramp(.52,1.41,t);
  const pivot=ramp(1.34,2.04,t),fold=ramp(2.13,2.53,t),breakout=ramp(2.52,2.88,t);
  const finish=1-ramp(3.35,DA_GENG.end,t);
  const rise=ramp(0,.32,t);
  const charge=ramp(.87,1.75,t);
  const anchor=c.center.clone().lerp(c.point,ramp(1.96,2.52,t));
  const above=anchor.clone().addScaledVector(Y,D*.266).addScaledVector(Z,-D*.127);
  const canopy=above.clone().lerp(anchor,pivot).addScaledVector(Y,H*.08*sin(Math.PI*pivot));
  const plane=radial(Z,Y,mix(0,-1.57,pivot));
  const extent=mix(.43,1,open);
  const field=rise*(1-ramp(3.17,4.1,t));
  veil(anchor.clone().addScaledVector(Y,D*.16),D*.78,c.type==='array'?.91*field:0);
  invocation(t,f,above,H);
  // An inner seal on the ground shows the selected point when the
  // overhead canopy is outside the shoulder camera's field of view.
  if(c.type==='land'||c.type==='water'){
   const reach=c.point.distanceTo(c.f.o);
   const power=(1-ramp(.38,.86,reach/D))*open*(1-ramp(3.2,3.83,t));
   if(power>.01){
    const floor=c.point.clone().addScaledVector(Y,c.type==='land'?.81:.13);
    const r=min(D*.18,2.05+.38*reach)*(.3+.7*open)*(1-.21*fold);
    seal(floor,X,Z,r,power*.84,-t,true)
   }
  }
  const curtain=rise*(1-ramp(1.41,2.09,t));
  fx.curtain(above,Y,D*.35,D*.427,.58*curtain,t,charge*.53);
  fx.curtain(above,Y,D*.19,D*.315,.51*curtain,-t,.85);
  const crown=ramp(.08,.59,t)*(1-ramp(2.26,2.56,t));
  seal(canopy,X,plane,D*.324*extent*(1-.67*pivot-.27*fold),crown,t,true);
  for(let j=0;j<4;j++){
   const side=j%2?1:-1,near=j<2;
   const enter=ramp(.16+j*.054,.66+j*.064,t);
   const scale=enter*(1-ramp(1.33,1.97,t));
   const b=side*(near?.484:.49)*(1-.63*pivot);
   const sat=anchor.clone().addScaledVector(X,D*b)
    .addScaledVector(Y,D*((near?.171:.128)+.02*sin(t*2+j)))
    .addScaledVector(Z,(near?-.405:.049)*D).lerp(canopy,pivot);
   const axisZ=radial(Z,Y,-.32+.09*cos(j*4+t));
   seal(sat,X,axisZ,D*(near?.074:.101)*(.43+.57*enter),scale,-t*1.29+j,false);
   if(scale>.05){
    const a=sat.clone().lerp(canopy,.18),b=canopy.clone().lerp(sat,.27);
    path([a,b],.0021*D,ice,scale*.44)
   }
  }
  // The virtual rain descends in true perspective amongst the blades.
  if(t<2.14){
   const strength=rise*(1-ramp(1.21,2.14,t));
   for(let j=0;j<410;j++){
    const a=j*2.39996+.14*t,rad=D*(.19+.39*rng(j+31));
    const fall=(rng(j+33)+t*(.36+.4*rng(j+24)))%1;
    const p=anchor.clone().addScaledVector(radial(X,Z,a),rad)
      .addScaledVector(Y,D*(.4-.67*fall)).addScaledVector(Z,-D*.09);
    const k=strength*swell(fall)*(.41+.76*rng(j+4));
    spark(p,Y,D*.0011*k,D*k*(j%6?.003:.029),j%5?ice:gold,k*.87)
   }
  }
  if(t<3.16)for(const seed of seeds)rank(c,t,seed,anchor,pivot,fold,breakout,charge,ready);
  finale(c,t,f,finish)
 }
 function rank(c,t,seed,anchor,pivot,fold,burst,charge,ready){
  const {i,row,slot,w,k,s}=seed,{R:X,U:Y,F:Z}=c.f,D=c.visualSpan;
  const born=.025+row*.075+w*.134;
  const lift=ramp(born,born+.284,t);
  if(!lift)return;
  const angle0=(slot+.5+.19*sin(t*2.1+row*3.7))*TAU/24;
  const shoulder=.52-.11*row;
  const a=-TAU/4+shoulder+angle0*(1-2*shoulder/TAU);
  const span=(.292+.112*row)*D;
  const x=cos(a)*span;
  const z=sin(a)*span*.86-.073*D;
  const y=D*(.075+.083*row+(w-.5)*.096+.018*sin(t*2.1+i));
  const down=Y.clone().negate();
  // Keep a sight line to the target through the two nearest ranks.
  const gap=(1-ramp(.133,.29,abs(x)/D))*(1-ramp(-.31,-.11,z/D));
  const hanging=anchor.clone().addScaledVector(X,x).addScaledVector(Z,z)
    .addScaledVector(Y,y+D*(.17*(1-lift)+gap*.016-.041*ready));
  const facing=Z.clone().negate();
  const turn=ramp(1.29+row*.064,1.98+row*.034,t);
  const fan=TAU*(i+.5)/72+t*.21;
  const fly=1-ramp(2.82+.18*s,3.14,t);
  const distance=(.222+.123*w+.062*row)*(1-.982*fold);
  const head=radial(X,Y,fan).addScaledVector(Z,(k-.5)*1.22).normalize();
  const to=anchor.clone().addScaledVector(head,D*distance);
  const sword=hanging.lerp(to,turn);
  sword.addScaledVector(Z,-.139*D*sin(Math.PI*turn));
  const target=head.clone().negate();
  const dir=down.lerp(target,turn).addScaledVector(X,.29*sin(Math.PI*turn)).normalize();
  const size=D*lift*mix(.134+.052*s+.015*row,.095+.062*k,turn)*(1-.95*fold);
  const goldness=ramp(1.33,1.98,t);
  if(size>.001&&fold<1){
   blade(sword,dir,facing,size,goldness,lift*(.73+.27*turn),3+charge,.28*sin(4*t+i));
   const hilt=sword.clone().addScaledVector(dir,-size*.26);
   const tip=sword.clone().addScaledVector(dir,size*.54);
   const halo=lift*(1-turn);
   if(halo>.02){
    const end=hilt.clone().addScaledVector(Y,D*(.086+.113*w));
    path([hilt,end],size*.009,jade,.32*halo,taper);
    path([hilt,tip],size*.132,jade,.13*halo,swell);
    spark(hilt,X,size*.024*halo,size*.151*halo,ice);
    spark(tip,Y,size*.009*halo,size*(.043+.108*charge)*halo,charge>.53?ivory:ice);
    if(i%3===0)arc(hilt,X,Z,size*.136,size*.009,ice,halo)
   }
   path([hilt,tip],size*.014,turn<.5?ice:ivory,.48*lift);
   if(charge>0&&turn<.995){
    const hot=tip.clone().lerp(hilt,.47*charge);
    path([tip,hot],size*.043,ivory,.85*charge*(1-turn),taper)
   }
  }
  const split=ramp(1.56+.025*row,1.94+.021*row,t);
  if(split<=.001||fly<=0)return;
  for(let n=0;n<5;n++){
   const j=i+72*n,key=j*13.74+8,ring=rng(key);
   const angle=fan+TAU*(n*.2)/72+.008*sin(j*8);
   const spoke=radial(X,Y,angle);
   const coord=n===0?head:spoke.clone().addScaledVector(Z,(rng(key+41)-.5)*2.65).normalize();
   const length=c.strandSpan*(.042+.071*rng(key+13));
   const offset=(.105+.439*ring)*(1-.99*fold);
   const pos=sword.clone().lerp(anchor.clone().addScaledVector(coord,D*offset),split);
   if(n>0&&fold<1){
    const r=c.strandSpan*(.0013+.0021*ring)*split;
    phantom(pos,coord,length*split*(1-.93*fold),r,split);
    path([pos.clone().addScaledVector(coord,-length*.55),pos,pos.clone().addScaledVector(coord,length*(.62+fold*.32))],
      r*1.55,j%3?gold:ivory,split*.78,swell)
   }
   if(burst>0){
    // The flash reverses direction. Behind the forward-facing stars are
    // several different depths, so strafing reveals parallax in the rays.
    const speed=.44+.86*rng(key+11);
    const u=1-(1-burst)**(1+.39*ring);
    const front=anchor.clone().addScaledVector(coord,D*(.012+u*speed*.68));
    const back=front.clone().addScaledVector(coord,-D*min(u*.4,(.064+.15*ring))*fly);
    const bright=fly*(1-ramp(2.79,3.15,t));
    if(n===0&&i%9===0){
     blade(front,coord,facing,c.strandSpan*.18*fly*burst,1,.95,1.35);
    }else if(n>0&&fold>=1){
     phantom(front,coord,length*fly,c.strandSpan*.0026,bright)
    }
    path([front,back],c.strandSpan*(n?.0024:.0045),j%5?ivory:gold,bright,taper);
    spark(front,coord,c.strandSpan*.00145*bright,c.strandSpan*.019*bright,ivory)
   }
  }
 }
 function finale(c,t,f,fade){
  if(t<2.17||fade<=0)return;
  const {R:X,U:Y,F:Z}=c.f,D=c.visualSpan,O=c.point;
  const detail=c.strandSpan;
  const flare=ramp(2.18,2.54,t)*(1-ramp(2.54,2.98,t));
  const summon=ramp(2.51,2.92,t);
  const strike=ramp(2.94,DA_GENG.strike,t);
  const split=1-ramp(3.27,3.93,t);
  if(flare>0){
   flash(O,X,Y,detail*.33*flare,ivory,flare);
   const charge=clamp((t-2.41)/.52);
   if(t>2.41)pulse(O,detail*(.061+.34*charge),charge,379,1)
  }
  if(!summon)return;
  const target=O.clone().addScaledVector(Y,D*.56*(1-strike));
  const summit=O.clone().addScaledVector(Y,D*.438);
  const size=D*.616*summon*split;
  const crest=target.clone().addScaledVector(Y,size*.54);
  const center=target.clone().addScaledVector(Y,size*.54*.77);
  const strength=summon*split;
  if(strength>.01){
   fx.curtain(summit,Y,D*.144,D*.557,.7*strength,t*2,.85);
   seal(summit,X,Z,D*.267*(.67+.33*summon),strength,t*2.3,true);
   blade(crest,Y.clone().negate(),Z,size,.18,1,3.71,0);
   path([crest.clone().addScaledVector(Y,size*.45),center,target],min(size*.103,detail*.061),ivory,.53*strength,swell);
   for(let j=0;j<8;j++){
    const phi=j*TAU/8+t*4.2;
    const start=target.clone().addScaledVector(radial(X,Z,phi),D*.013);
    const end=start.clone().addScaledVector(Y,D*.438);
    const mid=start.clone().lerp(end,.54).addScaledVector(radial(X,Z,phi),D*(.066+.041*sin(j)));
    thunder.arc([start,mid,end],detail*.0013,D*.045,57*j+Math.floor(t*11),strength,1,4,6);
    const curl=curve(18,u=>target.clone().addScaledVector(Y,size*u)
     .addScaledVector(radial(X,Z,phi+5.1*u),size*.107*swell(u)));
    path(curl,detail*.0018,j%3?ice:gold,strength,swell)
   }
  }
  const hit=ramp(3.12,DA_GENG.strike,t)*fade;
  if(hit>0){
   const wave=ramp(DA_GENG.strike,4.06,t);
   const low=O.y-groundAt(O.x,O.z)<D*.06;
   const up=low?UP:Y,side=low?EAST:X,depth=low?FRONT:Z;
   const origin=O.clone().addScaledVector(up,.23);
   const p=origin.clone().addScaledVector(up,.027*detail);
   flash(p,X,Y,detail*(.37+.38*wave),ivory,hit);
   for(let j=0;j<3;j++){
    const radius=D*(.04+(.65-.115*j)*wave);
    arc(p,side,depth,radius,detail*(.009-.002*j),j===1?jade:gold,hit*(1-wave))
   }
   for(let i=0;i<220;i++){
    const a=2.39996*i+.53*wave;
    const d=radial(side,depth,a).addScaledVector(up,rng(i)*1.6).normalize();
    const q=p.clone().addScaledVector(d,D*wave*(.1+.53*rng(i+171)));
    spark(q,d,detail*.0025*hit,detail*(.017+.041*rng(i*13))*hit,i%3?gold:ice)
   }
   illuminate(at(f,.11,.65,.21),gold,hit*5.6)
  }
 }
 return array
}

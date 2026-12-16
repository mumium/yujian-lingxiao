// 大庚剑阵 · 4 courts, 18 real swords in each, 4 successive reflections per sword.
// Launch times and paths are immutable. Rendering them only depends on spell time.
const DA_GENG={waves:[.88,1.31,1.74,2.17],gather:2.64,strike:3.13,release:5.48,end:6.08};
function makeDaGeng(fx,kit){
 const {blade,path,spark,veil,illuminate,sealDisc,phantom,cut}=fx;
 const {axis,at,radial,curve,arc,flash,swell,taper}=kit;
 const jade=0x48ffcc,ice=0xadfff0,gold=0xffcd45,ivory=0xfff3aa,sun=0xffa934;
 const seeds=Array.from({length:360},(_,i)=>{
  const row=Math.floor(i/72),slot=i%18,court=Math.floor(i/18)%4;
  const w=rng(13*i+8),k=rng(i+981),s=rng(i*29+41);
  // A cascade around each circle, not five ranks moving in lockstep.
  const order=(slot+court*5+row*3)%18;
  const launch=DA_GENG.gather+.087*order+.072*row+.125*w;
  const born=row?DA_GENG.waves[row-1]+.007*order+.025*k:.098+.025*order+.136*k+.037*court;
  return {i,row,slot,court,w,k,s,launch,born,travel:.72+.238*s}
 });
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
  const {R:X,U:Y,F:Z}=c.f,D=c.visualSpan;
  c.strandSpan=min(D,5+c.point.distanceTo(f.o));
  const open=ramp(.046,.64,t),flow=ramp(2.64,3.36,t);
  const fade=1-ramp(4.16,5.05,t);
  const rise=ramp(.01,.3,t);
  const anchor=c.center;
  const above=anchor.clone().addScaledVector(Y,D*.28).addScaledVector(Z,-D*.08);
  const plane=radial(Z,Y,.18);
  const light=rise*(1-ramp(5.2,6.04,t));
  veil(anchor.clone().addScaledVector(Y,D*.14),D*.77,c.type==='array'?.87*light:0);
  invocation(t,f,above,c.radius);
  if(c.type==='land'||c.type==='water'){
   const reach=c.point.distanceTo(c.f.o);
   const power=(1-ramp(.38,.86,reach/D))*open*(1-ramp(4.91,5.89,t));
   if(power>.01){
    const floor=c.point.clone().addScaledVector(Y,c.type==='land'?.64:.13);
    const r=min(D*.18,2.05+.38*reach)*(.3+.7*open)*(1-.11*flow);
    seal(floor,X,Z,r,power*.84,-t,true)
   }
  }
  const curtain=rise*(1-ramp(2.85,4.74,t));
  fx.curtain(above,Y,D*.33,D*.44,.44*curtain,t,flow+.19);
  fx.curtain(above,Y,D*.19,D*.31,.48*curtain,-t,.84);
  const crown=open*(1-ramp(3.27,4.8,t));
  seal(above,X,plane,D*.314*(.46+.54*open)*(1-.15*flow),crown,t,true);
  const courts=[];
  for(let j=0;j<4;j++){
   const side=j%2?1:-1,near=j<2;
   const enter=ramp(.085+j*.047,.52+j*.055,t);
   const power=enter*fade;
   const sat=anchor.clone().addScaledVector(X,D*side*(near?.373:.386))
    .addScaledVector(Y,D*((near?.073:.277)+.013*sin(t*2+j)))
    .addScaledVector(Z,(near?-.272:.131)*D);
   const disk=radial(Z,Y,(near?.57:.67)+.09*cos(t+j));
   const r=D*(near?.09:.124);
   courts.push({sat,disk,r,side,near});
   seal(sat,X,disk,r*(.43+.57*enter),power,-t*1.21+j,false);
   if(power<.015)continue;
   const a=sat.clone().lerp(above,.1),b=above.clone().lerp(sat,.14);
   path([a,b],.0013*D,ice,power*.52);
   for(let wave=0;wave<4;wave++){
    const u=(t-DA_GENG.waves[wave]-.008*j)/.4;
    if(u<=0||u>=1)continue;
    // The wave travels up through every court. The new ring stays
    // visible when the burst recedes, so the four steps read separately.
    const row=.76+.206*(wave+1);
    const q=sat.clone().addScaledVector(Y,r*(-.54+.266*(wave+1)+.29*u));
    const spread=r*(.43+(row-.15)*sqrt(u));
    const glow=(1-u)*power;
    arc(q,X,disk,spread,r*.054*(1-u),ivory,power*.98);
    arc(q,X,disk,spread*.91,r*.023*(1-u),wave%2?jade:gold,power);
    fx.curtain(q,X.clone().cross(disk).normalize(),spread,r*(.64+1.32*u),glow*.86,t*2.23,wave%2?.54:1);
    flash(q,X,Y,r*(.81+.112*wave)*(1-u),ivory,power);
    const end=sat.clone().addScaledVector(radial(X,disk,TAU*.23*(wave+j)+t),r*(.62+.26*u));
    thunder.arc([above,b,a,end],D*.00162,D*.055,Math.floor(t*13)*997+j*14,
      power*(1-u)*1.32,1,4,6)
   }
   if(t>.32&&t<4.36){
    const beat=Math.floor(t*8+j*.21),phi=rng(beat*49+j)*TAU;
    const nodes=curve(5,u=>sat.clone().addScaledVector(radial(X,disk,phi+u*2.84),r*(.91+u*.3)));
    thunder.arc(nodes,r*.012,r*.29,beat*13+j,.79*power,1,3,3);
   }
  }
  if(t<5.02)for(let j=0;j<295;j++){
   const a=j*2.39996+.14*t,rad=D*(.19+.39*rng(j+31));
   const fall=(rng(j+33)+t*(.36+.4*rng(j+24)))%1;
   const p=anchor.clone().addScaledVector(radial(X,Z,a),rad)
    .addScaledVector(Y,D*(.4-.67*fall)).addScaledVector(Z,-D*.09);
   const k=rise*fade*swell(fall)*(.41+.76*rng(j+4));
   spark(p,Y,D*.0011*k,D*k*(j%6?.003:.029),j%5?ice:gold,k*.87)
  }
  for(const seed of seeds)rank(c,t,seed,courts[seed.court]);
  if(t>DA_GENG.strike-.16)cuts(c,t,f);
 }
 const trailPoints=Array.from({length:10},()=>V());
 const future=V(),past=V();
 function rank(c,t,seed,court){
  const {i,row,slot,w,k,s,born,launch,travel}=seed;
  const age=t-born,u=(t-launch)/travel;
  if(age<=0||u>1.21)return;
  const {R:X,U:Y,F:Z}=c.f,D=c.visualSpan;
  const {sat,disk,r,side,near}=court;
  const arrive=ramp(0,.19,age),copy=row>0;
  const time=min(launch,t);
  const a=TAU*slot/18+side*.54*time+.32*seed.court;
  const angle=a+arrive*(row%2?1:-1)*row*.073;
  const out=radial(X,disk,angle);
  const start=sat.clone().addScaledVector(out,r*(.73+.206*row*arrive))
   .addScaledVector(Y,r*(-.52+.266*row*arrive+.1*sin(slot*1.4+time*2.7)+.13*k+(copy?0:.79*(1-arrive))));
  const down=Y.clone().negate().addScaledVector(out,.076+.064*row).normalize();
  const base=(copy?.066:.103)*D*(.76+.43*k)*arrive;
  const surge=1-ramp(.04,.32,age);
  if(u<0){
   if(copy)phantom(start,down,base,base*.043,.95*arrive,.60+.32*w,Z,.79*angle,.35+surge);
   else blade(start,down,Z,base,.14+.54*ramp(.6,2.46,t),arrive,.62+surge,.48*angle);
   const tip=start.clone().addScaledVector(down,base*.539);
   if(!copy||surge>.01){
    spark(tip,down,base*(.021+.051*surge),base*(.055+.23*surge),copy?gold:ivory);
    if(surge>0){
     const origin=sat.clone().addScaledVector(radial(X,disk,a),r*.73).addScaledVector(Y,-r*.5);
     path([origin,tip],D*.0021,copy?gold:jade,surge,swell);
     if(!(i%3))flash(tip,X,Y,base*.32,ivory,surge)
    }
   }
   return
  }
  // The four columns turn into interleaved streams. Each sword circles
  // before cutting through the locked region on its own tangent.
  const lane=seed.court*1.571+row*.136+(launch-DA_GENG.gather)*.72+3.42+.11*k;
  const target=c.point.clone().addScaledVector(X,(s-.5)*D*.195)
   .addScaledVector(Y,(c.type==='array'?(w-.5)*.155:w*.175)*D).addScaledVector(Z,(k-.5)*D*.17);
  const spine=(q,pos)=>{
   const p=clamp(q),b=p*p*(2-p),twist=lane+p*4.28;
   const height=sin(Math.PI*p);
   pos.lerpVectors(start,target,b);
   const width=D*(near?.119:.151)*height;
   pos.addScaledVector(Y,width*(.81*sin(twist)-.38));
   pos.addScaledVector(X,width*cos(twist));
   pos.addScaledVector(Z,width*(.62*sin(twist+1.29)-.79));
   if(q>1)pos.addScaledVector(X,(q-1)*D*(s>.5?.66:-.66));
   return pos
  };
  const tail=trailPoints;
  for(let i=0;i<=9;i++)spine(u-(copy?.29:.357)*i/9,tail[i]);
  const q=tail[0],dir=spine(u+.012,future).sub(spine(u-.009,past)).normalize();
  dir.lerp(down,1-ramp(0,.146,u)).normalize();
  const alive=1-ramp(.934,1.21,u);
  const size=base*(1-.14*ramp(.12,.81,u));
  if(copy)phantom(q,dir,size,size*.051,alive,.86,Z,T*4+i,.83);
  else blade(q,dir,Z,size,.92,alive,.63,t*4+i);
  const local=min(D,4+.79*q.distanceTo(player.pos));
  path(tail,local*(copy?.00312:.00572),i%6?gold:ice,(copy?.83:.99)*alive,taper);
  if(!copy)path(tail,local*.00174,ivory,alive,taper);
  const tip=q.clone().addScaledVector(dir,size*.53);
  spark(tip,dir,local*.0016*alive,local*.0065*alive,ivory);
  if(!(i%22)&&u>.15&&alive>.1){
   thunder.arc([tip,tail[3],tail[6],tail[9]],local*.00151,local*.034,
    Math.floor(t*12)*153+i,alive*.84,1,3,3)
  }
 }
 function cuts(c,t,f){
  const elapsed=t-(DA_GENG.strike-.16);
  const {R:X,U:Y,F:Z}=c.f;
  const along=c.aim;
  const localUp=V().crossVectors(X,along).normalize();
  const air=c.type==='array';
  const n=c.strandSpan;
  const finish=1-ramp(5.33,6.04,t);
  const intensity=ramp(.0,.3,elapsed)*finish;
  const center=c.point.clone().addScaledVector(Y,air?0:min(.067*n,c.radius*.38));
  // Offset by depth as well as screen angle so marks separate on a fly-by.
  // A mark lasts much longer than the interval between consecutive passes.
  const count=83,interval=(DA_GENG.release-DA_GENG.strike+.16)/count;
  const first=max(0,Math.floor((elapsed-.58)/interval));
  for(let i=first;i<count;i++){
   const tick=interval*(i+.55*rng(i*4));
   if(elapsed<tick)break;
   const seed=i*17+62,main=i%5===0,age=(elapsed-tick)/(main?.55:.36+.14*rng(seed+1));
   if(age>=1)continue;
   const a=main?i*1.91+.36:(i%2?-.86:.64)+1.04*(rng(seed)-.5)+(i%6<2?1.14:0);
   const depth=(rng(seed+9)-.5)*.76;
   const right=radial(X,localUp,a).addScaledVector(along,depth).normalize();
   if(i%3)right.negate();
   const normal=V().crossVectors(right,along).normalize();
   const depthGap=(rng(seed+2)-.5)*.235*n;
   const origin=center.clone().addScaledVector(X,n*(rng(seed+4)-.5)*.274)
    .addScaledVector(localUp,n*(rng(seed+3)-.5)*(air?.231:.153))
    .addScaledVector(along,depthGap);
   const length=n*(main?.932:.32+.37*rng(seed+5));
   const width=n*(main?.039:.012+.016*rng(seed+8));
   const power=(main?1:.91)*finish;
   cut(origin,right,normal,length,width,age,i%7===1?.12:1,power);
   if(main)cut(origin.clone().addScaledVector(normal,width*.72),right,normal,length*.88,width*.24,age-.048,.83,power);
   const pos=origin.clone().addScaledVector(right,length*(ramp(0,.27,age)-.5));
   const shine=power*(1-ramp(.11,.37,age));
   flash(pos,X,localUp,n*(main?.059:.027)*shine,ivory,shine);
   if(main&&shine>.05){
    const a=origin.clone().addScaledVector(right,-.46*length),b=origin.clone().addScaledVector(right,.46*length);
    thunder.arc([a,origin,b],n*.00178,n*.042,seed,shine,1,5,7)
   }
   for(let k=0;k<(main?15:6);k++){
    const j=i*158+k,d=radial(right,normal,rng(j*14)*TAU).addScaledVector(along,rng(j)).normalize();
    const p=origin.clone().addScaledVector(right,(rng(j*9+1)-.5)*length*.78)
     .addScaledVector(d,n*age*(.028+.109*rng(j+145)));
    p.y-=n*age*age*.066;
    spark(p,d,n*(main?.0016:.0011)*(1-age)*finish,n*.009*(1-age),k%4?gold:ice)
   }
  }
  for(let i=0;i<2;i++){
   const beat=Math.floor(t*8.5+i*.37),a=i*1.57+t*2.2;
   const pts=curve(5,u=>center.clone().addScaledVector(radial(X,Z,a+u*2.63),n*(.16+.137*u))
    .addScaledVector(Y,n*(.088*sin(u*TAU+a)+.02)));
   thunder.arc(pts,n*.00138,n*.033,beat*53+i,.81*intensity,1,4,5)
  }
  for(let j=0;j<4;j++){
   const a=elapsed*(j%2?-2.68:3.1)+TAU*j/4;
   const z=radial(Z,Y,.24*sin(a*2));
   arc(center,X,z,n*(.21+.034*j+.045*sin(a)),.0023*n,j%2?ivory:gold,.73*intensity,a,3.11,swell)
  }
  illuminate(at(f,.57,.27,.56),gold,intensity*(2.31+sin(t*34)*1.18))
 }
 return array
}

async ([timeline,qr])=>{
 await document.fonts.load('144px Brush','御剑凌霄');
 const frame=document.createElement('canvas'),g=frame.getContext('2d',{alpha:false});
 frame.width=canvas.width;frame.height=canvas.height;
 const w=1920,h=1080;
 g.scale(frame.width/w,frame.height/h);
 const monsters={drake:2,raider:1,ice:6,fire:7,bolt:8,earth:9};
 let actor;
 function start(id){
  cam.clearViewOffset();
  if(id==='vesture')cam.setViewOffset(w,h,211,0,w,h);
  if(actor){scene.remove(actor.group);actor=null;flight.visible=true}
  if(id==='wake'){player.pos.y=2.04;setView(0,-.026)}
  if(id==='crags'){player.pos.y=332;setView(-.45,-.32)}
  if(id==='snow'){player.pos.y=482;setView(Math.PI,-.42)}
  if(id==='warp'){player.pos.y=126;setView(.06,.11);toggleWing();player.spread=1}
  if(id==='finale'){player.pos.set(-131,336,677);setView(.28,-.14);flight.visible=false}
  const k=monsters[id];
  if(k){
   player.pos.y=720;flight.visible=false;
   actor=k<3?makeAdversary(k):skyDragon(k);
   scene.add(actor.group);actor.group.position.copy(player.pos)
  }
 }
 function fly(id,t){
  if(id==='wake')orbit.pitch=-.026+.16*ramp(1.46,2.8,t);
  if(id==='crags'){orbit.yaw=-.45+.93*ramp(-.24,3.7,t);orbit.pitch=-.32+.46*ramp(.52,3.31,t)}
  if(id==='snow'){orbit.yaw=Math.PI-.48*ramp(.33,3.47,t);orbit.pitch=-.42+.55*ramp(.7,3.4,t)}
  if(id==='petals')orbit.pitch=-.064+.12*ramp(1.48,3.51,t);
  if(id==='finale'){orbit.yaw=.28-.1*t;orbit.pitch=-.14+.024*t}
 }
 function creature(id,t,u){
  const k=monsters[id],a=actor.group,age=.69+t*.56;
  if(k>=6){
   actor.patrol(player.pos,age,wildRoutes.find(r=>r[0]===k));a.position.copy(actor.volumes[0].point)
  }
  actor.animate(age,k===1?.73:.18,0,0);a.updateMatrixWorld(true);
  let eye,mid=V(),fov=39;
  if(k>=6){
   const angle=(id==='earth'?-1:1)*(.57+.48*u);
   eye=actor.volumes[0].point.clone().sub(actor.volumes[1].point).normalize().applyAxisAngle(UP,angle);
   eye.multiplyScalar((id==='bolt'?265:290)-97*u).addScaledVector(UP,64-34*u)
  }else if(k===2){
   eye=V(10-5*u,2.96-1.8*u,11.75-2*u);mid.set(0,.23,1.23)
  }else{
   eye=V(-5.87+3*u,1.56-u,5.92-.96*u);mid.set(0,.81,.2);fov=32
  }
  cam.position.copy(a.position).add(eye);cam.up.copy(UP);cam.lookAt(a.position.clone().add(mid));
  cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld();renderWorld()
 }
 function gradient(x,y,x1,y1,a,b){
  const grad=g.createLinearGradient(x,y,x1,y1);grad.addColorStop(0,a);grad.addColorStop(1,b);return grad
 }
 function type(str,x,y,size,space=0,font='STKaiti',align='center',ink='#fff8df'){
  g.font=size+'px '+font+',KaiTi,serif';g.textAlign='center';g.textBaseline='middle';
  g.fillStyle=ink;
  let d=align==='center'?x-(size+space)*(str.length-1)/2:x+size/2;
  for(const ch of str){g.fillText(ch,d,y);d+=size+space}
 }
 function shade(n){
  g.shadowColor='#001423';g.shadowOffsetY=3;g.shadowBlur=n
 }
 function rule(x,y,len){
  g.save();g.translate(x,y);
  g.fillStyle=gradient(0,0,len,0,'#ffe29c','#ffe29c00');g.fillRect(6,-1,len,2);
  g.rotate(Math.PI/4);g.fillStyle='#ffe5ad';g.fillRect(-5,-5,10,10);g.restore()
 }
 function label(title,sub,t,d){
  const a=ramp(0,.38,t)*(1-ramp(d-.38,d-.01,t));
  g.save();g.globalAlpha=a;
  const veil=g.createRadialGradient(120,904,0,120,904,575);
  veil.addColorStop(0,'#021426bb');veil.addColorStop(1,'#04192a00');g.fillStyle=veil;g.fillRect(0,308,745,772);
  g.translate(104-30*(1-ramp(0,.7,t)),sub?880:912);shade(9);
  rule(6,46,410);
  type(title,0,0,66,7,'STXingkai','left');
  if(sub)type(sub,6,86,32,10,'STKaiti','left','#ffdfa1');
  g.restore()
 }
 function wordmark(x,y,s,t){
  g.save();g.translate(x,y);g.scale(s,s);g.rotate(-.05);shade(26);
  const ink=gradient(0,-125,0,119,'#fffef1','#f9d695');
  for(let i=0;i<4;i++){
   const a=ramp(.04+i*.1,.62+i*.1,t);
   g.save();g.globalAlpha*=a;
   type('御剑凌霄'[i],(i-1.5)*205-38*(1-a),[0,18,-13,6][i]+34*(1-a),[244,225,242,248][i],0,'Brush','center',ink);
   g.restore()
  }
  g.globalAlpha*=ramp(.62,1.2,t);
  g.translate(443,54);g.fillStyle='#a12b1e';g.fillRect(-25,-46,50,92);
  g.strokeStyle='#ffdfba';g.lineWidth=2;g.strokeRect(-21,-42,42,84);g.shadowBlur=g.shadowOffsetY=0;
  type('凌',0,-20,36);type('霄',0,19,36);g.restore()
 }
 function logo(t,last){
  g.save();
  const x=last?960:1294,y=last?340:478;
  if(last){g.fillStyle='#02172892';g.fillRect(0,0,w,h)}
  else{g.fillStyle=gradient(901,0,1750,0,'#00142400','#001929b8');g.fillRect(897,0,1023,h)}
  for(let j=1;j<85;j++){
   g.fillStyle='rgba(255,226,149,'+(.43+.34*Math.sin(j+3*t))+')';
   const px=(j*157.32+34*t)%(last?1920:900)+(last?0:1020);
   g.beginPath();g.arc(px,(j*66.32+1080-t*(14+j%23))%1080,1+j%3,0,6.29);g.fill()
  }
  wordmark(x,y,last?1.12:1.03,t);
  g.globalAlpha=ramp(.6,1.3,t);shade(14);
  const yy=y+(last?195:166);
  type(last?'即刻启程':'一剑游六境',x,yy,44,18,'STKaiti','center','#fff2cb');
  rule(x+194,yy,166);g.save();g.translate(x-194,yy);g.scale(-1,1);rule(0,0,166);g.restore();
  if(last){
   g.shadowOffsetY=g.shadowBlur=0;
   const q=8,qw=q*qr.length,x0=(w-qw)/2;
   g.fillStyle='#fffdf1';g.fillRect(x0,607,qw,qw);g.fillStyle='#031e2b';
   qr.forEach((row,j)=>row.forEach((v,i)=>{if(v)g.fillRect(x0+i*q,607+j*q,q,q)}));
   g.fillStyle='#fff6e3';g.font='32px Georgia';g.fillText('mumium.github.io/yujian-lingxiao/',960,951)
  }
  g.restore()
 }
 function battle(){
  g.textAlign='center';
  g.save();shade(8);
  for(const el of $('hostiles').children){
   if(el.hidden||!el.style.left)continue;
   const x=parseFloat(el.style.left)*19.2,y=parseFloat(el.style.top)*10.8;
   if(el.classList.contains('foetag')){
    if(!el.classList.contains('aimed'))continue;
    type(el.firstChild.textContent,x,y-32,33);
    g.fillStyle='#221515';g.fillRect(x-96,y-5,192,11);
    g.fillStyle='#f6613b';g.fillRect(x-96,y-5,1.92*parseFloat(el.lastChild.firstChild.style.width),11)
   }else{
    g.font='bold 34px Georgia';g.fillStyle='#ffdf84';g.fillText(el.textContent,x,y)
   }
  }
  if(toastTime>0&&$('toast').textContent.includes('灵石')){
   g.globalAlpha=clamp(toastTime*3);
   const band=g.createLinearGradient(440,0,1480,0);
   ['#03172700','#031727bc','#031727bc','#03172700'].forEach((c,i)=>band.addColorStop(i/3,c));
   g.fillStyle=band;g.fillRect(440,151,1040,78);type($('toast').textContent,960,191,36,1)
  }
  g.restore()
 }
 function paint(id,t,base){
  const [,,,frames,,title,sub]=timeline.find(s=>s[0]===id),d=frames/30;
  if(actor)creature(id,t,t/d);
  g.drawImage(canvas,0,0,w,h);
  g.save();g.fillStyle=gradient(0,840,0,h,'#03162600','#0316263d');g.fillRect(0,840,w,240);g.restore();
  if(title)label(title,sub,t,d);
  if(id==='hunt')battle();
  if(id==='vesture'||id==='finale')logo(t,id==='finale');
  if(id==='wake'||id==='finale'){
   g.save();g.globalAlpha=1-ramp(0,.34,t);g.fillStyle='#031523';g.fillRect(0,0,w,h);g.restore()
  }
  if(['warp','dome','vesture','leviathan'].includes(id)){
   g.save();g.globalAlpha=ramp(d-.31,d,t)*.83;g.fillStyle=id==='warp'?'#ebffff':'#031523';g.fillRect(0,0,w,h);g.restore()
  }
  return frame
 }
 window.director={start,fly,paint}
}

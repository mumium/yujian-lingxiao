async timeline=>{
 await document.fonts.load('144px Brush','御剑凌霄');
 const frame=document.createElement('canvas'),g=frame.getContext('2d',{alpha:false});
 frame.width=canvas.width;frame.height=canvas.height;
 const w=1920,h=1080;
 g.scale(frame.width/w,frame.height/h);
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
 function logo(t){
  g.save();
  g.globalAlpha=ramp(0,.54,t);
  g.fillStyle='#021728aa';g.fillRect(0,0,w,h);
  for(let j=1;j<85;j++){
   g.fillStyle='rgba(255,226,149,'+(.43+.34*Math.sin(j+3*t))+')';
   const px=(j*157.32+34*t)%1920;
   g.beginPath();g.arc(px,(j*66.32+1080-t*(14+j%23))%1080,1+j%3,0,6.29);g.fill()
  }
  wordmark(960,446,1.18,t);
  g.globalAlpha=ramp(.62,1.25,t);shade(14);
  type('一剑游六境',960,655,49,18,'STKaiti','center','#fff2cb');
  rule(1160,655,182);g.translate(760,655);g.scale(-1,1);rule(0,0,182);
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
 const details={
  across:[[5.7,3.3,'云阙仙洲','御剑穿云'],[16.66,4.95,'锦花原','青竹峰云剑'],
    [31.79,4.11,'玉龙雪岭','霜天冰龙'],[49.1,4.58,'雾隐千峰','玄岳土龙']],
  red:[[12.12,5.7,'赤渊蛟王','巨剑近斩']],
  tide:[[12.51,3.2,'巨星鲸鲲',''],[17.65,2.4,'风雷翅','破空跃迁'],[20.37,5.5,'大庚剑阵','紫霆雷龙']]
 };
 function paint(id,t){
  const [,,,frames,,title,sub]=timeline.find(s=>s[0]===id),d=frames/30;
  g.drawImage(canvas,0,0,w,h);
  g.fillStyle=gradient(0,840,0,h,'#03162600','#0316263d');g.fillRect(0,840,w,240);
  if(id!=='across'&&t<3.45)label(title,sub,t,3.45);
  for(const [start,span,name,line] of details[id]){
   if(t>=start&&t<start+span)label(name,line,t-start,span)
  }
  if(id!=='tide'||t<28.71)battle();
  if(id==='tide'&&t>28.71)logo(t-28.71);
  const fade=min(ramp(0,.28,t),ramp(0,id==='tide'?.62:.28,d-t));
  if(fade<1){
   g.save();g.globalAlpha=1-fade;g.fillStyle='#011320';g.fillRect(0,0,w,h);g.restore()
  }
  return frame
 }
 window.director={paint}
}

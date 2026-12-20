// Local display identity. It is never used as a network identifier or
// interpreted as markup. Composition must finish before checking length.
const identity=(()=>{
 const dialog=$('identity'),field=$('playerName'),form=$('nameForm'),plate=$('nameplate');
 const note=$('nameNote'),normal=note.textContent,storageKey='lingxiao.displayName';
 const position=V();
 let displayName='',editing=false,composition=false;
 const clean=t=>t.normalize('NFC').replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g,'').trim().replace(/\s+/g,' ');
 const length=s=>Array.from(s).length;
 try{
  const saved=clean(localStorage.getItem(storageKey)||'');
  if(length(saved)<=12)displayName=saved
 }catch{}
 function count(){
  const n=length(clean(field.value));
  $('nameCount').textContent=n+' / 12';
  note.textContent=n>12?'请将道号缩短到 12 个字以内':normal;
  field.setAttribute('aria-invalid',String(n>12))
 }
 function open(rename=false){
  editing=rename;composition=false;clearInput();releaseMouse();
  paused=true;
  if(rename)$('menu').close();
  field.value=displayName;count();
  $('enterWorld').textContent=editing?'保存姓名':'御剑入境';
  $('backName').hidden=!editing;
  document.body.classList.add('naming');
  dialog.showModal();
  if(!matchMedia('(pointer:coarse)').matches){field.focus({preventScroll:true});field.select()}
 }
 function finish(){
  dialog.close();document.body.classList.remove('naming');
  clearInput();last=performance.now();
  if(editing){$('menu').showModal();$('rename').focus({preventScroll:true});return}
  paused=false;lockMouse();
  if(!sound&&!muted)enableAudio();else if(ac)syncAudio();
  draw(0)
 }
 function cancel(){
  if(editing)finish();else field.focus()
 }
 field.addEventListener('compositionstart',()=>{composition=true});
 field.addEventListener('compositionend',()=>{composition=false;count()});
 field.oninput=count;
 dialog.oncancel=e=>{e.preventDefault();cancel()};
 $('backName').onclick=cancel;
 $('rename').onclick=()=>open(true);
 $('randomName').onclick=()=>{
  const pick=items=>items[Math.floor(Math.random()*items.length)];
  const last=field.value;
  do{
   field.value=pick(['沈','谢','裴','陆','顾','叶','步','萧','江','苏','柳','云','夏侯','慕容'])+
    pick(['望舒','清和','听澜','时雨','知秋','问川','怀玉','云开','归舟','凌霜','行之','照影','惊鸿','临风','长歌'])
  }while(last===field.value);
  count()
 };
 form.onsubmit=e=>{
  e.preventDefault();if(composition)return;
  const text=clean(field.value);
  if(!text||length(text)>12){
   note.textContent='请输入 1 到 12 个字的角色姓名';
   field.setAttribute('aria-invalid','true');field.focus();return
  }
  displayName=text;
  try{localStorage.setItem(storageKey,text)}catch{}
  player.displayName=text;plate.textContent=text;plate.hidden=false;
  finish()
 };
 function place(p){
  if(!p.displayName||hidden)return;
  if(plate.textContent!==p.displayName)plate.textContent=p.displayName;
  plate.hidden=false;
  position.copy(portraitAnchor).applyMatrix4(head.matrixWorld).project(cam);
  // Leave headroom for the knot during rolls and tight portrait zooms.
  const pad=min(innerWidth*.42,18+length(p.displayName)*min(innerHeight*.013,10));
  const x=clamp((1+position.x)*.5*innerWidth,pad,innerWidth-pad);
  const y=clamp((1-position.y)*.5*innerHeight-3,33,innerHeight-12);
  plate.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0) translate(-50%,-100%)'
 }
 return {open,place,get name(){return displayName},get active(){return dialog.open}}
})();

import {readFileSync,writeFileSync,renameSync} from 'node:fs';
const read=f=>readFileSync(f,'utf8');
const unversioned=f=>read(f).replace(/\?v=\w+(?=["'])/g,'');
let source=unversioned('index.html').replace(/<script id="local">.*?<\/script>/,'')
 .replace('<link rel="stylesheet" href="game.css">',()=>'<style>'+read('game.css')+'</style>')
 .replace(/<script src="([a-z./]+\.js)"><\/script>/g,(_,name)=>'<script>\n'+unversioned(name)+'\n</script>')
 .replace(/assets\/\w+\.(png|ttf|glb|mp3|mesh)/g,(name,ext)=>'data:'+(ext==='mesh'?'application/octet-stream':ext==='mp3'?'audio/mpeg':ext==='png'?'image/png':ext==='glb'?'model/gltf-binary':'font/ttf')+';base64,'+readFileSync(name).toString('base64'))
 .replace('</body>',()=>'<!--\n'+read('assets/three.LICENSE')+'\n'+read('assets/brush.LICENSE')+'\n-->\n</body>');
// Never expose a half-written bundle to a page refresh during rebuilds.
const target='御剑凌霄.html',pending=target+'.'+process.pid+'.tmp';
writeFileSync(pending,source);
renameSync(pending,target);

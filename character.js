// Player and rival use the original atelier library. Only the foundation
// and the brocade atlas are shared textures outside the packed mesh data.
const yunhe={value:null};
const swordsmanReady=Promise.all([
 atelier.ready,loading.texture('assets/qingyan.png'),loading.texture('assets/yunhe.png')
]).then(([,portrait,silk])=>{
 portrait.anisotropy=silk.anisotropy=min(8,renderer.capabilities.getMaxAnisotropy());
 yunhe.value=silk;
 buildPortrait(portrait)
});

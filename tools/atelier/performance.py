"""Bake the game's joint solver to an editable Blender performance.
Run node build.mjs, then use Python with Playwright and a Chromium browser.
No footage or mesh is downloaded. The offline build is the animation source.
"""
from pathlib import Path
import os, json
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2]
def record(page):
    page.context.set_offline(True)
    page.goto((ROOT/'御剑凌霄.html').as_uri())
    page.wait_for_function("ready",timeout=90000)
    return page.evaluate(r'''async ()=>{
      frame=()=>{};await new Promise(requestAnimationFrame);
      muted=true;$('playerName').value='清砚';$('nameForm').requestSubmit();
      $('hunting').checked=false;reset();travelTo(4);player.pos.y=912;
      orbit.portrait=true;
      const nodes=[],order=[],frames=[],labels=new Map([
        [swordRig,'Bamboo sword'],[body,'Balance'],[hips,'Pelvis'],[torso,'Breath'],[head,'Head'],
        ...arms.map((m,i)=>[m,'Shoulder '+i]),...forearms.map((m,i)=>[m,'Elbow '+i]),
        ...legs.map((m,i)=>[m,'Hip '+i]),...sleeveHands.map((m,i)=>[m.palm,'Wrist '+i]),
        ...wings.map((w,i)=>[w.shoulder,i?'Thunder':'Wind']),...wings.map((w,i)=>[w.elbow,'Carpal '+i])
      ]);
      const visit=(m,up,branch='')=>{
        const file=m.geometry?.name;
        if(file&&!/^(robes|relics|portrait)\//.test(file))return;
        const part=file?file.split('/')[1].slice(0,-1):null;
        const label=labels.get(m)||part||m.name||'Axis';
        if(label==='Thunder'||label==='Wind')branch=label;
        const id=order.length;order.push(m);
        nodes.push({up,label,part,branch});
        for(const child of m.children)visit(child,id,branch);
      };
      for(const m of [body,swordRig])visit(m,-1);
      for(let i=0;i<=300;i++){
        if(i===49){keys.MouseLeft=true;swordArts.press('MouseLeft')}
        if(i===96){keys.MouseLeft=false;swordArts.clearHold()}
        if(i===127)swordArts.press('KeyQ');
        if(i===201)toggleWing();
        if(i===274)toggleWing();
        if(i>0)for(let k=0;k<4;k++)step(1/120);
        clockU.value=T;thunder.clear();swordArts.draw(player);pose(player,T);
        const local=order.map(m=>{
          const s=m.scale.toArray();
          if(!m.visible||m===swordRig&&!swordRig.visible)s.fill(.00001);
          return [...m.position.toArray(),...m.quaternion.toArray(),...s];
        });
        frames.push({local,expression:faceMotion.expression.value.toArray(),blink:faceMotion.blink.value,wind:swordPose.wind,wing:player.spread,
          action:Math.max(swordPose.hand,swordPose.seal,swordPose.lift,swordPose.slice),beat:player.wingBeat});
      }
      return {nodes,frames};
    }''')
if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel=os.environ.get('GAME_BROWSER','msedge'),headless=True,
            args=['--enable-unsafe-swiftshader'])
        try:
            data=record(b.new_page(viewport={'width':960,'height':540}))
        finally:b.close()
    path=ROOT/'models'/'performance.json'
    path.parent.mkdir(exist_ok=True)
    path.write_text(json.dumps(data,allow_nan=False,ensure_ascii=False,separators=(',',':')),encoding='utf8')
    print(path,len(data['nodes']),'nodes',len(data['frames']),'samples')
    print(' '.join(sorted(set(m['part'] for m in data['nodes'] if m['part']))))
    print([(i,round(f['action'],2),round(f['wing'],2)) for i,f in enumerate(data['frames']) if i%15==0])

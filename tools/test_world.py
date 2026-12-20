"""Verify player identity, responsive controls and all six destinations."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

GAME = Path(__file__).resolve().parents[1] / "御剑凌霄.html"


def run(page):
    problems = []
    page.on("pageerror", lambda error: problems.append(str(error)))
    page.on("console", lambda msg: problems.append(msg.text) if msg.type == "error" else None)
    page.context.set_offline(True)
    page.goto(GAME.as_uri())
    page.wait_for_function("ready",timeout=60000)
    js = page.evaluate
    key = page.keyboard
    assert js("identity.active && paused && T===0")
    field=page.locator("#playerName")
    field.focus()
    key.type("ewjklutbmhv5 ")
    key.press("Escape")
    assert js("""identity.active&&!player.wing&&!player.warp&&!swordArts.casts.length&&
                 !swordArts.crystals.length&&!sound&&!hidden&&!orbit.portrait&&T===0""")
    field.fill("     ")
    key.press("Enter")
    assert field.get_attribute("aria-invalid")=="true"
    field.fill("一二三四五六七八九十甲乙丙")
    page.click("#enterWorld")
    assert js("identity.active")
    field.dispatch_event("compositionstart")
    field.fill("清风")
    js("$('nameForm').requestSubmit()")
    assert js("identity.active")
    field.dispatch_event("compositionend")
    field.fill("  云  归舟 ")
    key.press("Enter")
    assert js("""!identity.active&&!paused && player.displayName==='云 归舟' &&
                 $('nameplate').textContent==='云 归舟' &&
                 localStorage.getItem('lingxiao.displayName')==='云 归舟'""")
    key.press("p")
    page.click("#rename")
    field.fill("未保存")
    key.press("Escape")
    assert js("$('menu').open && player.displayName==='云 归舟'")
    page.click("#rename")
    page.click("#randomName")
    assert 2 <= len(field.input_value()) <= 4
    field.fill("<b>剑</b>")
    page.click("#enterWorld")
    page.click("#resume")
    assert js("$('nameplate').textContent==='<b>剑</b>'&&!$('nameplate').children.length")
    page.reload()
    page.wait_for_function("ready",timeout=60000)
    assert field.input_value()=="<b>剑</b>"
    field.fill("谢听澜")
    page.click("#enterWorld")
    js("""async()=>{
      frame=()=>{};
      await new Promise(requestAnimationFrame);
      window.run=(s=.01)=>{
       for(let t=s;t>1e-7;){
        const dt=Math.min(t,1/90);step(dt);t-=dt
       }
       draw(.016)
      };
      reset();run();
      window.visiblePlate=()=>{
       const r=$('nameplate').getBoundingClientRect(),o=portraitAnchor.clone().applyMatrix4(head.matrixWorld).project(cam);
       const px=(1+o.x)*.5*innerWidth;
       return !$('nameplate').hidden && $('nameplate').textContent==='谢听澜' &&
        Math.abs((r.x+r.width*.5)-px)<2 && r.top>=-2 && r.bottom<=innerHeight && r.x>0 && r.right<innerWidth
      }
    }""")
    assert js("visiblePlate()")
    print("Name entry, IME, input isolation, rename, text-only display and persistence passed")
    layers=js("""()=>{
      const grids=new Set(sites.filter(g=>g.visible&&g.userData.land).map(g=>g.userData.land.geometry));
      if(![terrainNear,terrainMiddle,terrainFar].every(g=>grids.has(g)))return [];
      const out=buffer(128,128),data=new Uint8Array(128*128*4);
      const sample=new G.ShaderMaterial({uniforms:atmosphere.uniforms,vertexShader:stageVS,
        fragmentShader:`varying vec2 coord;uniform sampler2D nearDepth,farDepth,airLayer;
        void main(){gl_FragColor=vec4(texture2D(nearDepth,coord).r,
           texture2D(farDepth,coord).r,texture2D(airLayer,coord).a,1.);}`});
      screenQuad.material=sample;renderer.setRenderTarget(out);renderer.render(screen,screenCam);
      renderer.readRenderTargetPixels(out,0,0,128,128,data);
      renderer.setRenderTarget(null);screenQuad.material=finalGrade;sample.dispose();out.dispose();
      return [0,1,2].map(c=>{const v=data.filter((x,i)=>i%4===c);return Math.max(...v)-Math.min(...v)})
    }""")
    assert len(layers)==3 and min(layers)>8,layers
    print("Three terrain grids, near/far shadow depth and volumetric opacity passed",layers)
    assert js("""()=>{
      const g=obstacles.find(o=>o.mountain).g;
      const levels=[];
      for(const z of [3800,3785,3500,3150,2800,2500]){
        wrapWorld(g.userData.origin.clone().add(V(0,0,z)));
        const f=landmarkFades.get(g);
        levels.push(!g.visible?0:f?.weight.value??1)
      }
      wrapWorld(player.pos);
      return levels[0]===0 && levels[1]<.002 && levels[5]===1 &&
        levels.every((a,i)=>i===0||a>levels[i-1]) &&
        [terrainNear,terrainMiddle].every(g=>g.attributes.transition.getY(40*81+40)>0)
    }""")
    print("Continuous site fade and terrain parent projection passed")
    def check_casts(zone):
        # Compare the accelerated segment trace with the renderer's raycast.
        result=js("""n=>{
          let hits=0,misses=0,worst=0;
          const ray=new G.Raycaster(),results=[];
          const solids=spellSolids.filter(m=>m.geometry.attributes.position.count>120);
          for(let i=0;i<45;i++){
           const m=solids[Math.floor(rng(i+n*888)*solids.length)],g=m.geometry;
           m.updateWorldMatrix(true,false);
           if(!g.boundingSphere)g.computeBoundingSphere();
           const s=g.boundingSphere.clone().applyMatrix4(m.matrixWorld);
           const o=s.center.clone().addScaledVector(V(rng(i*13+1)-.5,rng(i*7+3)-.5,rng(i*179)-.5).normalize(),s.radius*1.4);
           const target=V().fromBufferAttribute(g.attributes.position,Math.floor(rng(i*71+5)*g.attributes.position.count)).applyMatrix4(m.matrixWorld).lerp(s.center,.28);
           ray.set(o,target.sub(o).normalize());ray.near=.001;ray.far=i%5?s.radius*3:.17*s.radius;
           results.length=0;ray.intersectObject(m,false,results);
           const ref=results[0]?.distance??Infinity,got=swordWalls.nearest(ray,[m]);
           if(ref===Infinity)misses++;else hits++;
           if(got!==ref)worst=Math.max(worst,Math.abs(got-ref));
           if(!(got===ref||Math.abs(got-ref)<.00001))throw new Error([i,ref,got])
          }
          return {hits,misses,worst}
        }""",zone)
        assert result["hits"] and result["misses"] and result["worst"]<1e-5,result

    for zone in range(1,6):
        key.press(str(zone))
        js("run(.1)")
        assert js("region(player.pos)")==zone
        check_casts(zone)
        assert js("visiblePlate()")
        if zone==4:
            assert js("fieldMeshes.length===5 && fieldMeshes.every(m=>m.visible)")
        if zone==5:
            assert js("sandU.value>.91 && !flurry.visible && fieldMeshes.every(m=>!m.visible)")
            assert js("groundAt(1640,-1790)===0 && groundAt(1640,-1250)>15")
    key.down("w")
    key.down("Shift")
    js("run(6.65)")
    key.up("w")
    key.up("Shift")
    assert js("player.pos.z<-1790 && player.speed>91 && player.speed<96 && visiblePlate()")
    key.press("2")
    key.press("g")
    key.press("r")
    js("run(4.47)")
    assert js("visiblePlate() && swordArts.fx.cuts.count>0")
    key.press("Space")
    js("run(.37)")
    assert js("visiblePlate() && player.night && player.warp")
    js("run(.97)")
    key.press("5")
    assert js("regionName(player).includes('鸣沙古关') && player.night")
    key.press("1")
    js("run(.1)")
    assert js("sandU.value===0 && visiblePlate() && player.night")
    print("Desert road, oasis, flight, terrain, night and stable nameplate passed")
    key.press("p")
    page.click(".regions button:nth-child(6)")
    js("run(.1)")
    check_casts(6)
    assert js("""region(player.pos)===6 && $('realm').textContent.includes('乱星海') && player.night &&
        oceanU.value && heights===starSea.heights && !mainland.sites.some(g=>g.visible) &&
        fieldMeshes.every(m=>!m.visible) && !sandU.value && !flurry.visible && visiblePlate()""")
    assert js("""PERIOD===9600 && groundAt(0,770)===seaHeight(0,770) && groundAt(-87,-125)>210 &&
        Math.abs(rawGround(-87,-125)-rawGround(PERIOD-87,-125))<.001 &&
        encounters.units.some(e=>e.kind===5) && junks.length>=8 && orreries.length===3""")
    assert js("""()=>{
        const stamp=T,waves=[];
        for(let i=0;i<100;i++){
            T=stamp+i*.16;
            const h=seaHeight(2050,2160);
            waves.push(h);
            if(Math.abs(h-seaHeight(2050+PERIOD,2160-PERIOD))>.0001)return false;
        }
        T=stamp;
        return Math.max(...waves)-Math.min(...waves)>3 && lake.geometry===lake.userData.waves
    }""")
    assert js("""()=>{
        const gate=sites.find(g=>g.position.x===0&&g.position.z===319);
        let piers=0,orbits=0,eaves=0;
        for(const site of sites)site.traverse(o=>{
          const name=o.geometry?.name||'';
          if(name==='harbour/pier0')piers++;
          if(name==='harbour/astrolabe0')orbits++;
          if(name.startsWith('eaves/'))eaves++
        });
        if(!gate||piers!==2||orbits!==4||eaves)return false;
        if(gate.position.y!==starCity.sill||groundAt(0,319)<220||groundAt(0,485)>8)return false;
        for(const y of [15,58,120,147].map(h=>starCity.sill+h))for(const x of [-16,0,16]){
          for(let z=385;z>255;z-=3){
            const p=V(x,y,z);avoidTerrain(p);
            if(p.distanceTo(V(x,y,z))>.05)return false
          }
        }
        const wall=V(51,starCity.sill+93,319);avoidTerrain(wall);
        return wall.distanceTo(V(51,starCity.sill+93,319))>1
    }""")
    print("White-stone gate, clear passage at four heights, wall collision and realm separation passed")
    js("window.seaCount=sites.length;window.tideBefore=seaHeight(0,770);window.pitchBefore=junks[0].hull.rotation.x")
    key.down("w")
    key.down("Shift")
    js("run(5.35)")
    key.up("w")
    key.up("Shift")
    assert js("Math.abs(seaHeight(0,770)-tideBefore)>.01 && junks[0].hull.rotation.x!==pitchBefore && player.pos.z<310 && visiblePlate()")
    js("run(player.cd+.05)")
    key.press("Space")
    js("run(1.65)")
    assert js("region(player.pos)===6 && !player.night && !player.warp && visiblePlate()")
    key.press("4")
    js("run(.1)")
    assert js("!oceanU.value && lake.geometry===lake.userData.flat && heights===mainland.heights && !starSea.sites.some(g=>g.visible) && fieldMeshes.every(m=>m.visible)")
    key.press("6")
    js("run(.1)")
    assert js("sites.length===seaCount && spellSolids===starSea.spellSolids")
    js("reset();run(.1)")
    assert js("region(player.pos)===1 && spellSolids===mainland.spellSolids && !starSea.sites.some(g=>g.visible) && !encounters.units.some(e=>e.route?.[1]===6)")
    assert js("""()=>{
        const wide=new Set();
        for(let x=-4700;x<4800;x+=100)for(let z=-4700;z<4800;z+=100){
            if(Math.max(Math.abs(x),Math.abs(z))>2400)wide.add(region({x,z}));
            if(Math.abs(rawGround(x,z)-rawGround(x+PERIOD,z-PERIOD))>.001)return false
        }
        return wide.size===5 && FLIGHT_CEILING>1200
    }""")
    assert js("""()=>{
      const summits=obstacles.filter(o=>o.spire);
      if(summits.length<150||document.querySelector('.brand small'))return false;
      for(const o of summits){
        if(!(o.spire[22]>.23*o.r))return false;
      }
      for(let i=0;i<6;i++){
        const v=atelier.geometry('karst','fault'+i).attributes.position;
        let crown=0;
        for(let j=0;j<v.count;j++)if(v.getY(j)>3.89)crown=Math.max(crown,Math.hypot(v.getX(j),v.getZ(j)));
        if(crown<.22)return false
      }
      return true
    }""")
    print("Six broad summit profiles, collision radii and seal-free header passed")
    print("Sea selection, wrapping, port flight, warp, map isolation and reset passed")
    for width,height in [(1440,810),(1280,720),(1080,608),(820,390),(390,844),(360,740)]:
        page.set_viewport_size({"width":width,"height":height})
        js("draw(0)")
        assert js("visiblePlate()"),(width,height)
        ok=js("""()=>{
          const boxes=[...document.querySelectorAll('#arts button,#movement button')].map(e=>e.getBoundingClientRect());
          return boxes.every((a,i)=>a.x>=0 && a.y>=0 && a.bottom<=innerHeight && a.right<=innerWidth &&
            boxes.slice(i+1).every(b=>Math.min(b.right,a.right)-Math.max(b.x,a.x)<1 ||
             Math.min(b.bottom,a.bottom)-Math.max(b.top,a.top)<1))
        }""")
        assert ok,(width,height)
        key.press("p")
        assert js("$('menu').scrollWidth<=$('menu').clientWidth+1 && document.querySelectorAll('.regions button').length===6")
        page.click("#rename")
        assert js("$('identity').scrollWidth<=$('identity').clientWidth+1")
        page.click("#backName")
        page.click("#resume")
    assert js("renderer.getContext().getError()===0")
    assert not problems,problems
    print("Desktop, phone portrait and landscape controls passed")


if __name__=="__main__":
    with sync_playwright() as tool:
        browser=tool.chromium.launch(channel=os.getenv("GAME_BROWSER","msedge"),headless=True)
        try:
            run(browser.new_page(viewport={"width":1440,"height":810}))
        finally:
            browser.close()

"""Offline browser checks for the bundled game. Requires Playwright and Edge or Chrome."""

import os
from pathlib import Path
from playwright.sync_api import sync_playwright

GAME = Path(__file__).resolve().parents[1] / "御剑凌霄.html"


def run(page):
    failures = []
    page.on("pageerror", lambda exc: failures.append(str(exc)))
    page.on("console", lambda msg: failures.append(msg.text) if msg.type == "error" else None)
    page.context.set_offline(True)
    page.goto(GAME.as_uri())
    page.wait_for_function("ready", timeout=60000)
    page.fill("#playerName","剑来")
    page.click("#enterWorld")
    # Keep actual DOM keyboard and pointer listeners. Take control of just the
    # frame clock, so each test exercises the same number of simulation steps.
    page.evaluate("""async () => {
        frame = () => {};
        await new Promise(resolve => requestAnimationFrame(resolve));
        reset();
        window.a = swordArts;
        const original=foley.play;
        window.logFX=[];
        foley.play=(name,...args)=>{logFX.push([name,T]);original(name,...args)};
        window.tones=(id)=>logFX.filter(([name])=>name===id).map(([name,time])=>time);
        window.bladeSize=(i=0)=>{
          const m=new THREE.Matrix4();
          a.fx.blades.getMatrixAt(i,m);
          return new THREE.Vector3().setFromMatrixColumn(m,1).length()
        };
        window.shoulderView=()=>{
          const q=player.pos.clone().addScaledVector(UP,1.04+player.spread*.10).project(cam);
          return q.x<-.13 && q.x>-.46 && Math.abs(q.y)<.62 && Math.abs(q.z)<1
        };
        window.tick = (seconds,render=true) => {
            if (paused) return;
            let left=seconds;
            while(left>.00001){
                const d=Math.min(left,1/120);
                step(d);left-=d
            }
            if(render)draw(1/60)
        };
        window.startCase=(area=1,high=false)=>{
            logFX.length=0;reset();travelTo(area);
            if(high)player.pos.y=790;
            player.hover=true;player.speed=0;
            draw(0)
        };
        startCase()
    }""")
    js = page.evaluate
    key = page.keyboard
    key.press("t")
    assert js("a.crystals.length===3 && $('practice').getAttribute('aria-pressed')==='true'")
    key.press("j")
    js("tick(.265)")
    assert js("a.fx.blades.count===72 && a.gesture.hand>.9 && a.gesture.seal>.6 && sound")
    assert js("$('goalName').textContent==='试剑灵晶' && $('meters').textContent.includes('锁定')")
    key.press("j")
    js("tick(.316)")
    assert js("a.casts.length===1 && a.casts[0].shots.length>=10")
    key.press("Escape")
    frozen=js("T")
    key.press("l")
    js("tick(5)")
    assert js("paused && $('menu').open && a.casts.length===1") and js("T")==frozen
    key.press("Escape")
    js("tick(.54)")
    assert js("!a.crystals.length && a.impacts.filter(i=>i.type==='crystal').length===3")
    js("tick(3)")
    assert js("!a.fx.group.visible && !a.casts.length && !a.impacts.length")
    assert js("$('goalName').textContent==='穿越灵环' && $('goalTotal').textContent==='9'")
    print("Ring opening, single tap, hits, cooldown, pause and cleanup passed")

    js("startCase(2,true)")
    key.down("j")
    js("tick(1.69)")
    assert js("""a.casts.length===1 && a.casts[0].closed===null &&
        a.fx.copies.count>205 && a.fx.blades.count>=72 && thunder.net.visible""")
    js("window.turnAt=T;window.released=a.casts[0].shots.at(-1).f.F.clone()")
    page.mouse.move(258,350)
    page.mouse.move(760,350,steps=4)
    key.down("d")
    js("tick(.62)")
    key.up("d")
    assert js("""a.casts[0].shots.filter(s=>s.born<turnAt).every(s=>s.f.F.angleTo(released)<.01) &&
        a.casts[0].shots.at(-1).f.F.angleTo(released)>.3 && a.casts.length===1""")
    js("tick(9.5)")
    assert js("""a.casts[0].serial>430 && a.casts[0].shots.length<81 &&
        a.fx.copies.count>200 && a.fx.copies.count<a.fx.copies.instanceMatrix.count &&
        a.fx.threads.geometry.drawRange.count>0 && tones('pass').length>140 && tones('glance').length>30 && tones('friction').length>30""")
    key.up("j")
    js("tick(.03);window.total=a.casts[0].serial;tick(.38)")
    assert js("a.casts.length===1 && a.casts[0].serial===total && !keys.KeyJ")
    js("tick(3)")
    assert js("!a.casts.length && !a.fx.group.visible")
    print("Sustained fire, tracking new aim, release and bounded memory passed")

    for skill in ("k","u"):
        js("startCase(2,true)")
        key.press(skill)
        key.press(skill)
        sizes=[]
        for t in (.17,.37,.58,.79,.99,1.152):
            js("t=>tick(t-T)",t)
            sizes.append(js("bladeSize()"))
            assert js("a.casts.length===1 && a.fx.blades.count===1 && shoulderView()")
            if skill=="u" and .5<t<.81:
                assert js("a.gesture.seal>.95 && a.fx.copies.count>6")
            if skill=="k" and .78<t<.89:
                assert js("a.gesture.lift>.94")
        assert 1.2<sizes[0]<1.5 and sizes[-1]>30 and all(m<n for m,n in zip(sizes,sizes[1:])),sizes
        js("tick(.29)")
        if skill=="k":
            assert js("""a.impacts.some(i=>i.heavy && i.type==='air' && i.point.distanceTo(player.pos)<39) &&
                !a.casts[0].shots.length && a.fx.cuts.count>0""")
            js("tick(.32)")
            key.press("k")
            assert js("!a.casts.length")
        else:
            assert js("""a.casts[0].shots[0].distance>85 && a.fx.copies.count>2 &&
                a.fx.threads.geometry.drawRange.count>0 && thunder.net.visible""")
            js("tick(1.29)")
            assert js("a.impacts.some(i=>i.heavy && i.point.distanceTo(player.pos)>600)")
        print(skill,"growth in metres",sizes)
    js("startCase(1,true)")
    key.press("t")
    key.press("k")
    js("tick(1.41)")
    assert js("a.crystals.length===3")
    key.press("t")
    key.press("Shift+t")
    key.press("k")
    js("tick(.94)")
    assert js("a.crystals.length===3 && a.crystals[0].point.distanceTo(player.pos)<32")
    key.press("k")
    js("tick(1.39)")
    assert js("!a.crystals.length && a.impacts.some(i=>i.heavy)")
    js("""()=>{startCase(2,true);a.press('KeyT');
        const f=a.crystals[0].f;
        a.crystals.forEach((gem,i)=>{
            gem.point.copy(f.o).addScaledVector(f.F,[37,43,46][i]);gem.size=1
        });
        a.press('KeyK');tick(1.14)
    }""")
    assert js("a.fx.sweep.visible && a.crystals.length===3")
    js("tick(.17)")
    assert js("a.crystals.length===2 && a.crystals.every(g=>g.point.distanceTo(player.pos)>40)")
    js("tick(.43)")
    assert js("!a.fx.sweep.visible")
    print("Near cleave and distant throw have independent ranges")

    js("startCase(1,true)")
    key.press("t")
    key.press("l")
    key.press("l")
    js("tick(.43)")
    assert js("a.casts.length===1 && a.fx.blades.count>7 && a.fx.blades.count<72")
    for n,t in enumerate([.85,1.22,1.65,2.08,2.52]):
        js("t=>tick(t-T)",t)
        assert js("a.fx.blades.count===72 && a.fx.seals.count===5 && a.casts[0].stage===%s"%n)
        assert js("a.fx.copies.count")==n*72
        assert js("a.crystals.length===3 && shoulderView() && thunder.net.visible")
    js("tick(.58)")
    assert js("a.casts[0].stage===5 && a.crystals.length===3")
    for t in [3.36,3.94,4.57,5.24]:
        js("t=>tick(t-T)",t)
        assert js("""a.casts[0].stage===6 && !a.crystals.length && shoulderView() && a.fx.cuts.count>7 &&
            !a.impacts.some(i=>i.heavy) && a.impacts.some(i=>i.array) && thunder.net.visible""")
        if t==4.57:
            assert js("a.fx.copies.count>40 && a.fx.copies.count<220")
    gaps=js("""()=>{
      let pass=tones('pass'),hits=tones('hit').concat(tones('glance'));
      return [pass.length,hits.length,Math.max(...pass.slice(1).map((v,j)=>v-pass[j]))]
    }""")
    assert gaps[0]>58 and gaps[1]>22 and gaps[2]<.14,gaps
    js("tick(.4)")
    assert js("!a.fx.blades.count && !a.fx.copies.count && a.fx.cuts.count>0")
    js("tick(1.16)")
    assert js("!a.fx.group.visible && !a.fx.seals.count && !a.gesture.elevation && !riderDepth.value")
    print("Four split waves, staggered streams, sustained cuts and metal cues, no final giant",gaps)
    for skill in ("j", "u", "l"):
        for speed in (0, 46.67, 134.67, 168):
            js("""speed=>{
              startCase(1,true);
              player.hover=!speed;player.speed=speed;
              player.wing=speed===168;player.spread=+player.wing;
              player.boost=+(speed>100)
            }""",speed)
            if speed:
                key.down("w")
            if speed>100:
                key.down("Shift")
            key.press("t")
            key.press(skill)
            js("tick(3.4,false)" if skill=="l" else "tick(2.6,false)")
            assert js("!a.crystals.length"), (skill,speed)
            key.up("Shift")
            key.up("w")
    js("startCase(3);player.pos.y+=62;player.hover=false;player.speed=46.67")
    key.down("w")
    key.press("e")
    js("tick(.04,false)")
    key.down("Shift")
    js("tick(.74,false)")
    key.press("t")
    js("tick(.28,false)")
    key.press("u")
    js("tick(2.32)")
    key.up("Shift")
    assert js("!a.crystals.length")
    key.up("w")
    js("startCase(2,true);player.hover=false;player.speed=46.67")
    key.down("w")
    key.press("t")
    key.press("l")
    js("tick(.12,false)")
    key.press("e")
    key.down("Shift")
    js("tick(.72,false)")
    assert js("a.casts[0].rate>1 && a.casts[0].phase>1")
    js("tick(.81)")
    assert js("a.casts[0].stage===6 && a.casts[0].rate===1 && !a.crystals.length && a.impacts.some(i=>i.array)")
    key.up("Shift")
    key.up("w")
    print("12 skill and speed combinations, changing speed, wings, warp and area change passed")

    # The formation stays in the world. Retreating and looking away should
    # neither fast-forward the sequence nor pull the camera off its heading.
    js("startCase(2,true);player.wing=true;player.spread=1;player.boost=1")
    key.down("s")
    key.down("Shift")
    js("tick(.53,false)")
    key.press("t")
    key.press("l")
    js("window.fixedPoint=a.casts[0].point.clone();tick(2.59)")
    assert js("a.casts[0].rate===1 && a.crystals.length===3 && player.pos.distanceTo(fixedPoint)>780")
    key.up("s")
    key.up("Shift")
    js("orbit.yaw+=Math.PI;tick(.5)")
    assert js("a.casts[0].point.equals(fixedPoint) && shoulderView() && !a.gesture.elevation")
    js("tick(.14)")
    assert js("!a.crystals.length && a.impacts.some(i=>i.array && i.point.equals(fixedPoint))")
    js("startCase(1);setView(0,-.35)")
    key.press("l")
    js("tick(3.32)")
    assert js("a.impacts.some(i=>i.array && i.type==='water') && swordWaves.count.value>0")
    js("startCase(2,true)")
    key.press("l")
    js("tick(2.54)")
    assert js("a.fx.copies.count===288")
    key.press("Space")
    js("tick(.05)")
    assert js("!a.casts.length && !a.fx.copies.count && !a.fx.seals.count && !riderDepth.value")
    print("Fixed array while retreating, water strike and mid-split leap passed")

    for zone in (1,4,5):
        js("""n=>{startCase(n);player.pos.y=groundAt(player.pos.x,player.pos.z)+3;setView(.15,-1.38);
            draw(0);window.beforeCast=cam.position.clone();window.baseFOV=cam.fov}""",zone)
        key.press("l")
        js("tick(1.1)")
        assert js("""a.casts[0].f.U.equals(UP) && a.casts[0].visualSpan>=158 &&
            shoulderView() && riderDepth.value>0 &&
            a.fx.blades.count===72 && a.fx.seals.count===6""")
        for interval in (.6,.42,.42,.35,.37):
            js("tick(%s)" % interval)
            assert js("""shoulderView() && cam.position.distanceTo(beforeCast)<.001 &&
                Math.abs(cam.fov-baseFOV)<=5 && cam.quaternion.angleTo(player.frame)<.08""")
        assert js("""a.fx.cuts.count>5 && a.fx.blades.count>1 &&
            a.impacts.some(i=>i.array && i.point.equals(a.casts[0].point))""")
        js("tick(3.12)")
        assert js("!riderDepth.value && shoulderView() && cam.position.distanceTo(beforeCast)<.001")
    print("Stable shoulder shot during vertical sky strikes over water and grass passed")

    js("startCase(1);setView(0,-.60)")
    key.down("w")
    key.press("j")
    js("tick(.971)")
    assert js("a.impacts.filter(i=>i.type==='water').length>=2 && swordWaves.count.value>=2")
    key.up("w")
    js("tick(2)")
    assert js("swordWaves.count.value===0")
    js("startCase(4);setView(0,-.41)")
    key.down("w")
    key.press("j")
    js("tick(.82)")
    assert js("a.impacts.some(i=>i.type==='land')")
    key.up("w")
    js("startCase(1);player.pos.set(0,62,-54)")
    key.press("j")
    js("tick(1.08)")
    assert js("a.impacts.some(i=>i.type==='stone')")
    js("startCase(1);player.pos.set(0,62,-54)")
    key.press("u")
    js("tick(1.7)")
    assert js("a.impacts.some(i=>i.heavy && i.type==='stone')")
    print("Water, land, architecture and giant projectile contact passed")
    js("startCase(2,true)")
    key.press("v")
    key.press("j")
    js("tick(.58)")
    assert js("!orbit.portrait")
    key.press("5")
    assert js("!a.casts.length && !a.fx.group.visible")
    js("startCase(1)")
    page.locator("#practice").tap()
    assert js("a.crystals.length===3")
    page.locator("#practice").tap()
    assert js("a.crystals.length===0")
    # The same button switches between distant and close practice on touch.
    page.locator("#practice").click(delay=520)
    assert js("a.crystals.length===3 && a.crystals[0].point.distanceTo(player.pos)<32")
    page.locator("#practice").tap()
    page.locator("#giant").tap()
    page.locator("#throw").tap()
    page.locator("#array").tap()
    pos = page.locator("#volley").bounding_box()
    page.mouse.move(pos["x"]+pos["width"]/2, pos["y"]+pos["height"]/3)
    page.mouse.down()
    page.mouse.move(50, 230)
    js("tick(1.02)")
    assert js("a.casts.length===4 && a.casts.filter(c=>c.kind===0).length===1")
    for i in range(6):
        js("tick(.4)")
        assert js("""a.fx.copies.count<a.fx.copies.instanceMatrix.count && a.fx.blades.count<a.fx.blades.instanceMatrix.count &&
           a.fx.threads.geometry.drawRange.count<a.fx.threads.geometry.index.count && shoulderView()""")
    page.mouse.up()
    js("tick(2.88)")
    assert js("a.casts.length===0")
    js("tick(1.5)")
    assert js("!a.fx.group.visible && !a.impacts.length")
    assert js("renderer.getContext().getError()===0")
    print("Input checks completed at simulation time",round(js("T"),2))
    assert not failures, failures
    print("Free turning, touch buttons, pointer capture and cleanup passed")


if __name__ == "__main__":
    with sync_playwright() as tool:
        browser = tool.chromium.launch(channel=os.getenv("GAME_BROWSER","msedge"), headless=True)
        try:
            run(browser.new_page(viewport={"width":1080,"height":608},has_touch=True))
        finally:
            browser.close()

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
    # Keep actual DOM keyboard and pointer listeners. Take control of just the
    # frame clock, so each test exercises the same number of simulation steps.
    page.evaluate("""async () => {
        frame = () => {};
        await new Promise(resolve => requestAnimationFrame(resolve));
        reset();
        window.a = swordArts;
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
            reset();travelTo(area);
            if(high)player.pos.y=790;
            player.hover=true;player.speed=0;
            draw(0)
        };
        startCase()
    }""")
    js = page.evaluate
    key = page.keyboard
    key.press("t")
    assert js("a.crystals.length === 3 && $('practice').getAttribute('aria-pressed')==='true'")
    key.press("j")
    js("tick(.265)")
    assert js("a.fx.blades.count===9 && a.gesture.hand>.9 && sound")
    assert js("$('goalName').textContent==='试剑灵晶' && $('meters').textContent.includes('锁定')")
    key.press("j")
    js("tick(.316)")
    assert js("a.casts.length===1 && a.casts[0].shots.length===9")
    key.press("Escape")
    frozen = js("T")
    key.press("l")
    js("tick(5)")
    assert js("paused && $('menu').open && a.casts.length===1") and js("T") == frozen
    key.press("Escape")
    js("tick(.54)")
    assert js("!a.crystals.length && a.impacts.filter(i=>i.type==='crystal').length===3")
    js("tick(2)")
    assert js("!a.fx.group.visible && !a.casts.length && !a.impacts.length")
    assert js("$('goalName').textContent==='穿越灵环' && $('goalTotal').textContent==='9'")
    print("J volley, target impacts, cooldown and pause passed")

    js("startCase(2,true)")
    key.down("j")
    js("tick(1.65)")
    key.up("j")
    assert js("a.casts.length===3 && !keys.KeyJ")
    js("tick(3)")
    assert js("a.casts.length===0")
    key.press("k")
    key.press("k")
    js("tick(.71)")
    assert js("a.casts.length===1 && a.fx.blades.count===1 && a.gesture.lift>.9")
    js("tick(.51)")
    assert js("a.casts[0].shots[0].distance > 70 && a.fx.threads.geometry.drawRange.count>0")
    js("tick(1.28)")
    assert js("a.impacts.some(i=>i.heavy && i.type==='air')")
    key.press("k")
    assert js("!a.casts.length")
    js("tick(1.11)")
    key.press("t")
    key.press("k")
    js("tick(1.44)")
    assert js("!a.crystals.length && a.impacts.some(i=>i.heavy)")
    print("Held attack, giant sword, travelling crescent and recharge passed")

    js("startCase(4)")
    key.press("t")
    key.press("l")
    key.press("l")
    js("tick(.64)")
    assert js("a.casts.length===1 && a.fx.blades.count===72 && a.fx.seals.count===5")
    js("tick(.42)")
    assert js("""a.fx.blades.count===72 && a.fx.copies.count===0 && a.fx.seals.count===5 &&
        shoulderView() && a.gesture.elevation>0 && a.gesture.elevation<.07 && a.fx.threads.geometry.drawRange.count>20000 &&
        a.fx.blades.instanceMatrix.array.slice(0,72*16).every((v,i)=>i%16!==5||v<0)""")
    js("tick(1.02)")
    assert js("""a.fx.blades.count===72 && a.fx.copies.count===288 &&
        a.fx.copies.instanceMatrix.array.every(Number.isFinite) &&
        a.fx.seals.count===1 && a.crystals.length===3""")
    js("tick(.6)")
    assert js("a.casts[0].stage===4 && a.fx.copies.count===288 && a.crystals.length===3")
    js("tick(.53)")
    assert js("a.fx.blades.count===1 && a.crystals.length===3")
    js("tick(.06)")
    assert js("a.crystals.length===0 && a.impacts.some(i=>i.heavy)")
    js("tick(1.32)")
    assert js("!a.fx.group.visible && !a.fx.copies.count && !a.fx.seals.count && !a.gesture.elevation")
    key.press("l")
    assert js("!a.casts.length")
    js("tick(1.3)")
    key.press("l")
    assert js("a.casts.length===1")
    print("L formation, 72 blades plus four echoes each, convergence, final descent and cooldown passed")

    js("startCase(3,true);player.hover=false;player.wing=true;player.spread=1;player.speed=168")
    key.down("w")
    key.down("Shift")
    key.press("t")
    key.press("l")
    assert js("a.casts[0].rate>1")
    js("tick(1.88)")
    assert js("!a.crystals.length && a.casts[0].point.clone().sub(player.pos).dot(a.casts[0].f.F)>0")
    key.up("Shift")
    key.up("w")
    key.press("Space")
    key.press("k")
    js("tick(.18)")
    assert js("player.warp && !a.fx.group.visible && !a.casts.length && !a.crystals.length")
    assert js("!a.fx.seals.count && !a.fx.copies.count && !riderDepth.value")
    js("tick(1.86)")
    assert js("!player.warp && player.night")
    key.press("j")
    js("tick(.28)")
    assert js("a.fx.blades.count===9")
    key.press("1")
    assert js("!a.casts.length && !a.fx.group.visible")
    for skill in ("j", "k", "l"):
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
    key.press("k")
    js("tick(1.49)")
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
    assert js("a.casts[0].stage===5 && a.casts[0].rate===1 && !a.crystals.length && a.impacts.some(i=>i.heavy)")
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
    js("window.fixedPoint=a.casts[0].point.clone();tick(2.71)")
    assert js("a.casts[0].rate===1 && a.crystals.length===3 && player.pos.distanceTo(fixedPoint)>780")
    key.up("s")
    key.up("Shift")
    js("orbit.yaw+=Math.PI;tick(.5)")
    assert js("a.casts[0].point.equals(fixedPoint) && shoulderView() && !a.gesture.elevation")
    js("tick(.08)")
    assert js("!a.crystals.length && a.impacts.some(i=>i.heavy && i.point.equals(fixedPoint))")
    js("startCase(1);setView(0,-.35)")
    key.press("l")
    js("tick(3.32)")
    assert js("a.impacts.some(i=>i.heavy && i.type==='water') && swordWaves.count.value>0")
    js("startCase(2,true)")
    key.press("l")
    js("tick(2.08)")
    assert js("a.fx.copies.count===288")
    key.press("Space")
    js("tick(.05)")
    assert js("!a.casts.length && !a.fx.copies.count && !a.fx.seals.count && !riderDepth.value")
    print("Fixed array while retreating, water strike and mid-split leap passed")

    for zone in (1,4):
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
        assert js("""a.fx.blades.count===1 && a.fx.blades.instanceMatrix.array[5]<-90 &&
            a.impacts.some(i=>i.heavy && i.point.equals(a.casts[0].point))""")
        js("tick(1.32)")
        assert js("!riderDepth.value && shoulderView() && cam.position.distanceTo(beforeCast)<.001")
    print("Stable shoulder shot during vertical sky strikes over water and grass passed")

    js("startCase(1);setView(0,-.60)")
    key.down("w")
    key.press("j")
    js("tick(.971)")
    assert js("a.impacts.filter(i=>i.type==='water').length===9 && swordWaves.count.value===9")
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
    js("startCase(1);player.hover=false;player.speed=46.67")
    key.down("w")
    key.press("k")
    js("tick(1.58)")
    assert js("a.impacts.some(i=>i.type==='water') && a.casts[0].shots[0].endTime===Infinity")
    js("tick(.21)")
    assert js("a.impacts.some(i=>i.type==='stone')")
    key.up("w")
    print("Water, land, architecture and partial crescent contact passed")

    js("startCase(2,true)")
    key.press("v")
    key.press("j")
    js("tick(.58)")
    assert js("!orbit.portrait")
    js("window.released=a.casts[0].shots[0].f.F.clone()")
    page.mouse.move(258,350)
    page.mouse.move(760,350,steps=4)
    key.down("d")
    js("tick(.64)")
    key.up("d")
    assert js("""a.casts[0].shots.every(s=>s.f.F.angleTo(released)<.01) &&
        FRONT.clone().applyQuaternion(player.frame).angleTo(released)>.3""")
    js("tick(1.85)")
    assert js("a.casts.length===0")
    js("startCase(1)")
    page.locator("#practice").tap()
    assert js("a.crystals.length===3")
    page.locator("#practice").tap()
    assert js("a.crystals.length===0")
    page.locator("#giant").tap()
    page.locator("#array").tap()
    pos = page.locator("#volley").bounding_box()
    page.mouse.move(pos["x"]+pos["width"]/2, pos["y"]+pos["height"]/3)
    page.mouse.down()
    page.mouse.move(50, 230)
    js("tick(1.02)")
    assert js("a.casts.length===4 && a.casts.filter(c=>c.kind===0).length===2")
    page.mouse.up()
    js("tick(3.2)")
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

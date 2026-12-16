"""Verify player identity, responsive controls and the continuous five-region map."""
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
    for zone in range(1,6):
        key.press(str(zone))
        js("run(.1)")
        assert js("region(player.pos)")==zone
        assert js("visiblePlate()")
        if zone==4:
            assert js("fieldMeshes.length===5 && fieldMeshes.every(m=>m.visible)")
        if zone==5:
            assert js("sandU.value>.91 && !flurry.visible && fieldMeshes.every(m=>!m.visible)")
            assert js("groundAt(1640,-1790)===0 && groundAt(1640,-1250)>15")
    key.down("w")
    key.down("Shift")
    js("run(4.25)")
    key.up("w")
    key.up("Shift")
    assert js("player.score>=2 && player.pos.z<-1790 && player.speed>125 && visiblePlate()")
    key.press("2")
    key.press("e")
    key.press("l")
    js("run(3.51)")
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
    print("Desert road, oasis, flight gates, terrain, night and stable nameplate passed")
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
        assert js("$('menu').scrollWidth<=$('menu').clientWidth+1 && document.querySelectorAll('.regions button').length===5")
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

"""Offline movement, pointer, camera and instantaneous jump checks for the bundle."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

GAME = Path(__file__).resolve().parents[1] / "御剑凌霄.html"


def run(page):
    failures = []
    page.on("pageerror", lambda exc: failures.append(str(exc)))
    page.on("console", lambda msg: failures.append(msg.text) if msg.type=="error" else None)
    page.context.set_offline(True)
    page.add_init_script("""{
      const request=HTMLCanvasElement.prototype.requestPointerLock;
      window.lockCalls=0;
      HTMLCanvasElement.prototype.requestPointerLock=function(...args){
        lockCalls++;return request.apply(this,args)
      }
    }""")
    page.goto(GAME.as_uri())
    page.wait_for_function("ready", timeout=60000)
    page.fill("#playerName", "归舟")
    page.click("#enterWorld")
    js = page.evaluate
    key = page.keyboard
    mouse = page.mouse
    js("""async ()=>{
        frame = ()=>{};
        await new Promise(requestAnimationFrame);
        window.tick = (s,render=true)=>{
            if(paused)return;
            for(let left=s;left>.00001;){
                const dt=Math.min(1/120,left);
                step(dt);left-=dt
            }
            if(render)draw(.016)
        };
        window.poseInfo=()=>[...player.pos.toArray(),player.speed,player.yaw,player.pitch,player.distance];
        window.fresh=(n=1,high=true)=>{
          reset();travelTo(n);if(high)player.pos.y=570;
          tick(.01)
        };
        window.mark=()=>{
         window.start=player.pos.clone();
         window.intent=FRONT.clone().applyQuaternion(player.frame);
         window.across=EAST.clone().applyQuaternion(player.frame);
         window.atDistance=player.distance
        }
    }""")
    assert js("foley.loaded && $('loadTrack').getAttribute('aria-valuenow')==='100' && $('loadNumber').textContent==='100%'")
    js("""window.onShoulder=()=>{
        const q=player.pos.clone().addScaledVector(UP,1.04+player.spread*.10).project(cam);
        return q.x<-.12 && q.x>-.46 && Math.abs(q.y)<.6 && Math.abs(q.z)<1
    }""")
    assert js("onShoulder()")
    assert js("flightPace===.70 && cam.position.distanceTo(player.pos)>9")
    for pace in [40,100,70]:
        assert js("""v=>{const el=$('pace');el.value=v;el.dispatchEvent(new Event('input'));
            return flightPace===v/100 && localStorage.getItem('lingxiao.pace')===String(v)}""",pace)
    original = js("poseInfo()")
    js("tick(5)")
    assert js("poseInfo()") == original and original[:4]==[0,36,208,0]
    assert js("$('speed').textContent==='0' && player.hover")
    assert js("!pointerLocked() && !lockCalls")
    mouse.move(270,370)
    mouse.move(739,230,steps=7)
    js("tick(.5)")
    assert js("onShoulder()")
    moved = js("poseInfo()")
    assert moved[:4]==original[:4] and moved[4]>.75 and moved[5]>.09, moved
    assert js("Math.abs(player.heading)<.001 && player.avatar.angleTo(player.frame)>.75")
    key.down("Shift")
    js("tick(2)")
    assert js("player.pos.distanceTo(V(0,36,208))===0 && player.speed===0")
    key.up("Shift")
    print("Idle, mouse orbit and no movement from Shift alone passed",moved)

    for name, x, z in [('w',0,1),('s',0,-1),('a',-1,0),('d',1,0),('wa',-1,1),('sd',1,-1)]:
        js("fresh();setView(.79,.35);tick(.03);mark()")
        for c in name:
            key.down(c)
        js("tick(.72)")
        for c in name:
            key.up(c)
        delta, error = js("""([x,z])=>{
          const v=player.pos.clone().sub(start),want=intent.clone().multiplyScalar(z).addScaledVector(across,x);
          return [v.length(),v.angleTo(want)]
        }""",[x,z])
        assert 18<delta<25 and error<.00005,(name,delta,error)
        still=js("player.pos.toArray()")
        js("tick(1.5)")
        assert js("player.pos.toArray()") == still
        assert js("player.hover && player.speed===0 && Math.abs(player.yaw-.79)<.00001")
    js("fresh();mark()")
    key.down('f')
    js("tick(.29)")
    key.up('f')
    assert js("player.pos.y>start.y+5 && Math.abs(player.pos.z-start.z)<.00001")
    key.down("x")
    js("tick(.62)")
    key.up("x")
    assert js("player.pos.y<start.y")
    print("Camera-relative WASD, diagonal normalization, direct ascent and descent passed")

    js("fresh();mark()")
    key.down("ArrowRight")
    js("tick(5)")
    key.up("ArrowRight")
    js("tick(.5)")
    assert js("player.yaw>2*Math.PI && player.pos.distanceTo(start)===0")
    key.press("c")
    js("tick(.5)")
    assert js("Math.abs(shortArc(player.yaw-player.heading))<.0001 && player.pitch===0")
    key.press('v')
    js("tick(.12)")
    assert js("orbit.portrait && getComputedStyle($('hostiles')).display==='none' && $('toast').getBoundingClientRect().top>innerHeight*.8")
    key.press('v')
    assert js("!orbit.portrait")
    key.press('g')
    js('tick(.244)')
    assert js("onShoulder() && getComputedStyle($('hostiles')).display!=='none'")
    assert js('thunder.net.visible && thunder.net.geometry.drawRange.count>0 && player.spread>.7')
    js("tick(.7)")
    assert js("""()=>{
      const [rear,lead]=sleeveHands.map(h=>torso.worldToLocal(h.palm.getWorldPosition(V())));
      return rear.z>0 && lead.z<-.18 && !sleeveHands[1].flare.visible &&
        sleeveHands[1].fingers[0].joint.rotation.z>-.08 && sleeveHands[1].fingers[3].joint.rotation.z<-1 &&
        legs.every(l=>Math.abs(l.rotation.x)<.28)
    }""")
    key.press('g')
    js('tick(1.01)')
    assert js("!thunder.net.visible && windCurls.every(v=>!v.m.visible)")
    print("360 orbit, return, portrait and wing discharge passed")

    js("fresh();mark()")
    for old in ("j","k","u","l"):
        key.press(old)
    js("tick(.32)")
    assert js("!swordArts.casts.length")
    key.down("w")
    js("tick(.1)")
    mouse.down()
    mouse.move(824,310,steps=6)
    mouse.down(button="right")
    mouse.up(button="right")
    js("tick(.4)")
    assert js("keys.MouseLeft && player.spin>0 && Math.abs(player.yaw)>.08"),js("poseInfo()")
    mouse.up()
    key.up("w")
    js("tick(.1)")
    assert js("!pointerLocked() && !lockCalls && swordArts.casts.length===1 && swordArts.casts[0].serial>0")
    key.press("Tab")
    page.wait_for_function("pointerLocked()")
    js("""setView(0,0);for(let i=0;i<18;i++){
      document.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,movementX:320,movementY:7}));tick(.08,false)
    }tick(.42)""")
    assert js('player.yaw>4*Math.PI && player.pitch<0'),js('poseInfo()')
    key.press("Tab")
    page.wait_for_function("!pointerLocked()")
    assert js("!paused")
    key.press("Tab")
    page.wait_for_function("pointerLocked()")
    key.press("Escape")
    assert js("paused && $('menu').open")
    now=js("poseInfo()")
    mouse.move(640,200)
    key.press("j")
    key.down("w")
    js("tick(3)")
    key.up("w")
    assert js("poseInfo()")==now
    key.press("Escape")
    page.wait_for_function("!pointerLocked()")
    before=js("[orbit.yaw,orbit.pitch]")
    mouse.move(108,325)
    assert js("!paused && lockCalls===2 && !pointerLocked()")
    assert js("[orbit.yaw,orbit.pitch]")==before
    print("Free cursor on entry, fire and resume, manual Tab and repeated turns passed")

    for zone in (1,2,3,4,5,6):
        for direction in [(0,0),(1.23,.17),(-1.41,-.3),(.92,1.44),(-2.44,-1.44)]:
            js("""([zone,y,p])=>{
              fresh(zone,false);setView(y,p);tick(.05);mark()
            }""",[zone,*direction])
            key.press("Space")
            result=js("""()=>{
              const d=player.pos.clone().sub(start);
              return [d.length(),d.x*Math.sin(player.yaw)-d.z*Math.cos(player.yaw),
                      player.distance-atDistance,player.pos.y-groundAt(player.pos.x,player.pos.z),player.warp,player.night]
            }""")
            assert 2875<result[0]<3140 and result[1]>2700 and result[2]==3000, (zone,direction,result)
            assert result[3]>=10 and result[4]>.72 and result[5]==1
            js("mark();tick(.15)")
            assert js("player.pos.distanceTo(start)===0 && rift.group.visible && cam.fov>75 && player.wing")
            assert js("""cam.position.y>groundAt(cam.position.x,cam.position.z)+.35
                && cam.position.distanceTo(player.pos)>6 && lensU.value.x>.9"""), (
                zone,direction,js("[cam.position.toArray(),groundAt(cam.position.x,cam.position.z),cam.position.distanceTo(player.pos),lensU.value.x,player.warp]"))
            key.press("Space")
            js("tick(.41)")
            assert js("rift.group.visible && player.warp > 0 && player.pos.equals(start)")
            js("tick(.77)")
            assert js("player.pos.distanceTo(start)===0 && !player.warp && !rift.group.visible && encounters.state.kills===0 && player.distance===3000 && Math.abs(cam.fov-57)<.01")
            assert js("onShoulder()"), (zone,direction)
    print("30 instantaneous jumps, no intermediate collision or idle travel, stable camera passed")
    for zoom in [.56,3.2]:
        js("z=>{fresh();orbit.range=z;tick(.04)}",zoom)
        key.press("Space")
        js("tick(.155)")
        assert js("cam.position.distanceTo(player.pos)>10 && cam.position.distanceTo(player.pos)<20")
        js("tick(1.19)")
        assert js("orbit.range")==zoom
        assert js("onShoulder()")
        assert js("Math.abs(cam.position.z-player.pos.z-11.25*orbit.range)<.01")
    print("Camera zoom restoration after both wide and close leaps passed")
    js("fresh(1,false);setView(Math.PI*.5,0);tick(.1);mark()")
    key.press("Space")
    assert js("player.pos.x-start.x>2900 && Math.abs(player.pos.z-start.z)<120")
    js("mark()")
    key.down("w")
    js("tick(.2)")
    assert js("player.pos.distanceTo(start)>4 && player.warp>0")
    key.up("w")
    js("tick(6)")
    key.press("Space")
    js("tick(.9)")
    assert js("player.distance>6000 && !player.night")
    js("fresh(1,false);mark()")
    key.press("Space")
    js("tick(.20)")
    mouse.click(496,305)
    js("tick(.25)")
    assert js("player.warp>0 && swordArts.fx.blades.count>=72")
    js("fresh(1,false);player.pos.y=1.3")
    key.press("g")
    js("tick(.27);tick(.034)")
    assert js("dischargeU.value.every(d=>d.z>.25) && thunder.net.visible")
    assert js("windCurls.every(v=>v.m.visible) && wings[0].s===-1 && wings[1].s===1")
    assert js("thunder.net.geometry.attributes.position.array[0]>player.pos.x")
    js("window.wetSpot=dischargeU.value[1].clone()")
    key.down("w")
    js("tick(.041)")
    key.up("w")
    assert js("dischargeU.value[1].x===wetSpot.x && dischargeU.value[1].y===wetSpot.y && player.pos.z<208")
    key.press("Space")
    js("tick(.11)")
    assert js("dischargeU.value.every(d=>d.z===0)")
    print("Recast during recoil, fixed water discharge and cleanup passed")
    js("fresh();mark()")
    key.down("Alt")
    mouse.move(169,213)
    mouse.move(851,431,steps=4)
    key.up("Alt")
    js("tick(.65)")
    assert js("player.yaw===0 && player.pitch===0 && player.pos.distanceTo(start)===0")
    key.press("Escape")
    js("""()=>{const input=$('pitchControl');input.value=35;input.oninput()}""")
    assert js("pitchSensitivity===.35 && localStorage.getItem('lingxiao.pitch')==='35'")
    key.press("Escape")
    page.wait_for_function("score.source!==null")
    key.press("b")
    assert js("!score.level && sound")
    key.press("b")
    key.press("m")
    assert js("score.level>0 && !sound && muted")
    key.press("m")
    assert js("sound && !muted")
    print("Alt movement suppression, pitch setting and B/M controls passed")

    # Two independent touches must not compete for the camera or move the
    # pilot after the movement finger lifts. Feed real browser touch events.
    js("fresh();mark()")
    if js("pointerLocked()"):
        key.press("Tab")
        page.wait_for_function("!pointerLocked()")
    session=page.context.new_cdp_session(page)
    session.send("Emulation.setTouchEmulationEnabled",{"enabled":True,"maxTouchPoints":5})
    def touch(kind, *points):
        session.send("Input.dispatchTouchEvent", {"type":"touch"+kind, "touchPoints":[
            {"x":x,"y":y,"id":i, "radiusX":4,"radiusY":4,"force":.8} for i,x,y in points
        ]})
    touch("Start",(1,166,312))
    touch("Move",(1,166,241))
    page.wait_for_function("pad.z>.9",timeout=3000)
    js("tick(.35)")
    assert js("!$('thumb').hidden && player.pos.z<start.z-8 && !player.hover")
    touch("Start",(1,166,241),(2,716,246))
    touch("Move",(1,166,241),(2,834,205))
    page.wait_for_function("orbit.yaw>.42 && orbit.pitch>.07",timeout=3000)
    js("tick(.33)")
    assert js("player.yaw>.42 && player.pitch>.07 && player.pos.x>start.x+3"), js("[poseInfo(),finger,pad,orbit,innerWidth,innerHeight]")
    touch("End",(1,166,241))
    js("tick(.02);mark()")
    touch("Move",(2,753,251))
    page.wait_for_function("orbit.yaw<.34",timeout=3000)
    js("tick(.5)")
    assert js("player.pos.distanceTo(start)===0 && player.hover && $('thumb').hidden && player.yaw<.34")
    touch("End")
    js("tick(.1)")
    assert js("pad.id===null && finger.id===null && !pointerLocked()")
    session.detach()
    js("fresh();toggleWing();tick(21.68,false)")
    delta=js("""()=>{
      let worst=0,low=100,high=0;
      keys.KeyW=true;
      for(let i=0;i<250;i++){
       keys.ShiftLeft=i>=40&&i<165;
       const before=player.wingBeat,angle=wings[0].shoulder.rotation.z;
       step(1/90);pose(player,T);
       const rate=shortArc(player.wingBeat-before)*90;
       low=Math.min(low,rate);high=Math.max(high,rate);
       if(i>1)worst=Math.max(worst,Math.abs(angle-wings[0].shoulder.rotation.z))
      }
      clearInput();return [low,high,worst]
    }""")
    assert 3.89<delta[0]<3.93 and 4.19<delta[1]<4.31 and delta[2]<.025,delta
    print("Continuous wing phase and boost stroke passed",delta)
    print("Dual-touch movement, independent camera and release passed")

    if os.getenv("GAME_STRESS") == "1":
        key.press("m")
        assert js("!sound")
        result=js("""()=>{
          // Deterministic sampling of high, low and nearly vertical cuts.
          // Reuse actual mesh collision and camera logic. Skip the final
          // colour pass to exercise many more landings per test run.
          const count=200,bad=[],camera=[],misses=[],extrema=[1e3,0,1e5,0];
          for(let i=0;i<count;i++){
            const n=i%6+1;
            reset();travelTo(n);
            player.pos.y=clamp(player.pos.y+412*rng(i+57),.65,850);
            const yaw=TAU*rng(i+53),pitch=(rng(i+189)-.5)*2.9;
            orbit.range=.56+2.91*rng(i+11);
            setView(yaw,pitch);cameraPose(player);
            const start=player.pos.clone();
            warp();
            const d=player.pos.distanceTo(start);
            const h=player.pos.y-groundAt(player.pos.x,player.pos.z);
            extrema[0]=Math.min(extrema[0],h);extrema[1]=Math.max(extrema[1],h);
            extrema[2]=Math.min(extrema[2],d);extrema[3]=Math.max(extrema[3],d);
            if(h<8||d<2830||d>3150||encounters.state.kills!==0)bad.push([i,n,d,h]);
            const end=player.pos.clone();
            step(.156);cameraPose(player);
            const arm=cam.position.distanceTo(player.pos);
            if(arm<6||cam.position.y<groundAt(cam.position.x,cam.position.z)+.2)camera.push([i,n,arm]);
            for(let k=0;k<14;k++)step(.09);
            if(player.warp>0||end.distanceTo(player.pos)>.000001||encounters.state.kills!==0)misses.push(i)
          }
          return {count,bad,camera,misses,extrema}
        }""")
        assert not any(result[k] for k in ["bad","camera","misses"]), result
        print("Randomized jump arrival and camera checks passed",result)
    assert js("renderer.getContext().getError()===0")
    assert not failures, failures
    print("Steer immediately after jump, cooldown and day/night passed")


if __name__=="__main__":
    with sync_playwright() as tool:
        browser=tool.chromium.launch(channel=os.getenv("GAME_BROWSER","msedge"),headless=True)
        try:
            run(browser.new_page(viewport={"width":1080,"height":608}))
        finally:
            browser.close()

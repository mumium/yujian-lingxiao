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
        $("hunting").checked=false;reset();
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
    page.mouse.move(494,302)
    js("setView(0,0)")
    key.press("t")
    assert js("a.crystals.length===3 && $('practice').getAttribute('aria-pressed')==='true'")
    page.mouse.down()
    page.mouse.up()
    js("tick(.34)")
    assert js("a.fx.blades.count===72 && a.gesture.hand>.9 && a.gesture.seal>.6 && sound")
    assert js("$('goalName').textContent==='试剑灵晶' && !$('sight').hidden && !$('meters').textContent.includes('锁定')")
    page.mouse.down()
    page.mouse.up()
    js("tick(.41)")
    assert js("a.casts.length===1 && a.casts[0].shots.length>=9")
    key.press("Escape")
    frozen=js("T")
    key.press("r")
    js("tick(5)")
    assert js("paused && $('menu').open && a.casts.length===1") and js("T")==frozen
    key.press("Escape")
    js("tick(.69)")
    assert js("a.crystals.length===2 && a.crystals.every(c=>c.side!==0) && a.impacts.filter(i=>i.type==='crystal').length===1")
    # The side crystals require separate aim. No automatic fan-out.
    for side in (-1,1):
        js("v=>setView(v*Math.atan2(.078,1.035),Math.atan2(.043,1.035))",side)
        page.mouse.click(494,302)
        js("tick(1.53)")
        assert js("v=>a.crystals.every(c=>c.side!==v)",side)
    assert js("!a.crystals.length")
    js("tick(3)")
    assert js("!a.fx.group.visible && !a.casts.length && !a.impacts.length")
    assert js("$('goalName').textContent==='逍遥游' && $('vitals').hidden")
    js("startCase(2,true)")
    page.mouse.move(406,285)
    page.mouse.down()
    js("tick(1.6)")
    assert js("a.casts.length===1 && a.casts[0].closed===null && a.casts[0].serial>31 && a.casts[0].serial<37")
    key.down("j")
    page.mouse.up()
    js("tick(.2)")
    assert js("!keys.MouseLeft && a.casts.length===1 && a.casts[0].closed!==null")
    key.up("j")
    js("tick(3)")
    assert js("!a.casts.length")
    print("Ring opening, single tap, hits, cooldown, pause and cleanup passed")

    js("startCase(2,true)")
    page.mouse.down()
    js("tick(1.69)")
    assert js("""a.casts.length===1 && a.casts[0].closed===null &&
        a.fx.copies.count>150 && a.fx.blades.count>=72 && thunder.net.visible""")
    js("window.turnAt=T;window.released=a.casts[0].shots.at(-1).f.F.clone()")
    if js("pointerLocked()"):
        js("document.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,movementX:500}))")
    else:
        page.mouse.move(258,350)
        page.mouse.move(760,350,steps=4)
    key.down("d")
    js("tick(.62)")
    key.up("d")
    assert js("""a.casts[0].shots.filter(s=>s.born<turnAt).every(s=>s.f.F.angleTo(released)<.01) &&
        a.casts[0].shots.at(-1).f.F.angleTo(released)>.3 && a.casts.length===1""")
    js("tick(9.5)")
    assert js("""a.casts[0].serial>300 && a.casts[0].serial<336 && a.casts[0].shots.length<81 &&
        a.fx.copies.count>200 && a.fx.copies.count<a.fx.copies.instanceMatrix.count &&
        a.fx.threads.geometry.drawRange.count>0 && tones('pass').length>140 && tones('glance').length>30 && tones('friction').length>30""")
    page.mouse.up()
    js("tick(.03);window.total=a.casts[0].serial;tick(.38)")
    assert js("a.casts.length===1 && a.casts[0].serial===total && !keys.MouseLeft")
    js("tick(3)")
    assert js("!a.casts.length && !a.fx.group.visible")
    print("Sustained fire, tracking new aim, release and bounded memory passed")

    # Real input handlers, both hold orders, boost and a change of flight mode.
    js("startCase(2,true)")
    key.down("w")
    key.down("Shift")
    js("tick(.46)")
    page.mouse.move(408,284)
    page.mouse.down()
    js("tick(1.18)")
    assert js("player.distance>118 && player.speed>91 && a.casts[0].serial>18")
    key.up("w")
    key.down("d")
    key.press("g")
    js("tick(.9)")
    assert js("""player.wing && player.speed>110 && a.casts.length===1 &&
        a.casts[0].shots.at(-1).drift.length()>110 && a.casts[0].serial>40""")
    page.mouse.up()
    key.up("d")
    key.up("Shift")
    js("tick(3)")
    page.mouse.down()
    key.down("s")
    js("tick(1.4)")
    assert js("player.speed>43 && a.casts[0].shots.at(-1).drift.length()>43")
    page.mouse.up()
    key.up("s")
    js("tick(3)")
    assert js("player.hover && !a.casts.length")
    print("Flying volleys, boost, strafe, retreat and wing switch passed")

    for skill in ("q","e"):
        js("startCase(2,true)")
        key.press(skill)
        key.press(skill)
        sizes=[]
        sample_times=(.17,.37,.58,.79,.99,1.152) if skill=="q" else (.16,.31,.48,.65,.82,.99)
        for t in sample_times:
            js("t=>tick(1.3*t-T)",t)
            sizes.append(js("bladeSize()"))
            assert js("a.casts.length===1 && a.fx.blades.count===1 && shoulderView()")
            if skill=="e" and .5<t<.81:
                assert js("a.gesture.seal>.95 && !a.fx.copies.count && a.fx.seals.count===1 && thunder.net.visible")
            if skill=="q" and .78<t<.89:
                assert js("a.gesture.lift>.94")
        assert 1.2<sizes[0]<1.5 and sizes[-1]>30 and all(m<n for m,n in zip(sizes,sizes[1:])),sizes
        js("tick(1.861-T)")
        if skill=="q":
            assert js("""a.impacts.some(i=>i.heavy && i.type==='air' && i.point.distanceTo(player.pos)<39) &&
                !a.casts[0].shots.length && a.fx.cuts.count>0""")
            js("tick(.32)")
            key.press("q")
            assert js("!a.casts.length")
        else:
            assert js("""a.casts[0].shots[0].distance>85 && a.fx.echoes.count>2 && a.fx.fronts.count>=2 &&
                a.fx.threads.geometry.drawRange.count>0 && thunder.net.visible""")
            js("tick(1.29)")
            assert js("a.impacts.some(i=>i.heavy && i.point.distanceTo(player.pos)>600)")
        print(skill,"growth in metres",sizes)
    # Measure the rendered blade, independent of the camera and the cut decal.
    sweep=js("""()=>{
      startCase(2,true);setView(.15,0);a.press('KeyQ');
      const m=new THREE.Matrix4();
      function direction(t){
        tick(t*1.3-T);
        a.fx.blades.getMatrixAt(0,m);
        return V().setFromMatrixColumn(m,1).normalize().applyQuaternion(player.frame.clone().invert())
      }
      const high=direction(1.025),contact=direction(1.205),low=direction(1.385);
      return [high.angleTo(low)*180/Math.PI,high.x,high.y,contact.dot(FRONT),low.x,low.y]
    }""")
    degrees,right,up,facing,left,down=sweep
    assert 105<degrees<120 and right>.6 and up>.45 and facing>.998 and left<-.6 and down<-.45,sweep
    print("Diagonal melee sweep through forward aim in degrees",degrees)
    # Read the actual rendered blade axes. A cartwheel, a stationary sword
    # with a rolling halo, or a jump in angle on release must all fail.
    roll=js("""()=>{
      startCase(2,true);setView(.55,.24);a.press('KeyE');
      const m=new THREE.Matrix4();
      let previous,angleSum=0,minFacing=1,minStep=Infinity,maxStep=0,turnsAtLaunch;
      for(let i=0;i<=42;i++){
        if(i===11)orbit.yaw+=.63;
        if(i===20)orbit.pitch-=.48;
        if(i===30)orbit.pitch+=.65;
        tick(1.3*(i<40?.01+i*.03125:1.265+(i-40)*.03)-T);
        if(a.fx.blades.count!==1)throw Error('Expected one rotating blade at '+T);
        a.fx.blades.getMatrixAt(0,m);
        const F=FRONT.clone().applyQuaternion(player.frame);
        const R=EAST.clone().applyQuaternion(player.frame),U=UP.clone().applyQuaternion(player.frame);
        const axis=V().setFromMatrixColumn(m,1).normalize(),edge=V().setFromMatrixColumn(m,0).normalize();
        if(i<=40)minFacing=Math.min(minFacing,axis.dot(F));
        const angle=Math.atan2(-edge.dot(U),edge.dot(R));
        if(i){
          const delta=Math.atan2(sin(angle-previous),cos(angle-previous));
          minStep=Math.min(minStep,delta);maxStep=Math.max(maxStep,delta);
          angleSum+=delta;
        }
        if(i===31 && bladeSize()<32.99)throw Error('Late growth');
        if(i===40){
          if(!a.casts[0].shots.length)throw Error('Missing release');
          turnsAtLaunch=angleSum/(2*Math.PI)
        }
        previous=angle
      }
      return {minFacing,turnsAtLaunch,minStep,maxStep}
    }""")
    assert roll["minFacing"]>.99999 and 3.94<roll["turnsAtLaunch"]<4.01,roll
    assert roll["minStep"]>.43 and roll["maxStep"]<.89,roll
    print("Forward axial spin follows aim, four revolutions, continuous release",roll)
    js("startCase(2,true)")
    key.press("e")
    key.press("q")
    js("tick(1.36)")
    assert js("""a.fx.flames.count===2 && a.fx.blades.count===2 &&
        a.fx.flames.instanceMatrix.array.slice(0,32).every((v,i)=>v===a.fx.blades.instanceMatrix.array[i])""")
    js("tick(.48)")
    assert js("a.fx.echoes.count>1 && a.fx.fronts.count>=2")
    key.press("Space")
    js("tick(.09)")
    assert js("!a.fx.flames.count && !a.fx.fronts.count && !a.fx.echoes.count")
    print("Independent flame sheaths, axial echoes and pressure front cleanup passed")
    js("startCase(1,true)")
    key.press("t")
    key.press("q")
    js("tick(1.73)")
    assert js("a.crystals.length===3")
    key.press("t")
    key.press("Shift+t")
    key.press("q")
    js("tick(.66)")
    assert js("a.crystals.length===3 && a.crystals[0].point.distanceTo(player.pos)<32")
    key.press("q")
    js("tick(1.75)")
    assert js("!a.crystals.length && a.impacts.some(i=>i.heavy)")
    js("""()=>{startCase(2,true);a.press('KeyT');
        const f=a.crystals[0].f;
        a.crystals.forEach((gem,i)=>{
            gem.point.copy(f.o).addScaledVector(f.F,[37,43,46][i]);gem.size=1
        });
        a.press('KeyQ');tick(1.48)
    }""")
    assert js("a.fx.sweep.visible && a.crystals.length===3")
    js("tick(.23)")
    assert js("a.crystals.length===2 && a.crystals.every(g=>g.point.distanceTo(player.pos)>40)")
    js("tick(.56)")
    assert js("!a.fx.sweep.visible")
    print("Near cleave and distant throw have independent ranges")

    # Count physical swords by their position and orientation, independently
    # of the number of rendering slots reserved for the side formations.
    js("""window.crownRanks=()=>{
      const c=a.casts[0],m=new THREE.Matrix4(),ranks=[0,0,0];
      for(let j=0;j<a.fx.blades.count;j++){
        a.fx.blades.getMatrixAt(j,m);
        const local=V().setFromMatrixPosition(m).sub(c.center).divideScalar(c.visualSpan);
        const x=local.dot(c.f.R),z=local.dot(c.f.F)/.76;
        const radius=Math.hypot(x,z);
        const tier=[.278,.186,.094].findIndex(r=>Math.abs(r-radius)<.0005);
        if(tier>=0 && local.y>.06 && V().setFromMatrixColumn(m,1).normalize().dot(UP)<-.99)ranks[tier]++;
      }
      return ranks
    }""")
    js("startCase(1,true)")
    key.press("t")
    key.press("r")
    key.press("r")
    js("tick(.56)")
    assert js("a.casts.length===1 && a.fx.blades.count>7 && a.fx.blades.count<144")
    for n,t in enumerate([.65,1.08,1.51,1.94,2.52]):
        js("t=>tick(1.3*t-T)",t)
        assert js("a.fx.blades.count===72+18*%s && a.fx.seals.count===1+%s && a.casts[0].stage===%s"%(n,n,n))
        assert js("crownRanks()")==[24,24,24],(t,js("crownRanks()"))
        assert js("a.fx.copies.count")==n*72
        if n:
            assert js("a.fx.fronts.count>0 && thunder.net.visible")
        assert js("a.crystals.length===3 && shoulderView()")
    assert js("a.fx.blades.count+a.fx.copies.count===432")
    assert js("""()=>{
      const m=new THREE.Matrix4(),c=a.casts[0];
      a.fx.seals.getMatrixAt(0,m);
      const center=V().setFromMatrixPosition(m);
      const axis=i=>V().setFromMatrixColumn(m,i).normalize();
      const x=axis(0),z=axis(1),normal=axis(2),corners=[];
      for(let i=0;i<4;i++){
        a.fx.seals.getMatrixAt(i+1,m);
        const d=V().setFromMatrixPosition(m).sub(center).divideScalar(c.visualSpan);
        const u=d.dot(x),v=d.dot(z);
        if(axis(2).distanceTo(normal)>1e-5 || Math.abs(d.dot(normal))>1e-5 ||
           Math.abs(Math.abs(u)-Math.abs(v))>1e-5 || d.length()<.39 ||
           Math.sign(u)!==(i===0||i===3?-1:1) || Math.sign(v)!==(i<2?-1:1))return false;
        corners.push(d)
      }
      return corners.every((v,i)=>Math.abs(v.dot(corners[(i+1)%4]))<1e-5 &&
        v.clone().add(corners[(i+2)%4]).length()<1e-5)
    }""")
    js("tick(.75)")
    assert js("a.casts[0].stage===5 && a.crystals.length===3")
    for t in [3.36,3.94,4.57,5.24]:
        js("t=>tick(1.3*t-T)",t)
        assert js("""a.casts[0].stage===6 && !a.crystals.length && shoulderView() && a.fx.cuts.count>7 &&
            !a.impacts.some(i=>i.heavy) && a.impacts.some(i=>i.array) && thunder.net.visible""")
        if t==4.57:
            assert js("a.fx.copies.count>40 && a.fx.copies.count<220")
    gaps=js("""()=>{
      let pass=tones('pass'),hits=tones('hit').concat(tones('glance'));
      return [pass.length,hits.length,Math.max(...pass.slice(1).map((v,j)=>v-pass[j]))]
    }""")
    assert gaps[0]>58 and gaps[1]>22 and gaps[2]<.14,gaps
    js("tick(.52)")
    assert js("!a.fx.blades.count && !a.fx.copies.count && a.fx.cuts.count>0")
    js("tick(7.88-T)")
    assert js("a.casts.length===1 && a.casts[0].serial===28")
    js("tick(.05)")
    assert js("a.casts.length===0")
    js("tick(.91)")
    assert js("!a.fx.group.visible && !a.fx.seals.count && !a.gesture.elevation && !riderDepth.value")
    print("72 central swords, four independent courts of 18 + 72 reflections, staggered streams, sustained cuts and metal cues, no final giant",gaps)
    for skill in ("left", "e", "r"):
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
            if skill=="left":
                page.mouse.down()
                page.mouse.up()
            else:key.press(skill)
            js("tick(4.42,false)" if skill=="r" else "tick(3.06,false)")
            if skill=="left":
                assert js("a.crystals.length===2 && a.crystals.every(c=>c.side!==0)"),(skill,speed)
            else:
                assert js("!a.crystals.length"), (skill,speed)
            key.up("Shift")
            key.up("w")
    js("startCase(3);player.pos.y+=62;player.hover=false;player.speed=46.67")
    key.down("w")
    key.press("g")
    js("tick(.04,false)")
    key.down("Shift")
    js("tick(.74,false)")
    key.press("t")
    js("tick(.28,false)")
    key.press("e")
    js("tick(2.32)")
    key.up("Shift")
    assert js("!a.crystals.length")
    key.up("w")
    js("startCase(2,true);player.hover=false;player.speed=46.67")
    key.down("w")
    key.press("t")
    key.press("r")
    js("tick(.12,false)")
    key.press("g")
    key.down("Shift")
    js("tick(.72,false)")
    assert js("Math.abs(a.casts[0].phase-.84/1.3)<.001 && a.casts[0].stage===0")
    js("tick(3.36)")
    assert js("a.casts[0].stage===6 && Math.abs(a.casts[0].phase-4.2/1.3)<.001 && !a.crystals.length && a.impacts.some(i=>i.array)")
    key.up("Shift")
    key.up("w")
    print("12 skill and speed combinations, changing speed, wings, warp and area change passed")

    # The formation stays in the world. Retreating and looking away should
    # neither fast-forward the sequence nor pull the camera off its heading.
    js("$('pace').value=100;$('pace').oninput();startCase(2,true);player.wing=true;player.spread=1;player.boost=1")
    key.down("s")
    key.down("Shift")
    js("tick(.53,false)")
    key.press("t")
    key.press("r")
    js("window.fixedPoint=a.casts[0].point.clone();tick(2.59)")
    assert js("Math.abs(a.casts[0].phase-2.59/1.3)<.001 && a.crystals.length===3 && player.pos.distanceTo(fixedPoint)>780")
    key.up("s")
    key.up("Shift")
    js("$('pace').value=70;$('pace').oninput();orbit.yaw+=Math.PI;tick(.5)")
    assert js("a.casts[0].point.equals(fixedPoint) && shoulderView() && !a.gesture.elevation")
    js("tick(1.16)")
    assert js("!a.crystals.length && a.impacts.some(i=>i.array && i.point.equals(fixedPoint))")
    js("startCase(1);setView(0,-.35)")
    key.press("r")
    js("tick(4.31)")
    assert js("a.impacts.some(i=>i.array && i.type==='water') && swordWaves.count.value>0")
    js("startCase(2,true)")
    key.press("r")
    js("tick(3.302)")
    assert js("a.fx.copies.count===288")
    key.press("Space")
    js("tick(.05)")
    assert js("!a.casts.length && !a.fx.copies.count && !a.fx.seals.count && !riderDepth.value")
    print("Fixed array while retreating, water strike and mid-split leap passed")

    for zone in (1,4,5):
        js("""n=>{startCase(n);player.pos.y=groundAt(player.pos.x,player.pos.z)+3;setView(.15,-1.38);
            draw(0);window.beforeCast=cam.position.clone();window.baseFOV=cam.fov}""",zone)
        key.press("r")
        js("tick(1.43)")
        assert js("""a.casts[0].f.U.equals(UP) && a.casts[0].visualSpan>=158 &&
            shoulderView() && riderDepth.value>0 &&
            a.fx.blades.count===90 && a.fx.copies.count===72 && a.fx.seals.count===3""")
        for interval in (.6,.42,.42,.35,.37):
            js("tick(%s)" % (interval*1.3))
            assert js("""shoulderView() && cam.position.distanceTo(beforeCast)<.001 &&
                Math.abs(cam.fov-baseFOV)<=5 && cam.quaternion.angleTo(player.frame)<.08""")
        assert js("""a.fx.cuts.count>5 && a.fx.blades.count>1 &&
            a.impacts.some(i=>i.array && i.point.equals(a.casts[0].point))""")
        js("tick(4.07)")
        assert js("!riderDepth.value && shoulderView() && cam.position.distanceTo(beforeCast)<.001")
    print("Stable shoulder shot during vertical sky strikes over water and grass passed")

    js("startCase(1);setView(0,-.60)")
    key.down("w")
    page.mouse.down()
    page.mouse.up()
    js("tick(.971)")
    assert js("a.impacts.filter(i=>i.type==='water').length>=2 && swordWaves.count.value>=2")
    key.up("w")
    js("tick(2)")
    assert js("swordWaves.count.value===0")
    js("startCase(4);setView(0,-.41)")
    key.down("w")
    page.mouse.down()
    page.mouse.up()
    js("tick(.82)")
    assert js("a.impacts.some(i=>i.type==='land')")
    key.up("w")
    js("startCase(1);player.pos.set(0,62,-54)")
    page.mouse.down()
    page.mouse.up()
    js("tick(1.08)")
    assert js("a.impacts.some(i=>i.type==='stone')")
    js("startCase(1);player.pos.set(0,62,-54)")
    key.press("e")
    js("tick(2.04)")
    assert js("a.impacts.some(i=>i.heavy && i.type==='stone')")
    print("Water, land, architecture and giant projectile contact passed")

    # A grounded stroke has one gameplay impact. All secondary contact
    # points stay on the terrain and within the 38-metre reach.
    for area in (1, 4, 5):
        js("""n=>{startCase(n);player.pos.y=groundAt(player.pos.x,player.pos.z)+6;
            setView(.12,-.4);a.press('KeyQ');tick(1.89)}""",area)
        assert js("""a.impacts.length===1 && a.impacts[0].heavy &&
            a.impacts[0].stroke.mark.every(p=>Math.abs(p.y-groundAt(p.x,p.z))<.001 &&
            p.distanceTo(a.impacts[0].f.o)<=38.01)"""),area
        if area==1:
            assert js("swordWaves.count.value>=5 && !fieldBlows.count.value")
        else:
            assert js("a.fx.ground.fragments.count>=5 && a.fx.ground.plumes.count===a.fx.ground.fragments.count")
            assert js("fieldBlows.count.value>0")==(area==4)
        js("tick(1.75)")
        assert js("!a.fx.group.visible && !fieldBlows.count.value && !a.fx.ground.fragments.count")
    for area in (3,4,5):
        js("""n=>{startCase(n);player.pos.y=groundAt(player.pos.x,player.pos.z)+3.5;
            setView(0,-.41);a.press('KeyE');tick(2.11)}""",area)
        assert js("a.fx.ground.plumes.count===1 && a.fx.ground.fragments.instanceColor.getY(0)===%s"%area)
        js("tick(1.3)")
        assert js("!a.fx.ground.plumes.count && !fieldBlows.count.value")
    print("Single ground hit, terrain-following cleave, spray, flower, snow and dune plumes passed")
    js("""()=>{startCase(4);player.pos.y=groundAt(player.pos.x,player.pos.z)+6;
        setView(.12,-.12);toggleWing();player.spread=1;
        keys.MouseLeft=keys.KeyW=keys.ShiftLeft=true;tick(3.2)}""")
    assert js("""riderDepth.value>0 && a.gesture.stream && a.fx.ground.fragments.count>0 &&
        a.fx.ground.fragments.count<a.fx.ground.fragments.instanceMatrix.count &&
        a.fx.sparks.count<a.fx.sparks.instanceMatrix.count && shoulderView()""")
    js("keys.MouseLeft=keys.KeyW=keys.ShiftLeft=false;tick(3.2)")
    assert js("!a.fx.group.visible && !riderDepth.value && !fieldBlows.count.value")
    print("Winged volley clears the camera and releases ground effects")
    js("startCase(2,true)")
    key.press("v")
    page.mouse.down()
    page.mouse.up()
    js("tick(.58)")
    assert js("!orbit.portrait")
    key.press("5")
    assert js("!a.casts.length && !a.fx.group.visible")
    js("startCase(1)")
    if js("pointerLocked()"):
        key.press("Tab")
        page.wait_for_function("!pointerLocked()")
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
    assert js("a.casts.length===4 && a.casts.filter(c=>c.kind===0).length===1 && a.fx.flames.count===2")
    for i in range(6):
        js("tick(.4)")
        assert js("""a.fx.copies.count<a.fx.copies.instanceMatrix.count && a.fx.blades.count<a.fx.blades.instanceMatrix.count &&
           a.fx.threads.geometry.drawRange.count<a.fx.threads.geometry.index.count && shoulderView()""")
    page.mouse.up()
    js("tick(4.72)")
    assert js("a.casts.length===0")
    js("tick(2.4)")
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

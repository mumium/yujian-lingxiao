"""Offline combat checks. Keep normal inputs, control the simulation clock,
and arrange reproducible targets within the random encounter population."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

GAME = Path(__file__).resolve().parents[1] / "御剑凌霄.html"


def run(page):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type=="error" else None)
    page.context.set_offline(True)
    page.goto(GAME.as_uri())
    page.wait_for_function("ready",timeout=60000)
    page.fill("#playerName","照影")
    page.click("#enterWorld")
    js,key=page.evaluate,page.keyboard
    js("""async()=>{
      frame=()=>{};await new Promise(requestAnimationFrame);muted=true;
      window.hunt=encounters;window.save=hunt.state;
      window.tick=(s,paint=true,stationary=null)=>{
        for(let t=s;t>1e-6;){
          if(stationary)foe.point.copy(stationary);
          const dt=Math.min(1/90,t);step(dt);t-=dt
        }
        if(paint)draw(.016)
      };
      window.caseAt=(distance=110,zone=4)=>{
        reset();travelTo(zone);player.pos.y=890;tick(2.14,false);
        window.foe=hunt.units.find(e=>e.kind<5);
        foe.point.copy(player.pos).add(V(0,1,-distance));foe.home.copy(foe.point);
        foe.inbound=false;foe.blocked=false;foe.fire=T+3;draw(.016)
      };
      caseAt()
    }""")
    assert js("!$('sight').hidden && !$('meters').textContent.includes('锁定') && !$('vitals').hidden")
    page.mouse.move(482,272)
    # An enemy inside the old cone cannot pull either projectile off its ray.
    for skill,wait in [('left',.48),('e',1.68),('r',0)]:
        js("""caseAt(300);foe.point.x+=28;foe.home.copy(foe.point);
              window.origin=player.pos.clone().add(V(0,1.25,0))""")
        if skill=='left': page.mouse.click(482,272)
        else: key.press(skill)
        js(f"tick({wait},false)")
        if skill=='r':
            assert js("swordArts.casts[0].point.distanceTo(origin.clone().add(V(0,0,-142)))<.001")
        else:
            js("window.miss=swordArts.casts[0].shots[0];window.end=miss.dest.clone()")
            assert js("Math.abs(end.x-origin.x)<.001 && Math.abs(end.y-origin.y)<.001")
            js("foe.point.x+=9;foe.home.copy(foe.point);tick(.16,false)")
            assert js("miss.dest.equals(end) && player.yaw===0")
            js("tick(1.4,false)")
            assert js("foe.hp===foe.maxHp")
    print("Off-axis enemies do not steer shots or move the array centre")
    js("caseAt()")
    # Sample the local rest meshes so an outlier (for example a cuff
    # receiving a row number as its radius) cannot fill the camera.
    assert js("""()=>{
      const one=makeAdversary(1),two=makeAdversary(1);
      const a=one.group.children[0].children[0],b=two.group.children[0].children[0];
      if(!a.isSkinnedMesh||a.geometry!==b.geometry||a.skeleton.bones[1]===b.skeleton.bones[1])return false;
      for(const k of [0,1,2]){
        const actor=k===1?one:makeAdversary(k);
        actor.animate(2,.92,0);
        let valid=true;
        actor.group.traverse(m=>{
          if(!m.geometry)return;
          m.geometry.computeBoundingSphere();
          const {radius}=m.geometry.boundingSphere;
          if(!Number.isFinite(radius)||radius>(k===1?3:8))valid=false
        });
        if(!valid)return false
      }
      return true
    }""")
    key.press("q")
    js("tick(1.5)")
    assert js("foe.hp===foe.maxHp")
    for skill,d,t in [('q',22,1.88),('e',146,2.2),('left',94,1.65),('r',57,7.32)]:
        js(f"caseAt({d});foe.hp=foe.maxHp=3000")
        if skill=='left':page.mouse.down()
        else:key.down(skill)
        if skill=="r":
            assert js("swordArts.casts[0].radius>=62")
        # Isolate per-skill damage from the random patrol during the wind-up.
        js(f"tick({t},true,foe.point.clone())")
        if skill=='left':page.mouse.up()
        else:key.up(skill)
        damage=js("3000-foe.hp")
        print(skill,damage)
        assert {'q':damage==325,'e':damage==215,'left':damage>0 and damage%5==0,
                'r':damage==28*84}[skill]
    js("caseAt(130);window.wall=solid(mesh(scene,boxGeo,stoneMat,1640,890,180));wall.scale.set(50,50,3)")
    key.press("e")
    js("tick(2.4);scene.remove(wall);spellSolids.pop();true")
    assert js("foe.hp===foe.maxHp")
    print("Damage by skill, range and blocked hit passed")
    for i in range(5):
        js("caseAt(23)")
        key.press("q")
        js("tick(1.82);if(!foe.hp)hunt.damage(foe,'giant')")
        assert js("save.kills")==i+1
    assert js("save.stones>=50 && save.count===5")
    js("tick(3);window.king=hunt.units.find(e=>e.kind===2);true")
    assert js("king && !inTown(king.point)")
    js("for(let i=0;i<10;i++)hunt.damage(king,'giant')")
    assert js("save.bosses===1 && save.count===0 && save.xp>=180 && save.kills===6")
    print("Kill credit, loot, boss appearance and ascension passed")
    js("caseAt(32);foe.angry=true;foe.fire=T+3.51;window.maxLife=hunt.hp;tick(2.87)")
    assert js("foe.wind>0 && hunt.hp===maxLife")
    key.down("a")
    js("tick(1.4)")
    key.up("a")
    assert js("hunt.hp===maxLife")
    js("caseAt(32);foe.angry=true;foe.fire=T+3.51;tick(5);window.before=save.stones")
    assert js("hunt.hp<maxLife")
    key.press("z")
    assert js("hunt.hp===maxLife && save.stones===before-15")
    js("""()=>{
      for(let i=0;i<20&&player.pos.y>800;i++){
        foe.fire=T+.17;foe.wind=0;tick(1.43,false)
      }
      draw(.016)
    }""")
    assert js("player.pos.y<800 && hunt.hp===maxLife && save.stones===before-15")
    print("Attack warning, dodge, damage, healing and respawn passed")
    assert js("""()=>{
      const effects=hostileTechniques(),names=new Set(),axis=V(0,0,-1);
      for(let i=0;i<10;i++){
        const first=effects.launch(i),b={mesh:first,dir:axis,speed:180,source:i};
        names.add(first.name);
        first.position.copy(player.pos).addScaledVector(axis,42);
        effects.fly(b);effects.burst(b);effects.release(first);
        if(!first.children.length||first.visible)return false;
        effects.aftermath(false);
        const reused=effects.launch(i,0);
        if(reused.name!==first.name||!reused.visible)return false;
        effects.release(reused)
      }
      return names.size===10
    }""")
    print("Ten distinct enemy techniques, impacts and pool reset passed")
    js("reset();travelTo(6);save.count=5;tick(6)")
    assert js("inTown(player.pos)&&!hunt.units.some(e=>e.kind===2||e.kind>=5&&inTown(e.point))")
    # A departure can happen just after a patrol roll. Allow the entire
    # 2.1–3.6 second interval, but fail if the next roll yields no boss.
    js("player.pos.set(36,600,2120);wrapWorld(player.pos);tick(3.7)")
    assert js("hunt.units.some(e=>e.kind===2)")
    js("player.pos.set(0,58,770);wrapWorld(player.pos);tick(.2)")
    assert js("!hunt.units.some(e=>e.kind===2)")
    js("save.count=0")
    for n,kind in [(2,9),(3,6),(5,7),(6,8),(6,5)]:
        js(f"reset();travelTo({n});tick(.75);window.spirit=hunt.units.find(e=>e.kind==={kind});true")
        assert js("spirit && spirit.volumes.length>=10 && region(spirit.point)===region(player.pos)")
        assert js("spirit.kind===5 ? spirit.scale>1.4 && spirit.volumes[2].size>90 : spirit.volumes[0].size>17")
        assert js("""()=>{
          const start=spirit.point.clone(),nearby=obstacles.filter(o=>
            Math.hypot(o.g.position.x+o.x-spirit.home.x,o.g.position.z+o.z-spirit.home.z)<1160);
          for(let i=0;i<180;i++){
            for(const v of spirit.volumes){
              const {x,y,z}=v.point;
              if(inTown(v.point,v.size)||y-v.size<=rawGround(x,z))return false;
              if(nearby.some(o=>y-v.size<=o.g.position.y+o.top &&
                 Math.hypot(x-o.g.position.x-o.x,z-o.g.position.z-o.z)<v.size+o.r+17))return false
            }
            T+=.91;hunt.step(player,.01)
          }
          return start.distanceTo(spirit.point)>15
        }"""), n
        print("Patrol clear",js("spirit.name"))
    # Re-enter exactly on a patrol. Check the tail and both flanks as
    # well as the nearest head, before any movement can conceal a bad spawn.
    for zone,kind in [(2,9),(3,6),(5,7),(6,8),(6,5)]:
        js(f"reset();travelTo({zone});tick(.011,false);window.giant=hunt.units.find(e=>e.kind==={kind});true")
        assert js("""()=>{
          player.pos.copy(giant.volumes[0].point);wrapWorld(player.pos);
          hunt.enter();tick(.011,false);
          return hunt.units.every(e=>e.volumes.every(v=>v.point.distanceTo(player.pos)-v.size>=364))
        }""")
    stats=js("""()=>{
      let sampled=0,nearest=Infinity,whollyHidden=0;
      const seen=new Map();
      for(let i=0;i<6;i++){
       reset();travelTo(i+1);player.pos.y=650;
       keys.KeyW=true;keys.ShiftLeft=true;toggleWing();
       for(let j=0;j<125;j++){
        if(j===60)orbit.yaw+=Math.PI;
        tick(.055,false);
        for(const e of hunt.units){
         if(e.kind>=5||seen.get(e)===e.generation)continue;
         seen.set(e,e.generation);sampled++;
         nearest=Math.min(nearest,e.point.distanceTo(player.pos));
         if(e.coverage.value<.02&&!e.ready&&!e.wind)whollyHidden++;
        }
       }
      }
      clearInput();return {sampled,nearest,whollyHidden}
    }""")
    assert stats['sampled']>=10 and stats['nearest']>670 and stats['sampled']==stats['whollyHidden'],stats
    print("Distant patrol entries including boosted U-turns",stats)
    key.press("t")
    js("tick(1)")
    assert js("swordArts.crystals.length===3 && hunt.units.every(e=>!e.group.visible)")
    key.press("t")
    key.press("p")
    page.uncheck("#hunting")
    page.click("#resume")
    js("tick(6)")
    assert js("!hunt.units.length && $('vitals').hidden && !hunt.bolts.length")
    result=js("[save.kills,save.xp,save.stones]")
    page.reload()
    page.wait_for_function("ready",timeout=60000)
    assert js("[encounters.state.kills,encounters.state.xp,encounters.state.stones]")==result
    assert js("!$('hunting').checked && renderer.getContext().getError()===0")
    assert not errors, errors
    print("Town boundaries, practice mode, scenery and local save passed")


if __name__=="__main__":
    with sync_playwright() as tool:
        browser=tool.chromium.launch(channel=os.getenv("GAME_BROWSER","msedge"),headless=True)
        try:
            run(browser.new_page(viewport={"width":960,"height":540}))
        finally:
            browser.close()

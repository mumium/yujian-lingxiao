"""Check all enemy death effects in the offline game. Optional argument saves frames."""
from pathlib import Path
import base64
import sys
from test_combat import GAME, os, sync_playwright


def run(page, out=None):
    if out:
        out.mkdir(exist_ok=True, parents=True)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)[:500]))
    page.on("console", lambda msg: errors.append(msg.text[:600]) if msg.type == "error" else None)
    page.context.set_offline(True)
    page.goto(GAME.as_uri())
    page.wait_for_function("ready", timeout=60000)
    page.fill("#playerName", "照影")
    page.click("#enterWorld")
    js = page.evaluate
    js("""async()=>{
      frame=()=>{};await new Promise(requestAnimationFrame);muted=true;
      window.tick=s=>{
        for(let t=s;t>1e-6;){
          const dt=Math.min(1/90,t);step(dt);t-=dt
        }
      };
      window.arrange=kind=>{
        for(let i=0;i<50;i++){
          reset();travelTo([5,4,4,5,4,6,3,5,6,2][kind]);
          if(kind<5)player.pos.y=890;
          encounters.state.count=kind===2?5:0;
          tick(2.2);
          window.foe=encounters.units.find(e=>e.kind===kind&&(kind>=5||e.ready));
          if(foe)break
        }
        if(!foe)throw Error('spawn failed '+kind);
        if(kind<5){
          foe.point.copy(player.pos).add(V(0,1,-[20,8,54,25,24][kind]));
          foe.home.copy(foe.point);foe.axis.set(.72,0,.69);
          foe.inbound=false;foe.blocked=false;setView(0,0)
        }else{
          const v=foe.volumes,mid=v[kind===5?4:15].point;
          const dir=v[0].point.clone().sub(v.at(-1).point).normalize();
          player.pos.copy(mid).addScaledVector(V().crossVectors(dir,UP).normalize(),kind===5?630:340).addScaledVector(dir,110);
          const f=mid.clone().sub(player.pos).normalize();
          setView(atan2(f.x,-f.z),Math.asin(f.y));player.heading=player.yaw;face(player.avatar,player.yaw,0);
          wrapWorld(player.pos);encounters.step(player,0)
        }
        draw(.016);
        return foe.ash.ashAge.value===-1&&!foe.cinders?.visible&&foe.group.visible
      }
    }""")
    for kind in [*range(10), 6]:
        assert js("k=>arrange(k)",kind), kind
        for i, age in enumerate([0, .1, .22, .32, .43, .54, .68]):
            data = js("""([age,save])=>{
              if(!age){
                window.before=encounters.state.kills;
                window.deathFacing=foe.group.quaternion.clone();
                foe.hp=1;encounters.damage(foe,'volley');encounters.damage(foe,'volley')
              }else tick(foe.linger*(age-foe.ash.ashAge.value));
              draw(0);
              return save?canvas.toDataURL('image/jpeg',.94).split(',')[1]:null
            }""", [age, bool(out)])
            if out:
                (out / f"ash{kind}-{i}.jpg").write_bytes(base64.b64decode(data))
            assert not errors, errors[:2]
            assert js("""foe.cinders.visible && foe.cinders.geometry.instanceCount>0 &&
              foe.cinders.geometry.attributes.ashRoot.array.every(Number.isFinite) &&
              foe.ash.ashBounds.value.w>0 && foe.group.scale.x===foe.scale &&
              foe.group.quaternion.angleTo(deathFacing)<.001 && !foe.ready && foe.tag.hidden &&
              encounters.state.kills===before+1 && renderer.getContext().getError()===0"""), (kind,age)
        assert js("!foe.group.visible")
        print("Passed",kind,js("foe.ash.ashBounds.value.w.toFixed(2)"))
        assert js("tick(.36*foe.linger); draw(0); !foe.busy&&!foe.cinders.visible&&!foe.group.visible")
    assert not errors, errors[:2]


if __name__ == "__main__":
    with sync_playwright() as tool:
        browser=tool.chromium.launch(channel=os.getenv("GAME_BROWSER","msedge"),headless=True)
        try:
            run(browser.new_page(viewport={"width":960,"height":540}),
                Path(sys.argv[1]) if len(sys.argv)>1 else None)
        finally:
            browser.close()

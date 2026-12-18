"""Run with --online to exercise the native menu, streaming and failover."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
def test(p, online, url):
    b=p.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
    page=b.new_page(viewport={'width':1366,'height':768})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    if not online:page.context.set_offline(True)
    page.goto(url)
    wait=page.wait_for_function
    ev=page.evaluate
    wait('ready',timeout=60000)
    ev('frame=()=>{};true')
    page.fill('#playerName','江月')
    page.click('#enterWorld')
    wait('score.source&&!score.loading&&ac.state==="running"',timeout=23500)
    assert ev('score.choice==="bufan"&&score.source.loop')
    if online:
        wait('score.current==="bufan"&&score.source.volume>0.2&&score.source.currentTime>.2',timeout=13000)
        print('Streaming',ev('[score.source.duration,score.source.currentTime,score.source.volume]'))
        assert ev('score.source.duration>210&&score.source.duration<213')
        ev('window.originalSong=score.source;travelTo(5);travelTo(1);true')
        assert ev('originalSong===score.source')
        page.keyboard.press('b')
        assert ev('sound&&score.source.paused&&!score.level')
        page.keyboard.press('b')
        wait('!score.source.paused&&score.source.volume>.1')
        page.keyboard.press('m')
        assert ev('score.source.paused&&muted')
        page.keyboard.press('m')
        wait('!score.source.paused&&sound')
        page.keyboard.press('Escape')
        assert ev('paused&&score.source.paused')
        page.screenshot(path=str(ROOT/'work/score-menu.jpg'))
        page.select_option('#songChoice','instrumental')
        page.click('#resume')
        wait("score.current==='instrumental'&&score.source&&score.source.currentTime>.1")
        print('Instrumental',ev('[score.source.duration,score.source.volume]'))
        assert ev('originalSong.paused&&originalSong.getAttribute("src")===null')
        page.route('https://music.163.com/song/media/outer/**',lambda route:route.abort())
        page.keyboard.press('Escape')
        page.select_option('#songChoice','bufan')
        page.click('#resume')
        wait('score.channel&&score.retry',timeout=16500)
    assert ev('score.retry&&score.current==="yunwai"&&score.source.loop&&Math.abs(score.source.buffer.duration-120)<.2')
    print('Local fallback',ev('[score.source.buffer.duration,score.scene]'))
    page.keyboard.press('b')
    wait('score.channel.gain.value<.003')
    page.keyboard.press('b')
    wait('score.channel&&score.channel.gain.value>.1')
    page.keyboard.press('Escape')
    page.select_option('#songChoice','yunwai')
    page.click('#resume')
    wait('score.channel&&score.current==="yunwai"&&!score.retry')
    assert ev('localStorage.getItem("lingxiao.score")==="yunwai"')
    assert not errors,errors
    b.close()
    print('Passed')
if __name__=='__main__':
    with sync_playwright() as p:
        target=next((s for s in sys.argv if s.startswith('http')),(ROOT/'御剑凌霄.html').as_uri())
        test(p,'--online' in sys.argv,target)

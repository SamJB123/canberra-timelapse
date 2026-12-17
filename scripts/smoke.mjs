/** Exercise the actual controls and media element, without requiring any
 * debug interface on the deployed site. APP_URL can target a Worker or Vite. */
import assert from 'node:assert/strict'
import {browserTest} from './browser.mjs'
import fs from 'node:fs'
const touch=!!process.env.TOUCH
const noRange=!!process.env.NO_RANGE
const label=process.env.LABEL||'smoke'
const responses=[],out='data/stage/'
fs.mkdirSync(out,{recursive:true})
const {browser,page:p,errors}=await browserTest({
  width:touch?390:1400,height:touch?844:850,touch,query:process.env.Q||'',
  init:async p=>{
    await p.addInitScript(()=>{
      const Original=window.Audio
      window.Audio=function(...args){return window.probeTrack=new Original(...args)}
      window.Audio.prototype=Original.prototype
    })
    p.on('response',r=>{
      if(r.url().includes('.mp3'))responses.push([new URL(r.url()).pathname,r.status(),r.headers()['content-range']])
      if(r.status()>=400&&r.url().includes('/data/'))errors.push('Map request failed '+r.status()+' '+r.url())
    })
    if(noRange)await p.route('**/score/**/*.mp3',route=>{
      const file='dist'+new URL(route.request().url()).pathname
      assert.match(file,/^dist\/score\/[\da-f]{12}\/(long|tour)\.mp3$/)
      return route.fulfill({status:200,contentType:'audio/mpeg',body:fs.readFileSync(file)})
    })
  }
})
p.setDefaultTimeout(13000)
const button=name=>p.getByRole('button',{name,exact:typeof name==='string'}).first()
const click=async name=>{const el=button(name);if(touch)await el.tap();else await el.click()}
const shot=async id=>p.screenshot({path:out+label+'-'+id+'.jpg',quality:90})
const durationMs=()=>p.evaluate(()=>performance.now())
const sample=()=>p.evaluate(()=>{
  const a=window.probeTrack,input=document.querySelector('input[aria-label="Timeline"]')
  return {a:a.currentTime,d:a.duration,t:+input?.value,
    seek:a.seekable.length?a.seekable.end(a.seekable.length-1):0,paused:a.paused,
    rate:a.playbackRate,muted:a.muted,src:a.currentSrc.split('/').pop(),counter:document.querySelector('.counter')?.textContent}
})
const expectPlaying=async (target,duration=800)=>{
  await p.waitForFunction(({s,len})=>{
    const a=window.probeTrack,shown=+document.querySelector('input[aria-label="Timeline"]')?.value
    return !a.paused&&!a.seeking&&!a.muted&&a.readyState>=2&&Math.abs(a.duration-len)<.1&&a.currentTime>s+.3&&shown>s+.16&&Math.abs(a.currentTime-shown)<.42
  },{s:target,len:duration},{timeout:28000})
  const {t,a,d,seek}=await sample()
  if(!noRange)assert(Math.abs(seek-duration)<.1,'Not seekable to end')
  assert(t>=target-.15&&t<target+12,'Unexpected playback time '+t+' for '+target)
  console.log('Playing',t,a,'of',d,'seekable to',seek)
}
const ready=async()=>{
  await p.waitForFunction(()=>window.ready||document.querySelector('.problem'),null,{timeout:100000})
  assert(await p.evaluate(()=>window.ready),'Site failed to open')
  console.log('Ready in',Math.round(await durationMs()),'ms')
}
try{
  await ready()
  await p.waitForTimeout(500)
  const long=button(/Play tour.*13:20/)
  await long.waitFor()
  await shot('home')
  assert.equal(responses.length,0,'Music should wait for a gesture')
  await click(/Play tour.*13:20/)
  await expectPlaying(0)
  await p.waitForTimeout(1150)
  await click('Pause tour')
  await p.waitForTimeout(350)
  const first=await sample()
  assert(first.paused&&first.t>1)
  await click('Play tour')
  await expectPlaying(first.t)
  console.log('Resumed at',first.t)
  await click('Pause tour')
  const timeline=p.getByRole('slider',{name:'Timeline'})
  await timeline.fill('437')
  await p.waitForTimeout(400)
  assert.equal((await sample()).t,437)
  await click('Play tour')
  await expectPlaying(437)
  await shot('lake')
  await click('Pause tour')
  const middle=await sample()
  await click('Play tour')
  await expectPlaying(middle.t)
  await click('Mute music')
  await p.waitForTimeout(500)
  const silent=await sample()
  assert(silent.paused&&silent.muted)
  await click('Enable music')
  await expectPlaying(silent.t)
  await click('Pause tour')
  await click('Settings')
  await p.getByRole('switch',{name:/Strict dates/}).click()
  await p.locator('.drawer .row').filter({hasText:'Tour length'}).click()
  await p.locator('.choose button').filter({hasText:'Short cut'}).click()
  await click('Continue tour')
  await expectPlaying(243,480)
  await click('Pause tour')
  await timeline.fill('430')
  await click('Play tour')
  await expectPlaying(430,480)
  await click('Pause tour')
  assert.equal(await p.locator('.eventLine h2').textContent(),'Erection of Belconnen Owl')
  await timeline.fill('433.48')
  await p.waitForTimeout(660)
  await shot('owl')
  await click('Story and sources')
  assert(await p.locator('.drawer .references a').count()>0)
  await click('Close panel')
  await click('Chapters')
  assert.equal(await p.locator('details').count(),7)
  await click('Close panel')
  await click('Search for a place')
  await p.getByRole('searchbox').fill('Apology')
  await p.locator('.drawer .row').filter({hasText:'National Apology'}).first().click()
  await p.locator('.eventLine h2').filter({hasText:'National Apology'}).waitFor()
  await click('Choose a date')
  await p.locator('input[type="date"]').fill('1964-04-17')
  await p.waitForTimeout(580)
  assert.equal(await p.locator('input[type="date"]').inputValue(),'1964-04-17')
  await click('Go')
  await p.locator('.dateChip').filter({hasText:'17 Apr 1964'}).waitFor()
  assert.match(await p.locator('.dateChip').textContent(),/17 Apr 1964/)
  await click('Compare dates')
  const divider=p.getByRole('slider',{name:'Comparison divider'})
  await divider.press('ArrowRight')
  assert(Number(await divider.getAttribute('aria-valuenow'))>50)
  await click('Swap dates')
  await p.waitForTimeout(800)
  const here=new URL(p.url())
  assert.match(here.hash,/left=/)
  assert.match(here.hash,/strict=1/)
  assert.match(here.hash,/cut=tour/)
  await shot('compare')
  await p.reload({waitUntil:'domcontentloaded'})
  await ready()
  await divider.waitFor()
  assert(Number(await divider.getAttribute('aria-valuenow'))>50)
  await click('Exit comparison')
  await click('Rejoin tour')
  await click('Play tour')
  await expectPlaying(262,480)
  await click('Pause tour')
  await p.keyboard.press('h')
  await click('Show controls')
  await timeline.fill('479')
  await click('Play tour')
  await button('Replay tour').waitFor()
  console.log('At end',await sample())
  await click('Replay tour')
  await expectPlaying(0,480)
  await click('Pause tour')
  assert(!await p.locator('.problem').count())
  assert.deepEqual(errors,[])
  console.log('OK',label,responses.length,'audio requests. All playback, scene and navigation checks passed.')
}catch(e){
  console.log('Failed',e.message.slice(0,900),await sample().catch(()=>null),responses.slice(-4),errors.slice(-2))
  console.log((await p.locator('body').innerText()).slice(0,380))
  await shot('failure').catch(()=>{})
  process.exitCode=1
}finally{
  await browser.close()
}

import {chromium,webkit,firefox} from 'playwright'
export async function browserTest(options={}) {
 const engine=options.engine||process.env.BROWSER_ENGINE||'chromium'
 const browser=engine==='webkit'?await webkit.launch({headless:true}):engine==='firefox'?await firefox.launch({headless:true}):await chromium.launch({channel:'chromium',headless:true,args:['--enable-unsafe-webgpu','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--enable-features=Metal','--disable-dev-shm-usage']})
 const page=await browser.newPage({viewport:{width:options.width||1366,height:options.height||768},deviceScaleFactor:1,hasTouch:!!options.touch})
 const errors=[]
 page.on('console',m=>{const msg=m.text()
  if(m.type()==='error')errors.push(msg)
  if(!msg.startsWith('[vite]'))console.log(m.type(),msg.slice(0,options.verbose?3100:620))
 })
 page.on('pageerror',e=>{errors.push(e.message);console.log('PAGE',e.stack?.slice(0,650))})
 page.on('requestfailed',r=>console.log('REQUEST',r.url().slice(0,160),r.failure()))
 if(options.init)await options.init(page)
 const host=process.env.APP_URL||'http://127.0.0.1:5189/'
 await page.goto(host+(options.query||''),{waitUntil:'domcontentloaded',timeout:60000})
 return {browser,page,errors}
}

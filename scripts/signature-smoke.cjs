// Playwright launches its own temporary Chromium profile over a pipe.
// Serve only this build via interception, without a server or a CDP port.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const out='.openai/signature-qa'
const origin='http://localhost'
const root=fs.realpathSync('dist')
const errors=[]
fs.mkdirSync(out,{recursive:true})

async function check(){
 const browser=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true,
  args:['--use-mock-keychain','--password-store=basic','--disable-extensions',
   '--disable-background-networking','--disable-sync','--dns-prefetch-disable',
   '--host-resolver-rules=MAP * ~NOTFOUND','--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:1080,height:720},reducedMotion:'reduce',serviceWorkers:'block'})
  // Start each new document in daylight, even after the midnight check.
  await page.addInitScript(()=>{
   if(location.origin==='http://localhost')localStorage.setItem('seoul-tour.clock.v1',
    JSON.stringify({date:'2026-12-21',minutes:810,quarter:3}))
  })
  page.setDefaultTimeout(60000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  // Never call connectToServer. These browser controls are not an OS firewall.
  await page.context().routeWebSocket('**/*',socket=>{
   errors.push('Blocked WebSocket')
   return socket.close({code:1008,reason:'Offline smoke test'})
  })
  await page.context().route('**/*',async route=>{
   const url=new URL(route.request().url())
   const file=path.join(root,url.pathname)
   if(url.origin!==origin||route.request().method()!=='GET'||!fs.existsSync(file)||
    !fs.realpathSync(file).startsWith(root+path.sep)||!fs.statSync(file).isFile()){
    errors.push(url.pathname)
    return route.abort()
   }
   return route.fulfill({path:file,headers:{'Content-Security-Policy':'connect-src http://localhost'}})
  })
  const wait=id=>page.waitForFunction(id=>{
   const d=document.body.dataset
   return d.landmarks?.split(',').includes(id)&&+d.visible&&d.wanted===d.visible&&!+d.blending&&!+d.failed
  },id)
  const capture=async(id,label)=>{
   await wait(id)
   await page.screenshot({path:out+'/'+id+'-'+label+'.jpg',quality:92})
   console.log(label,id,await page.evaluate(()=>[location.hash,document.body.dataset.lod]))
  }
  const menu=async id=>{
   if(!await page.isVisible('#mapMenu'))await page.click('#menuToggle')
   await page.click('#'+id)
  }
  const targets=[
   ['seoul-library','서울도서관','하늘뜰','6573.58,51,-1240,-.23,.43,135','6573.58,52,-1240,.79,.74,161'],
   ['post-tower','서울중앙우체국','포스트타워','6948.94,95,-710.03,-1.38,.48,190','6948.94,96,-710.03,-2.26,.77,222']
  ]
  for(const [id,name,alias,front,side] of targets){
   const go=pose=>page.goto(origin+'/metro.html?shot='+pose+'#v='+pose)
   await go(front)
   await capture(id,'front')
   await page.click('#search')
   await page.fill('#query',alias)
   const match=page.locator('#results button').filter({hasText:name})
   await match.first().waitFor()
   assert.equal(await match.count(),1)
   await match.click()
   await page.waitForFunction(old=>{
    const [x,,z]=location.hash.slice(3).split(',').map(Number)
    const [u,,v]=old.split(',').map(Number)
    return x===u&&z===v&&location.hash!=='#v='+old&&!document.querySelector('dialog').open
   },front)
   await capture(id,'search')
   await menu('modelLayers')
   for(const key of ['business','ground']){
    await page.click('#show-'+key)
    await page.waitForFunction(id=>!document.body.dataset.landmarks.split(',').includes(id),id)
    if(key==='ground')await page.click('#show-ground')
    await page.click('[data-preset="all"]')
    await wait(id)
   }
   await page.click('#modelClose')
   await menu('timeToggle')
   await page.locator('#time').press('Home')
   await page.waitForSelector('body.night')
   await page.keyboard.press('Escape')
   await capture(id,'night')
   await go(side)
   await capture(id,'side')
  }
  await page.goto(origin+'/atlas.html?gu=11140&view=0,1.2,0.22')
  for(const [id] of targets)await capture(id,'jung')
  assert.deepEqual(errors,[])
 }finally{
  if(errors.length)console.error(errors.slice(0,8))
  await browser.close()
 }
}
check().catch(e=>{console.error(e);process.exitCode=1})

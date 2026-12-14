import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'

const local = process.env.PWA_URL ? null : await preview({ preview: { host:'127.0.0.1', port:4191 } })
const url = process.env.PWA_URL || local.resolvedUrls.local[0]
// Use a disposable regular profile so Chrome can evaluate installability.
const context = await chromium.launchPersistentContext('',{
  channel:process.env.BROWSER_CHANNEL || 'chrome',
  viewport:{width:412,height:892}, hasTouch:true, isMobile:true,
})
try {
  const page = context.pages()[0]
  page.setDefaultTimeout(20000)
  const cdp = await context.newCDPSession(page)
  await cdp.send('Page.enable')
  const problems = []
  page.on('pageerror', e => problems.push(e.message))
  page.on('console', message => {
    if (message.type()==='warning' || message.type()==='error') console.log(message.text())
  })
  await page.goto(url)
  await page.locator('.cards').waitFor()
  const manifest = await cdp.send('Page.getAppManifest')
  assert.deepEqual(manifest.errors.filter(e=>e.critical),[])
  const app = JSON.parse(manifest.data)
  assert.equal(app.display,'standalone')
  assert.equal(new URL(app.start_url,manifest.url).href,url)
  for (const icon of app.icons) {
    const size = await page.evaluate(async src=>{
      const image = new Image()
      image.src = src
      await image.decode()
      return image.naturalWidth+'x'+image.naturalHeight
    },new URL(icon.src,manifest.url).href)
    assert.equal(size,icon.sizes)
  }
  await page.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated')
  const {installabilityErrors} = await cdp.send('Page.getInstallabilityErrors')
  assert.deepEqual(installabilityErrors,[])
  console.log('Chrome reports no installability errors for',url)

  // Simulate the native event to check the user gesture without installing.
  await page.evaluate(()=>{
    const event = new Event('beforeinstallprompt',{cancelable:true})
    event.prompt = async () => { document.body.dataset.prompted = 'yes' }
    window.dispatchEvent(event)
  })
  await page.locator('.install').tap()
  assert.equal(await page.locator('body').getAttribute('data-prompted'),'yes')
  assert.equal(await page.locator('.install').count(),0)

  const keys = await page.evaluate(async () => {
    const name = (await caches.keys()).find(k=>k.startsWith('geoquiz:'))
    return (await (await caches.open(name)).keys()).map(k=>k.url)
  })
  assert.equal(keys.filter(k=>k.endsWith('.svg')).length,375)
  await context.setOffline(true)
  await page.goto(url+'?offline-test')
  await page.locator('.card.flags').tap()
  await page.locator('dialog .primary').tap()
  await page.locator('.answers img').first().waitFor()
  await page.evaluate(async () => Promise.all(Array.from(document.images,img=>img.decode())))
  await page.reload()
  await page.locator('.card.continents').tap()
  await page.locator('.continent-variants button:last-child').tap()
  await page.locator('dialog .primary').tap()
  await page.waitForFunction(()=>document.querySelector('.endless use')?.getBBox().width>0)
  await page.locator('.state-entry input').fill('Österreich')
  await page.locator('.state-entry input').press('Enter')
  await page.locator('.endless li').waitFor()
  assert.deepEqual(problems,[])
  console.log('Offline launch, flags and continent recall passed with',keys.length,'cached files')
} finally {
  await context.close()
  await local?.close()
}

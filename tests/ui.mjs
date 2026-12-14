import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import places from '../src/generated/places.json' with { type: 'json' }

const browser = await chromium.launch({ channel:process.env.BROWSER_CHANNEL || 'chrome' })
const server = await preview({ preview: { host: '127.0.0.1', port: 4190 } })
const errors = []
try {
  for (const [width, height, colorScheme] of [[412,892,'light'], [412,915,'dark']]) {
    const p = await browser.newPage({ viewport: {width,height}, hasTouch:true, isMobile:true, colorScheme })
    p.setDefaultTimeout(4500)
    p.on('pageerror', e => errors.push(e.message))
    p.on('response', r => { if (!r.ok() && r.status()!==304) errors.push(r.url()) })
    const el = selector => p.locator(selector)
    const tap = selector => el(selector).first().tap()
    const heading = async () => el('.question h1').innerText()
    async function checkLayout() {
      const fits = await p.evaluate(async () => {
        await document.fonts.ready
        await Promise.all([...document.images].map(img => img.decode()))
        return document.documentElement.scrollWidth <= innerWidth &&
          [...document.querySelectorAll('button')].every(b => b.getBoundingClientRect().right <= innerWidth+1)
      })
      assert.ok(fits,'page must fit viewport')
    }
    await p.goto(server.resolvedUrls.local[0])
    await el('.cards').waitFor()
    await checkLayout()
    assert.equal(await el('html').getAttribute('data-theme'),colorScheme)
    await tap('.actions button')
    await p.waitForFunction(theme => document.documentElement.dataset.theme !== theme, colorScheme)
    await p.reload()
    await el('.cards').waitFor()
    assert.notEqual(await el('html').getAttribute('data-theme'),colorScheme)
    await tap('.random')
    await p.goBack()
    await el('dialog').waitFor({state:'detached'})
    for (const [index,mode] of ['flags','capitals','capitals','outlines','continents','states'].entries()) {
      await tap('.card.'+mode)
      const guessCity = index===2
      if (guessCity) await tap('.segments button:has-text("Hauptstadt")')
      await el('fieldset:has-text("Schwierigkeit") button').nth(index%3).tap()
      await el('.stepper input').fill('1')
      await checkLayout()
      await tap('.primary')
      await el('.answers').waitFor()
      if (index===0) {
        await p.goBack()
        await tap('dialog .primary')
      }
      for (const correct of [false,true]) {
        const options = el('.answers button')
        assert.equal(await options.count(),4)
        await checkLayout()
        let correctIndex
        if (mode==='flags') {
          const promptText = await heading()
          const id = places.countries.find(c => c.name === promptText).id
          const flags = await el('.answers img').evaluateAll(imgs => imgs.map(img=>img.src))
          correctIndex = flags.findIndex(src => src.endsWith('/'+id+'.svg'))
        } else {
          const text = await heading()
          let label
          if (mode==='capitals') label = guessCity ? places.countries.find(c=>c.name===text).capital
            : places.countries.find(c=>c.capital===text).name
          else {
            const src = await el('figure img').getAttribute('src')
            const id = mode==='outlines' ? src.split('/').pop().split('.')[0] : src.split('#')[1]
            label = (mode==='states'?places.states:places.countries).find(c=>c.id===id).name
          }
          correctIndex = (await options.allTextContents()).indexOf(label)
        }
        assert.ok(correctIndex >= 0)
        await options.nth(correct ? correctIndex : (correctIndex+1)%4).tap()
        await el(correct ? '.positive' : '.negative').waitFor()
        await checkLayout()
        assert.equal(await el('.answers button:disabled').count(),4)
        await tap('.feedback .primary')
      }
      assert.equal(await el('.score').innerText(),'50 %')
      await tap('.secondary')
      await el('.cards').waitFor()
    }
    await tap('.actions button:last-child')
    assert.match(await el('dialog').innerText(),/6 Runden gespielt/)
    await tap('.close')
    await el('dialog').waitFor({state:'detached'})
    await tap('.card.flags')
    await tap('.primary')
    await tap('.actions button:last-child')
    await tap('dialog .secondary')
    await el('.cards').waitFor()
    for (const [w,h] of [[320,680],[360,780],[412,924],[448,998],[840,800],[1366,768]]) {
      await p.setViewportSize({width:w,height:h})
      await checkLayout()
    }
    await p.close()
    console.log(width+'×'+height, colorScheme, 'passed all modes, both capital directions, theme, stats and navigation')
  }
  assert.deepEqual(errors,[])
} finally {
  await browser.close()
  await server.close()
}

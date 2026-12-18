import { checkBridge } from './check-placement-style.mjs'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 4173, strictPort: true } })
const origin = 'http://127.0.0.1:4173'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  await checkBridge(browser)
  for (const width of [375, 1440, 320]) {
    const page = await browser.newPage({ viewport: { width, height: 812 }, hasTouch: width < 500 })
    page.setDefaultTimeout(8000)
    await page.route('**/*', route => route.request().url().startsWith(origin + '/') ? route.continue() : route.abort())
    const button = name => page.getByRole('button', { name, exact: true })
    const open = async () => {
      const select = page.locator('#demo-section')
      await select.waitFor({ state: 'attached' })
      if (await select.isVisible()) await select.selectOption('next-stop')
      else await button('Next Stop').click()
      await page.getByRole('region', { name: 'Merchant dashboard' }).waitFor()
    }
    const checkWidth = async stage => {
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      console.log(width, stage, 'overflow', overflow)
      assert.ok(overflow <= 1)
    }
    await page.goto(origin + '/demo')
    await open()
    const placement = page.getByLabel('Product page placement')
    await placement.selectOption({ label: 'Below add to cart' })
    await button('Save placement').press('Enter')
    await page.getByText(/Placement saved in demo/).waitFor()
    await checkWidth('placement')
    const host = page.getByLabel('Sample storefront')
    const mode = page.getByLabel('Widget style')
    const main = page.getByRole('group', { name: 'Sample product page' })
    const link = main.getByRole('link', { name: 'Choose pickup cities' })
    const appearance = () => link.evaluate(el => {
      const css = getComputedStyle(el)
      return [css.backgroundColor, css.fontFamily, css.borderRadius, css.color]
    })
    const paper = await appearance()
    assert.equal(paper[0], 'rgb(33, 82, 57)')
    const compare = page.getByLabel('Compare another section')
    await compare.check()
    const second = page.getByRole('group', { name: /Second placement/ }).getByRole('link')
    const readOther = () => second.evaluate(el => getComputedStyle(el).backgroundColor)
    const other = await readOther()
    const action = main.getByText('Add to cart (preview)')
    const original = await action.getAttribute('style')
    await action.evaluate(el => {
      el.style.backgroundColor = 'rgb(23, 81, 109)'
      el.style.borderRadius = '12px'
    })
    await page.waitForFunction(() => Array.from(document.querySelectorAll('a[href="#sample-pickup"]')).some(el => getComputedStyle(el).backgroundColor === 'rgb(23, 81, 109)'))
    assert.equal((await appearance())[2], '12px')
    assert.equal(await readOther(),other)
    await checkWidth('comparison')
    await action.evaluate((el,value) => el.setAttribute('style',value), original)
    await compare.uncheck()
    await mode.selectOption('custom')
    await page.getByLabel('Button color').fill('#ffffff')
    await host.selectOption('dark')
    const custom = await appearance()
    assert.equal(custom[0], 'rgb(255, 255, 255)')
    assert.equal(custom[3], 'rgb(0, 0, 0)')
    assert.notEqual(custom[1], paper[1])
    assert.notEqual(custom[2], paper[2])
    await checkWidth('custom')
    await button('Save placement').click()
    await link.press('Enter')
    await page.locator('#sample-pickup:focus').waitFor()
    await button('Review 34 fans in San Diego only').click()
    await page.locator('#sample-review:focus').waitFor()
    const count = page.getByText('Eligible sample recipients', { exact: true }).locator('..').locator('p').nth(1)
    assert.equal(await count.innerText(), '34')
    await checkWidth('review')
    await open()
    assert.equal(await placement.inputValue(), 'Below add to cart')
    assert.deepEqual(await appearance(), custom)
    await button('Reset to site').click()
    assert.equal((await appearance())[0], 'rgb(196, 172, 255)')
    await mode.selectOption('veloce')
    assert.equal((await appearance())[0], 'rgb(245, 230, 66)')
    await button('Discard changes').click()
    assert.deepEqual(await appearance(), custom)
    await page.getByRole('checkbox', { name: 'San Diego' }).check()
    await page.getByRole('checkbox', { name: /Email me about Westbound/ }).check()
    await button('Review 105 fans with San Diego').click()
    await page.locator('#sample-review:focus').waitFor()
    assert.equal(await count.innerText(), '105')
    await checkWidth('combined')
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}

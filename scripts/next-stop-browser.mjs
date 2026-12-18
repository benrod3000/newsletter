import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 4173, strictPort: true } })
const origin = 'http://127.0.0.1:4173'
const browser = await chromium.launch({ channel: 'chrome' })
try {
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
    await button('Review 34 fans in San Diego only').click()
    await page.locator('#sample-review:focus').waitFor()
    const count = page.getByText('Eligible sample recipients', { exact: true }).locator('..').locator('p').nth(1)
    assert.equal(await count.innerText(), '34')
    await checkWidth('review')
    await open()
    assert.equal(await placement.inputValue(), 'Below add to cart')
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

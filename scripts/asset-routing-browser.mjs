// Run after making two real builds, with target page titles suffixed
// " (fixture B)" in the second build (see asset-routing-browser.yml):
// node scripts/asset-routing-browser.mjs /path/to/build-a /path/to/build-b
// This local host models the Vercel filesystem-first fallback. Actual Vercel
// preview response checks remain required before publishing the config.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFile, stat, readdir } from 'node:fs/promises'
import { resolve, extname, sep } from 'node:path'
import { createRequire } from 'node:module'
const { chromium, webkit } = createRequire(import.meta.url)('playwright-core')

const [a, b] = process.argv.slice(2).map(p => resolve(p))
assert.ok(a && b && a !== b, 'Pass distinct built directories')
const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url)))
const fallback = new RegExp('^' + config.rewrites.find(r => r.destination === '/index.html').source + '$')
const types = { '.js':'application/javascript', '.css':'text/css', '.html':'text/html', '.svg':'image/svg+xml', '.png':'image/png' }
let build = a
let responses = []
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname
  let file = resolve(build, '.' + path)
  try {
    if (!file.startsWith(build + sep) && file !== build) throw Error()
    if (!(await stat(file)).isFile()) throw Error()
  } catch {
    if (!fallback.test(path)) {
      responses.push({path,status:404})
      return res.writeHead(404,{'Content-Type':'text/plain','Cache-Control':'no-store'}).end('Not found')
    }
    file = resolve(build,'index.html')
  }
  responses.push({path,status:200})
  res.writeHead(200,{'Content-Type':types[extname(file)] || 'application/octet-stream','Cache-Control':'no-cache'})
  res.end(await readFile(file))
})
await new Promise(resolve => server.listen(0,'127.0.0.1',resolve))
const origin = 'http://127.0.0.1:' + server.address().port
let browser
try {
  const engine = process.env.ROUTING_BROWSER === 'webkit' ? webkit : chromium
  browser = await engine.launch(process.env.CHROMIUM_PATH && engine===chromium
    ? {executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']} : {})
  for (const test of [
    {from:'/', to:'/demo', role:'button', link:'Explore the demo', chunk:'Demo', title:'Interactive Demo | Veloce (fixture B)'},
    {from:'/docs', to:'/docs/changelog', role:'link', link:'Changelog', chunk:'Changelog', title:'Changelog | Veloce (fixture B)'},
  ]) {
    const older = (await readdir(resolve(a, 'assets'))).find(name => name.startsWith(test.chunk + '-') && name.endsWith('.js'))
    const newer = (await readdir(resolve(b, 'assets'))).find(name => name.startsWith(test.chunk + '-') && name.endsWith('.js'))
    assert.ok(older && newer && older !== newer, 'Fixture must change the target chunk: ' + test.chunk)
    build = a; responses = []
    const page = await browser.newPage({viewport:{width:375,height:812},hasTouch:true})
    await page.route('**/*', route => route.request().url().startsWith(origin + '/') ? route.continue() : route.abort())
    await page.goto(origin+test.from)
    const link = page.getByRole(test.role,{name:test.link,exact:true}).first()
    await link.waitFor()
    build = b
    await link.click()
    await page.waitForFunction(title => document.title === title, test.title)
    assert.equal(new URL(page.url()).pathname,test.to)
    const missing = responses.filter(r=>r.status===404 && r.path.startsWith('/assets/'))
    assert.ok(missing.some(r=>r.path === '/assets/' + older), 'The old target chunk must actually be missing: ' + older)
    assert.equal(responses.filter(r=>r.path===test.to && r.status===200).length,1,'Exactly one document reload')
    assert.ok(await page.evaluate(path=>sessionStorage.getItem('veloce:chunk-recovery:'+path),test.to))
    assert.equal(await page.getByText('Something went wrong',{exact:true}).count(),0)
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=1))
    console.log(test.from+' -> '+test.to+': recovered after '+missing.length+' missing assets')
    await page.close()
  }

  const missing = await fetch(origin+'/assets/no-such-chunk.js')
  assert.equal(missing.status,404)
  assert.ok(!(await missing.text()).includes('<html'))
  const html = await (await fetch(origin+'/demo')).text()
  const current = html.match(/src="(\/assets\/[^"]+\.js)"/)?.[1]
  assert.ok(current)
  const present = await fetch(origin+current)
  assert.equal(present.status,200)
  assert.match(present.headers.get('content-type'),/javascript/)
  console.log('Missing asset stays 404; current JavaScript served as JavaScript')
} finally {
  await browser?.close()
  await new Promise(resolve => server.close(resolve))
}

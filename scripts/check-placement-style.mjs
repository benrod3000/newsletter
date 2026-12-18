import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

export async function checkBridge(browser) {
  const code = await readFile(new URL('../src/lib/placement-style.mjs',import.meta.url),'utf8')
  const page = await browser.newPage()
  page.setDefaultTimeout(5000)
  const host='https://store.invalid', widget='https://forms.invalid'
  const theme={surface:'#ffffff',ink:'#ffffff',accent:'#215239',font:'serif',radius:12}
  // Separate browser origins with all network traffic intercepted.
  await page.route('**/*', route => {
    const url=new URL(route.request().url())
    if (url.pathname==='/bridge.mjs') return route.fulfill({contentType:'text/javascript',body:code})
    if (url.origin===widget) return route.fulfill({contentType:'text/html',body:`
      <main style="background:white;color:black"><button style="background:#f5e642">Join</button></main>
      <script type="module">
        import { widgetBridge } from '/bridge.mjs'
        const id=location.pathname.slice(1)
        window.stopBridge=widgetBridge(document.querySelector('main'),document.querySelector('button'),
          'https://store.invalid',id,id==='b'?'#112233':undefined)
      </script>`})
    return route.fulfill({contentType:'text/html',body:'<body></body>'})
  })
  async function mount(site) {
    await page.goto(site)
    await page.evaluate(async ({widget,theme})=>{
      const {hostBridge}=await import('/bridge.mjs')
      window.bridges={}
      for (const id of ['a','b','fallback']) {
        const el=document.createElement('iframe')
        el.id=id
        if(id!=='fallback') window.bridges[id]=hostBridge(el,widget,id,theme)
        el.src=widget+'/'+id
        document.body.append(el)
      }
    },{widget,theme})
    await page.waitForFunction(()=>document.querySelectorAll('iframe').length===3)
    for (const id of ['a','b','fallback']) await page.frameLocator('#'+id).locator('button').waitFor()
  }
  const frame=id=>page.frame({url:widget+'/'+id})
  const color=id=>frame(id).evaluate(()=>getComputedStyle(document.querySelector('button')).backgroundColor)
  const waitColor=(id,c)=>frame(id).waitForFunction(value=>getComputedStyle(document.querySelector('button')).backgroundColor===value,c)
  await mount(host)
  await waitColor('a','rgb(33, 82, 57)')
  await waitColor('b','rgb(17, 34, 51)')
  assert.equal(await color('fallback'),'rgb(245, 230, 66)')
  assert.equal(await frame('a').evaluate(()=>getComputedStyle(document.querySelector('main')).color),'rgb(0, 0, 0)')
  const next={...theme,accent:'#aa2200',radius:21}
  await page.evaluate(({next,widget})=>{
    const w=document.getElementById('a').contentWindow
    const post=(theme,id='a')=>w.postMessage({type:'veloce.style.v1',id,theme},widget)
    post(next,'b')
    post({...next,font:'url(invalid)'})
    post({...next,radius:99})
    post({...next,extra:true})
    window.bridges.b.update(next)
  },{next,widget})
  await frame('b').waitForFunction(()=>document.querySelector('button').style.borderRadius==='21px')
  assert.equal(await color('a'),'rgb(33, 82, 57)')
  assert.equal(await color('b'),'rgb(17, 34, 51)')
  // A same-origin sibling of the host lacks the parent window identity.
  await frame('a').evaluate(()=>{window.observed=false;window.addEventListener('message',e=>{if(e.source!==parent)window.observed=true})})
  await page.evaluate(({next,widget})=>{
    const sibling=document.createElement('iframe')
    sibling.srcdoc='<script>parent.document.getElementById("a").contentWindow.postMessage('+JSON.stringify({type:'veloce.style.v1',id:'a',theme:next})+','+JSON.stringify(widget)+')</script>'
    document.body.append(sibling)
  },{next,widget})
  await frame('a').waitForFunction(()=>window.observed)
  assert.equal(await color('a'),'rgb(33, 82, 57)')
  await page.evaluate(next=>window.bridges.a.update(next),next)
  await waitColor('a','rgb(170, 34, 0)')
  await mount('https://unapproved.invalid')
  await frame('a').waitForFunction(()=>typeof window.stopBridge==='function')
  await frame('a').evaluate(()=>{window.observed=false;window.addEventListener('message',()=>{window.observed=true})})
  await page.evaluate(({widget,theme})=>document.getElementById('a').contentWindow.postMessage({type:'veloce.style.v1',id:'a',theme},widget),{widget,theme})
  await frame('a').waitForFunction(()=>window.observed)
  assert.equal(await color('a'),'rgb(245, 230, 66)')
  await page.close()
  console.log('Cross-origin style checks passed')
}

import { matchedEmbed } from '../src/lib/matched-embed.mjs'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

export async function checkPlatformButtons(browser) {
  await checkInheritedTheme(browser)
  const page=await browser.newPage()
  try {
    const script=await readFile(new URL('../public/veloce-placement.js',import.meta.url),'utf8')
    await page.route('**/*',route=>{
      const url=new URL(route.request().url())
      if(url.pathname==='/embed.js') return route.fulfill({contentType:'text/javascript',body:script})
      if(url.hostname==='forms.invalid') return route.fulfill({contentType:'text/html',body:`
        <script>onmessage=e=>{
          if(e.data.type==='veloce.probe.v1') parent.postMessage({type:'veloce.ready.v1',id:'test'},'https://site.invalid')
          if(e.data.theme) document.title=e.data.theme.accent+':'+e.data.theme.radius
        }
        parent.postMessage({type:'veloce.ready.v1',id:'test'},'https://site.invalid')</script>`})
      return route.fulfill({contentType:'text/html',body:`<section>
        <button style="background:#112233;border-radius:4px">Menu</button>
        <a class="${url.pathname.slice(1)}" style="background:#334455;border-radius:13px">Shop</a>
        ${url.search?' <button data-veloce-accent style="background:#556677;border-radius:7px">Join</button>':''}
        <iframe src="https://forms.invalid/form"></iframe><script data-placement="test" src="https://forms.invalid/embed.js"></script></section>`})
    })
    for(const [path,expected] of [['wp-block-button__link','#334455:13'],['sqs-block-button-element','#334455:13'],
      ['sqs-button-element--primary','#334455:13'],['wp-block-button__link?override','#556677:7'],['ordinary','#112233:4']]){
      await page.goto('https://site.invalid/'+path)
      await page.frame({url:'https://forms.invalid/form'}).waitForFunction(value=>document.title===value,expected,{timeout:3000})
    }
    for (const width of [375,1280]) {
      await page.setViewportSize({width,height:820})
      await page.goto('https://site.invalid/ordinary')
      const expectStyle = expected => page.frame({url:'https://forms.invalid/form'})
        .waitForFunction(value=>document.title===value,expected,{timeout:4000})
      await expectStyle('#112233:4')
      await page.locator('section').evaluate(section=>{
        section.insertAdjacentHTML('afterbegin','<article><button data-veloce-accent style="background:#ffffff">Other</button></article>')
        section.insertAdjacentHTML('beforeend','<button class="product-form__submit" style="background:#123456;border-radius:10px">Buy</button>')
      })
      await expectStyle('#123456:10')
      await page.locator('.product-form__submit').evaluate(button=>{
        button.outerHTML='<a class="wp-block-button__link" style="background:#445566;border-radius:8px">Sign up</a>'
      })
      await expectStyle('#445566:8')
      const replacement=page.locator('.wp-block-button__link')
      await replacement.evaluate(button=>{button.style.backgroundColor='#abcdef'})
      await expectStyle('#abcdef:8')
      await replacement.evaluate(button=>{button.hidden=true})
      await expectStyle('#112233:4')
      await replacement.evaluate(button=>{button.hidden=false})
      await expectStyle('#abcdef:8')
      await replacement.evaluate(button=>button.remove())
      await expectStyle('#112233:4')
      console.log('Dynamic button matching passed',width)
    }
  } finally { await page.close() }
}

export async function checkBridge(browser) {
  await checkPlatformButtons(browser)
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
  await checkRealForm(browser)
  console.log('Cross-origin style checks passed')
}

async function checkRealForm(browser) {
  const host='https://publisher.invalid', forms='https://forms.invalid'
  let submissions=0
  const code=matchedEmbed(forms+'/w','fixture','primary')
  const page=await browser.newPage({ viewport:{width:375,height:812} })
  page.setDefaultTimeout(8000)
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url())
    if (route.request().method()==='POST' && url.pathname.endsWith('/submit')) submissions++
    if ([host,'https://other.invalid'].includes(url.origin)) {
      if (url.pathname==='/logo.svg') return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="60" height="20"><rect width="60" height="20"/></svg>'})
      return route.fulfill({contentType:'text/html',body:'<header><img alt="Logo" src="/logo.svg"><img alt="Logo" src="/logo.svg?private=1"><img alt="Logo" src="/logo.svg"></header><section style="font-family:Georgia,serif;background:#fffaf0"><button style="background:#123456;border-radius:13px">Shop</button>'+code+'</section>'})
    }
    if (url.pathname==='/api/public/forms/fixture' && route.request().method()==='GET') {
      return route.fulfill({headers:{'Access-Control-Allow-Origin':forms},json:{widget:{
        id:'fixture',type:'newsletter',headline:'Westbound',button_text:'Join',collect_location:false,
        styles:{primary_color:'#abcd12'},verified_placement:{origin:host,id:'primary',enabled:true}
      }}})
    }
    if (url.origin!==forms) return route.abort()
    const path=url.pathname==='/w/fixture' ? '/index.html' : url.pathname
    if (!/^\/(index\.html|veloce-placement\.js|assets\/[\w.-]+)$/.test(path)) return route.abort()
    return route.fulfill({path:'dist'+path})
  })
  for (const origin of [host,'https://other.invalid']) {
    await page.goto(origin)
    const frame=page.frame({url:forms+'/w/fixture'})
    const submit=frame.locator('button[type=submit]')
    await submit.waitFor()
    const waitColor=rgb=>frame.waitForFunction(value=>getComputedStyle(document.querySelector('button[type=submit]')).backgroundColor===value,rgb)
    if (origin===host) {
      await waitColor('rgb(18, 52, 86)')
      // Color and radius can finish transitioning on different frames.
      await frame.waitForFunction(() => {
        const button = document.querySelector('button[type=submit]')
        return button && getComputedStyle(button).borderRadius === '13px'
      })
      assert.equal(await submit.evaluate(el=>getComputedStyle(el).borderRadius),'13px')
      await page.locator('section button').evaluate(el=>{el.style.backgroundColor='#783411'})
      await waitColor('rgb(120, 52, 17)')
    } else {
      await waitColor('rgb(171, 205, 18)')
    }
    assert.equal(await page.locator('a').getAttribute('href'),forms+'/w/fixture')
    assert.equal(await page.locator('section > [role=status]').count(),0)
    const logo=page.getByRole('link',{name:/Review logo in Veloce/})
    assert.equal(await logo.count(),0)
    const review=page.getByRole('link',{name:'Preview colors in Veloce'})
    const sample=page.getByLabel('Detected button and background colors')
    assert.equal(await sample.count()+await review.count(),0)
    await page.goto(origin+'/published#veloce-test=primary&form=fixture')
    page.on('pageerror',err=>console.log('DiagnosticError',err.message))
    const report=page.locator('section > [role=status]')
    if (origin===host) {
      try { await report.filter({hasText:'Button color and corners match'}).waitFor() }
      catch (error) {
        console.log('DiagnosticError',await report.allTextContents(),page.url(),await page.frame({url:forms+'/w/fixture'})?.evaluate(()=>{
          const button=document.querySelector('form button[type=submit]')
          return button ? [getComputedStyle(button).backgroundColor,getComputedStyle(button).borderRadius,button.offsetWidth,button.offsetHeight] : 'missing'
        }))
        throw error
      }
      assert.equal(await logo.count(),1)
      assert.equal(await logo.getAttribute('href'),forms+'/dashboard/settings#brand-logo=fixture&image='+encodeURIComponent(host+'/logo.svg'))
      assert.equal(await sample.inputValue(),'#123456 #fffaf0')
      assert.equal(await review.getAttribute('href'),forms+'/dashboard/settings#brand-colors=123456-fffaf0-serif-13')
      const matchedButton=page.frame({url:forms+'/w/fixture'}).locator('button[type=submit]')
      assert.equal(await matchedButton.evaluate(el=>getComputedStyle(el).fontFamily),'serif')
      for (const [stack,group] of [['"Playfair Display", Arial','serif'],['"IBM Plex Mono", Arial','monospace'],['Consolas, monospace','monospace'],['Arial, sans-serif','sans-serif']]) {
        await page.locator('section').evaluate((el,font)=>el.style.fontFamily=font,stack)
        await page.waitForFunction(suffix=>document.querySelector('a[href*="brand-colors="]')?.href.endsWith(suffix),'-'+group+'-13')
        assert.equal(await matchedButton.evaluate(el=>getComputedStyle(el).fontFamily),group)
      }
      assert.equal(await review.getAttribute('rel'),'noopener noreferrer')
      assert.equal(await review.getAttribute('target'),'_blank')
      await page.addStyleTag({content:'html[data-theme="dark"] section {background:#121212 !important} @media(prefers-color-scheme:dark){html[data-theme="dark"] section {background:#252525 !important}}'})
      await page.emulateMedia({colorScheme:'light'})
      await page.evaluate(()=>document.documentElement.dataset.theme='dark')
      await page.waitForFunction(()=>document.querySelector('input[aria-label="Detected button and background colors"]')?.value.endsWith('#121212'))
      await page.emulateMedia({colorScheme:'dark'})
      await page.waitForFunction(()=>document.querySelector('input[aria-label="Detected button and background colors"]')?.value.endsWith('#252525'))
      await page.evaluate(()=>delete document.documentElement.dataset.theme)
      await page.emulateMedia({colorScheme:null})
      await page.locator('section').evaluate(el=>el.style.backgroundColor='transparent')
      await report.filter({hasText:'use a solid button'}).waitFor()
      assert.equal(await sample.count()+await review.count(),0)
      const testFrame=page.frame({url:forms+'/w/fixture'})
      await testFrame.locator('button[type=submit]').evaluate(el=>el.style.setProperty('border-radius','30px','important'))
      await page.evaluate(()=>window.dispatchEvent(new Event('resize')))
      await report.filter({hasText:'could not confirm the button styling'}).waitFor()
      assert.equal(await logo.count(),0)
    } else {
      await report.filter({hasText:'could not confirm the form'}).waitFor({timeout:12000})
      assert.equal(await logo.count(),0)
      assert.equal(await sample.count()+await review.count(),0)
    }
  }
  await page.close()
  assert.equal(submissions,0)
  console.log('Generated snippet and built Capture Form passed')
}

async function checkInheritedTheme(browser) {
  const page = await browser.newPage()
  const host = await readFile(new URL('../public/veloce-placement.js',import.meta.url),'utf8')
  const receiver = await readFile(new URL('../src/lib/placement-style.mjs',import.meta.url),'utf8')
  try {
    await page.route('**/*',route=>{
      const url = new URL(route.request().url())
      if (url.pathname === '/embed.js') return route.fulfill({contentType:'text/javascript',body:host})
      if (url.pathname === '/receive.js') return route.fulfill({contentType:'text/javascript',body:receiver})
      if (url.hostname === 'forms.invalid') return route.fulfill({contentType:'text/html',body:`
        <script type="module">
          import {listenForStyle} from '/receive.js'
          listenForStyle('https://site.invalid','demo','#ffff00',style=>{
            document.title=[style.surface,style.font,style.fill,style.label,style.text].join('|')
          })
        </script>`})
      return route.fulfill({contentType:'text/html',body:`
        <footer style="background:#111111;color:#222222;font-family:Georgia">
          <section><button style="background:#113355">Shop</button><div>
            <iframe src="https://forms.invalid/form"></iframe>
            <script src="https://forms.invalid/embed.js" data-placement="demo"></script>
          </div></section>
        </footer>`})
    })
    for (const width of [375,1280]) {
      await page.setViewportSize({width,height:820})
      await page.goto('https://site.invalid/')
      const expectTheme = value => page.frame({url:'https://forms.invalid/form'})
        .waitForFunction(expected=>document.title===expected,value,{timeout:4000})
      await expectTheme('#111111|serif|#ffff00|#000000|#ffffff')
      await page.locator('footer').evaluate(node=>{
        node.style.background='#eeeeee'
        node.style.fontFamily='Courier New'
      })
      await expectTheme('#eeeeee|monospace|#ffff00|#000000|#222222')
      await page.locator('section div').evaluate(node=>{node.style.background='#111111'})
      await expectTheme('#111111|monospace|#ffff00|#000000|#ffffff')
      await page.locator('section div').evaluate(node=>{node.style.background='linear-gradient(red,blue)'})
      await expectTheme('#ffffff|monospace|#ffff00|#000000|#222222')
      console.log('Inherited styling and contrast passed',width)
    }
  } finally { await page.close() }
}

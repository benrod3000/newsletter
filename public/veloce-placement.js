// Scoped to the iframe immediately preceding this script.
;(() => {
  const script = document.currentScript
  const frame = script?.previousElementSibling
  const id = script?.dataset.placement
  if (!(frame instanceof HTMLIFrameElement) || !id) return
  const origin = new URL(script.src).origin
  if (new URL(frame.src).origin !== origin) return
  const section = frame.closest('section,article') || frame.parentElement
  function findAction() {
    // Don't pick a neighboring product or another nested page section.
    for (const selector of ['[data-veloce-accent]',
      'a.wp-block-button__link,a.sqs-block-button-element,a.sqs-button-element--primary,button.product-form__submit,button.shopify-payment-button__button--unbranded',
      'button']) {
      for (const candidate of section.querySelectorAll(selector)) {
        if (candidate.closest('section,article') !== frame.closest('section,article')) continue
        if (candidate.getClientRects().length && getComputedStyle(candidate).visibility === 'visible') return candidate
      }
    }
    return null
  }
  let action = findAction()
  const test = new URLSearchParams(location.hash.slice(1))
  const testing = test.get('veloce-test') === id && new URL(frame.src).pathname === '/w/'+test.get('form')
  const status = testing ? document.createElement('p') : null
  let timer, ticket, palette, appearance
  const sample = testing ? document.createElement('input') : null
  const review = testing ? document.createElement('a') : null
  const logos = testing ? document.createElement('div') : null
  function showLogos() {
    logos.replaceChildren()
    const seen=new Set()
    for (const img of document.querySelectorAll('img[data-veloce-logo],img.custom-logo,header img[alt*="logo" i],header img[class*="logo" i],header [class*="logo" i] img')) {
      if (!img.currentSrc || !img.naturalWidth || !img.getClientRects().length) continue
      const url=new URL(img.currentSrc)
      if (url.protocol!=='https:' || url.origin!==location.origin || url.username || url.password ||
          url.href.length>1024 || /[?#]/.test(url.href) || !/\.(png|jpe?g|webp|gif|svg)$/i.test(url.pathname) || seen.has(url.href)) continue
      seen.add(url.href)
      const link=document.createElement('a')
      link.target='_blank'
      link.rel='noopener noreferrer'
      link.style.cssText='display:block;padding:10px;background:white;color:#111;font:16px sans-serif;overflow-wrap:anywhere;text-decoration:underline'
      link.textContent='Review logo in Veloce · '+url.pathname.split('/').pop()
      link.href=origin+'/dashboard/settings#brand-logo='+encodeURIComponent(test.get('form'))+'&image='+encodeURIComponent(url.href)
      logos.append(link)
      if (seen.size===3) break
    }
    if (seen.size) status.after(logos)
  }
  if (review) {
    review.target='_blank'
    review.rel='noopener noreferrer'
    review.textContent='Preview colors in Veloce'
    review.style.cssText='display:inline-block;padding:12px;background:white;color:#111;font:16px sans-serif;text-decoration:underline'
  }
  if (sample) {
    sample.type='text'
    sample.readOnly=true
    sample.setAttribute('aria-label','Detected button and background colors')
    sample.style.cssText='display:block;max-width:100%;font:16px monospace;background:white;color:black;padding:8px'
    sample.addEventListener('click',()=>sample.select())
  }
  if (status) {
    status.setAttribute('role','status')
    status.style.cssText='background:#fff;color:#111;padding:12px;border:2px solid currentColor;font:16px/1.5 sans-serif'
    status.textContent='Veloce is checking this installation…'
    frame.before(status)
    timer=setTimeout(()=>{ status.textContent='Veloce could not confirm the form. Check the approved site address and republish the complete embed.' },8000)
  }
  let ready = false
  function color(value, fallback) {
    const rgb = /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/.exec(value)
    return rgb ? '#' + rgb.slice(1).map(x=>Number(x).toString(16).padStart(2,'0')).join('') : fallback
  }
  function fontGroup(stack) {
    for (const family of stack.toLowerCase().split(',').map(name=>name.trim().replace(/^(['"])(.*)\1$/, '$2'))) {
      if (['monospace','ui-monospace','courier','courier new','roboto mono','ibm plex mono','source code pro','sfmono-regular','consolas','menlo'].includes(family)) return 'monospace'
      if (['serif','ui-serif','georgia','times new roman','playfair display','merriweather','lora','source serif 4','libre baskerville','times','garamond'].includes(family)) return 'serif'
      if (['sans-serif','ui-sans-serif','system-ui','arial','helvetica','verdana','inter','montserrat','open sans','roboto'].includes(family)) return 'sans-serif'
    }
    return 'sans-serif'
  }
  // Transparent wrappers often sit between the form and a colored footer.
  // Never present a photo, gradient or translucent overlay as a solid swatch.
  function background() {
    for (let node = frame.parentElement; node; node = node.parentElement) {
      const style = getComputedStyle(node)
      if (style.backgroundImage !== 'none' || style.opacity !== '1') return null
      const fill = color(style.backgroundColor, null)
      if (fill) return fill
      if (!/^rgba\(.*,[ ]*0\)$/.test(style.backgroundColor)) return null
    }
    return null
  }
  function update() {
    if (!ready || !frame.isConnected) return
    action = findAction()
    const css = getComputedStyle(frame.parentElement)
    const surface = background()
    const button = action && getComputedStyle(action)
    const theme = {
      surface:surface || '#ffffff', ink:color(css.color,'#111111'),
      accent:color(button?.backgroundColor,'#222222'),
      font:fontGroup(css.fontFamily),
      radius:Math.max(0,Math.min(32,Math.round(parseFloat(button?.borderRadius)||0))),
    }
    frame.contentWindow.postMessage({type:'veloce.style.v1',id,theme},origin)
    if (status) {
      sample.remove()
      review.remove()
      logos.remove()
      const solid = style => style?.backgroundImage==='none' && style.opacity==='1'
        ? color(style.backgroundColor,null) : null
      const primary=solid(button)
      const secondary=surface
      appearance=theme.font+'-'+theme.radius
      palette=primary && secondary ? primary+' '+secondary : null
      ticket=crypto.randomUUID()
      frame.contentWindow.postMessage({type:'veloce.check.v1',id,ticket},origin)
    }
  }
  function receive(e) {
    if (e.source!==frame.contentWindow || e.origin!==origin) return
    if (status && ticket && e.data?.type==='veloce.result.v1' && e.data.id===id && e.data.ticket===ticket) {
      clearTimeout(timer)
      ticket=null
      const visible=frame.getBoundingClientRect()
      status.textContent=visible.width<1 || visible.height<1 || getComputedStyle(frame).visibility==='hidden'
        ? 'Veloce found a hidden frame. Check the page layout.'
        : e.data.matched===true
          ? 'Veloce found the form. Button color and corners match the applied settings. No signup was sent by this check.'
          : 'Veloce reached the form but could not confirm the button styling. Check the preview and republish.'
      if (e.data.matched===true && visible.width>=1 && visible.height>=1 && getComputedStyle(frame).visibility!=='hidden') {
        showLogos()
        if (palette) {
          status.textContent+=' Signed-in owners can preview these colors in Settings or copy both values manually.'
          sample.value=palette
          review.href=origin+'/dashboard/settings#brand-colors='+palette.replaceAll('#','').replace(' ','-')+'-'+appearance
          status.after(sample,review)
        } else {
          status.textContent+=' To import colors, use a solid button and section background.'
        }
      }
    }
    if (e.data?.type==='veloce.ready.v1' && e.data.id===id) {
      ready=true
      update()
    }
    if (e.data?.type==='veloce:height' && Number.isFinite(e.data.height)) {
      frame.style.height=Math.min(6000,Math.max(120,Math.ceil(e.data.height)))+'px'
    }
  }
  const scheme = window.matchMedia?.('(prefers-color-scheme: dark)')
  scheme?.addEventListener?.('change',update)
  const observer = new MutationObserver(records => {
    if (!frame.isConnected) return
    if (records.some(({target,type}) => type === 'attributes' &&
      (target === action || target !== frame && target.contains(frame))) ||
      findAction() !== action) update()
  })
  const attributeFilter = ['style','class','data-theme','data-color-scheme','hidden','data-veloce-accent']
  observer.observe(section,{subtree:true,childList:true,attributes:true,attributeFilter})
  for (let element = section.parentElement; element; element = element.parentElement) {
    observer.observe(element,{attributes:true,attributeFilter})
  }
  const removal = new MutationObserver(()=>{
    if (frame.isConnected) return
    scheme?.removeEventListener?.('change',update)
    observer.disconnect()
    removal.disconnect()
    clearTimeout(timer)
    status?.remove()
    sample?.remove()
    review?.remove()
    logos?.remove()
    window.removeEventListener('message',receive)
    window.removeEventListener('resize',update)
    section.removeEventListener('transitionend',update)
  })
  removal.observe(document.documentElement,{childList:true,subtree:true})
  window.addEventListener('message',receive)
  window.addEventListener('resize',update)
  section.addEventListener('transitionend',update)
  frame.contentWindow.postMessage({type:'veloce.probe.v1',id},origin)
})()

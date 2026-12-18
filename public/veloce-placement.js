// Scoped to the iframe immediately preceding this script.
;(() => {
  const script = document.currentScript
  const frame = script?.previousElementSibling
  const id = script?.dataset.placement
  if (!(frame instanceof HTMLIFrameElement) || !id) return
  const origin = new URL(script.src).origin
  if (new URL(frame.src).origin !== origin) return
  const section = frame.closest('section,article') || frame.parentElement
  const action = section.querySelector('button,[data-veloce-accent]')
  let ready = false
  function color(value, fallback) {
    const rgb = /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/.exec(value)
    return rgb ? '#' + rgb.slice(1).map(x=>Number(x).toString(16).padStart(2,'0')).join('') : fallback
  }
  function update() {
    if (!ready || !frame.isConnected) return
    const css = getComputedStyle(section)
    const button = action && getComputedStyle(action)
    const theme = {
      surface:color(css.backgroundColor,'#ffffff'), ink:color(css.color,'#111111'),
      accent:color(button?.backgroundColor,'#222222'),
      font:/monospace/i.test(css.fontFamily) ? 'monospace' : /(?:^|,\s*)serif$/i.test(css.fontFamily) ? 'serif' : 'sans-serif',
      radius:Math.max(0,Math.min(32,Math.round(parseFloat(button?.borderRadius)||0))),
    }
    frame.contentWindow.postMessage({type:'veloce.style.v1',id,theme},origin)
  }
  function receive(e) {
    if (e.source!==frame.contentWindow || e.origin!==origin) return
    if (e.data?.type==='veloce.ready.v1' && e.data.id===id) {
      ready=true
      update()
    }
    if (e.data?.type==='veloce:height' && Number.isFinite(e.data.height)) {
      frame.style.height=Math.min(6000,Math.max(120,Math.ceil(e.data.height)))+'px'
    }
  }
  const observer = new MutationObserver(update)
  for (const element of [section,action]) {
    if (element) observer.observe(element,{attributes:true,attributeFilter:['style','class']})
  }
  const removal = new MutationObserver(()=>{
    if (frame.isConnected) return
    observer.disconnect()
    removal.disconnect()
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

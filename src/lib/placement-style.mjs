// Prototype only. Both origins and the placement ID must come from trusted
// configuration, never from an incoming message, referrer or query parameter.
function check(origin, id) {
  const url = new URL(origin)
  if (url.protocol !== 'https:' || url.origin !== origin || !/^[a-zA-Z0-9_-]{1,64}$/.test(id)) {
    throw new Error('Invalid placement configuration')
  }
}

function valid(t) {
  return t && typeof t === 'object' && !Array.isArray(t) &&
    Object.keys(t).length === 5 &&
    [t.surface,t.ink,t.accent].every(v => typeof v === 'string' && /^#[\da-f]{6}$/i.test(v)) &&
    ['serif','sans-serif','monospace'].includes(t.font) &&
    Number.isInteger(t.radius) && t.radius >= 0 && t.radius <= 32
}

function light(hex) {
  const [r,g,b] = [1,3,5].map(i => {
    const c = parseInt(hex.slice(i,i+2),16)/255
    return c <= 0.04045 ? c/12.92 : ((c+0.055)/1.055)**2.4
  })
  return 0.2126*r + 0.7152*g + 0.0722*b
}
function readable(bg, fg) {
  const a=light(bg), b=light(fg)
  if ((Math.max(a,b)+0.05)/(Math.min(a,b)+0.05) >= 4.5) return fg
  return a > 0.179 ? '#000000' : '#ffffff'
}
export function hostBridge(frame, origin, id, initial) {
  check(origin,id)
  let theme, ready=false, closed=false
  function send() {
    if (!closed && ready && theme) frame.contentWindow?.postMessage({type:'veloce.style.v1',id,theme},origin)
  }
  function update(next) {
    if (closed || !valid(next)) return false
    const {surface,ink,accent,font,radius}=next
    theme={surface,ink,accent,font,radius}
    send()
    return true
  }
  function receive(e) {
    if (e.origin!==origin || e.source!==frame.contentWindow || e.data?.id!==id || e.data?.type!=='veloce.ready.v1') return
    ready=true
    send()
  }
  update(initial)
  window.addEventListener('message',receive)
  return {update,close(){ closed=true; window.removeEventListener('message',receive) }}
}

export function listenForStyle(origin, id, override, apply) {
  check(origin,id)
  if (window.parent===window) return () => {}
  function receive(e) {
    if (e.origin===origin && e.source===window.parent && e.data?.type==='veloce.probe.v1' && e.data.id===id) {
      window.parent.postMessage({type:'veloce.ready.v1',id},origin)
      return
    }
    if (e.origin!==origin || e.source!==window.parent || e.data?.id!==id ||
        e.data?.type!=='veloce.style.v1' || Object.keys(e.data).length!==3 || !valid(e.data.theme)) return
    const {surface,ink,accent,font,radius}=e.data.theme
    const fill=typeof override==='string' && /^#[\da-f]{6}$/i.test(override) ? override : accent
    const text=readable(surface,ink)
    apply({surface,text,fill,font,radius,label:readable(fill,'#ffffff')})
  }
  window.addEventListener('message',receive)
  window.parent.postMessage({type:'veloce.ready.v1',id},origin)
  return () => window.removeEventListener('message',receive)
}

export function widgetBridge(root, action, origin, id, override) {
  return listenForStyle(origin,id,override,({surface,text,fill,font,radius})=>{
    Object.assign(root.style,{backgroundColor:surface,color:text,fontFamily:font})
    Object.assign(action.style,{backgroundColor:fill,color:readable(fill,'#ffffff'),
      borderRadius:radius+'px',border:'2px solid '+text,outlineColor:text,fontFamily:'inherit'})
  })
}

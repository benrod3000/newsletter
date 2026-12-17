// A read-only reporting loop. No polling while hidden, no overlapping
// refreshes, no catch-up burst. Never use for delivery or mutation jobs.
export function startVisiblePolling(task, intervalMs) {
  const controller = new AbortController()
  let timer
  let pending = null
  let lastFinished = null
  let initial = true
  const clear = () => { clearTimeout(timer); timer = undefined }
  function schedule() {
    clear()
    if (controller.signal.aborted || document.hidden || pending) return
    const delay = lastFinished === null ? 0 : Math.max(0, intervalMs - (Date.now() - lastFinished))
    timer = setTimeout(refresh, delay)
  }
  function refresh() {
    if (controller.signal.aborted || document.hidden) return
    if (pending) return pending
    clear()
    let started = false
    pending = Promise.resolve().then(() => {
      if (controller.signal.aborted || document.hidden) return
      started = true
      const first = initial
      initial = false
      return task(controller.signal, first)
    }).catch(() => {
      // The calling page owns its error display. A rejected read must not
      // stop scheduling subsequent visible refreshes.
    }).finally(() => {
      pending = null
      if (started) lastFinished = Date.now()
      schedule()
    })
    return pending
  }
  function onVisibility() {
    if (document.hidden) clear()
    else schedule()
  }
  document.addEventListener('visibilitychange', onVisibility)
  schedule()
  return {
    refresh,
    stop() {
      controller.abort()
      clear()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }
}

import {afterEach,beforeEach,describe,it,expect,vi} from 'vitest'
import {startVisiblePolling} from './visible-polling'
let hidden, descriptor, poll
function visibility(value){
  hidden=value
  document.dispatchEvent(new Event('visibilitychange'))
}
beforeEach(()=>{
  vi.useFakeTimers()
  hidden=false
  descriptor=Object.getOwnPropertyDescriptor(document,'hidden')
  Object.defineProperty(document,'hidden',{configurable:true,get:()=>hidden})
})
afterEach(()=>{
  poll?.stop();poll=null
  if(descriptor)Object.defineProperty(document,'hidden',descriptor)
  else delete document.hidden
  vi.useRealTimers()
})
describe('visible reporting polls',()=>{
  it('pauses while hidden and refreshes stale evidence once on return',async()=>{
    const task=vi.fn(async()=>{})
    poll=startVisiblePolling(task,60000)
    await vi.advanceTimersByTimeAsync(0)
    expect(task).toHaveBeenCalledTimes(1)
    expect(task.mock.calls[0][1]).toBe(true)
    visibility(true)
    await vi.advanceTimersByTimeAsync(600000)
    expect(task).toHaveBeenCalledTimes(1)
    visibility(false)
    await vi.advanceTimersByTimeAsync(0)
    expect(task).toHaveBeenCalledTimes(2)
    expect(task.mock.calls[1][1]).toBe(false)
    visibility(true);visibility(false)
    await vi.advanceTimersByTimeAsync(1000)
    expect(task).toHaveBeenCalledTimes(2)
  })
  it('coalesces manual refreshes, avoids overlapping requests and cancels on cleanup',async()=>{
    let resolve
    const task=vi.fn(()=>new Promise(r=>{resolve=r}))
    poll=startVisiblePolling(task,20000)
    await vi.advanceTimersByTimeAsync(0)
    const signal=task.mock.calls[0][0]
    expect(poll.refresh()).toBe(poll.refresh())
    await vi.advanceTimersByTimeAsync(80000)
    expect(task).toHaveBeenCalledTimes(1)
    poll.stop()
    expect(signal.aborted).toBe(true)
    resolve()
    await vi.advanceTimersByTimeAsync(60000)
    expect(task).toHaveBeenCalledTimes(1)
  })
  it('does not postpone a stale refresh skipped just before a tab becomes hidden',async()=>{
    const task=vi.fn(async()=>{})
    poll=startVisiblePolling(task,60000)
    await vi.advanceTimersByTimeAsync(0)
    visibility(true)
    await vi.advanceTimersByTimeAsync(600000)
    visibility(false)
    const pending=poll.refresh()
    visibility(true)
    await pending
    expect(task).toHaveBeenCalledTimes(1)
    visibility(false)
    await vi.advanceTimersByTimeAsync(0)
    expect(task).toHaveBeenCalledTimes(2)
  })
  it('starts only when visible and recovers after a rejected read',async()=>{
    visibility(true)
    const task=vi.fn().mockRejectedValueOnce(new Error('network')).mockResolvedValue(undefined)
    poll=startVisiblePolling(task,1000)
    await vi.advanceTimersByTimeAsync(5000)
    expect(task).not.toHaveBeenCalled()
    visibility(false)
    await vi.advanceTimersByTimeAsync(0)
    await vi.advanceTimersByTimeAsync(1000)
    expect(task).toHaveBeenCalledTimes(2)
  })
})

import {afterEach,expect,it,vi} from 'vitest'
afterEach(()=>{history.replaceState(null,'','/');vi.resetModules()})
it('removes callback details before routing and hands them to Settings once',async()=>{
  history.replaceState({key:'test'},'','/dashboard/settings#wp-link=state=fixture&code=a%2Bb%3D')
  const result=await import('./wordpress-return')
  expect(location.hash).toBe('')
  expect(history.state.key).toBe('test')
  expect(result.hasWordpressReturn()).toBe(true)
  expect(result.takeWordpressReturn()?.get('code')).toBe('a+b=')
  expect(result.takeWordpressReturn()).toBeNull()
})
it('leaves unrelated preview fragments intact',async()=>{
  history.replaceState(null,'','/dashboard/settings#brand-colors=ffffff-111111')
  const result=await import('./wordpress-return')
  expect(result.hasWordpressReturn()).toBe(false)
  expect(location.hash).toBe('#brand-colors=ffffff-111111')
})

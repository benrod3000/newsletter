import {randomBytes} from 'node:crypto'
import {pathToFileURL} from 'node:url'

export async function preflight(input,send=fetch) {
  const url=new URL(input)
  if(url.protocol!=='https:' || url.origin!==input || url.hostname.endsWith('.') || url.hostname==='newsletter.brod3000.com' ||
     url.hostname==='newsletter-core.vercel.app') throw new Error('Provide the exact HTTPS preview origin without a path or trailing slash.')
  const callback=url.origin+'/api/auth/wordpress/link'
  const state=randomBytes(32).toString('hex')
  const request=()=>({redirect:'manual',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(20000)})
  const response=await send(callback+'?error=access_denied&state='+state,request())
  if(response.status!==303 || response.headers.get('location')!==url.origin+'/dashboard/settings#wp-link=state='+state)
    throw new Error('Expected a same-origin cancellation redirect. Check preview access, routing and both origin settings.')
  if(!response.headers.get('cache-control')?.split(',').some(value=>value.trim().toLowerCase()==='no-store') ||
      response.headers.get('referrer-policy')!=='no-referrer' || response.headers.has('set-cookie'))
    throw new Error('Unexpected cache, referrer or cookie policy.')
  // A normal enabled callback also redirects. Confirm account actions are disabled.
  async function expectDisabled(endpoint,init) {
    const probe=await send(endpoint,{...request(),...init})
    if(probe.status!==200 || probe.headers.has('location') || probe.headers.has('set-cookie') ||
       probe.headers.get('content-type')?.split(';')[0].trim()!=='application/json' ||
       (await probe.json())?.status!=='disabled')
      throw new Error('Expected disabled account actions and code callbacks. Check the dashboard preflight flag.')
  }
  await expectDisabled(callback,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})
  await expectDisabled(callback+'?code=synthetic-preflight&state='+state,{method:'GET'})
  return callback
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  try {
    const callback=await preflight(process.argv[2])
    console.log('Callback check passed. Cancellation routing verified. Live linking remains untested.')
    console.log(callback)
  } catch(error) {
    console.error(error instanceof TypeError ? 'Invalid preview origin or network failure.' : error.message)
    process.exitCode=1
  }
}

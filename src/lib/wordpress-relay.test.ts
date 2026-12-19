// @vitest-environment node
import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import relay from '../../api/auth/wordpress/link'
const origin='https://dashboard.invalid',api='https://api.invalid',path='/api/auth/wordpress/link'
const cookie='__Host-veloce-wp='+'a'.repeat(64)
const network=vi.fn()
beforeEach(()=>{
  vi.stubGlobal('fetch',network)
  vi.stubEnv('WORDPRESS_LINK_ENABLED','true')
  vi.stubEnv('WORDPRESS_LINK_ORIGIN',origin)
  vi.stubEnv('WORDPRESS_LINK_API_ORIGIN',api)
})
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();network.mockReset()})
function post(source=origin){
  return relay.fetch(new Request(origin+path,{method:'POST',headers:{
    origin:source,authorization:'Bearer test','content-type':'application/json',
    cookie:'unrelated=secret; '+cookie+'; extra=private'
  },body:JSON.stringify({action:'begin'})}))
}
it('forwards only the application cookie and keeps the reply host-only',async()=>{
  network.mockResolvedValueOnce(Response.json({status:'redirect'},{headers:{'set-cookie':cookie+'; Path=/; Domain=api.invalid'}}))
  const response=await post()
  const [url,init]=network.mock.calls[0]
  expect(url.href).toBe(api+path)
  expect(init.headers).toEqual({origin,authorization:'Bearer test','content-type':'application/json',cookie})
  expect(init.redirect).toBe('manual')
  expect(response.headers.get('set-cookie')).toBe(cookie+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600')
  expect(response.headers.get('cache-control')).toContain('no-store')
})
it('does not forward dashboard credentials on callbacks or follow unexpected redirects',async()=>{
  const target=origin+'/dashboard/settings#wp-link=state=foo&code=test'
  const req=new Request(origin+path+'?state=foo&code=test&other=private',{headers:{cookie,authorization:'Bearer test'}})
  for(const location of ['https://other.invalid',target]){
    network.mockResolvedValueOnce(new Response(null,{status:303,headers:{location}}))
    const res=await relay.fetch(req)
    expect(res.headers.get('location')).toBe(location===target?target:null)
  }
  const [url,init]=network.mock.calls[0]
  expect(init.headers).toBeUndefined()
  expect(url.searchParams.has('other')).toBe(false)
})
it('fails closed on disabled or cross-origin requests and unexpected HTML',async()=>{
  expect(await (await post('https://different.invalid')).json()).toEqual({status:'rejected'})
  vi.stubEnv('WORDPRESS_LINK_ENABLED','false')
  expect(await (await post()).json()).toEqual({status:'disabled'})
  expect(network).not.toHaveBeenCalled()
  vi.stubEnv('WORDPRESS_LINK_ENABLED','true')
  network.mockResolvedValueOnce(new Response('<html>'))
  expect(await (await post()).json()).toEqual({status:'rejected'})
})

it('proves cancellation routing without secrets or credential forwarding',async()=>{
  const {preflight}=await import('../../scripts/wp-preflight.mjs')
  vi.stubEnv('WORDPRESS_LINK_ENABLED','false')
  vi.stubEnv('WORDPRESS_LINK_PREFLIGHT','true')
  network.mockImplementation(async url=>{
    const target=origin+'/dashboard/settings#wp-link=state='+url.searchParams.get('state')
    return new Response(null,{status:303,headers:{location:target}})
  })
  expect(await preflight(origin,(url,init)=>relay.fetch(new Request(url,init)))).toBe(origin+path)
  vi.stubEnv('WORDPRESS_LINK_ENABLED','true')
  expect(await (await post()).json()).toEqual({status:'disabled'})
  const callback=await relay.fetch(new Request(origin+path+'?error=access_denied&code=example'))
  expect(callback.headers.has('location')).toBe(false)
  expect(network).toHaveBeenCalledTimes(1)
})
it('refuses the production origin, a page fallback and wrong redirects',async()=>{
  const {preflight}=await import('../../scripts/wp-preflight.mjs')
  await expect(preflight('https://newsletter.brod3000.com',network)).rejects.toThrow()
  expect(network).not.toHaveBeenCalled()
  network.mockResolvedValueOnce(new Response('<html>'))
  await expect(preflight(origin,network)).rejects.toThrow()
  network.mockResolvedValueOnce(new Response(null,{status:303,headers:{location:'https://other.invalid'}}))
  await expect(preflight(origin,network)).rejects.toThrow()
})

it('fails preflight if a code callback is still active',async()=>{
  const {preflight}=await import('../../scripts/wp-preflight.mjs')
  await expect(preflight('https://newsletter.brod3000.com.',network)).rejects.toThrow()
  expect(network).not.toHaveBeenCalled()
  network.mockImplementation(async input=>{
    const query=new URL(input).searchParams
    if(query.has('error')) return new Response(null,{status:303,headers:{
      location:origin+'/dashboard/settings#wp-link=state='+query.get('state'),
      'cache-control':'private, no-store','referrer-policy':'no-referrer'
    }})
    if(query.has('code')) return new Response(null,{status:303,headers:{location:origin}})
    return Response.json({status:'disabled'})
  })
  await expect(preflight(origin,network)).rejects.toThrow(/code callbacks/)
  expect(network).toHaveBeenCalledTimes(3)
})

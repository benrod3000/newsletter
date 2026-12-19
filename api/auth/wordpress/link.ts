declare const process: {env:Record<string,string|undefined>}
// Keep the browser cookie on the dashboard origin. Never proxy arbitrary destinations.
const path='/api/auth/wordpress/link'
const headers={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'}
const reject=(status='rejected')=>Response.json({status},{headers})

export default {
  async fetch(request:Request):Promise<Response> {
    const origin=process.env.WORDPRESS_LINK_ORIGIN
    const api=process.env.WORDPRESS_LINK_API_ORIGIN
    const url=new URL(request.url)
    const dry=process.env.WORDPRESS_LINK_PREFLIGHT==='true'
    if(dry && (request.method!=='GET' || url.searchParams.get('error')!=='access_denied' ||
      url.searchParams.has('code') || url.searchParams.getAll('error').length!==1)) return reject('disabled')
    if((!dry && process.env.WORDPRESS_LINK_ENABLED!=='true') || !origin || !api ||
       url.origin!==origin || url.protocol!=='https:' || url.pathname!==path ||
       !URL.canParse(api) || new URL(api).origin!==api || !api.startsWith('https://') ||
       api===origin) return reject('disabled')
    const callback=request.method==='GET'
    const upstream=new URL(path,api)
    const init:RequestInit={method:request.method,redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(16000)}
    if(callback){
      for(const key of ['code','state','error']){
        for(const value of url.searchParams.getAll(key)) upstream.searchParams.append(key,value)
      }
    } else {
      const auth=request.headers.get('authorization')
      if(request.method!=='POST' || request.headers.get('origin')!==origin ||
        request.headers.get('content-type')?.split(';')[0].trim()!=='application/json' ||
        !auth?.startsWith('Bearer ')) return reject()
      const body=await request.text()
      if(body.length>8192) return reject()
      const cookie=request.headers.get('cookie')?.match(/(?:^|;\s*)(__Host-veloce-wp=[a-f0-9]{64})(?:;|$)/)?.[1]
      init.headers={origin,authorization:auth,'content-type':'application/json',...(cookie?{cookie}:{})}
      init.body=body
    }
    try {
      const result=await fetch(upstream,init)
      if(callback){
        const target=result.headers.get('location')
        if(result.status!==303 || !target?.startsWith(origin+'/dashboard/settings#wp-link=')) return reject()
        return new Response(null,{status:303,headers:{...headers,Location:target}})
      }
      if(result.status!==200 || !result.headers.get('content-type')?.includes('application/json')) return reject()
      const data=await result.json()
      const cookie=result.headers.get('set-cookie')
      const reply=Response.json(data,{headers})
      if(cookie){
        const match=/^__Host-veloce-wp=([a-f0-9]{64}|);/i.exec(cookie)
        if(!match) return reject()
        reply.headers.set('Set-Cookie','__Host-veloce-wp='+match[1]+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+(match[1]?'600':'0'))
      } else if(data?.status==='redirect') return reject()
      return reply
    } catch {return reject('unavailable')}
  },
}

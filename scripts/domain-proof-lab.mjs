// Offline prototype. Only a trusted backend could issue grants in production.
// The resolver, active owner lookup and time are simulated here.
import { randomBytes } from 'node:crypto'
import { isIP } from 'node:net'
import { test } from 'node:test'
import assert from 'node:assert/strict'

function lab(owner, resolve, now) {
  const pending = new Map()
  const key = ctx => JSON.stringify([ctx.workspace,ctx.form,ctx.placement,ctx.origin])
  function issue(ctx) {
    const {origin,workspace,form,placement}=ctx
    const url=new URL(origin)
    if (!owner(ctx) || ![workspace,form,placement].every(x=>typeof x==='string' && x.length>0) ||
        url.protocol!=='https:' || url.origin!==origin || url.port || isIP(url.hostname) ||
        !url.hostname.includes('.') || url.hostname.length>240 ||
        !url.hostname.split('.').every(x=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(x))) throw Error('invalid scope')
    const challenge={name:'_veloce.'+url.hostname,value:'veloce-site='+randomBytes(32).toString('hex'),expires:now()+900000}
    pending.set(key(ctx),challenge)
    return {...challenge}
  }
  async function verify(input) {
    const ctx={...input}
    const scope=key(ctx)
    const request=pending.get(scope)
    if (!request || !owner(ctx) || now()>=request.expires) return false
    try {
      const records=await resolve(request.name)
      if (!records.some(parts=>Array.isArray(parts) && parts.every(s=>typeof s==='string') && parts.join('')===request.value)) return false
    } catch { return false }
    if (pending.get(scope)!==request || !owner(ctx) || now()>=request.expires) return false
    pending.delete(scope)
    return {workspace:ctx.workspace,form:ctx.form,origin:ctx.origin,id:ctx.placement}
  }
  return {issue,verify}
}
const ctx={workspace:'label',form:'tee',placement:'hero',origin:'https://shop.example.invalid'}
test('only the scoped owner can request an exact HTTPS hostname',()=>{
  const api=lab(x=>x.workspace==='label',async()=>[],Date.now)
  for(const origin of ['http://shop.example.invalid','https://shop.example.invalid/path','https://user@shop.example.invalid','https://127.0.0.1','https://localhost','https://*.example.invalid','https://shop.example.invalid:8443']) {
    assert.throws(()=>api.issue({...ctx,origin}))
  }
  assert.throws(()=>api.issue({...ctx,workspace:'other'}))
})
test('scope, replacement, TXT chunks and concurrent one-time use',async()=>{
  let records=[]
  const api=lab(()=>true,async name=>name==='_veloce.shop.example.invalid'?records:[],Date.now)
  const old=api.issue(ctx)
  const current=api.issue(ctx)
  records=[[old.value],[current.value+'extra']]
  assert.equal(await api.verify(ctx),false)
  records=[[current.value.slice(0,20),current.value.slice(20)]]
  for(const field of Object.keys(ctx)) assert.equal(await api.verify({...ctx,[field]:'other'}),false)
  const results=await Promise.all([api.verify(ctx),api.verify(ctx)])
  assert.equal(results.filter(Boolean).length,1)
  assert.equal(await api.verify(ctx),false)
})
test('resolver failure, expiry and ownership loss during lookup fail closed',async()=>{
  for(const reason of ['failure','expiry','role','replaced']){
    let now=0,owner=true
    const api=lab(()=>owner,async()=>{
      if(reason==='failure') throw Error('unavailable')
      if(reason==='expiry') now=900000
      if(reason==='role') owner=false
      if(reason==='replaced') api.issue(ctx)
      return [[challenge.value]]
    },()=>now)
    const challenge=api.issue(ctx)
    assert.equal(await api.verify(ctx),false)
  }
})

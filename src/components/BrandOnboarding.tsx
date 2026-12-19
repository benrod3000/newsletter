import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { brandingAPI } from '../lib/api'
import { brandTheme, headerStyle } from '../lib/brand-profile'
import CaptureFormView from './CaptureFormView'

type Props={workspaceId:string;name?:string;owner:boolean}
type Profile={colors:unknown;sender:string;logo:string}
function logoUrl(value:unknown) {
  if (typeof value!=='string') return ''
  try {
    const url=new URL(value)
    return url.protocol==='https:' && !url.username && !url.password ? url.href : ''
  } catch {return ''}
}

export default function BrandOnboarding({workspaceId,name,owner}:Props) {
  const [profile,setProfile]=useState<Profile>()
  const [retry,setRetry]=useState(0)
  const [failed,setFailed]=useState(false)
  const [headline,setHeadline]=useState('')
  const [hidden,setHidden]=useState(false)
  const [showLogo,setShowLogo]=useState(false)
  const [badLogo,setBadLogo]=useState(false)
  useEffect(()=>{
    let current=true
    async function read() {
      try {
        const {data}=await brandingAPI.get(workspaceId)
        const raw:unknown=data?.data
        if (!raw || typeof raw!=='object' || Array.isArray(raw)) throw new Error()
        if (current) setProfile({
          colors:'brand_colors' in raw ? raw.brand_colors : null,
          sender:'sender_name' in raw && typeof raw.sender_name==='string' ? raw.sender_name.trim() : '',
          logo:logoUrl('logo_url' in raw ? raw.logo_url : null),
        })
      } catch { if (current) setFailed(true) }
    }
    void read()
    return ()=>{current=false}
  },[workspaceId,retry])
  if (hidden) return <button type="button" className="underline text-sm min-h-11" onClick={()=>setHidden(false)}>Show brand previews</button>
  if (failed) return <p role="status">Brand previews unavailable. <button type="button" className="underline min-h-11" onClick={()=>{setFailed(false);setRetry(n=>n+1)}}>Retry previews</button></p>
  if (!profile) return <p role="status">Loading brand previews…</p>
  const saved=brandTheme(profile.colors)
  const theme=saved ?? brandTheme({primary:'#f5e642',secondary:'#18181b'})!
  const brand=profile.sender || name?.trim() || 'Your workspace'
  const title=headline.trim() || 'News from '+brand
  const widget={type:'newsletter',styles:theme,headline:title,button_text:'Subscribe',collect_location:false,
    fields:{email:{required:true}},description:'Get the latest updates by email.'}
  const logo=showLogo && !badLogo && profile.logo ? <img src={profile.logo} alt={brand} referrerPolicy="no-referrer" className="max-w-full max-h-14 mx-auto my-3" onError={()=>setBadLogo(true)}/> : null
  return <section aria-label="Brand previews" className="bg-white border border-neutral-200 p-4 space-y-4 break-words">
    <div className="flex justify-between items-center gap-2">
      <h2 className="font-heading text-2xl">Your first broadcast and signup forms</h2>
      <button type="button" className="underline min-h-11 text-sm" onClick={()=>setHidden(true)}>Hide previews</button>
    </div>
    <p className="text-sm">{saved?'Using workspace colors.':'Using sample colors.'} These examples stay here. They won’t create drafts, send mail or collect signups.</p>
    <label className="block text-sm font-bold">Try a headline
      <input className="block border border-neutral-300 w-full p-3 mt-1 font-normal" maxLength={100} placeholder={'News from '+brand} value={headline} onChange={e=>setHeadline(e.target.value)}/>
    </label>
    {profile.logo && !badLogo && <label className="block text-sm"><input type="checkbox" checked={showLogo} onChange={e=>setShowLogo(e.target.checked)}/> Preview workspace logo</label>}
    {badLogo && <p role="status">Logo unavailable. Showing text only.</p>}
    <div className="grid gap-4 xl:grid-cols-3">
      <article className="min-w-0 space-y-2">
        <h3 className="font-bold">Newsletter</h3>
        <div className="border border-neutral-200">
          {logo}
          <div style={headerStyle(theme)}>{title}</div>
          <div className="space-y-4 p-4 text-sm">
            <p>Thanks for joining us. Here’s a first look at what’s coming up at {brand}.</p>
            <span className="inline-block px-5 py-3 font-bold" style={{backgroundColor:theme.primary_color,color:theme.button_text_color,fontFamily:theme.appearance?.font,borderRadius:theme.appearance?.radius}}>Read more</span>
          </div>
        </div>
      </article>
      <article className="min-w-0 space-y-2">
        <h3 className="font-bold">Embedded signup form</h3>
        <div className="border p-3 space-y-3">
          <p className="font-bold">{title}</p>
          <div inert><CaptureFormView preview widget={{...widget,size:'small'}}/></div>
        </div>
      </article>
      <article className="min-w-0 space-y-2">
        <h3 className="font-bold">Hosted subscription page</h3>
        <div className="border p-2">
          {logo || <p className="text-center py-3 font-bold">{brand}</p>}
          <div inert><CaptureFormView preview widget={{...widget,size:'medium'}}/></div>
        </div>
      </article>
    </div>
    <div className="flex flex-wrap gap-4 text-sm font-bold underline">
      {owner && <Link to="/dashboard/settings">Edit branding</Link>}
      <Link to="/dashboard/campaigns">Open broadcasts</Link>
      <Link to="/dashboard/widgets">Open Capture Forms</Link>
    </div>
  </section>
}

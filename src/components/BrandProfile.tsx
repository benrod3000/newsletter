import { useState } from 'react'
import { brandingAPI } from '../lib/api'
import { brandTheme } from '../lib/brand-profile'

type Theme = NonNullable<ReturnType<typeof brandTheme>>

function Sample({theme,form}:{theme:Theme;form:boolean}) {
  return <div className="p-4 space-y-3 min-w-0" style={{backgroundColor:theme.bg_color,color:theme.text_color}}>
    <div className="uppercase tracking-widest text-xs">{form?'Signup form':'Newsletter'}</div>
    <div className="text-xl font-bold">{form?'Get show alerts':'Next stop, Los Angeles'}</div>
    {form ? <div className="p-2 text-sm border" style={{borderColor:theme.border_color}}>Email address</div>
      : <p className="text-sm">We’re back in town this Friday. Doors open at 7.</p>}
    <span className="inline-block px-4 py-2 text-sm font-bold" style={{backgroundColor:theme.primary_color,color:theme.button_text_color}}>
      {form?'Sign up':'See dates'}
    </span>
  </div>
}

export function BrandPreview({colors}:{colors:unknown}) {
  const theme=brandTheme(colors)
  if (!theme) return <p role="status">Enter two valid hex colors to preview your brand.</p>
  return <section aria-label="Brand profile preview" className="space-y-3">
    <h3 className="font-bold">Brand profile preview</h3>
    <div className="grid sm:grid-cols-2 gap-3"><Sample theme={theme} form={false}/><Sample theme={theme} form/></div>
    <p className="text-sm">Primary sets the button color. Secondary sets the background. Text automatically switches between black and white for readability. These samples don’t change existing forms or emails.</p>
  </section>
}

export function BrandPreset({workspaceId,apply}:{workspaceId:string;apply:(theme:Theme)=>void}) {
  const [theme,setTheme]=useState<Theme|null>(null)
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  async function preview() {
    setBusy(true)
    setMessage('')
    try {
      const {data}=await brandingAPI.get(workspaceId)
      const profile:unknown=data?.data
      const next=brandTheme(profile && typeof profile==='object' && 'brand_colors' in profile && profile.brand_colors)
      setTheme(next)
      if (!next) setMessage('Save both brand colors in Settings before using this theme.')
    } catch {
      setMessage('Could not load brand colors. Try again or choose another theme.')
    } finally { setBusy(false) }
  }
  return <div className="mt-2 space-y-2">
    {theme ? <>
      <Sample theme={theme} form/>
      <button type="button" className="min-h-11 px-3 font-bold bg-brutal-yellow" onClick={()=>{
        apply(theme)
        setTheme(null)
        setMessage('Brand colors applied to this draft.')
      }}>Apply brand colors</button>
      <button type="button" className="min-h-11 px-3 underline" onClick={()=>setTheme(null)}>Dismiss preview</button>
    </> : <button type="button" disabled={busy} className="min-h-11 font-bold underline" onClick={preview}>
      {busy?'Loading colors…':'Preview workspace colors'}
    </button>}
    {message && <p role="status" className="text-sm">{message}</p>}
  </div>
}

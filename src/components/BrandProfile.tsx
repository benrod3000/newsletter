import { useState, useEffect, useRef } from 'react'
import { brandingAPI } from '../lib/api'
import { brandTheme } from '../lib/brand-profile'

type Theme = NonNullable<ReturnType<typeof brandTheme>>

type Appearance = {font:'serif'|'sans-serif'|'monospace';radius:number}
function Sample({theme,form,appearance}:{theme:Theme;form:boolean;appearance?:Appearance}) {
  return <div className="p-4 space-y-3 min-w-0" style={{fontFamily:appearance?.font,backgroundColor:theme.bg_color,color:theme.text_color}}>
    <div className="uppercase tracking-widest text-xs">{form?'Signup form':'Newsletter'}</div>
    <div className="text-xl font-bold">{form?'Get show alerts':'Next stop, Los Angeles'}</div>
    {form ? <div className="p-2 text-sm border" style={{borderColor:theme.border_color}}>Email address</div>
      : <p className="text-sm">We’re back in town this Friday. Doors open at 7.</p>}
    <span className="inline-block px-4 py-2 text-sm font-bold" style={{borderRadius:appearance?.radius,backgroundColor:theme.primary_color,color:theme.button_text_color}}>
      {form?'Sign up':'See dates'}
    </span>
  </div>
}

export function BrandPreview({colors,appearance}:{colors:unknown;appearance?:Appearance}) {
  const theme=brandTheme(colors)
  if (!theme) return <p role="status">Enter two valid hex colors to preview your brand.</p>
  return <section aria-label="Brand profile preview" className="space-y-3">
    <h3 className="font-bold">Brand profile preview</h3>
    <div className="grid sm:grid-cols-2 gap-3"><Sample theme={theme} appearance={appearance} form={false}/><Sample theme={theme} appearance={appearance} form/></div>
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

type Palette = {primary:string;secondary:string}

export function ImportSiteColors({onApply}:{onApply:(colors:Palette)=>void}) {
  // An incoming link is an editable suggestion, never proof of site ownership.
  const [{suggestion,appearance}]=useState<{suggestion:string;appearance?:Appearance}>(()=>{
    const parts=/^#brand-colors=([a-f0-9]{6})-([a-f0-9]{6})(?:-(serif|sans-serif|monospace)-([0-9]|[12][0-9]|3[0-2]))?$/.exec(window.location.hash.toLowerCase())
    if (!parts) return {suggestion:''}
    const font=parts[3]
    return {
      suggestion:'#'+parts[1]+' #'+parts[2],
      appearance:font==='serif'||font==='sans-serif'||font==='monospace' ? {font,radius:Number(parts[4])} : undefined,
    }
  })
  const [pair,setPair]=useState(suggestion)
  const panel=useRef<HTMLDetailsElement>(null)
  useEffect(()=>{
    if (!suggestion || !panel.current) return
    panel.current.open=true
    panel.current.querySelector('summary')?.focus()
    window.history.replaceState(window.history.state,'',window.location.pathname+window.location.search)
  },[suggestion])
  const [applied,setApplied]=useState(false)
  const match=/^(#[0-9a-f]{6})\s+(#[0-9a-f]{6})$/i.exec(pair.trim())
  const colors=match ? {primary:match[1],secondary:match[2]} : null
  return <details ref={panel} className="space-y-3">
    <summary className="font-bold cursor-pointer">Import site colors</summary>
    <p className="text-sm">Run Test my installation on an approved site. Copy the two colors shown above the form, or enter a button and background color manually.</p>
    {suggestion && pair===suggestion && <p className="text-sm">These colors came from a link. Check the preview and your current workspace before applying them.</p>}
    <label className="block text-sm">Button and background colors
      <input value={pair} maxLength={48} placeholder="#123456 #fffaf0" autoComplete="off"
        className="block w-full p-3 border border-neutral-400 font-mono"
        onChange={event=>{setPair(event.target.value);setApplied(false)}}/>
    </label>
    {pair && !colors && <p role="alert">Enter two six-digit hex colors separated by a space.</p>}
    {colors && <>
      {appearance && <p className="text-sm">Previewing {appearance.font} type and a {appearance.radius}px button radius. The font is an approximation. Only colors will be saved.</p>}
      <BrandPreview colors={colors} appearance={appearance}/>
      <button type="button" className="min-h-11 px-3 font-bold bg-brutal-yellow"
        onClick={()=>{onApply(colors);setPair('');setApplied(true)}}>Use these colors</button>
      <button type="button" className="min-h-11 px-3 underline" onClick={()=>setPair('')}>Clear preview</button>
    </>}
    {applied && <p role="status">Colors added to your draft. Review your changes before selecting Save Branding.</p>}
  </details>
}

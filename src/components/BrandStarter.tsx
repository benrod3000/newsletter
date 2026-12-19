import { useState } from 'react'
import { Node, type Editor } from '@tiptap/react'
import { brandingAPI } from '../lib/api'
import { brandTheme } from '../lib/brand-profile'

type Theme = NonNullable<ReturnType<typeof brandTheme>>

function headerStyle(theme:Theme) {
  return {
    backgroundColor:theme.bg_color, color:theme.text_color,
    borderTop:'6px solid '+theme.primary_color,
    padding:'24px', fontFamily:theme.appearance?.font ?? 'sans-serif',
    fontSize:'28px', lineHeight:'1.2', fontWeight:'700', margin:'0',
  }
}

// Rebuild the inline style from bounded values on every HTML round trip.
export const BrandHeader=Node.create({
  name:'brandHeader', group:'block', content:'text*', marks:'', defining:true,
  addAttributes() {
    return {
      primary:{default:null,parseHTML:el=>el.getAttribute('data-primary')},
      secondary:{default:null,parseHTML:el=>el.getAttribute('data-secondary')},
      font:{default:null,parseHTML:el=>el.getAttribute('data-font')},
    }
  },
  parseHTML(){return [{tag:'h1[data-veloce-header]',priority:100}]},
  renderHTML({node}) {
    const {primary,secondary,font}=node.attrs
    const theme=brandTheme({primary,secondary,appearance:{font,radius:0}})
    if (!theme) return ['h1',{},0]
    const style=Object.entries(headerStyle(theme)).map(([key,value])=>
      key.replace(/[A-Z]/g,c=>'-'+c.toLowerCase())+':'+value).join(';')
    return ['h1',{'data-veloce-header':'1','data-primary':theme.primary_color,
      'data-secondary':theme.bg_color,'data-font':theme.appearance?.font ?? 'sans-serif',style},0]
  },
})

export function startBroadcast(editor:Editor,theme:Theme,title:string) {
  if (editor.isDestroyed || !editor.isEditable || !editor.isEmpty || !title.trim()) return false
  return editor.commands.setContent({type:'doc',content:[
    {type:'brandHeader',attrs:{primary:theme.primary_color,secondary:theme.bg_color,
      font:theme.appearance?.font ?? 'sans-serif'},content:[{type:'text',text:title.trim()}]},
    {type:'paragraph'},
  ]},{emitUpdate:true})
}

export default function BrandStarter({workspaceId,editor}:{workspaceId:string;editor:Editor}) {
  const [theme,setTheme]=useState<Theme|null>(null)
  const [title,setTitle]=useState('')
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  async function load() {
    setBusy(true)
    setMessage('')
    try {
      const {data}=await brandingAPI.get(workspaceId)
      const profile:unknown=data?.data
      const next=brandTheme(profile && typeof profile==='object' && 'brand_colors' in profile && profile.brand_colors)
      if (!next) setMessage('Save your brand colors in Settings to use a branded header.')
      setTheme(next)
    } catch { setMessage('Could not load branding. Try again or start writing below.') }
    finally { setBusy(false) }
  }
  return <div className="border-b border-neutral-200 p-3 text-sm space-y-2">
    {!theme ? <button type="button" className="font-bold underline min-h-11" disabled={busy} onClick={load}>
      {busy?'Loading brand…':'Start with a branded headline'}
    </button> : <>
      <label className="block">Newsletter headline
        <input className="block w-full p-2 border border-neutral-400" maxLength={160} value={title}
          onChange={e=>setTitle(e.target.value)} placeholder="Next stop, Los Angeles"/>
      </label>
      <div style={headerStyle(theme)} className="break-words">{title.trim() || 'Your headline'}</div>
      <button type="button" className="min-h-11 bg-brutal-yellow px-3 font-bold" disabled={!title.trim()}
        onClick={()=>{if (!startBroadcast(editor,theme,title)) setMessage('Start with an empty editable draft.')}}>Add headline to draft</button>
      <button type="button" className="min-h-11 px-3 underline" onClick={()=>setTheme(null)}>Dismiss preview</button>
    </>}
    {message && <p role="status">{message}</p>}
  </div>
}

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

const templates={
  Announcement:{fields:['What’s new','What happens next'],cta:'Read more'},
  Event:{fields:['Event description','Date and time','Venue and city'],cta:'Get tickets'},
  Product:{fields:['Product description','Price','Availability'],cta:'Shop now'},
}
type Kind=keyof typeof templates
type Copy={kind:Kind;lines:string[];label:string;url:string}
function destination(input:string) {
  try {
    const url=new URL(input)
    return url.protocol==='https:' && !url.username && !url.password ? url.href : ''
  } catch {return ''}
}
function valid(copy:Copy) {
  return copy.lines.length===templates[copy.kind].fields.length && copy.lines.every(line=>line.trim()) &&
    !!copy.label.trim() && !!destination(copy.url)
}
export function startBroadcast(editor:Editor,theme:Theme,title:string,copy?:Copy) {
  if (copy && !valid(copy)) return false
  const font=theme.appearance?.font ?? 'sans-serif'
  const radius=theme.appearance?.radius ?? 0
  const body=copy ? [
    ...copy.lines.map((line,index)=>({type:'paragraph',content:[
      ...line.trim().split('\n').flatMap((part,i)=>[
        ...(i?[{type:'hardBreak'}]:[]),
        ...(part?[{type:'text',text:part,marks:index===1 && copy.kind!=='Announcement'?[{type:'bold'}]:[]}]:[]),
      ]),
    ]})),
    {type:'paragraph',content:[{type:'text',text:copy.label.trim(),marks:[{
      type:'link',attrs:{href:destination(copy.url),brandButton:[theme.primary_color,font,radius].join(':')},
    }]}]},
  ] : []
  if (editor.isDestroyed || !editor.isEditable || !editor.isEmpty || !title.trim()) return false
  return editor.commands.setContent({type:'doc',content:[
    {type:'brandHeader',attrs:{primary:theme.primary_color,secondary:theme.bg_color,
      font:theme.appearance?.font ?? 'sans-serif'},content:[{type:'text',text:title.trim()}]},
    ...body,
    {type:'paragraph'},
  ]},{emitUpdate:true})
}

export default function BrandStarter({workspaceId,editor}:{workspaceId:string;editor:Editor}) {
  const [theme,setTheme]=useState<Theme|null>(null)
  const [title,setTitle]=useState('')
  const [kind,setKind]=useState<Kind|''>('')
  const [drafts,setDrafts]=useState<Partial<Record<Kind,Copy>>>({})
  const copy:Copy|undefined=kind ? drafts[kind] ?? {
    kind,lines:templates[kind].fields.map(()=>''),label:templates[kind].cta,url:'',
  } : undefined
  function update(next:Copy) {
    setDrafts(prev=>({...prev,[next.kind]:next}))
  }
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
      {busy?'Loading brand…':'Start with a branded headline or template'}
    </button> : <>
      <label className="block">Newsletter layout
        <select className="block p-2 border w-full" value={kind} onChange={e=>setKind(e.target.value as Kind|'')}>
          <option value="">Headline only</option>
          {Object.keys(templates).map(name=><option key={name}>{name}</option>)}
        </select>
      </label>
      <label className="block">Newsletter headline
        <input className="block w-full p-2 border border-neutral-400" maxLength={160} value={title}
          onChange={e=>setTitle(e.target.value)} placeholder="Next stop, Los Angeles"/>
      </label>
      {copy && <div className="grid gap-3">
        {templates[copy.kind].fields.map((field,i)=><label key={field}>{field}
          <textarea className="block border p-2 w-full" rows={i?1:3} value={copy.lines[i]} maxLength={i?240:1600}
            onChange={e=>update({...copy,lines:copy.lines.map((line,j)=>j===i?e.target.value:line)})}/>
        </label>)}
        <label>Button text<input className="block border p-2 w-full" value={copy.label} maxLength={80} onChange={e=>update({...copy,label:e.target.value})}/></label>
        <label>Button destination<input type="url" className="block border p-2 w-full" placeholder="https://" value={copy.url} onChange={e=>update({...copy,url:e.target.value})}/></label>
        {copy.url && !destination(copy.url) && <p role="alert">Use a full HTTPS address without login details.</p>}
        <strong>Preview</strong>
      </div>}
      <div style={headerStyle(theme)} className="break-words">{title.trim() || 'Your headline'}</div>
      {copy && <div className="space-y-3 p-4 break-words bg-white text-black">
        {copy.lines.map((line,i)=><p key={i} className={i===1 && copy.kind!=='Announcement'?'font-bold whitespace-pre-line':'whitespace-pre-line'}>{line}</p>)}
        <span className="inline-block font-bold px-5 py-3" style={{backgroundColor:theme.primary_color,color:theme.button_text_color,
          fontFamily:theme.appearance?.font ?? 'sans-serif',borderRadius:theme.appearance?.radius ?? 0}}>{copy.label}</span>
      </div>}
      <button type="button" className="min-h-11 bg-brutal-yellow px-3 font-bold" disabled={!title.trim() || (!!copy && !valid(copy))}
        onClick={()=>{if (!startBroadcast(editor,theme,title,copy)) setMessage('Start with an empty editable draft.')}}>{copy?'Add template to draft':'Add headline to draft'}</button>
      <button type="button" className="min-h-11 px-3 underline" onClick={()=>setTheme(null)}>Dismiss preview</button>
    </>}
    {message && <p role="status">{message}</p>}
  </div>
}

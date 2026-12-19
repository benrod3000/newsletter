import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { widgetsAPI } from '../lib/api'
import PlacementInstall from './PlacementInstall'

type Form={id:string;name:string}
const limit=5
export default function Integrations({workspaceId,editBrand}:{workspaceId:string;editBrand:()=>void}) {
  const [forms,setForms]=useState<Form[]>([])
  const [status,setStatus]=useState('loading')
  const [version,setVersion]=useState(0)
  const [search,setSearch]=useState('')
  const [page,setPage]=useState(0)
  useEffect(()=>{
    let current=true
    async function load() {
      try {
        const {data}=await widgetsAPI.list(workspaceId)
        const rows:unknown='widgets' in data ? data.widgets : null
        if (!Array.isArray(rows) || rows.some(row=>typeof row?.id!=='string'||!row.id)) throw new Error()
        if (!current) return
        setForms(rows.map(row=>({id:row.id,name:typeof row.name==='string' && row.name.trim()?row.name:'Untitled form'})))
        setStatus('ready')
      } catch { if(current) setStatus('failed') }
    }
    void load()
    return ()=>{current=false}
  },[workspaceId,version])
  const matches=forms.filter(form=>form.name.toLowerCase().includes(search.trim().toLowerCase()))
  const start=page*limit
  return <section aria-label="Integrations" className="space-y-5 bg-white p-4 border border-neutral-200">
    <header className="space-y-2">
      <h2 className="text-2xl font-heading">Website approvals</h2>
      <p className="text-sm">Each approval lets one website match a form to its styling for 30 days. It grants no access to site administration or customer records.</p>
      <div className="flex gap-4 flex-wrap text-sm font-bold underline">
        <Link to="/dashboard/widgets">Install a Capture Form</Link>
        <button type="button" onClick={editBrand}>Review branding</button>
        <button type="button" disabled={status==='loading'} onClick={()=>{setPage(0);setStatus('loading');setVersion(v=>v+1)}}>Refresh approvals</button>
      </div>
    </header>
    {status==='loading' && <p role="status">Loading forms…</p>}
    {status==='failed' && <p role="alert">Could not load forms. Refresh approvals to try again.</p>}
    {status==='ready' && (!forms.length ? <p>Create a Capture Form to manage website approvals here.</p> : <>
      <label className="block text-sm">Find a form
        <input type="search" value={search} onChange={e=>{setSearch(e.target.value);setPage(0)}} className="block w-full p-3 border mt-1"/>
      </label>
      {!matches.length && <p role="status">No matching forms.</p>}
      {matches.slice(start,start+limit).map(form=><article key={form.id} className="break-words">
        <h3 className="font-bold mb-2">{form.name}</h3>
        <PlacementInstall summary owner workspaceId={workspaceId} widgetId={form.id}/>
      </article>)}
      {matches.length>limit && <div className="flex items-center justify-between gap-2">
        <button type="button" disabled={!page} onClick={()=>setPage(page-1)}>Previous</button>
        <span>{start+1}–{Math.min(start+limit,matches.length)} of {matches.length}</span>
        <button type="button" disabled={start+limit>=matches.length} onClick={()=>setPage(page+1)}>Next</button>
      </div>}
    </>)}
    <div className="border-t pt-4 space-y-2 text-sm">
      <h3 className="font-bold">Platform connections</h3>
      <p>Shopify, WordPress and Squarespace support guided installation. Direct account connections are planned.</p>
      <p>Brand updates are manual. Run the installation check on an approved page, then review suggested changes before saving.</p>
    </div>
  </section>
}

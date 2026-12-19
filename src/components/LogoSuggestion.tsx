import { useEffect, useState } from 'react'
import { widgetsAPI } from '../lib/api'

function readSuggestion() {
  const match=/^#brand-logo=([a-zA-Z0-9_-]{1,100})&image=([^&]{1,3072})$/.exec(window.location.hash)
  if (!match) return null
  try {
    const url=new URL(decodeURIComponent(match[2]))
    if (url.protocol!=='https:' || url.username || url.password || url.href.length>1024 ||
        /[?#]/.test(url.href) || !/\.(png|jpe?g|webp|gif|svg)$/i.test(url.pathname)) return null
    return {form:match[1],url}
  } catch { return null }
}

export default function LogoSuggestion({workspaceId,apply}:{workspaceId:string;apply:(url:string)=>void}) {
  const [candidate]=useState(readSuggestion)
  const [step,setStep]=useState('checking')
  useEffect(()=>{
    if (!candidate) return
    let current=true
    window.history.replaceState(window.history.state,'',window.location.pathname+window.location.search)
    async function check() {
      if (!candidate) return
      try {
        const {data}=await widgetsAPI.placement(workspaceId,candidate.form,'status')
        const approved=data.status==='ready' && data.data?.enabled===true && data.data.origin===candidate.url.origin
        if (current) setStep(approved?'review':'blocked')
      } catch { if (current) setStep('blocked') }
    }
    void check()
    return ()=>{current=false}
  },[candidate,workspaceId])
  if (!candidate || step==='dismissed') return null
  return <section aria-label="Suggested logo" className="mb-4 border-2 border-brutal-fg p-4 space-y-2 text-sm">
    <h3 className="font-bold">Suggested logo</h3>
    {step==='checking' && <p role="status">Checking site approval…</p>}
    {step==='blocked' && <p role="status">Could not confirm the site for this workspace. Run the installation check again.</p>}
    {step==='applied' && <p role="status">Logo added to the draft. Review it before selecting Save Branding.</p>}
    {['review','loading','ready','failed'].includes(step) && <>
      <p className="break-all">{candidate.url.href}</p>
      {step==='failed' && <p role="alert">The image could not load. Check the URL or choose another logo.</p>}
      {['review','failed'].includes(step) && <button type="button" className="underline min-h-11" onClick={()=>setStep('loading')}>Load logo preview</button>}
      {['loading','ready'].includes(step) && <img className="max-h-24 max-w-full" referrerPolicy="no-referrer" src={candidate.url.href} alt="Suggested website logo" onLoad={()=>setStep('ready')} onError={()=>setStep('failed')}/>}
      {step==='ready' && <button type="button" className="bg-brutal-yellow min-h-11 px-3 font-bold" onClick={()=>{apply(candidate.url.href);setStep('applied')}}>Use this logo</button>}
    </>}
    <button type="button" className="underline min-h-11 px-3" onClick={()=>setStep('dismissed')}>Dismiss suggestion</button>
  </section>
}

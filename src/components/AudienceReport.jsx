import { useState } from 'react'
import { FileText } from 'lucide-react'
import { buildAudienceReport, renderPrintReport } from '../lib/audience-report'

export function PrintEvidenceButton({buildReport,label='Open printable report'}) {
  const [error,setError]=useState('')
  function openReport() {
    setError('')
    let popup
    try {
      const report=buildReport()
      popup=window.open('','_blank')
      if(!popup){setError('The report window was blocked. Allow pop-ups for Veloce and try again.');return}
      popup.opener=null
      renderPrintReport(popup.document,report,()=>popup.print())
    }catch{
      popup?.close()
      setError('A complete report could not be prepared. Refresh the evidence and try again.')
    }
  }
  return <div className="space-y-2"><button type="button" onClick={openReport} className="inline-flex items-center gap-2 border border-neutral-300 bg-white px-3 py-2 text-sm font-semibold"><FileText size={15} aria-hidden="true"/> {label}</button>{error&&<p role="alert" className="text-sm text-brutal-red">{error}</p>}</div>
}

export default function AudienceReport({overview,days}) {
  const [title,setTitle]=useState('')
  return <section aria-label="Audience report" className="border border-neutral-200 bg-white p-4 sm:p-5 space-y-3">
    <div className="flex items-center gap-2"><FileText size={18} className="text-brutal-green" aria-hidden="true"/><h3 className="text-lg font-semibold tracking-tight">Audience report</h3></div>
    <p className="text-sm text-neutral-600">Prepare a branded, aggregate snapshot for a client or team. Uses the selected {days}-day workspace reporting window, not an individual campaign filter.</p>
    <label className="block text-xs font-medium">Report title (optional)<input maxLength={100} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Audience report" className="block w-full border border-neutral-300 px-3 py-2 mt-1 text-sm"/></label>
    <PrintEvidenceButton buildReport={()=>buildAudienceReport(overview,days,title)}/>
    <p className="text-xs text-neutral-600">Opens a separate document. Use your browser's Print / Save as PDF option. No individual contact data or external report service.</p>
  </section>
}

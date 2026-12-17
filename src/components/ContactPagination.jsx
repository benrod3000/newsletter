export default function ContactPagination({page,perPage,total,onPage,onSize,position='top',disabled=false}) {
  const pages=Math.max(1,Math.ceil(total/perPage))
  return <nav aria-label={position==='top'?'Contacts pagination':'Contacts pagination bottom'} className="flex flex-wrap items-center justify-between gap-2 p-3 bg-brutal-bg border-neutral-200">
    <p className="text-xs text-neutral-600 tabular-nums" aria-live="polite">{total ? (page-1)*perPage+1 : 0}–{Math.min(page*perPage,total)} of {total.toLocaleString()}</p>
    {position==='top'&&<label className="flex items-center gap-2 text-xs font-medium">Rows <select value={perPage} onChange={e=>onSize(Number(e.target.value))} disabled={disabled} className="bg-white border border-neutral-300 px-2 min-h-10 text-sm">{[10,25,50].map(n=><option key={n} value={n}>{n}</option>)}</select></label>}
    <div className="flex items-center gap-2">
      <button type="button" onClick={()=>onPage(page-1)} disabled={disabled||page<=1} className="min-h-10 px-3 border border-neutral-300 bg-white text-xs font-semibold disabled:opacity-40">Previous</button>
      <span className="text-xs tabular-nums">Page {page}/{pages}</span>
      <button type="button" onClick={()=>onPage(page+1)} disabled={disabled||page>=pages} className="min-h-10 px-3 border border-neutral-300 bg-white text-xs font-semibold disabled:opacity-40">Next</button>
    </div>
  </nav>
}

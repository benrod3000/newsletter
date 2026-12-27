type Area = {city?: string; state?: string; radius?: number}
type Props = {
  total: number
  emailReach?: number | null
  loading: boolean
  failed: boolean
  areas: Area[]
  sourceLabel: string
  otherFilters: boolean
  canEdit: boolean
  busy: boolean
  onCreateList: () => void
  onExport: () => void
}
export default function AudienceReceipt({total,emailReach,loading,failed,areas,sourceLabel,otherFilters,canEdit,busy,onCreateList,onExport}: Props) {
  const known = !loading && !failed && Number.isSafeInteger(total) && total >= 0
  const reach = known && typeof emailReach === 'number' && Number.isSafeInteger(emailReach) &&
    emailReach >= 0 && emailReach <= total ? emailReach : null
  const actionable = known && total > 0
  return <section aria-label="Audience Receipt" className="border border-neutral-200 bg-white min-w-0">
    <div className="border-b border-dashed border-neutral-300 px-4 py-3 flex flex-wrap justify-between gap-2">
      <p className="font-semibold text-xs uppercase tracking-widest text-brutal-green">Veloce / Audience Receipt</p>
      <p className="text-xs text-neutral-600">Applied filters</p>
    </div>
    <div className="px-4 py-4 space-y-3">
      <div aria-live="polite" className={areas.length ? 'grid gap-4 sm:grid-cols-2' : ''}>
        <div>
          <p className="text-sm text-neutral-600">Contacts matching your selection</p>
          <p className="font-heading text-4xl leading-tight tabular-nums break-words">{loading ? 'Calculating…' : known ? total.toLocaleString() : 'Unavailable'}</p>
        </div>
        {areas.length > 0 && <div>
          <p className="text-sm text-neutral-600">Eligible for email</p>
          <p className={reach === null ? 'text-base font-medium' : 'font-heading text-4xl leading-tight tabular-nums break-words text-brutal-green'}>
            {loading ? 'Calculating…' : reach === null ? 'Unavailable' : reach.toLocaleString()}
          </p>
        </div>}
      </div>
      {areas.length > 0 && <div className="text-sm space-y-1"><p className="font-medium">Applied areas</p><ul className="text-neutral-600 space-y-1">{areas.map((area,i)=><li key={i} className="break-words">{[area.city,area.state].filter(Boolean).join(', ') || 'Selected map point'} · {area.radius ?? 10} mi</li>)}</ul></div>}
      {sourceLabel && <p className="text-xs text-neutral-600 break-words">Location source: {sourceLabel}</p>}
      {otherFilters && <p className="text-xs text-neutral-600">Includes the current status, date or search filters.</p>}
      <p className="text-xs text-neutral-600">{areas.length
        ? 'These numbers reflect your applied filters. The list includes all matching contacts. Broadcast review checks email permission again.'
        : 'This is the applied contact count, not a count of email-eligible recipients. Broadcast review checks permission again.'}</p>
      {known && !total && <p className="text-sm font-medium">No contacts match. Adjust your filters to try again.</p>}
      {actionable && canEdit && <div className="flex flex-wrap gap-2">
        {canEdit && <button type="button" disabled={busy} onClick={onCreateList} className="min-h-11 px-4 py-2 bg-brutal-yellow border border-brutal-fg text-sm font-semibold disabled:opacity-50">{busy ? 'Working…' : 'Create list from these'}</button>}
        <button type="button" onClick={onExport} className="min-h-11 px-4 py-2 bg-white border border-neutral-300 text-sm font-medium">Export these {total.toLocaleString()}</button>
      </div>}
    </div>
  </section>
}

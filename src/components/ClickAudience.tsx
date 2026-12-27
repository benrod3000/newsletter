import { useEffect, useRef, useState } from 'react'
import { analyticsAPI } from '../lib/api'

type Review = { campaign_id: string; as_of: string; events: number; linked_ids: number; unlinked_events: number; matched: number }

function valid(row: Review, id: string) {
  return row?.campaign_id === id && typeof row.as_of === 'string' && Number.isFinite(Date.parse(row.as_of))
    && [row.events, row.linked_ids, row.unlinked_events, row.matched].every(n => Number.isSafeInteger(n) && n >= 0)
    && row.matched <= row.linked_ids && row.linked_ids <= row.events - row.unlinked_events
    && (row.linked_ids > 0 || row.events === row.unlinked_events)
}

export default function ClickAudience({workspaceId, campaignId}: {workspaceId: string; campaignId: string}) {
  const [result, setResult] = useState<Review | 'loading' | 'error' | null>(null)
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])
  async function review() {
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    setResult('loading')
    try {
      const {data} = await analyticsAPI.clickAudience(workspaceId, campaignId, controller.signal)
      if (!controller.signal.aborted) setResult(valid(data, campaignId) ? data : 'error')
    } catch {
      if (!controller.signal.aborted) setResult('error')
    }
  }
  const row = result && typeof result === 'object' ? result : null
  return <section className="border-t border-neutral-200 pt-3 text-sm space-y-2">
    <button type="button" className="min-h-11 px-3 border border-brutal-fg bg-brutal-yellow font-semibold"
      onClick={review} disabled={result === 'loading'}>
      {result === 'loading' ? 'Checking…' : row ? 'Refresh click audience' : 'Review click audience'}
    </button>
    <div role="status" className="space-y-2">
      {result === 'error' && <p>Couldn’t verify this audience. Try again later.</p>}
      {row && <>
        <p className="font-semibold">{row.linked_ids === 0 ? 'No linked contacts to check.' :
          `${row.matched.toLocaleString()} of ${row.linked_ids.toLocaleString()} linked contact IDs passed the checks.`}</p>
        <p>Each match has the same email on file, a confirmed address, permission for email marketing and tracking, and no suppression.</p>
        <dl className="space-y-1 tabular-nums">
          {[
            ['Recorded clicks', row.events],
            ['Clicks without a contact ID', row.unlinked_events],
            ['Repeat clicks on linked IDs', row.events - row.unlinked_events - row.linked_ids],
          ].map(([label, count]) => <div key={label} className="flex justify-between gap-2"><dt>{label}</dt><dd>{count.toLocaleString()}</dd></div>)}
        </dl>
        <p className="text-xs text-neutral-600">Clicks since send through {new Date(row.as_of).toLocaleString()}. Automated clicks can count. This review creates no list and sends no email.</p>
      </>}
    </div>
  </section>
}

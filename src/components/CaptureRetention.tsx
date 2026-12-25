import { useEffect, useState } from 'react'
import { widgetsAPI } from '../lib/api'

const labels = {
  total: 'Older submissions',
  detached: 'Without a linked contact',
  network: 'IP address or IP details',
  browser: 'Browser or referring page',
  location: 'Coordinates or postal code',
} as const

type Counts = Record<keyof typeof labels | 'undated', number> & { cutoff: string, days: number }

function valid(value: unknown, days: number): value is Counts {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  return v.days === days && typeof v.cutoff === 'string' && Number.isFinite(Date.parse(v.cutoff))
    && [...Object.keys(labels), 'undated'].every(key => typeof v[key] === 'number'
      && Number.isSafeInteger(v[key]) && Number(v[key]) >= 0)
}

function CountsPanel({ workspaceId, days }: { workspaceId: string, days: number }) {
  const [result, setResult] = useState<Counts | 'error' | null>(null)
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    widgetsAPI.retention(workspaceId, days, controller.signal).then(({ data }) => {
      if (!controller.signal.aborted) setResult(valid(data, days) ? data : 'error')
    }).catch(() => {
      if (!controller.signal.aborted) setResult('error')
    })
    return () => controller.abort()
  }, [workspaceId, days, retry])

  if (!result) return <p role="status">Counting older submissions…</p>
  if (result === 'error') return (
    <div role="alert">Counts unavailable.{' '}
      <button type="button" className="underline font-bold p-2"
        onClick={() => { setResult(null); setRetry(n => n + 1) }}>Try again</button>
    </div>
  )
  return (
    <div aria-live="polite" className="space-y-3">
      <p>Submitted before {new Date(result.cutoff).toUTCString()}</p>
      <dl className="divide-y divide-neutral-200">
        {(Object.keys(labels) as (keyof typeof labels)[]).map(key => (
          <div key={key} className="flex justify-between gap-3 py-2">
            <dt>{labels[key]}</dt>
            <dd className="font-bold tabular-nums">{result[key].toLocaleString()}</dd>
          </div>
        ))}
      </dl>
      {result.detached > 0 && (
        <p>“Without a linked contact” means the submission has no contact attached. It can still contain personal information. This count doesn’t tell you why the link is missing.</p>
      )}
      <p>Categories overlap. Each count includes submissions across all forms in this workspace.</p>
      {result.undated > 0 && <p>Excluded because the submission date is missing: {result.undated.toLocaleString()}</p>}
    </div>
  )
}

export default function CaptureRetention({ workspaceId }: { workspaceId: string }) {
  const [days, setDays] = useState<number | null>(null)
  return (
    <details className="border border-neutral-200 bg-white text-sm"
      onToggle={event => { if (!event.currentTarget.open) setDays(null) }}>
      <summary className="cursor-pointer p-4 font-bold">Preview retained form data</summary>
      <div className="px-4 pb-4 space-y-4 max-w-2xl">
        <p>Forms can keep email addresses, messages, IP addresses, browser details and locations after a contact is removed.
          This preview counts records only. It does not change or delete anything.</p>
        <fieldset>
          <legend className="font-semibold mb-2">Show submissions older than</legend>
          <div className="flex flex-wrap gap-2">
            {[30, 90, 180, 365].map(n => (
              <button type="button" key={n} aria-pressed={days === n}
                className="border-2 border-brutal-fg min-h-11 px-3 font-bold aria-pressed:bg-brutal-yellow"
                onClick={() => setDays(n)}>{n} days</button>
            ))}
          </div>
        </fieldset>
        {days !== null && <CountsPanel key={JSON.stringify([workspaceId, days])} days={days} workspaceId={workspaceId} />}
      </div>
    </details>
  )
}

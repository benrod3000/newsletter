import { useEffect, useId, useState } from 'react'
import { ChevronDown, Mail, RefreshCw } from 'lucide-react'
import { widgetsAPI } from '../lib/api'

function hasTime(value) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value))
}

function time(value) {
  if (!hasTime(value)) return null
  return <time dateTime={value} className="tabular-nums">{new Date(value).toLocaleString(undefined, {
    dateStyle: 'medium', timeStyle: 'medium',
  })}</time>
}

function Detail({ label, children }) {
  return <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 py-1">
    <dt className="text-neutral-600">{label}</dt>
    <dd className="font-medium">{children}</dd>
  </div>
}

function hasStatus(record) {
  return ['accepted', 'not_sent', 'unconfirmed', 'not_requested'].includes(record.email_status)
}

// A withdrawal stops future signals. Keep any valid first signal from before it.
function hadMeasurement(record) {
  return ['accepted', 'unconfirmed'].includes(record.email_status) &&
    ['download_v1', 'contact_v1', 'withdrawn'].includes(record.email_measurement)
}

export function EmailReceipt({ record }) {
  const status = record.email_status
  if (status === 'not_requested') return <p className="text-xs text-neutral-600">No download email requested.</p>
  if (!hasStatus(record)) {
    return <p className="text-xs text-neutral-600">Email history unavailable for this submission.</p>
  }
  const measured = hadMeasurement(record)
  const stopped = record.email_measurement === 'withdrawn'
  const missing = stopped ? 'No earlier signal' : 'No signal yet'
  return <div className="text-xs">
    <dl>
      {status === 'accepted' && <Detail label="Provider accepted">{time(record.email_status_at) || 'Time unavailable'}</Detail>}
      {status === 'not_sent' && <Detail label="Download email">Not sent</Detail>}
      {status === 'unconfirmed' && <Detail label="Provider acceptance">Unconfirmed</Detail>}
      {status !== 'not_sent' && (measured ? <>
        <Detail label="First open signal">{time(record.email_first_open_at) || missing}</Detail>
        <Detail label="First download click">{time(record.email_first_click_at) || missing}</Detail>
      </> : <Detail label="Opens and clicks">Not measured</Detail>)}
    </dl>
    {stopped && <p className="text-neutral-600 mt-1">Tracking turned off.</p>}
  </div>
}

export function SignalNote() {
  return <p className="text-xs text-neutral-600 leading-relaxed">
    Provider acceptance doesn’t confirm inbox delivery. An open signal means an image loaded.
    Mail apps can block or preload images, and scanners can follow links. A click doesn’t confirm a file was saved.
  </p>
}

function RecentResults({ rows }) {
  const [filter, setFilter] = useState('all')
  const measured = rows.filter(hadMeasurement)
  const groups = {
    all: rows,
    opened: measured.filter(r => hasTime(r.email_first_open_at)),
    clicked: measured.filter(r => hasTime(r.email_first_click_at)),
  }
  const labels = { all: 'All requests', opened: 'Open signal', clicked: 'Download click' }
  const known = rows.filter(hasStatus).length

  return <>
    {rows.length > 0 && <p className="text-sm">
      <strong>{known} of {rows.length}</strong> recent {rows.length === 1 ? 'request has' : 'requests have'} email status.
      {known > 0 && <> Measurement was on for <strong>{measured.length}</strong>.</>}
    </p>}
    <details className="text-xs text-neutral-600 leading-relaxed">
      <summary className="cursor-pointer font-semibold text-brutal-green underline underline-offset-2 py-2">
        Why can the form total be higher?
      </summary>
      <p>All-time submissions include repeat requests and requests from removed contacts. This view shows up to 10 requests still linked to current contacts. Signing up again with the same address doesn’t bring back an old contact’s history.</p>
      <p className="mt-1">Older requests can predate email reporting. Missing history can’t tell you whether an email was opened.</p>
    </details>
    {rows.length === 0 && <p className="text-sm">No recent linked requests.</p>}
    {measured.length > 0 && <>
      <div role="group" aria-label="Filter recent email requests" className="grid grid-cols-3 gap-1 sm:gap-2">
        {Object.entries(labels).map(([key, label]) => <button key={key} type="button"
          aria-label={`${label} ${groups[key].length}`} aria-pressed={key === filter}
          disabled={groups[key].length === 0}
          onClick={() => setFilter(key)}
          className={`flex flex-col items-center min-w-0 min-h-11 border-2 px-1 py-2 text-xs sm:text-sm leading-snug font-semibold [overflow-wrap:anywhere] disabled:text-neutral-600 disabled:border-neutral-300 ${key === filter ? 'bg-brutal-yellow border-brutal-fg' : 'bg-white border-neutral-400'}`}>
          <span>{label}</span>
          <span className="mt-auto pt-0.5 text-lg font-bold leading-tight tabular-nums">{groups[key].length}</span>
        </button>)}
      </div>
      <SignalNote />
    </>}
    {rows.length > 0 && <p role="status" className="sr-only">{labels[filter]}. Showing {groups[filter].length} of {rows.length} requests.</p>}
    {rows.length > 0 && <ol className="grid gap-3 lg:grid-cols-2">
      {groups[filter].map(row => <li key={row.id} className="border border-neutral-300 p-3 min-w-0 bg-white space-y-2">
        <p className="text-sm font-semibold [overflow-wrap:anywhere]">{row.email}</p>
        <dl className="text-xs border-b border-neutral-200 pb-1">
          <Detail label="Submitted">{time(row.created_at) || 'Time unavailable'}</Detail>
        </dl>
        <EmailReceipt record={row} />
      </li>)}
    </ol>}
    {known > 0 && measured.length === 0 && <p className="text-xs text-neutral-600">Provider acceptance doesn’t confirm inbox delivery.</p>}
  </>
}

function RecentEmails({ workspaceId, widgetId }) {
  const [state, setState] = useState(null)
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    widgetsAPI.emailHistory(workspaceId, widgetId, controller.signal).then(({ data }) => {
      if (controller.signal.aborted) return
      if (!Array.isArray(data?.submissions) || !data.submissions.every(r => typeof r?.id === 'string' && typeof r.email === 'string')) {
        throw new Error('Email history unavailable')
      }
      setState({ rows: data.submissions })
    }).catch(() => { if (!controller.signal.aborted) setState({ failed: true }) })
    return () => controller.abort()
  }, [workspaceId, widgetId, revision])

  if (!state) return <p role="status" className="text-sm py-3">Loading email history…</p>
  return <div className="space-y-3 pb-4">
    <div className="flex flex-wrap gap-2 justify-between items-center">
      <p className="text-xs text-neutral-600">Newest first · Your local time</p>
      <button type="button" className="min-h-10 inline-flex items-center gap-1.5 text-sm font-semibold underline underline-offset-2"
        onClick={() => { setState(null); setRevision(n => n + 1) }}>
        <RefreshCw size={14} aria-hidden="true" />{state.failed ? 'Try again' : 'Refresh'}
      </button>
    </div>
    {state.failed && <p role="status" className="text-sm">Email history unavailable.</p>}
    {state.rows && <RecentResults rows={state.rows} />}
  </div>
}

export default function FormEmailActivity({ workspaceId, widgetId }) {
  const [expanded, setExpanded] = useState(false)
  const id = useId()
  return <div className="border-t border-neutral-200 px-4">
    <button type="button" className="flex w-full items-center gap-2 min-h-12 text-sm text-brutal-green font-semibold text-left"
      aria-expanded={expanded} aria-controls={id} onClick={() => setExpanded(value => !value)}>
      <Mail size={16} aria-hidden="true" />Recent download emails
      <ChevronDown size={16} className={expanded ? 'ml-auto rotate-180' : 'ml-auto'} aria-hidden="true" />
    </button>
    <div id={id} hidden={!expanded}>
      {expanded && <RecentEmails key={JSON.stringify([workspaceId, widgetId])} workspaceId={workspaceId} widgetId={widgetId} />}
    </div>
  </div>
}

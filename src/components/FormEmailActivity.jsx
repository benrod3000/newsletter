import { useEffect, useId, useState } from 'react'
import { ChevronDown, Mail, RefreshCw } from 'lucide-react'
import { widgetsAPI } from '../lib/api'

function time(value) {
  if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) return null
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

export function EmailReceipt({ record }) {
  const status = record.email_status
  if (status === 'not_requested') return <p className="text-xs text-neutral-600">No download email requested.</p>
  if (!['accepted', 'not_sent', 'unconfirmed'].includes(status)) {
    return <p className="text-xs text-neutral-600">Email history unavailable for this submission.</p>
  }
  const measured = ['download_v1', 'contact_v1', 'withdrawn'].includes(record.email_measurement)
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
      <p className="text-xs text-neutral-600">Up to 10 recent linked requests, newest first. Times are local to you.</p>
      <button type="button" className="min-h-10 inline-flex items-center gap-1.5 text-sm font-semibold underline underline-offset-2"
        onClick={() => { setState(null); setRevision(n => n + 1) }}>
        <RefreshCw size={14} aria-hidden="true" />{state.failed ? 'Try again' : 'Refresh'}
      </button>
    </div>
    {state.failed && <p role="status" className="text-sm">Email history unavailable.</p>}
    {state.rows?.length === 0 && <p className="text-sm">No recent linked requests.</p>}
    {state.rows?.length > 0 && <>
      <ol className="grid gap-3 lg:grid-cols-2">
        {state.rows.map(row => <li key={row.id} className="border border-neutral-300 p-3 min-w-0 bg-white space-y-2">
          <p className="text-sm font-semibold [overflow-wrap:anywhere]">{row.email}</p>
          <dl className="text-xs border-b border-neutral-200 pb-1">
            <Detail label="Submitted">{time(row.created_at) || 'Time unavailable'}</Detail>
          </dl>
          <EmailReceipt record={row} />
        </li>)}
      </ol>
      <SignalNote />
    </>}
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

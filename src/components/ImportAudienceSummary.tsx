import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { analyticsAPI } from '../lib/api'
import { commandCenterEvidence } from './AudienceCommandCenter'

type Evidence = ReturnType<typeof commandCenterEvidence>

export default function ImportAudienceSummary({workspaceId}: {workspaceId: string}) {
  const [summary, setSummary] = useState<Evidence | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    const {signal} = controller
    analyticsAPI.overview(workspaceId, undefined, signal).then(({data}) => {
      if (!signal.aborted) setSummary(commandCenterEvidence(data?.data ?? null))
    }).catch(() => {
      if (!signal.aborted) setSummary(commandCenterEvidence(null))
    })
    return () => controller.abort()
  }, [workspaceId])

  if (!summary) return <p role="status" className="mt-3">Checking your audience…</p>
  const {total, reach, location} = summary
  if (total === null || total === 0) return <p role="status" className="mt-3">
    Workspace totals unavailable. <Link className="underline" to="/dashboard">Check Overview</Link>
  </p>
  const mapped = location && location.part > 0
  return <section aria-label="Workspace after import" className="mt-3 border-t border-neutral-300 pt-3">
    <h3 className="font-semibold">Across your whole workspace</h3>
    <p role="status" className="mt-1">
      {total.toLocaleString()} {total === 1 ? 'contact' : 'contacts'} on file.{' '}
      {reach ? `${reach.part.toLocaleString()} eligible for email.` : 'Email eligibility unavailable.'}{' '}
      {location ? `${location.part.toLocaleString()} with coordinates.` : 'Location coverage unavailable.'}
    </p>
    {reach?.part === 0 && <p className="mt-1">Check confirmation, permission and opt-outs before sending.</p>}
    {mapped && <p className="mt-1">Pick a venue in Audience Atlas to see who you can email nearby.</p>}
    <Link className="inline-flex items-center min-h-11 font-semibold underline underline-offset-2 text-brutal-green"
      to={mapped ? '/dashboard/subscribers?view=geography' : location ? '/dashboard/subscribers?coordinate_source=missing' : '/dashboard'}>
      {mapped ? 'Open Audience Atlas' : location ? 'Review missing locations' : 'Open Overview'}
    </Link>
  </section>
}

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
    {mapped && <p className="mt-1">Search for a venue’s ZIP in Audience Atlas and set a radius to check nearby email eligibility.</p>}
    <Link className="inline-flex items-center min-h-11 font-semibold underline underline-offset-2 text-brutal-green"
      to={mapped ? '/dashboard/subscribers?view=geography' : location ? '/dashboard/subscribers?coordinate_source=missing' : '/dashboard'}>
      {mapped ? 'Open Audience Atlas' : location ? 'Review missing locations' : 'Open Overview'}
    </Link>
    {mapped && location.missing > 0 && <div>
      <Link className="inline-flex items-center min-h-11 font-semibold underline underline-offset-2"
        to="/dashboard/subscribers?coordinate_source=missing">Review location gaps</Link>
      <p>{location.missing.toLocaleString()} {location.missing === 1 ? 'contact lacks' : 'contacts lack'} coordinates. The review also includes invalid coordinates.</p>
    </div>}
  </section>
}

type CityCounts = {total: number; labeled: number; conflicts: number; top: {label: string; count: number}[]}

export function CsvCities({cities, onExplore}: {cities: CityCounts | null; onExplore: (label: string) => void}) {
  if (!cities?.top.length) return null
  return <section aria-label="Top cities in this CSV" className="mt-3 border-t border-neutral-300 pt-3">
    <h3 className="font-semibold">Top cities in this CSV</h3>
    <p className="mt-1">{cities.labeled.toLocaleString()} of {cities.total.toLocaleString()} unique {cities.total === 1 ? 'email address' : 'email addresses'} grouped by city. Counts include existing contacts and opt-outs.</p>
    <ol className="my-2 divide-y divide-neutral-200">
      {cities.top.map(({label,count}, index) => (
        <li key={index} className="flex gap-3 items-baseline py-2">
          <button type="button" onClick={() => onExplore(label)} aria-label={`Explore ${label} in Audience Atlas`}
            className="min-w-0 flex-1 min-h-11 text-left font-semibold text-brutal-green underline underline-offset-2 [overflow-wrap:anywhere]">
            <bdi>{label}</bdi> <span aria-hidden="true">→</span>
          </button>
          <strong className="tabular-nums">{count.toLocaleString()}</strong>
        </li>
      ))}
    </ol>
    {cities.conflicts > 0 && <p>Excluded {cities.conflicts.toLocaleString()} {cities.conflicts === 1 ? 'address' : 'addresses'} because rows disagree on location.</p>}
    <p>Choose a city to explore a U.S. venue in Audience Atlas. A radius includes only contacts with coordinates across your workspace.</p>
  </section>
}

import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'

export type CityReport = {
  new_subscribers?: number
  previous?: {new_subscribers?: number}
  period?: {days?: number; truncated?: boolean}
  recent_cities?: {labeled: number; previous_labeled?: number; top: {label: string; count: number; previous?: number}[]} | null
}

const valid = (n: unknown): n is number => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0

export default function RecentCities({stats,workspaceId}: {stats: CityReport | null; workspaceId?: string}) {
  const report = stats?.recent_cities
  const total = stats?.new_subscribers
  const days = stats?.period?.days
  const prior = stats?.previous?.new_subscribers
  if (!workspaceId || !report || !valid(total) || !valid(days) || !days || stats?.period?.truncated !== false ||
    !valid(report.labeled) || report.labeled > total || !Array.isArray(report.top) ||
    !report.top.length || report.top.length > 3 ||
    report.top.some(row => !row || typeof row.label !== 'string' || !row.label.trim() ||
      !valid(row.count) || row.count < 2) ||
    report.top.reduce((sum,row) => sum + row.count, 0) > report.labeled) return null

  const covered = report.previous_labeled
  const compare = valid(prior) && valid(covered) && covered > 0 && covered <= prior &&
    report.top.every(row => valid(row.previous)) &&
    report.top.reduce((sum,row) => sum + (row.previous ?? 0), 0) <= covered

  const period = days === 1 ? 'day' : days.toLocaleString() + ' days'
  const change = valid(prior) ? total - prior : null
  return <section aria-label="Cities of new contacts" className="border-t border-neutral-200 px-4 sm:px-6 py-4">
    <h3 className="font-semibold text-lg">Where new contacts are</h3>
    <p className="text-sm mt-1">{total.toLocaleString()} contacts added in the last {period}
      {change !== null && change !== 0 && <>, {Math.abs(change).toLocaleString()} {change > 0 ? 'more' : 'fewer'} than the previous {period}</>}.
      {' '}Includes imports.</p>
    <ol className="my-2 divide-y divide-neutral-200">
      {report.top.map(({label,count,previous},i) => <li key={i}>
        <Link to="/dashboard/subscribers?view=geography" state={{atlasCity:{workspaceId,label}}}
          className="flex items-center gap-3 min-h-11 py-2 text-sm text-brutal-green font-semibold underline-offset-2 hover:underline focus-visible:outline-2">
          <span className="sr-only">Explore in Audience Atlas </span>
          <span className="flex-1 min-w-0 [overflow-wrap:anywhere]">
            <bdi>{label}</bdi>
            {compare && valid(previous) && <span className="block text-xs font-normal text-neutral-700">
              {previous.toLocaleString()} in the previous {period} · {difference(count, previous)}
            </span>}
          </span>
          <span className="tabular-nums text-brutal-fg">{count.toLocaleString()}<span className="sr-only"> contacts</span></span>
          <ArrowRight size={16} aria-hidden="true" className="shrink-0" />
        </Link>
      </li>)}
    </ol>
    <p className="text-xs text-neutral-600">{report.labeled.toLocaleString()} of {total.toLocaleString()} have a city on file.{compare && valid(prior) && valid(covered) &&
      <> In the previous {period}, {covered.toLocaleString()} of {prior.toLocaleString()} had a city on file.</>} Choose a city to check nearby email eligibility on the U.S. map.</p>
  </section>
}

function difference(current: number, previous: number) {
  if (current === previous) return 'No change'
  return Math.abs(current - previous).toLocaleString() + (current > previous ? ' more' : ' fewer')
}

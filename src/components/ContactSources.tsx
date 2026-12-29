import { Link } from 'react-router-dom'
import type { CityReport } from './RecentCities'

export type SourceReport = Pick<CityReport, 'period' | 'new_subscribers'> & {
  contact_sources?: { forms: number; imports: number; unknown: number } | null
}

const valid = (n: unknown): n is number => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0

export default function ContactSources({stats, canEdit}: {stats: SourceReport | null; canEdit: boolean}) {
  const counts = stats?.contact_sources
  const total = stats?.new_subscribers
  const days = stats?.period?.days
  if (!counts || !valid(total) || !total || !valid(days) || !days || stats?.period?.truncated !== false ||
    ![counts.forms, counts.imports, counts.unknown].every(valid) ||
    counts.forms + counts.imports + counts.unknown !== total) return null

  const sources = [['Capture forms', counts.forms], ['CSV imports', counts.imports], ['Unknown', counts.unknown]] as const
  return <section aria-label="New contact sources" className="border-t border-neutral-200 px-4 sm:px-6 py-4">
    <h3 className="font-semibold text-lg">How new contacts joined</h3>
    <p className="text-sm mt-1">{total.toLocaleString()} {total === 1 ? 'contact' : 'contacts'} added in the last {days === 1 ? 'day' : days.toLocaleString() + ' days'}</p>
    <dl className="my-3 grid gap-2 sm:grid-cols-3 sm:gap-5">
      {sources.map(([label, count]) => <div key={label} className="grid grid-cols-[1fr_auto] gap-x-2 text-sm">
          <dt>{label}</dt><dd className="font-semibold tabular-nums">{count.toLocaleString()}</dd>
        <dd aria-hidden="true" className="col-span-2 mt-1 h-1 bg-neutral-100">
          <div className={label === 'Unknown' ? 'h-full bg-neutral-500' : 'h-full bg-brutal-green'} style={{width: (count / total * 100) + '%'}} />
        </dd>
      </div>)}
    </dl>
    {counts.unknown > 0 && <p className="text-xs text-neutral-600">Unknown includes contacts without a recorded source. Some CSV imports have no source on file.</p>}
    {canEdit && counts.forms > 0 && <Link to="/dashboard/widgets" className="inline-flex items-center min-h-11 text-sm font-semibold text-brutal-green underline underline-offset-2">Review capture forms</Link>}
  </section>
}

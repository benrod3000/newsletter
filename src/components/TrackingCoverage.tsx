import { coverageMetric } from '../lib/analytics-metrics'

type Props = { eligible?: number | null, permitted?: number | null }

export default function TrackingCoverage({ eligible, permitted }: Props) {
  const metric = coverageMetric(permitted, eligible)
  const percent = metric?.percent
  const label = percent == null ? '' : percent > 0 && percent < 0.1 ? '<0.1%'
    : percent < 100 && percent > 99.9 ? '>99.9%' : percent.toFixed(1) + '%'

  return (
    <section aria-label="Current tracking permission" className="mx-4 mb-4 border-t border-neutral-200 pt-4 sm:mx-5">
      <h4 className="text-sm font-bold">Tracking permission today</h4>
      {!metric ? (
        <p className="text-sm">Permission counts unavailable.</p>
      ) : metric.total === 0 ? (
        <p className="text-sm">No email-eligible contacts yet.</p>
      ) : (
        <div className="mt-1">
          <p className="text-sm"><strong>{label}</strong> · {metric.part.toLocaleString()} of {metric.total.toLocaleString()} email-eligible contacts allow tracking.</p>
          {metric.missing > 0 && <p className="text-sm">{metric.missing.toLocaleString()} {metric.missing === 1 ? 'contact has' : 'contacts have'} no recorded tracking permission.</p>}
          <progress className="w-full h-2 accent-brutal-green" aria-label="Email-eligible contacts allowing tracking"
            max={metric.total} value={metric.part} />
        </div>
      )}
      <p className="text-xs text-neutral-600 mt-1">People can receive email without allowing open and click tracking. This count reflects their current choices.</p>
    </section>
  )
}

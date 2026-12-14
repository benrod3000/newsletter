/*
  The value used to sit beside the change indicator in a bare
  `flex items-end justify-between` with no gap, no min-w-0 and no shrink guard,
  at `.text-stat`'s clamp(2.5rem, 5vw, 4.5rem). That size tracks the *viewport*
  while the card tracks the *grid container*, so the two scale independently and
  there is no width at which they are guaranteed to fit - "10,310" is one
  unbreakable token, so it could not shrink and ran through the indicator.

  Both halves are now measured against the card itself: `cqi` sizes the number
  to its own container, and below 16rem of card the two stack instead of
  competing for one row. At lg:grid-cols-4 a card is ~124px wide, which is never
  enough for a stat and a delta side by side.
*/
export default function MetricCard({ label, value, trend, trendUp, change, accentColor = 'border-t-brutal-yellow', className = '' }) {
  return (
    <div className={`@container border border-neutral-200 bg-white p-4 sm:p-5 hover:border-neutral-400 transition-colors border-t-2 ${accentColor} ${className}`}>
      <p className="text-xs font-medium text-neutral-600 mb-3">{label}</p>
      <div className="flex flex-col gap-1 @min-[16rem]:flex-row @min-[16rem]:items-end @min-[16rem]:justify-between @min-[16rem]:gap-3">
        <p className="font-sans font-semibold tabular-nums tracking-tight text-[clamp(1.5rem,12cqi,2.5rem)] text-brutal-fg min-w-0 break-words">{value}</p>
        {(trend || change) && (
          <span className={`text-xs font-bold shrink-0 ${trendUp === true ? 'text-brutal-green' : trendUp === false ? 'text-brutal-red' : 'text-neutral-600'}`}>
            {trendUp === true ? '↑' : trendUp === false ? '↓' : ''} {trend || change}
          </span>
        )}
      </div>
    </div>
  )
}

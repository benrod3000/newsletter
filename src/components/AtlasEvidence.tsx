type Props = {
  matched?: number | null
  eligible?: number | null
  loading: boolean
  areaCount: number
  maxRadius: number
  draftChanged: boolean
  sourceFiltered: boolean
}

const valid = (n: unknown): n is number => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0

export default function AtlasEvidence({matched,eligible,loading,areaCount,maxRadius,draftChanged,sourceFiltered}: Props) {
  const known = valid(matched)
  const eligibleKnown = known && valid(eligible) && eligible <= matched
  const value = (n: number | null | undefined, measured: boolean) => loading ? 'Calculating…' : measured ? n!.toLocaleString() : 'Unavailable'
  return <section aria-label="Atlas audience preview" className="border border-neutral-200 bg-white" aria-live="polite">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 px-3 py-2">
      <p className="text-xs font-semibold uppercase tracking-widest text-brutal-green">{draftChanged ? 'Draft preview' : 'Applied areas'}</p>
      <p className="text-xs text-neutral-600">{areaCount} area{areaCount===1?'':'s'} · up to {maxRadius} mi</p>
    </div>
    <div className="grid grid-cols-2 divide-x divide-neutral-200">
      <div className="min-w-0 p-3 sm:p-4"><p className="text-xs text-neutral-600">{sourceFiltered ? 'Source-matched contacts' : 'Geographic matches'}</p><p className="font-heading text-3xl sm:text-4xl leading-tight break-words tabular-nums mt-1">{value(matched, known)}</p></div>
      <div className="min-w-0 p-3 sm:p-4"><p className="text-xs text-neutral-600">Email eligible</p><p className="font-heading text-brutal-green text-3xl sm:text-4xl leading-tight break-words tabular-nums mt-1">{value(eligible, eligibleKnown)}</p></div>
    </div>
    {!loading && eligibleKnown && matched > 0 && <p className="px-3 pb-3 text-sm font-medium">
      {matched === eligible ? 'All geographic matches are eligible for email.' :
        `${(matched - eligible).toLocaleString()} ${matched - eligible === 1 ? 'match is' : 'matches are'} ineligible for email. ${draftChanged ? 'Apply the area to review why.' : 'See the breakdown below.'}`}
    </p>}
    <p className="text-xs text-neutral-600 border-t border-neutral-200 px-3 py-3">Overlapping areas count once. Other contact filters can narrow these results. Locations may be approximate.</p>
  </section>
}

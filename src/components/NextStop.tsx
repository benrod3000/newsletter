import { useState } from 'react'

const cities = ['Los Angeles', 'Anaheim', 'San Diego']
// Each row is one fictional fan. A city preference is independent of home location.
const groups = [
  { count: 28, picks: [0] }, { count: 42, picks: [0, 1] },
  { count: 2, picks: [0, 2] }, { count: 12, picks: [1] },
  { count: 32, picks: [2] }, { count: 18, picks: [0, 1, 2], excluded: true },
]
const fans = groups.flatMap(group => Array.from({ length: group.count },
  () => ({ picks: group.picks, eligible: !group.excluded })))

type Plan = { first: number; picks: number[]; consent: boolean }
type Draft = { label: string; subject: string; count: number }
type Props = { plan: Plan; onChange: (plan: Plan) => void; onReview: (draft: Draft) => void }

export default function NextStop({ plan, onChange, onReview }: Props) {
  const { first, picks, consent } = plan
  const [notice, setNotice] = useState('')
  const people = picks.length ? [...fans, { picks, eligible: consent }] : fans
  const eligible = people.filter(fan => fan.eligible)
  const base = eligible.filter(fan => fan.picks.includes(first)).length
  const stops = cities.map((name, i) => {
    const local = eligible.filter(fan => fan.picks.includes(i))
    const shared = local.filter(fan => fan.picks.includes(first)).length
    return { name, i, shared, total: local.length, added: local.length - shared }
  }).filter(stop => stop.i !== first).sort((a,b) => b.added - a.added)
  const best = stops[0]
  const update = (next: Plan) => {
    setNotice('')
    onChange(next)
  }
  return <section className="space-y-5">
    <div>
      <p className="text-xs font-bold uppercase tracking-wider text-brutal-green">Next Stop / Fictional merch drop</p>
      <h2 className="font-heading text-4xl uppercase leading-tight">Where should we go next?</h2>
      <p className="text-sm">Compare where fans would travel for a tour tee. These choices tell us about interest, not home addresses or expected sales.</p>
    </div>
    <div className="grid xl:grid-cols-5 gap-5 items-start">
      <div className="xl:col-span-2 border-2 border-brutal-fg">
        <h3 className="bg-brutal-yellow border-b-2 border-brutal-fg p-3 text-sm font-bold">01 / Storefront preview</h3>
        <div className="p-4 space-y-3">
          <p className="font-bold">Westbound tour tee · $32</p>
          <fieldset>
            <legend className="text-sm">Where would you pick this up? Choose any cities for Alex, our sample fan.</legend>
            {cities.map((name, i) => <label key={name} className="flex items-center min-h-11 gap-3 font-medium">
              <input type="checkbox" className="size-5 accent-brutal-green" checked={picks.includes(i)}
                onChange={e => update({ ...plan, picks: e.target.checked ? [...picks, i] : picks.filter(p => p !== i) })}/>
              {name}
            </label>)}
          </fieldset>
          <label className="flex gap-3 text-sm items-start border-t border-neutral-300 pt-3 min-h-11">
            <input type="checkbox" className="size-5 shrink-0 accent-brutal-green" checked={consent}
              onChange={e => update({ ...plan, consent: e.target.checked })}/>
            Email me about Westbound tee drops in my selected cities. I can unsubscribe anytime.
          </label>
          <p role="status" className="text-sm text-neutral-700">{notice}{!picks.length ? 'Pick a city to try the sample.' : consent ? 'Alex is included once across the selected cities.' : 'Alex is excluded without email permission.'}</p>
          <button type="button" className="underline min-h-11 font-medium text-sm" onClick={() => {
            onChange({ first: 0, picks: [0], consent: false })
            setNotice('Sample reset. ')
          }}>Reset sample fan and stops</button>
        </div>
      </div>
      <div className="xl:col-span-3 space-y-4 min-w-0">
        <h3 className="font-bold text-sm">02 / Compare second stops</h3>
        <label className="flex items-center flex-wrap gap-3 text-sm">First stop
          <select className="min-h-11 p-2 border border-neutral-400 bg-white text-base" value={first}
            onChange={e => update({ ...plan, first: Number(e.target.value) })}>
            {cities.map((name,i) => <option key={name} value={i}>{name}</option>)}
          </select>
        </label>
        <div className="bg-brutal-fg text-white p-4" role="status" aria-atomic="true">
          <p className="text-brutal-yellow font-heading text-3xl">{best.name} adds {best.added} new fans</p>
          <p className="text-sm">{cities[first]} has {base} eligible fans. Together the two stops reach {base + best.added} unique eligible fans.</p>
        </div>
        {stops.map(stop => <div key={stop.name} className="space-y-2 border-b border-neutral-200 pb-3">
          <h4 className="flex flex-wrap gap-2 justify-between font-bold">{stop.name} <span className="text-brutal-green">+{stop.added} new</span></h4>
          <div aria-hidden="true" className="flex h-4 bg-neutral-100">
            <div className="bg-neutral-400" style={{width: stop.shared / eligible.length * 100 + '%'}}/>
            <div className="bg-brutal-green" style={{width: stop.added / eligible.length * 100 + '%'}}/>
          </div>
          <p className="text-sm">{stop.total} eligible · {stop.shared} already counted</p>
          <button type="button" className="bg-brutal-yellow border-2 border-brutal-fg font-bold px-3 py-2 min-h-11 text-sm"
            onClick={() => onReview({ count: base + stop.added, label: 'Next Stop · ' + cities[first] + ' + ' + stop.name,
              subject: 'Westbound tee drop in ' + cities[first] + ' and ' + stop.name })}>
            Review {base + stop.added} fans with {stop.name}
          </button>
        </div>)}
        <p className="text-sm text-neutral-600">Each bar represents all {eligible.length} eligible fans. Gray shows shared fans, green shows additional fans. {people.length - eligible.length} excluded for missing or withdrawn permission.</p>
      </div>
    </div>
  </section>
}

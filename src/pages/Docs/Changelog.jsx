import { useEffect, useState } from 'react'
import { CHANGELOG } from '../../data/changelog'

const days = new Map()
for (const { date, items } of CHANGELOG) {
  if (!days.has(date)) days.set(date, [])
  days.get(date).push(...items)
}
const archive = Array.from(days, ([date, items]) => ({
  date, items, month: date.replace(/ \d+,/, ''),
}))
const months = [...new Set(archive.map(day => day.month))]
const countLabel = n => n === 1 ? '1 update' : n + ' updates'

export default function Changelog() {
  useEffect(() => { document.title = 'Changelog | Veloce' }, [])
  const [query, setQuery] = useState('')
  const [month, setMonth] = useState('')
  const term = query.trim().toLowerCase()
  const results = archive.filter(day => !month || day.month === month).map(day => ({
    ...day,
    items: day.items.filter(item => [item.title, item.body, ...(item.list ?? [])]
      .some(value => String(value).toLowerCase().includes(term))),
  })).filter(day => day.items.length)
  const total = results.reduce((sum, day) => sum + day.items.length, 0)

  return (
    <article className="space-y-6">
      <header className="space-y-3">
        <h1 className="text-4xl font-heading tracking-tight">Changelog</h1>
        <div className="h-1 w-16 bg-brutal-yellow border-2 border-brutal-fg" />
        <p className="text-sm text-neutral-600">Here’s what I’ve been working on, what I fixed and why.</p>
      </header>
      <div role="search" aria-label="Changelog" className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          <label className="text-sm font-semibold">Search updates
            <input type="search" placeholder="Try presale, WordPress or import" value={query}
              onChange={e => setQuery(e.target.value)}
              className="mt-1 block w-full min-w-0 border border-neutral-400 bg-white p-3 text-base font-normal" />
          </label>
          <label className="text-sm font-semibold">Month
            <select value={month} onChange={e => setMonth(e.target.value)}
              className="mt-1 block w-full border border-neutral-400 bg-white p-3 text-base font-normal">
              <option value="">All months</option>
              {months.map(m => <option key={m}>{m}</option>)}
            </select>
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-sm text-neutral-600">
          <span role="status">{!total ? 'No matching updates. Try another word or month.' : countLabel(total)}</span>
          {(query || month) && <button type="button" className="underline underline-offset-4 font-semibold text-brutal-green"
            onClick={() => { setQuery(''); setMonth('') }}>Clear filters</button>}
        </div>
      </div>
      <div className="divide-y divide-neutral-300 border-y border-neutral-300">
        {results.map(({date, items}, index) => (
          <details key={[date, month, term].join('|')} open={!!term || index === 0} className="group">
            <summary className="list-none cursor-pointer flex flex-wrap items-center gap-x-3 gap-y-1 py-5 focus-visible:outline-2">
              <h2 className="text-lg font-semibold tracking-tight">{date}</h2>
              <span className="text-sm text-neutral-600">{countLabel(items.length)}</span>
              <span aria-hidden="true" className="ml-auto text-xl text-brutal-green group-open:rotate-45">+</span>
              <span className="basis-full text-sm text-neutral-600 group-open:hidden">{items[0].title}</span>
            </summary>
            <div className="space-y-6 pb-7">
              {items.map((item, i) => (
                <section key={i} className="space-y-2">
                  <h3 className="text-base font-semibold leading-snug">{item.title}</h3>
                  <p className="text-sm leading-relaxed text-neutral-700">{item.body}</p>
                  {item.list && <ul className="list-disc pl-5 space-y-2 text-sm text-neutral-700 marker:text-brutal-green">
                    {item.list.map((li, j) => <li key={j}>{li}</li>)}
                  </ul>}
                </section>
              ))}
            </div>
          </details>
        ))}
      </div>
    </article>
  )
}

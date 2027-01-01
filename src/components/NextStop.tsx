import { useLayoutEffect, useRef, useState } from 'react'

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
type Draft = { label: string; subject: string; count: number; explanation: string }
type Look = { dark: boolean; mode: string; color: string }
const paper = { backgroundColor: '#f7f0df', color: '#263c30', fontFamily: 'Georgia, serif', radius: 20, accent: '#215239' }
const night = { backgroundColor: '#171825', color: '#faf8ff', fontFamily: 'Arial, sans-serif', radius: 4, accent: '#c4acff' }
const veloce = { backgroundColor: '#fff', color: '#151515', fontFamily: 'Arial, sans-serif', radius: 0, accent: '#f5e642' }
function luminance(backgroundColor: string) {
  const [r,g,b] = [1,3,5].map(i => {
    const v = parseInt(backgroundColor.slice(i,i+2),16)/255
    return v <= 0.04045 ? v/12.92 : ((v+0.055)/1.055)**2.4
  })
  return r*0.2126 + g*0.7152 + b*0.0722
}
function buttonStyle(backgroundColor: string, borderRadius: number) {
  const color = luminance(backgroundColor) > 0.179 ? '#000' : '#fff'
  return { backgroundColor, borderRadius, color }
}

// Only read the selected section and its designated primary action.
function solidColor(value: string) {
  const match = /^rgb\((\d{1,3}),\s*(\d{1,3}),\s*(\d{1,3})\)$/.exec(value)
  if (!match || match.slice(1).some(channel => Number(channel)>255)) return null
  return '#' + match.slice(1).map(channel => Number(channel).toString(16).padStart(2,'0')).join('')
}
function StorePreview({ host, style, draft, label }: { host: typeof paper; style: Look; draft: string; label: string }) {
  const root = useRef<HTMLDivElement>(null)
  const primary = useRef<HTMLDivElement>(null)
  const [sample, setSample] = useState(veloce)
  useLayoutEffect(() => {
    const container = root.current
    const action = primary.current
    if (!container || !action) return
    function measure() {
      if (!container || !action) return
      const surface = getComputedStyle(container)
      const button = getComputedStyle(action)
      const backgroundColor = solidColor(surface.backgroundColor) ?? veloce.backgroundColor
      const foreground = solidColor(surface.color)
      const light = luminance(backgroundColor)
      const ink = foreground ? luminance(foreground) : light
      const ratio = (Math.max(light, ink)+0.05)/(Math.min(light, ink)+0.05)
      const radius = /^\d+(\.\d+)?px$/.test(button.borderRadius) ? Math.min(32,parseFloat(button.borderRadius)) : 0
      setSample({
        backgroundColor, radius,
        color: foreground && ratio >= 4.5 ? foreground : buttonStyle(backgroundColor,0).color,
        fontFamily: surface.fontFamily || veloce.fontFamily,
        accent: solidColor(button.backgroundColor) ?? veloce.accent,
      })
    }
    const observer = new MutationObserver(measure)
    for (const element of [container,action]) {
      observer.observe(element,{ attributes:true, attributeFilter:['style','class'] })
      element.addEventListener('transitionend',measure)
    }
    window.addEventListener('resize', measure)
    measure()
    return () => {
      observer.disconnect()
      window.removeEventListener('resize',measure)
      for (const element of [container,action]) element.removeEventListener('transitionend',measure)
    }
  }, [host])
  const widget = style.mode === 'veloce' ? veloce : sample
  const accent = style.mode === 'custom' ? style.color : widget.accent
  const alert = <div className="space-y-2 border p-3" style={{ backgroundColor: widget.backgroundColor, color: widget.color, fontFamily: widget.fontFamily, borderRadius: widget.radius }}>
    <strong className="text-lg">Local drop alerts</strong>
    <p>Choose pickup cities for the Westbound tee.</p>
    <a href="#sample-pickup" className="flex items-center justify-center text-center min-h-11 p-2 font-bold focus-visible:outline-2 focus-visible:outline-offset-2"
      style={{ ...buttonStyle(accent, widget.radius), transition: 'none', outlineColor: widget.color, border: '1px solid ' + widget.color }}
      onClick={e => { e.preventDefault(); document.getElementById('sample-pickup')?.focus() }}>Choose pickup cities</a>
  </div>
  return (
      <div ref={root} className="p-5 space-y-4 text-base min-w-0" style={{ backgroundColor: host.backgroundColor, color: host.color, fontFamily: host.fontFamily }} aria-label={label} role="group">
        <p className="uppercase tracking-wider font-bold text-xs">{label}</p>
        <h4 className="font-bold text-3xl">Westbound tour tee</h4>
        <p>$32</p>
        {draft === 'Below price' && alert}
        <div ref={primary} style={buttonStyle(host.accent, host.radius)} className="p-3 text-center font-bold">Add to cart (preview)</div>
        {draft === 'Below add to cart' && alert}
      </div>
  )
}

type Props = { look: Look; saveLook: (look: Look) => void; placement: string; onPlace: (position: string) => void; plan: Plan; onChange: (plan: Plan) => void; onReview: (draft: Draft) => void }

export default function NextStop({ look, saveLook, placement, onPlace, plan, onChange, onReview }: Props) {
  const { first, picks, consent } = plan
  const [notice, setNotice] = useState('')
  const [draft, setDraft] = useState(placement)
  const [feedback, setFeedback] = useState('')
  const [style, setStyle] = useState(look)
  const host = style.dark ? night : paper
  const [compare, setCompare] = useState(false)
  const dirty = draft !== placement || (Boolean(draft) && (style.dark !== look.dark || style.mode !== look.mode || style.color !== look.color))
  const people = picks.length ? [...fans, { picks, eligible: consent }] : fans
  const eligible = people.filter(fan => fan.eligible)
  const base = eligible.filter(fan => fan.picks.includes(first)).length
  const markets = cities.map((name, i) => {
    const local = eligible.filter(fan => fan.picks.includes(i))
    const shared = local.filter(fan => fan.picks.includes(first)).length
    const interested = people.filter(fan => fan.picks.includes(i)).length
    return { name, i, interested, shared, total: local.length, added: local.length - shared }
  })
  const stops = markets.filter(stop => stop.i !== first).sort((a,b) => b.added - a.added)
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
    <section aria-label="Shopify placement rehearsal" className="border-[3px] border-brutal-fg grid md:grid-cols-2">
      <div className="p-4 space-y-3">
        <h3 className="font-bold">Set up local drop alerts</h3>
        <p className="text-sm">Shopify simulation. Changes stay in this demo until you refresh.</p>
        <label className="block text-sm font-medium">Product page placement
          <select className="mt-1 block w-full min-h-11 bg-white border border-brutal-fg p-2 text-base"
            value={draft} onChange={e => { setDraft(e.target.value); setFeedback('') }}>
            <option value="">No alert block</option>
            <option>Below price</option>
            <option>Below add to cart</option>
          </select>
        </label>
        {draft && <fieldset className="space-y-2 min-w-0">
          <legend className="font-bold">Widget appearance</legend>
          <label className="block text-sm">Sample storefront
            <select className="block w-full min-h-11 bg-white border p-2 text-base" value={style.dark ? 'dark' : 'light'}
              onChange={e => setStyle({ ...style, dark: e.target.value === 'dark' })}>
              <option value="light">Canyon Paper</option><option value="dark">Midnight Records</option>
            </select>
          </label>
          <label className="block text-sm">Widget style
            <select className="block w-full min-h-11 bg-white border p-2 text-base" value={style.mode}
              onChange={e => setStyle({ ...style, mode: e.target.value })}>
              <option value="match">Match my site</option><option value="custom">Customize button</option><option value="veloce">Veloce</option>
            </select>
          </label>
          {style.mode === 'custom' && <div className="flex flex-wrap gap-3 items-center text-sm">
            <label className="flex items-center gap-2">Button color<input type="color" className="size-11" value={style.color}
              onChange={e => setStyle({ ...style, color: e.target.value })}/></label>
            <button type="button" className="underline min-h-11" onClick={() => setStyle({ ...style, mode: 'match', color: '#b73931' })}>Reset to site</button>
          </div>}
          <label className="flex gap-2 items-center text-sm min-h-11"><input type="checkbox" checked={compare} onChange={e => setCompare(e.target.checked)}/>Compare another section</label>
        </fieldset>}
        <div className="flex gap-3 flex-wrap">
          <button type="button" disabled={!dirty}
            className="min-h-11 border-2 border-brutal-fg bg-brutal-yellow font-bold px-3 disabled:opacity-50"
            onClick={() => { saveLook(draft ? style : look); onPlace(draft); setFeedback(draft ? 'Placement saved in demo.' : 'Block removed from demo.') }}>
            {placement && !draft ? 'Remove block' : 'Save placement'}
          </button>
          {dirty && <button type="button" className="underline min-h-11"
            onClick={() => { setStyle(look); setDraft(placement); setFeedback('') }}>Discard changes</button>}
        </div>
        <p role="status" className="text-sm">{dirty ? 'Unsaved preview. ' : feedback + ' '}
          {placement ? 'Saved position: ' + placement : 'No placement saved.'}</p>
      </div>
      <div className="min-w-0 space-y-2">
        <StorePreview host={host} style={style} draft={draft} label="Sample product page"/>
        {draft && compare && <StorePreview host={style.dark ? paper : night} style={{ ...style, mode: 'match' }} draft={draft} label="Second placement · site defaults"/>}
      </div>
    </section>
    <div className="grid xl:grid-cols-5 gap-5 items-start">
      <div className="xl:col-span-2 border-2 border-brutal-fg">
        <h3 className="bg-brutal-yellow border-b-2 border-brutal-fg p-3 text-sm font-bold">Try the sample form</h3>
        <div className="p-4 space-y-3">
          <p className="font-bold">Westbound tour tee · $32</p>
          <fieldset id="sample-pickup" tabIndex={-1} className="scroll-mt-24">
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
        <section aria-label="Merchant dashboard" className="space-y-3 border-b-2 border-brutal-fg pb-5">
          <h3 className="font-heading text-3xl">Westbound tee interest</h3>
          <dl className="grid grid-cols-3 gap-2 text-xs" aria-live="polite" aria-atomic="true">
            {[['Unique fans', people.length], ['Can email', eligible.length], ['Excluded', people.length - eligible.length]].map(([label, value]) =>
              <div key={label} className="border-t-2 border-brutal-fg py-2">
                <dt>{label}</dt><dd className="text-3xl font-bold tabular-nums">{value}</dd>
              </div>)}
          </dl>
          <p className="text-sm">Each fan counts once above and in every city they chose. Only fans with email permission enter review.</p>
          {markets.map(market => <div key={market.name} className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-300 pt-2">
            <div>
              <h4 className="font-bold">{market.name}</h4>
              <p className="text-sm">{market.interested} interested · {market.interested - market.total} excluded</p>
            </div>
            <button type="button" disabled={!market.total}
              aria-label={'Review ' + market.total + ' fans in ' + market.name + ' only'}
              className="border-2 border-brutal-fg font-bold min-h-11 px-3 text-sm disabled:opacity-50"
              onClick={() => onReview({ count: market.total, label: 'Next Stop · ' + market.name,
                subject: 'Westbound tee drop in ' + market.name,
                explanation: `${market.interested} fans picked ${market.name}. Of those, ${market.interested - market.total} lack email permission, leaving ${market.total} you can email.` })}>
              Review {market.total} fans
            </button>
          </div>)}
        </section>
        <h3 id="compare-stops" tabIndex={-1} className="font-bold text-sm scroll-mt-24">Compare second stops</h3>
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
              subject: 'Westbound tee drop in ' + cities[first] + ' and ' + stop.name,
              explanation: `${base} fans can receive email for ${cities[first]}. Of the ${stop.total} eligible for ${stop.name}, ${stop.shared} already count toward ${cities[first]}. That adds ${stop.added} for a total of ${base + stop.added}.` })}>
            Review {base + stop.added} fans with {stop.name}
          </button>
        </div>)}
        <p className="text-sm text-neutral-600">Each bar represents all {eligible.length} eligible fans. Gray shows shared fans, green shows additional fans. {people.length - eligible.length} excluded for missing or withdrawn permission.</p>
      </div>
    </div>
  </section>
}

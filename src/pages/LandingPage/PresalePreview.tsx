import { MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { MAX_RADIUS, Radar, selectLensAudience } from '../../components/AudienceLens'
import { createDemoAudience } from '../../lib/demoAudience'

const { contacts } = createDemoAudience()

type Props = {
  radius: number
  onRadiusChange: (radius: number) => void
  demoPath: string
}

export default function PresalePreview({ radius, onRadiusChange, demoPath }: Props) {
  const { inRange, eligible, clicked } = selectLensAudience(contacts, radius, 'all')
  const miles = radius === 1 ? '1 mile' : radius + ' miles'

  return (
    <section aria-labelledby="presale-title" className="min-w-0 bg-white border-3 border-brutal-fg shadow-brutal">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-5 py-2.5 bg-brutal-fg text-white font-bold text-[10px] min-[375px]:text-[11px] tracking-wider uppercase">
        <span className="inline-flex items-center gap-1.5 text-brutal-yellow">
          <MapPin size={15} aria-hidden="true" /> Los Angeles
        </span>
        <span>{contacts.length} fictional contacts</span>
      </div>
      <div className="px-3 py-3 sm:px-5 sm:py-4">
        <p className="text-sm font-medium text-neutral-700">You added a second night in LA.</p>
        <h2 id="presale-title" className="font-heading text-[clamp(1.55rem,7.5vw,1.875rem)] sm:text-4xl uppercase leading-none mt-1">
          Who gets the presale code?
        </h2>
      </div>

      <div className="grid grid-cols-[1.45fr_1fr] border-y-2 border-brutal-fg">
        <div className="bg-brutal-bg bg-grid flex items-center justify-center border-r-2 border-brutal-fg">
          <Radar contacts={contacts} radius={radius} selected={new Set(eligible.map(c => c.id))} compact />
        </div>
        <div role="status" aria-atomic="true" className="flex">
          <span className="sr-only">Within {miles} of downtown Los Angeles</span>
          <dl className="w-full grid grid-rows-3 divide-y divide-neutral-300">
            {[
              { title: 'Nearby', value: inRange.length },
              { title: 'Can email', value: eligible.length, highlight: true },
              { title: 'Also clicked', value: clicked.length },
            ].map(row => (
              <div key={row.title} className={'flex flex-col justify-center px-2.5 sm:px-5 py-1.5 gap-1 ' +
                (row.highlight ? 'bg-brutal-green text-white' : '')}>
                <dt className="text-[11px] sm:text-xs font-bold uppercase tracking-wider">{row.title}</dt>
                <dd className="font-heading text-3xl sm:text-5xl leading-[0.88] tabular-nums">{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className="px-3 sm:px-5 pt-2 pb-3 sm:py-3">
        <div className="flex items-center gap-3">
          <label htmlFor="presale-radius" className="text-sm font-bold">Radius</label>
          <input id="presale-radius" type="range" min="1" max={MAX_RADIUS} step="1" value={radius}
            aria-valuetext={miles} aria-describedby="presale-explanation"
            onChange={event => onRadiusChange(event.currentTarget.valueAsNumber)}
            className="accent-brutal-green min-w-0 flex-1 h-11 cursor-pointer" />
          <span className="font-bold tabular-nums text-sm w-12 text-right">{radius} mi</span>
        </div>
        <p id="presale-explanation" className="text-xs leading-relaxed text-neutral-700 min-h-10">
          {eligible.length
            ? <>Green dots show who you can email. {clicked.length} of {eligible.length} eligible {eligible.length === 1 ? 'fan' : 'fans'} clicked a link in the last three emails.</>
            : 'No fans in this radius are eligible for email. Try a wider area.'}
        </p>
        <Link to={demoPath} className="inline-flex items-center min-h-11 text-sm font-bold text-brutal-green underline underline-offset-4">
          Open this audience in the demo
        </Link>
      </div>
    </section>
  )
}

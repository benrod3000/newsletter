import { useId, useState } from 'react'

function Seats({ fraction, color }: { fraction: number; color: string }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg aria-hidden="true" viewBox="0 0 300 75" className="w-full my-3 block">
      <defs>
        <pattern id={id} width="7.5" height="7.5" patternUnits="userSpaceOnUse">
          <circle cx="3.75" cy="3.75" r="2.35" fill="white" />
        </pattern>
        <mask id={id + '-dots'}>
          <rect width="300" height="75" fill={`url(#${id})`} color="white" />
        </mask>
      </defs>
      <g mask={`url(#${id}-dots)`}>
        <rect width="300" height="75" fill="#434343" />
        <rect width={300 * fraction} height="75" fill={color}
          className="motion-safe:transition-[width] motion-safe:duration-300" />
      </g>
    </svg>
  )
}

export default function AlgorithmSwitch({ eligible }: { eligible: number }) {
  const [reach, setReach] = useState(5)
  const [locked, setLocked] = useState(false)
  const slider = useId()
  const seen = locked ? 0 : 100 * reach
  return (
    <section id="algorithm-switch" aria-labelledby="switch-heading"
      className="scroll-mt-24 bg-brutal-fg text-white px-4 sm:px-8 py-7 sm:py-10">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-wrap justify-between gap-2 text-xs uppercase font-bold tracking-wider">
          <span className="text-brutal-yellow">Los Angeles / Fan presale</span>
          <span>Fictional audiences</span>
        </div>
        <h2 id="switch-heading" className="font-heading text-4xl sm:text-6xl uppercase leading-none mt-4">
          You added a second night in LA. Who gets the presale code?
        </h2>
        <p className="mt-3 text-base text-neutral-200">Your fans get first dibs. Adjust the reach of your announcement and see how many people you can still email.</p>
        <div className="grid grid-cols-2 gap-3 sm:gap-10 mt-4 border-y border-neutral-600 py-4">
          <div className="min-w-0">
            <h3 className="font-bold">Social post</h3>
            <p className="text-sm text-neutral-300">10,000 followers</p>
            <Seats fraction={seen / 10000} color="#f5e642" />
            <p className="text-sm"><strong className="block sm:inline font-heading text-4xl text-brutal-yellow tabular-nums mr-2">{seen.toLocaleString('en-US')}</strong>simulated views</p>
          </div>
          <div className="min-w-0">
            <h3 className="font-bold">Your email list</h3>
            <p className="text-sm text-neutral-300">10,310 contacts</p>
            <Seats fraction={eligible / 10310} color="#81deb3" />
            <p className="text-sm"><strong className="block sm:inline font-heading text-4xl text-[#81deb3] tabular-nums mr-2">{eligible.toLocaleString('en-US')}</strong>eligible for email</p>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-x-10 gap-y-2 items-center mt-5">
          <div>
            <label htmlFor={slider} className="flex justify-between text-sm font-bold">
              Simulated post reach <span>{locked ? 'Offline' : reach + '%'}</span>
            </label>
            <input type="range" id={slider} min="0" max="100" step="1" disabled={locked}
              aria-label="Simulated post reach" aria-valuetext={locked ? 'Offline' : reach + '%, ' + seen.toLocaleString('en-US') + ' simulated views'} value={reach}
              onChange={event => setReach(Number(event.target.value))}
              className="w-full h-11 accent-brutal-yellow cursor-pointer disabled:opacity-40 focus-visible:outline-2" />
          </div>
          <button type="button" role="switch" aria-checked={locked} aria-label="Simulate account lockout"
            onClick={() => setLocked(v => !v)}
            className="flex justify-between items-center gap-3 p-3 border-2 border-white font-bold text-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brutal-yellow">
            Simulate account lockout
            <span aria-hidden="true" className={`flex w-12 shrink-0 p-1 ${locked ? 'justify-end bg-brutal-yellow' : 'bg-neutral-400'}`}>
              <span className="w-4 h-4 bg-brutal-fg" />
            </span>
          </button>
        </div>
        <p role="status" aria-live="polite" className="mt-3 text-sm font-bold text-brutal-yellow">
          {locked ? 'You can’t post from this account. Your independent email list is still available.' :
            'The feed controls who sees a post. Your contacts decide whether you can email them.'}
        </p>
        <p className="mt-2 text-sm text-neutral-300">These are separate audiences. Post views are hypothetical. Email eligibility tells you who you can send to, not who will receive or read the message.</p>
      </div>
    </section>
  )
}

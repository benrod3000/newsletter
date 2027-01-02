import { useState } from 'react'

type Props = { optedOut: boolean; onToggle: () => void }

export default function SignupExample({ optedOut, onToggle }: Props) {
  const [eligibleOnly, setEligibleOnly] = useState(false)
  // These are the four fictional contacts in the CSV, separate from the presale map.
  const contacts = [
    { email: 'ben@example.com', city: 'Los Angeles', status: optedOut ? 'Unsubscribed' : 'Reachable' },
    { email: 'dana@example.com', city: 'Portland', status: 'Reachable' },
    { email: 'sam@example.com', city: 'Denver', status: 'Pending' },
    { email: 'rae@example.com', city: 'Los Angeles', status: 'Unsubscribed' },
  ]
  const eligible = contacts.filter(row => row.status === 'Reachable')

  return (
    <div className="max-w-6xl mx-auto grid lg:grid-cols-[2fr_3fr] gap-6 lg:gap-14 items-start">
      <div className="space-y-4">
        <p className="text-xs font-bold text-brutal-green uppercase tracking-widest">Capture forms</p>
        <h2 className="font-heading text-4xl sm:text-6xl leading-none">
          From signup to <span className="text-brutal-green">follow-up.</span>
        </h2>
        <p className="text-base sm:text-lg leading-relaxed max-w-xl">
          A fan signs up for LA shows on your website. You can see which form they used, what they agreed to and, with permission, which links got a click.
        </p>
        <p className="text-sm text-neutral-700 leading-relaxed max-w-xl">
          Try unsubscribing Ben from this four-person sample list. See who can still get your next email. The sample CSV updates, too.
        </p>
      </div>
      <div className="min-w-0 bg-white border-2 border-brutal-fg">
        <div className="flex items-center justify-between gap-2 flex-wrap px-4 sm:px-5 py-3 border-b-2 border-brutal-fg">
          <div className="flex items-center gap-2.5">
            <span aria-hidden="true" className="bg-brutal-yellow border-2 border-brutal-fg px-2.5 py-1 text-xl font-heading leading-tight">B</span>
            <div>
              <p className="text-xs font-semibold text-neutral-600">Sample contact</p>
              <p className="text-sm font-bold">ben@example.com</p>
            </div>
          </div>
          <span className={'font-bold text-xs uppercase tracking-wider ' + (optedOut ? 'text-neutral-700' : 'text-brutal-green')}>
            {contacts[0].status}
          </span>
        </div>
        <div className="grid sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-neutral-300">
          <div className="p-4 sm:p-5 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-brutal-muted">Original signup</p>
            <blockquote className="border-l-3 border-brutal-green pl-3 text-sm font-bold">“Email me about shows in Los Angeles.”</blockquote>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              {[
                ['Form', 'Site footer'],
                ['Location', 'Los Angeles, CA'],
                ['Email permission', optedOut ? 'Withdrawn' : 'Granted'],
                ['Email tracking', optedOut ? 'Off' : 'Allowed'],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-neutral-600">{label}</dt>
                  <dd className="font-bold mt-0.5">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="text-xs text-neutral-600">Single opt-in records the signup without verifying who controls the inbox.</p>
          </div>
          <div className="p-4 sm:p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-brutal-muted mb-3">Contact history</p>
            <ol>
              {[
                ['12 Mar', 'Signed up for LA show alerts'],
                ['12 Mar', 'Opted in to email tracking'],
                ['02 Apr', 'Show announcement open signal'],
                ['02 Apr', 'Ticket link click recorded'],
                ...(optedOut ? [['Today', 'Unsubscribed from marketing emails']] : []),
              ].map(([when, what]) => (
                <li key={what} className="flex gap-2.5 text-xs pb-2.5 items-baseline">
                  <span className="shrink-0 bg-brutal-green size-2" aria-hidden="true" />
                  <span className="text-neutral-600 shrink-0 w-10">{when}</span>
                  <span className="font-semibold">{what}</span>
                </li>
              ))}
            </ol>
            <p className="text-xs text-neutral-600">Mail apps can load images and check links automatically.</p>
          </div>
        </div>
        <div className="border-y border-neutral-300 px-4 sm:px-5 py-3 flex flex-wrap gap-3 items-center justify-between">
          <div role="status" aria-atomic="true" className="text-sm">
            <p className="font-bold">{eligible.length} of {contacts.length} contacts eligible for email</p>
            <p>{optedOut ? 'Ben stays on file but won’t get your next email.' : 'You can send Ben the presale code.'}</p>
          </div>
          <button type="button" onClick={onToggle} className="min-h-11 border-2 px-3 py-2 text-sm font-bold cursor-pointer hover:bg-brutal-yellow">
            {optedOut ? 'Reset example' : 'Simulate unsubscribe'}
          </button>
        </div>
        <details className="px-4 sm:px-5">
          <summary className="cursor-pointer text-sm font-semibold py-3">See the four sample contacts</summary>
          <label className="flex items-center gap-2 min-h-11 text-sm">
            <input type="checkbox" className="size-4 accent-brutal-green" checked={eligibleOnly}
              onChange={event => setEligibleOnly(event.target.checked)} /> Email-eligible only
          </label>
          <ul className="text-xs divide-y divide-neutral-200">
            {(eligibleOnly ? eligible : contacts).map(row => (
              <li key={row.email} className="flex items-center justify-between flex-wrap py-2 gap-2">
                <div><p className="font-semibold">{row.email}</p><p>{row.city}</p></div>
                <span className="font-semibold">{row.status}</span>
              </li>
            ))}
          </ul>
        </details>
      </div>
    </div>
  )
}

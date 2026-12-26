import { useState } from 'react'

export default function WordPressInstall({ url }) {
  const [host, setHost] = useState('')
  if (!url) return <p className="text-sm">Activate this form before sharing it or testing an installation.</p>
  return (
    <details className="border border-neutral-300 p-3 text-sm bg-white">
      <summary className="cursor-pointer font-semibold py-2">Install on WordPress</summary>
      <div className="space-y-3 pt-2">
        <label className="block">Where is your site hosted?
          <select className="block mt-1 w-full bg-white border p-2 text-base" value={host} onChange={e => setHost(e.target.value)}>
            <option value="">I’m not sure</option>
            <option value="com">WordPress.com</option>
            <option value="self">Self-hosted WordPress</option>
          </select>
        </label>
        {host === 'com' && <p>Check whether your plan and hosting settings allow frames and scripts. <a className="underline" href="https://wordpress.com/support/code/" target="_blank" rel="noopener noreferrer">WordPress.com code support</a></p>}
        {host === 'self' && <p>Your editor permissions or site settings may remove frames or scripts when you save.</p>}
        <p>To show the form inline, add a <strong>Custom HTML</strong> block and paste the embed code. Save a draft, reopen it and check that both the iframe and script remain.</p>
        <p>If either disappears or the form gets cut off, replace the block with a <strong>Button</strong> and use this link instead.</p>
        <label className="block">Hosted form link
          <input className="block w-full border p-2 text-base mt-1" readOnly value={url} onFocus={e => e.target.select()} />
        </label>
        <a className="inline-block underline py-2" href={url} target="_blank" rel="noopener noreferrer">Open live form in a new tab</a>
        <p>Submissions here are real. Use the editor preview to try the success screen without signing up.</p>
        <p className="font-semibold">After publishing</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Open the page signed out on a phone and a computer.</li>
          <li>Tab through the fields. Leave a required field blank and check that the error and submit button stay visible.</li>
          <li>For a download, check the file description and marketing choice before sharing.</li>
        </ul>
      </div>
    </details>
  )
}

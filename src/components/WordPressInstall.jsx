import { useState } from 'react'

function CopyHostedLink({ url }) {
  const [status, setStatus] = useState('')
  async function copy() {
    setStatus('pending')
    try {
      await navigator.clipboard.writeText(url)
      setStatus('copied')
    } catch {
      setStatus('manual')
    }
  }
  return (
    <div>
      <button type="button" className="min-h-11 border-2 border-black px-3 font-semibold" onClick={copy} disabled={status === 'pending'}>
        Copy hosted form link
      </button>
      <p role="status">
        {status === 'copied' && 'Link copied. Paste it into your WordPress button.'}
        {status === 'manual' && 'Select the hosted form link above and copy it manually.'}
      </p>
    </div>
  )
}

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
        <details className="border border-neutral-300 p-3 space-y-3">
          <summary className="cursor-pointer font-semibold py-1">Use the Veloce Forms plugin</summary>
          <p>For sites that allow plugin uploads. Requires WordPress 6.3 or later and PHP 7.4 or later.</p>
          <a className="inline-block underline py-2" href="/assets/veloce-forms-0.2.0.zip" download>Download Veloce Forms 0.2.0 (test ZIP)</a>
          <ol className="list-decimal pl-5 space-y-2">
            <li>In WordPress, go to <strong>Plugins → Add Plugin → Upload Plugin</strong>. Choose the ZIP, then Install Now and Activate.</li>
            <li>Edit a page, add the <strong>Veloce Form</strong> block and paste the hosted form link below. No API key needed.</li>
            <li>Preview the page and check the form and its backup link. Submissions in WordPress previews are real.</li>
          </ol>
          <p>An inline form shares the visitor’s IP address with Veloce when it loads. Choose link only in the block to wait until they click.</p>
          <label className="block">Classic editor shortcode
            <input className="block w-full border p-2 text-base mt-1" readOnly value={`[veloce_form url="${url}"]`} onFocus={e => e.target.select()} />
          </label>
        </details>
        <p>To show the form inline without a plugin, add a <strong>Custom HTML</strong> block and paste the embed code. Save a draft, reopen it and check that both the iframe and script remain.</p>
        <p>If WordPress removes the embed or cuts it off, replace it with a <strong>Buttons</strong> block. Label the button “Get tour dates” and paste the hosted form link into its link field. Save and reopen the post to check the link. No plugin needed.</p>
        <label className="block">Hosted form link
          <input className="block w-full border p-2 text-base mt-1" readOnly value={url} onFocus={e => e.target.select()} />
        </label>
        <CopyHostedLink key={url} url={url} />
        <a className="inline-block underline py-2" href={url} target="_blank" rel="noopener noreferrer">Open live form in a new tab</a>
        <p>Submissions here are real. Use the editor preview to try the success screen without signing up.</p>
        <p className="font-semibold">After publishing</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Open the page signed out on a phone and a computer.</li>
          <li>Using a button? Press Tab to reach it and Enter to open the form. Check the headline before sharing.</li>
          <li>Tab through the fields. Leave a required field blank and check that the error and submit button stay visible.</li>
          <li>For a download, check the file description and marketing choice before sharing.</li>
        </ul>
      </div>
    </details>
  )
}

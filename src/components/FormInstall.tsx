import { useState } from 'react'
import { matchedEmbed } from '../lib/matched-embed.mjs'

type Placement = { enabled?: boolean; id?: string; origin?: string }
type Props = { base:string; widgetId:string; standard:string; placement?:Placement; close:()=>void }

function site(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password ? url.origin : ''
  } catch { return '' }
}

function suggestedPage(address:string, approved:string) {
  if (!approved || !/^https?:\/\//i.test(address.trim())) return ''
  try {
    const page = new URL(address)
    const destination = new URL(approved)
    const bare = (name:string) => name.replace(/^www\./,'')
    if (page.username || page.password || page.port || destination.port ||
        page.search || page.hash || bare(page.hostname) !== bare(destination.hostname)) return ''
    destination.pathname = page.pathname
    return destination.href
  } catch { return '' }
}

function CopySelection({ value, link }: { value:string; link:boolean }) {
  const [status,setStatus] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setStatus(link ? 'Form link copied.' : 'Embed code copied.')
    } catch {
      setStatus('Clipboard unavailable. Select the text above and copy it manually.')
    }
  }
  return <div className="space-y-2 min-w-0">
    <textarea readOnly aria-label={link ? 'Hosted form link' : 'Selected embed code'} rows={link ? 2 : 5}
      className="block w-full bg-brutal-fg text-brutal-yellow p-3 text-sm font-mono" value={value}
      onFocus={event => event.target.select()} />
    <div className="flex flex-wrap gap-3 items-center">
      <button type="button" onClick={copy} className="bg-brutal-yellow border-2 border-brutal-fg font-bold px-4 min-h-11">
        {link ? 'Copy form link' : 'Copy embed code'}
      </button>
      <span role="status" className="text-sm">{status}</span>
    </div>
  </div>
}

export default function FormInstall({base,widgetId,standard,placement,close}:Props) {
  const [platform,setPlatform] = useState('Other website')
  const [method,setMethod] = useState('standard')
  const [address,setAddress] = useState('')
  const url = base + '/' + encodeURIComponent(widgetId)
  const approved = placement?.enabled === true && typeof placement.id === 'string' &&
    /^[a-zA-Z0-9_-]{1,64}$/.test(placement.id) && /^[a-zA-Z0-9_-]{1,100}$/.test(widgetId) &&
    placement.origin && site(placement.origin) === placement.origin ? placement.origin : ''
  const link = method === 'link'
  const match = method === 'match'
  const allowed = !match || Boolean(approved && site(address) === approved)
  const suggestion = !allowed ? suggestedPage(address,approved) : ''
  const value = link ? url : match ? (allowed ? matchedEmbed(base,widgetId,placement?.id) : '') : standard
  const target = match && allowed ? new URL(address) : null
  const hashRoute = Boolean(target?.hash)
  if (target && !hashRoute) target.hash = new URLSearchParams({ 'veloce-test': placement?.id ?? '', form: widgetId }).toString()
  const controls = 'block mt-1 w-full min-h-11 border border-brutal-fg bg-white text-base px-2'
  return <section aria-label="Install capture form" className="space-y-3 text-sm min-w-0">
    <div className="flex items-center justify-between gap-2">
      <h3 className="font-bold text-lg">Add this form to your site</h3>
      <button type="button" className="underline min-h-11" onClick={close}>Close</button>
    </div>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="min-w-0">Website platform
        <select className={controls} value={platform} onChange={e=>setPlatform(e.target.value)}>
          <option>Other website</option><option>Shopify</option><option>WordPress</option><option>Squarespace</option>
        </select>
      </label>
      <label className="min-w-0">Installation method
        <select className={controls} value={method} onChange={e=>setMethod(e.target.value)}>
          <option value="standard">Standard embed</option>
          <option value="match" disabled={!approved}>Match my site</option>
          <option value="link">Hosted form link</option>
        </select>
      </label>
    </div>
    {!approved && !link && <p>Match my site requires an approved website. You can use the standard embed or hosted link now.</p>}
    {match && <div className="space-y-2">
      <label>Published page URL
        <input type="url" aria-invalid={Boolean(address && !allowed)} autoComplete="off" className={controls} value={address} placeholder="https://example.com/signup"
          onChange={e=>setAddress(e.target.value)}/>
      </label>
      <p role="status" className="break-words">{allowed ? 'Page matches the approved site.' :
        !address.trim() ? 'Paste the full published page address on '+approved+'.' :
        suggestion ? 'This address differs from your approved site. Check the suggested address before using it.' :
        'Enter a page on '+approved+'. Include https:// and check the www prefix and port.'}</p>
      {suggestion && <button type="button" className="min-h-11 underline text-left break-all" onClick={()=>setAddress(suggestion)}>
        Use {suggestion}
      </button>}
    </div>}
    {!link && <div className="space-y-1">
      <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center min-h-11 font-bold underline">Preview form before installing</a>
      <p>Check the fields and consent text on the hosted form. {match
        ? 'Check site colors and fonts on the published page after installation.'
        : 'If the embed appears blank or shows code, use a hosted link instead.'}</p>
    </div>}
    {allowed && <>
      <p>{link ? (
        platform === 'Shopify' ? 'In the theme editor, choose a section with a button. Set its label and paste the form address into the button link. Preview the template before saving.' :
        platform === 'WordPress' ? 'Add a Buttons block. Enter your button text, select the button and use the link tool to paste the form address. Apply the link and preview the page.' :
        platform === 'Squarespace' ? 'Add a Button Block. Enter your button text and set its link to the form address. Save and preview the page.' :
        'Paste this address into a button or text link.'
      ) :
        platform === 'Shopify' ? 'Open the target template in the theme editor. Add a Custom Liquid section if available, paste the code and preview before saving. Changes can affect every page using this template. If unavailable, use a hosted link.' :
        platform === 'WordPress' ? 'Add a Custom HTML block and paste the code. Save and reopen the page to check that the editor kept the script.' :
        platform === 'Squarespace' ? 'Paste the code into a Code Block in HTML mode. Check the published page while signed out.' :
        'Paste the code into an HTML block where the form should appear.'}
        {match && ' Place it in the same section as the button you want to match.'}</p>
      <CopySelection key={value} value={value} link={link}/>
      {target && <div className="space-y-2 border-l-4 border-brutal-green pl-3">
        {hashRoute ? <p>Use the published page URL without a fragment for this check. For hash-based sites, inspect the form manually.</p> : <>
          <a href={target.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center min-h-11 font-bold underline">Test my installation</a>
          <p>After publishing, open the test page and look for a result above the form. This checks the signup button without submitting. No result? Confirm the page kept both the iframe and script, or try the hosted link.</p>
        </>}
      </div>}
      {link ? <div className="space-y-2">
        <p>Your button uses your website’s styling. The form opens on a separate page. No code or DNS changes required.</p>
        <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center min-h-11 font-bold underline">Preview hosted form</a>
      </div> : <div>
        <button type="button" className="min-h-11 underline" onClick={()=>setMethod('link')}>Scripts or frames blocked? Use a hosted link</button>
        <p>You can also use this link with your site’s own button. No DNS changes required.</p>
      </div>}
      <p>Open the published page on your phone and check that the form and its consent options are visible before sharing.</p>
    </>}
  </section>
}

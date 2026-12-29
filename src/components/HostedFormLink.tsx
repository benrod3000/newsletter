import { useState } from 'react'

export default function HostedFormLink({ url, platform }: { url: string, platform: 'WordPress' | 'Squarespace' }) {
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
    <div className="space-y-2">
      <label className="block">{platform === 'WordPress' ? 'Hosted form link' : 'Squarespace button URL'}
        <input className="block w-full border p-2 text-base mt-1" readOnly value={url} onFocus={e => e.target.select()} />
      </label>
      <button type="button" className="min-h-11 border-2 border-black px-3 font-semibold" onClick={copy} disabled={status === 'pending'}>
        {platform === 'WordPress' ? 'Copy hosted form link' : 'Copy Squarespace URL'}
      </button>
      <p role="status">
        {status === 'copied' && `Link copied. Paste it into your ${platform} button.`}
        {status === 'manual' && 'Select the link above and copy it manually.'}
      </p>
    </div>
  )
}

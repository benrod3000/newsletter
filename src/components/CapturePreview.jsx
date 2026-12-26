import { useState } from 'react'
import CaptureFormView from './CaptureFormView'

export default function CapturePreview({form, previewWidth}) {
  const [previewState, setPreviewState] = useState('Form')
  const previewSuccess = previewState === 'Success' || previewState === 'No file'
  return <>
    <div className="flex flex-wrap gap-1" role="group" aria-label="Preview state">
      {['Form','Error','Success',...(form.type==='lead_magnet'?['No file']:[])].map(mode =>
        <button key={mode} type="button" aria-pressed={previewState === mode} onClick={()=>setPreviewState(mode)}
          className={`border border-neutral-200 px-3 min-h-10 text-xs ${previewState === mode ? 'bg-brutal-yellow' : 'bg-white'}`}>{mode}</button>
      )}
    </div>
    <div className={`mx-auto w-full min-w-0 transition-[max-width] motion-reduce:transition-none ${previewWidth === 'mobile' ? 'max-w-[375px]' : 'max-w-none'}`}>
      <div inert={true}>
        <CaptureFormView widget={form} preview submitted={previewSuccess}
          error={previewState === 'Error' ? 'Please enter your email.' : ''}
          emailSent={previewState === 'Success' && form.type === 'lead_magnet'}
          downloadUrl={previewSuccess && form.type === 'coupon' ? form.download_url || 'EXAMPLE' : null} />
      </div>
    </div>
  </>
}

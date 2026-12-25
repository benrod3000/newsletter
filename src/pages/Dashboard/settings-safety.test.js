import { describe, it, expect } from 'vitest'
import { buildBrandingPatch, settingsError, providerEvidence } from './settings-safety'

describe('settings write safety', () => {
  it('never writes when no workspace settings loaded', () => {
    expect(buildBrandingPatch({ sender_name: 'Example' }, null)).toEqual({})
  })
  it('omits unchanged credentials, hidden flags and missing fields', () => {
    const base = { sender_name: 'Saved', email_provider: 'resend', has_resend_api_key: true, sandbox_mode: false }
    expect(buildBrandingPatch({ ...base, sandbox_mode: true, resend_api_key: '', ses_region: 'us-east-1' }, base)).toEqual({})
  })
  it('sends only edited fields and supports deliberate credential removal', () => {
    expect(buildBrandingPatch({ sender_name: 'New', resend_api_key: null, sendgrid_api_key: 'replacement' }, { sender_name: 'Old' }))
      .toEqual({ sender_name: 'New', resend_api_key: null, sendgrid_api_key: 'replacement' })
  })
  it('extracts structured API messages rather than rendering an object', () => {
    expect(settingsError({ response: { data: { error: { code: 'FORBIDDEN', message: 'Owners only' } } } }, 'Failed')).toBe('Owners only')
  })
})

describe('saved provider evidence',()=>{
  it('does not treat populated SES fields as a verified key',()=>{
    expect(providerEvidence({provider:'ses',configured:true,key_valid:true},'ses').label).toBe('Required SES fields present')
  })
  it('does not attribute an old provider result to a new configuration',()=>{
    expect(providerEvidence({provider:'resend',configured:true,key_valid:true},'ses').label).toBe('Status unavailable')
  })
})

it('distinguishes simulation, domain verification and an unchecked sender',()=>{
  const saved={provider:'resend',configured:true,key_valid:true}
  expect(providerEvidence({...saved,sandbox_mode:true},'resend').label).toBe('Sandbox is on')
  expect(providerEvidence({...saved,sender_verified:true},'resend').label).toBe('Key and sending domain verified')
  expect(providerEvidence({...saved,sender_verified:null},'resend').label).toBe('Key check passed')
})

import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import PlacementInstall from './PlacementInstall'
import { widgetsAPI } from '../lib/api'
vi.mock('../lib/api',()=>({widgetsAPI:{placement:vi.fn()}}))
vi.mock('./FormInstall',()=>({default:({placement})=><span>{placement?.origin || 'Standard'}</span>}))
afterEach(()=>{ cleanup(); vi.restoreAllMocks(); widgetsAPI.placement.mockReset() })
const props={workspaceId:'ws',widgetId:'form'}
it('keeps editor installation independent',()=>{
  render(<PlacementInstall {...props} owner={false}/>)
  expect(screen.getByText('Standard')).toBeTruthy()
  expect(widgetsAPI.placement).not.toHaveBeenCalled()
})
it('shows the challenge, waits for approval and clears on revoke',async()=>{
  const origin='https://example.com'
  for (const [status,data] of [['ready',null],['issued',{name:'test',value:'sample-token',expires:Date.now()+900000}],['pending',null],['approved',{origin,enabled:true}],['revoked',null]]) {
    widgetsAPI.placement.mockResolvedValueOnce({data:{status,data}})
  }
  render(<PlacementInstall {...props} owner/>)
  fireEvent.click(await screen.findByText('Site verification'))
  fireEvent.change(screen.getByLabelText('Website origin'),{target:{value:origin}})
  fireEvent.click(screen.getByText('Get TXT record'))
  await screen.findByText('sample-token')
  fireEvent.click(screen.getByText('Verify record'))
  await screen.findByText(/not visible/)
  expect(screen.getByText('Standard')).toBeTruthy()
  fireEvent.click(screen.getByText('Verify record'))
  await screen.findByText(origin)
  vi.spyOn(window,'confirm').mockReturnValue(true)
  fireEvent.click(screen.getByText('Revoke approved site'))
  await screen.findByText('Site approval removed.')
  expect(screen.getByText('Standard')).toBeTruthy()
})

it('resumes a pending replacement and cancels only that challenge',async()=>{
  const origin='https://existing.example'
  const pending={origin:'https://new.example',name:'_veloce.new.example',value:'pending-token',expires:Date.now()+900000}
  widgetsAPI.placement.mockResolvedValueOnce({data:{status:'ready',data:{origin,enabled:true},pending}})
    .mockResolvedValueOnce({data:{status:'cancelled'}})
  render(<PlacementInstall {...props} owner/>)
  fireEvent.click(await screen.findByText(/Site verification/))
  expect(screen.getByLabelText('Website origin').value).toBe(pending.origin)
  expect(screen.getByText(pending.value)).toBeTruthy()
  fireEvent.click(screen.getByText('Cancel pending verification'))
  await screen.findByText(/Pending verification cancelled/)
  expect(widgetsAPI.placement).toHaveBeenLastCalledWith('ws','form','cancel',pending.origin,pending.value)
  expect(screen.getByText(origin)).toBeTruthy()
  expect(screen.queryByText(pending.value)).toBeNull()
})

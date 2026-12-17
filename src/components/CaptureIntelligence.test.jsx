import {describe,it,expect,vi,beforeEach,afterEach} from 'vitest'
import {render,screen,cleanup} from '@testing-library/react'
import CaptureIntelligence from './CaptureIntelligence'
import {validCaptureReport} from '../lib/capture-report'
import {widgetsAPI} from '../lib/api'
vi.mock('../lib/api',()=>({widgetsAPI:{intelligence:vi.fn()}}))
const fixture={widget_id:'form-a',period:{days:7,start:'2026-12-09T00:00:00Z',end:'2026-12-16T00:00:00Z'},submission_rows:5,distinct_linked_contacts:2,current_email_eligible:1,current_contacts_with_coordinates:1,submission_coordinate_pairs:2,unlinked_submission_rows:1,location_sources:{ip_estimate:2,browser_reported:1,disabled:0,unavailable:1,unknown:1}}
beforeEach(()=>vi.clearAllMocks())
afterEach(cleanup)
describe('capture intelligence',()=>{
  it('rejects inconsistent counts and stale form/window responses',()=>{
    expect(validCaptureReport(fixture,'form-a',7)).toBe(true)
    expect(validCaptureReport(fixture,'form-b',7)).toBe(false)
    expect(validCaptureReport(fixture,'form-a',30)).toBe(false)
    expect(validCaptureReport({...fixture,current_email_eligible:3},'form-a',7)).toBe(false)
    expect(validCaptureReport({...fixture,location_sources:{...fixture.location_sources,unknown:0}},'form-a',7)).toBe(false)
  })
  it('displays submission and current contact evidence separately',async()=>{
    widgetsAPI.intelligence.mockResolvedValueOnce({data:fixture})
    render(<CaptureIntelligence workspaceId="a" widgetId="form-a" days={7}/>)
    expect(await screen.findByText('Distinct linked contacts')).toBeInTheDocument()
    expect(screen.getByText('Currently email eligible')).toBeInTheDocument()
    expect(screen.getByText(/do not measure new acquisitions/)).toBeInTheDocument()
    expect(widgetsAPI.intelligence).toHaveBeenCalledWith('a','form-a',7,expect.anything())
  })
  it('does not substitute zero on a failed report',async()=>{
    widgetsAPI.intelligence.mockRejectedValueOnce({response:{status:422}})
    render(<CaptureIntelligence workspaceId="a" widgetId="form-a" days={7}/>)
    expect(await screen.findByRole('alert')).toHaveTextContent('shorter reporting window')
    expect(screen.queryByText('Currently email eligible')).not.toBeInTheDocument()
  })
})

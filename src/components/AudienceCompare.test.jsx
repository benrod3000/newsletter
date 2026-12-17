import { describe,it,expect,vi } from 'vitest'
import { render,screen,fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import AudienceCompare,{validComparison} from './AudienceCompare'
import { subscribersAPI } from '../lib/api'
vi.mock('../lib/api',()=>({subscribersAPI:{geoCompare:vi.fn()}}))
const result={areas:[{matched:5,email_eligible:3},{matched:4,email_eligible:3}],unique_matched:7,unique_email_eligible:5,overlapping_email_eligible:1,repeated_email_matches:1,coordinate_source:'all'}
const locations=[{lat:33,lng:-117,radius:25,city:'Market A'},{lat:34,lng:-118,radius:25,city:'Market B'}]
describe('audience comparison',()=>{
  it('rejects inconsistent counts and wrong filter responses',()=>{
    expect(validComparison(result,2,'all')).toBe(true)
    expect(validComparison(result,2,'unknown')).toBe(false)
    expect(validComparison({...result,unique_email_eligible:6},2,'all')).toBe(false)
    expect(validComparison({...result,unique_matched:4},2,'all')).toBe(false)
  })
  it('requests aggregate results only when asked and renders per-market counts',async()=>{
    subscribersAPI.geoCompare.mockResolvedValueOnce({data:result})
    render(<MemoryRouter><AudienceCompare workspaceId="workspace" locations={locations} source="all" otherFilters={false}/></MemoryRouter>)
    expect(subscribersAPI.geoCompare).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button',{name:'Compare applied areas'}))
    expect(await screen.findByText('Market A')).toBeInTheDocument()
    expect(screen.getByText(/1 repeated eligible matches/)).toBeInTheDocument()
    expect(screen.getByRole('region',{name:'Tour Planner'})).toBeInTheDocument()
    expect(screen.getAllByRole('link',{name:/Review stop contacts/})).toHaveLength(2)
    expect(subscribersAPI.geoCompare).toHaveBeenCalledWith('workspace',{areas:'33,-117,25;34,-118,25',coordinate_source:'all'},expect.anything())
  })
  it('does not compare under unrelated filters',()=>{
    render(<MemoryRouter><AudienceCompare workspaceId="workspace" locations={locations} source="all" otherFilters={true}/></MemoryRouter>)
    expect(screen.getByRole('button',{name:'Compare applied areas'})).toBeDisabled()
  })
})

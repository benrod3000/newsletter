import { contactEntry } from '../lib/contact-entry'
import {describe,it,expect,vi,afterEach} from 'vitest'
import {render,screen,fireEvent,cleanup} from '@testing-library/react'
import {MemoryRouter} from 'react-router-dom'
import AudiencePassport from './WorkspaceAudiencePassport'
vi.mock('../stores/authStore',()=>({useAuthStore:()=>({role:'owner'})}))
vi.mock('../lib/api',()=>({analyticsAPI:{overview:vi.fn()}}))
afterEach(cleanup)
const overview={total_subscribers:200,reachable_email_subscribers:181,located_subscribers:162,period:{days:30,start:'2026-11-17T00:00:00Z',end:'2026-12-17T00:00:00Z',truncated:false}}
const props={overview,days:30,workspaceId:'w',role:'owner',refreshing:false}
const ui=(overrides:Partial<typeof props>={})=><MemoryRouter><AudiencePassport {...props} {...overrides}/></MemoryRouter>
describe('audience passport',()=>{
 it('opens each location source without inheriting a radius',()=>{
   render(ui())
   expect(screen.getByText(/38 without a recorded pair/)).toBeInTheDocument()
   fireEvent.click(screen.getByText('Review contacts by location source'))
   for (const [name,source] of [['IP-derived estimate','ip_estimate'],['Visitor-shared coordinates','browser_reported'],['Unknown source (mapped)','unknown'],['Missing or invalid coordinates','missing']]) {
     const url=new URL(screen.getByRole('link',{name}).getAttribute('href')!, 'https://example.invalid')
     expect(url.pathname).toBe('/dashboard/subscribers')
     expect(contactEntry(url.search)).toEqual({explicit:true,invalid:false,source,geography:false})
   }
 })
 it('counts permission gaps among eligible contacts only and leaves unavailable counts unknown',()=>{
   const data={...overview,tracking_permitted_email_subscribers:180}
   const {rerender}=render(ui({overview:data}))
   expect(screen.getByText('1 contact has no recorded tracking permission.')).toBeInTheDocument()
   rerender(ui())
   expect(screen.queryByText(/no recorded tracking permission/)).not.toBeInTheDocument()
   expect(screen.getByText('Permission counts unavailable.')).toBeInTheDocument()
 })
 it('shows a current snapshot with reports initially tucked away',()=>{
   render(ui())
   expect(screen.getByText('200')).toBeInTheDocument()
   expect(screen.getByText('181')).toBeInTheDocument()
   expect(screen.getByText('162')).toBeInTheDocument()
   expect(screen.getByRole('link',{name:'Explore markets'})).toHaveAttribute('href','/dashboard/subscribers?view=geography')
   const toggle=screen.getByRole('button',{name:/reports & media kit/i})
   expect(toggle).toHaveAttribute('aria-expanded','false')
   expect(screen.queryByRole('button',{name:'Open printable report'})).not.toBeInTheDocument()
   fireEvent.click(toggle)
   expect(screen.getByRole('button',{name:'Open printable report'})).toBeInTheDocument()
   expect(screen.getByRole('textbox',{name:'Artist, brand or organization'})).toBeInTheDocument()
 })
 it('preserves report review while blocking export during a refresh',()=>{
   const {rerender}=render(ui())
   fireEvent.click(screen.getByRole('button',{name:/reports & media kit/i}))
   fireEvent.change(screen.getByRole('textbox',{name:'Artist, brand or organization'}),{target:{value:'Example'}})
   fireEvent.click(screen.getByRole('checkbox'))
   expect(screen.getByRole('button',{name:'Open media kit / save PDF'})).toBeInTheDocument()
   rerender(ui({refreshing:true}))
   expect(screen.queryByRole('button',{name:'Open media kit / save PDF'})).not.toBeInTheDocument()
   expect(screen.queryByRole('button',{name:'Open printable report'})).not.toBeInTheDocument()
 })
 it('keeps incomplete reporting windows and inconsistent coverage explicit',()=>{
   render(ui({overview:{...overview,reachable_email_subscribers:201,period:{...overview.period,truncated:true}}}))
   expect(screen.getByText('Not measured')).toBeInTheDocument()
   fireEvent.click(screen.getByRole('button',{name:/reports & media kit/i}))
   expect(screen.getByText(/Complete reporting evidence is unavailable/)).toBeInTheDocument()
   expect(screen.queryByRole('button',{name:'Open printable report'})).not.toBeInTheDocument()
 })
 it('keeps the partner-facing report out of viewer mode',()=>{
   render(ui({role:'viewer'}))
   fireEvent.click(screen.getByRole('button',{name:/reports/i}))
   expect(screen.getByRole('button',{name:'Open printable report'})).toBeInTheDocument()
   expect(screen.queryByRole('textbox',{name:'Artist, brand or organization'})).not.toBeInTheDocument()
 })
})

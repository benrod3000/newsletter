import {describe,it,expect,vi,afterEach} from 'vitest'
import {render,screen,fireEvent,cleanup,waitFor} from '@testing-library/react'
import AudienceMediaKit from './AudienceMediaKit'
import {analyticsAPI} from '../lib/api'

let role='owner'
vi.mock('../stores/authStore',()=>({useAuthStore:()=>({role})}))
vi.mock('../lib/api',()=>({analyticsAPI:{overview:vi.fn()}}))
const overview={period:{days:30,start:'2026-11-16T00:00:00Z',end:'2026-12-16T00:00:00Z',truncated:false},total_subscribers:109,reachable_email_subscribers:87,located_subscribers:98,new_subscribers:19,email_messages_sent:0,lead_magnet:{submissions:31}}
const market={measuredAt:overview.period.end,result:{coordinate_source:'all',areas:[{matched:60,email_eligible:43},{matched:25,email_eligible:21}]},locations:[{city:'San Diego',radius:15},{city:'Los Angeles',radius:20}]}
function fill(){fireEvent.change(screen.getByRole('textbox',{name:'Artist, brand or organization'}),{target:{value:'Example Artist'}})}
const button=()=>screen.queryByRole('button',{name:'Open media kit / save PDF'})
const approve=()=>fireEvent.click(screen.getByRole('checkbox'))
afterEach(()=>{cleanup();vi.restoreAllMocks();analyticsAPI.overview.mockReset();role='owner'})
describe('media kit export quality gates',()=>{
  it('requires explicit approval and resets approval when report evidence changes',()=>{
    const {rerender}=render(<AudienceMediaKit overview={overview} days={30} workspaceId="w"/>)
    fill();expect(button()).not.toBeInTheDocument()
    approve();expect(button()).toBeInTheDocument()
    rerender(<AudienceMediaKit overview={overview} days={30} workspaceId="w" refreshing/>)
    expect(button()).not.toBeInTheDocument()
    rerender(<AudienceMediaKit overview={{...overview,total_subscribers:129}} days={30} workspaceId="w"/>)
    expect(button()).not.toBeInTheDocument()
    expect(screen.getByRole('checkbox')).not.toBeChecked()
    approve();expect(button()).toBeInTheDocument()
    fireEvent.change(screen.getByRole('combobox',{name:'Purpose'}),{target:{value:'booking'}})
    expect(button()).not.toBeInTheDocument()
  })
  it('blocks incomplete windows and viewer export',()=>{
    const {rerender}=render(<AudienceMediaKit overview={{...overview,period:{...overview.period,truncated:true}}} days={30} workspaceId="w"/>)
    fill();expect(button()).not.toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Complete report evidence is unavailable')
    role='viewer'
    rerender(<AudienceMediaKit overview={overview} days={30} workspaceId="w"/>)
    expect(screen.queryByRole('region',{name:'Audience media kit'})).not.toBeInTheDocument()
  })
  it('prints a reviewed document with no external resources and handles a blocked window',()=>{
    const open=vi.spyOn(window,'open').mockReturnValue(null)
    render(<AudienceMediaKit overview={overview} days={30} workspaceId="w"/>)
    fill();approve();fireEvent.click(button())
    expect(screen.getByRole('alert')).toHaveTextContent('report window was blocked')
    const doc=document.implementation.createHTMLDocument()
    const popup={document:doc,opener:window,print:vi.fn(),close:vi.fn()}
    open.mockReturnValue(popup)
    fireEvent.click(button())
    expect(popup.opener).toBeNull()
    expect(doc.querySelector('h1').textContent).toBe('Example Artist | Audience media kit')
    expect(doc.querySelector('script,link,img')).toBeNull()
    doc.querySelector('button').click()
    expect(popup.print).toHaveBeenCalledOnce()
  })
  it('cancels an outstanding market overview request when leaving',async()=>{
    analyticsAPI.overview.mockImplementation(()=>new Promise(()=>{}))
    const {unmount}=render(<AudienceMediaKit workspaceId="w" market={market}/>)
    fireEvent.click(screen.getByRole('button',{name:'Load workspace evidence'}))
    await waitFor(()=>expect(analyticsAPI.overview).toHaveBeenCalledOnce())
    const signal=analyticsAPI.overview.mock.calls[0][2]
    expect(signal.aborted).toBe(false)
    unmount()
    expect(signal.aborted).toBe(true)
  })
})

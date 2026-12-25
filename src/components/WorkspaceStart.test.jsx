import {describe,it,expect} from 'vitest'
import {render,screen} from '@testing-library/react'
import {MemoryRouter} from 'react-router-dom'
import WorkspaceStart from './WorkspaceStart'
import {startEvidence} from '../lib/workspace-start'

describe('workspace start guide',()=>{
  it('prioritizes collection for an empty workspace and keeps unknown provider status distinct',()=>{
    const e=startEvidence({total_subscribers:0,reachable_email_subscribers:0},null,'owner')
    expect(e.steps.map(s=>s.status)).toEqual(['needs attention','needs attention','unknown','next'])
    expect(e.steps[0].to).toBe('/dashboard/widgets')
    expect(startEvidence(null,null,'owner')).toBeNull()
    expect(startEvidence({total_subscribers:0},null,'viewer')).toBeNull()
  })
  it('does not treat impossible eligibility counts or unmeasured activity as readiness',()=>{
    const e=startEvidence({total_subscribers:5,reachable_email_subscribers:6},{configured:false},'editor')
    expect(e.eligible).toBeNull()
    expect(e.steps[1].status).toBe('unknown')
    expect(e.steps[2].to).toBe('/docs/setup')
    expect(startEvidence({total_subscribers:5,reachable_email_subscribers:5,campaigns_sent:0,period:{truncated:true}},{configured:true,key_valid:true},'owner')).toBeNull()
  })
  it('links to the sample workspace and real capture workflow without requiring a provider',()=>{
    render(<MemoryRouter><WorkspaceStart stats={{total_subscribers:0,reachable_email_subscribers:0}} provider={null} role="owner"/></MemoryRouter>)
    expect(screen.getByRole('link',{name:/explore sample workspace/i})).toHaveAttribute('href','/demo')
    expect(screen.getByRole('link',{name:'Create capture form'})).toHaveAttribute('href','/dashboard/widgets')
    expect(screen.getByText(/it won’t save contacts or send email/i)).toBeInTheDocument()
    expect(screen.getByRole('link',{name:'Import CSV'})).toHaveAttribute('href','/dashboard/subscribers?import=csv')
    expect(screen.getByRole('link',{name:'Review sending setup'})).toHaveAttribute('href','/dashboard/settings#email-delivery')
    expect(screen.getByText('Not verified')).toBeInTheDocument()
  })
})

it('distinguishes a rejected key, unknown readiness and a recorded connection',()=>{
  const step = provider => startEvidence({total_subscribers:0},provider,'owner').steps[2]
  expect(step({configured:true,key_valid:false}).detail).toMatch(/rejected/)
  expect(step({configured:true,key_valid:null}).status).toBe('unknown')
  expect(step({configured:true,key_valid:true}).status).toBe('recorded')
  expect(step({configured:false,key_valid:true}).status).toBe('needs attention')
})

it('never recommends a live test in sandbox',()=>{
  const guide=startEvidence({total_subscribers:0},{sandbox_mode:true,configured:false},'owner')
  expect(guide.steps[2].detail).toContain('Sandbox')
  expect(guide.steps[3].detail).not.toContain('Send a test')
})

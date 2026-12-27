import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import AudienceCommandCenter, { commandCenterEvidence } from './AudienceCommandCenter'

describe('audience command center',()=>{
  it('keeps exact measured zero distinct from unavailable or inconsistent totals',()=>{
    expect(commandCenterEvidence({total_subscribers:0,reachable_email_subscribers:0,located_subscribers:0})).toEqual({total:0,reach:{part:0,total:0,missing:0,percent:null},location:{part:0,total:0,missing:0,percent:null}})
    expect(commandCenterEvidence({total_subscribers:10,reachable_email_subscribers:11,located_subscribers:null})).toEqual({total:10,reach:null,location:null})
  })
  it('offers the sample presale instead of an empty map for a new workspace',()=>{
    render(<MemoryRouter><AudienceCommandCenter stats={{total_subscribers:0}} provider={null} role="owner"/></MemoryRouter>)
    expect(screen.getByRole('link',{name:'Try the LA presale demo'})).toHaveAttribute('href','/demo')
  })
  it('links directly to workspace geography and source-specific contact filters',()=>{
    render(<MemoryRouter><AudienceCommandCenter stats={{total_subscribers:100,reachable_email_subscribers:80,located_subscribers:90}} provider={null} role="owner"/></MemoryRouter>)
    expect(screen.getByText('80.0% of contacts')).toBeInTheDocument()
    expect(screen.getByText('90.0% of contacts')).toBeInTheDocument()
    expect(screen.getByRole('link',{name:/open audience atlas/i})).toHaveAttribute('href','/dashboard/subscribers?view=geography')
    expect(screen.getByRole('link',{name:/review location gaps/i})).toHaveAttribute('href','/dashboard/subscribers?coordinate_source=missing')
    expect(screen.getByRole('link',{name:/review unknown sources/i})).toHaveAttribute('href','/dashboard/subscribers?coordinate_source=unknown')
    expect(screen.getByText('Provider readiness not verified')).toBeInTheDocument()
    expect(screen.getByRole('link',{name:/open capture forms/i})).toHaveAttribute('href','/dashboard/widgets')
    expect(screen.getByRole('link',{name:/open audience passport/i})).toHaveAttribute('href','/dashboard/analytics')
  })
  it('does not claim readiness or give a fabricated audience on failure',()=>{
    render(<MemoryRouter><AudienceCommandCenter stats={null} provider={{configured:false}} role="viewer"/></MemoryRouter>)
    expect(screen.getAllByText('Not measured')).toHaveLength(3)
    expect(screen.getByText('Sending setup needs attention')).toBeInTheDocument()
    expect(screen.getByRole('link',{name:'Review sending setup'})).toHaveAttribute('href','/docs/setup')
    expect(screen.queryByRole('link',{name:/open capture forms/i})).not.toBeInTheDocument()
    expect(screen.getByRole('link',{name:/open audience passport/i})).toHaveAttribute('href','/dashboard/analytics')
  })
})

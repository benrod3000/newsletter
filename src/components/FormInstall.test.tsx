import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import FormInstall from './FormInstall'

const props={base:'https://forms.invalid/w',widgetId:'tee',standard:'standard snippet',close:vi.fn()}
const placement={enabled:true,id:'block1',origin:'https://shop.invalid'}
afterEach(()=>{ cleanup(); vi.unstubAllGlobals() })
function choose(value:string) {
  fireEvent.change(screen.getByLabelText('Installation method'),{target:{value}})
}
it('offers a hosted link and specific instructions without site approval',()=>{
  render(<FormInstall {...props}/>)
  expect(screen.getByRole('option',{name:'Match my site'})).toBeDisabled()
  for (const [value,hint] of [['WordPress','Custom HTML'],['Squarespace','Code Block']]) {
    fireEvent.change(screen.getByLabelText('Website platform'),{target:{value}})
    expect(screen.getByText(new RegExp(hint))).toBeInTheDocument()
  }
  fireEvent.click(screen.getByText(/Scripts or frames/))
  expect(screen.getByLabelText('Hosted form link')).toHaveValue('https://forms.invalid/w/tee')
})
it('requires an exact approved origin and copies the displayed matched snippet only',async()=>{
  const writeText=vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('navigator',{clipboard:{writeText}})
  render(<FormInstall {...props} placement={placement}/>)
  choose('match')
  const type=(value:string)=>fireEvent.change(screen.getByLabelText('Published page URL'),{target:{value}})
  for(const input of ['http://shop.invalid','https://shop.invalid.other.invalid','https://www.shop.invalid','https://shop.invalid:8443','https://a@shop.invalid']) {
    type(input)
    expect(screen.queryByText('Copy embed code')).toBeNull()
    expect(screen.queryByText('Test my installation')).toBeNull()
    expect(screen.getByRole('link',{name:'Preview form before installing'})).toHaveAttribute('href','https://forms.invalid/w/tee')
  }
  type('https://shop.invalid/events?private=123')
  const code=(screen.getByLabelText('Selected embed code') as HTMLTextAreaElement).value
  expect(code).toContain('data-placement="block1"')
  expect(code).not.toContain('private')
  fireEvent.click(screen.getByText('Copy embed code'))
  await screen.findByText('Embed code copied.')
  expect(writeText).toHaveBeenCalledWith(code)
  choose('standard')
  expect(screen.getByLabelText('Selected embed code')).toHaveValue('standard snippet')
  expect(screen.queryByText('Embed code copied.')).toBeNull()
})
it('keeps manual copy available when the clipboard is unavailable',async()=>{
  vi.stubGlobal('navigator',{})
  render(<FormInstall {...props}/>)
  fireEvent.click(screen.getByText('Copy embed code'))
  await screen.findByText(/Clipboard unavailable/)
  expect(screen.getByLabelText('Selected embed code')).toHaveValue('standard snippet')
})

it('opens a placement-specific test only on the approved page without opener access',()=>{
  render(<FormInstall {...props} placement={placement}/>)
  choose('match')
  const type=(value:string)=>fireEvent.change(screen.getByLabelText('Published page URL'),{target:{value}})
  type('https://other.invalid')
  expect(screen.queryByText('Test my installation')).toBeNull()
  type('https://shop.invalid/show')
  const testLink=screen.getByRole('link',{name:'Test my installation'})
  expect(testLink.getAttribute('href')).toBe('https://shop.invalid/show#veloce-test=block1&form=tee')
  expect(testLink.getAttribute('rel')).toBe('noopener noreferrer')
  type('https://shop.invalid/#/events')
  expect(screen.queryByText('Test my installation')).toBeNull()
})

it('keeps Shopify embeds available without approval and offers a site button on each platform',()=>{
  render(<FormInstall {...props}/>)
  const platform=screen.getByLabelText('Website platform')
  fireEvent.change(platform,{target:{value:'Shopify'}})
  expect(screen.getByText(/Custom Liquid/)).toBeInTheDocument()
  expect(screen.getByLabelText('Selected embed code')).toHaveValue(props.standard)
  choose('link')
  for (const [value,hint] of [['Shopify','button link'],['WordPress','Buttons block'],['Squarespace','Button Block']]) {
    fireEvent.change(platform,{target:{value}})
    expect(screen.getByText(new RegExp(hint))).toBeInTheDocument()
    const preview=screen.getByRole('link',{name:'Preview hosted form'})
    expect(preview).toHaveAttribute('href','https://forms.invalid/w/tee')
    expect(preview).toHaveAttribute('rel','noopener noreferrer')
    expect(screen.queryByLabelText('Selected embed code')).toBeNull()
  }
  choose('standard')
  expect(screen.queryByText('Preview hosted form')).toBeNull()
})

it.each(['WordPress','Squarespace','Shopify','Other website'])('keeps the %s preview separate from the installation test',(platform)=>{
  render(<FormInstall {...props}/>)
  fireEvent.change(screen.getByLabelText('Website platform'),{target:{value:platform}})
  const preview=screen.getByRole('link',{name:'Preview form before installing'})
  expect(preview).toHaveAttribute('href','https://forms.invalid/w/tee')
  expect(preview).toHaveAttribute('rel','noopener noreferrer')
  expect(screen.queryByText('Test my installation')).toBeNull()
  choose('link')
  expect(screen.queryByText('Preview form before installing')).toBeNull()
})

it('keeps the original address until the owner chooses the approved page',()=>{
  render(<FormInstall {...props} placement={placement}/>)
  choose('match')
  const input=screen.getByLabelText('Published page URL')
  const type=(value:string)=>fireEvent.change(input,{target:{value}})
  for(const value of ['http://a@shop.invalid','https://shop.invalid.other.invalid','https://shop.invalid:8443','http://shop.invalid/?key=x','http://shop.invalid/#/events']){
    type(value)
    expect(screen.queryByRole('button',{name:/^Use https/})).toBeNull()
  }
  type('http://www.shop.invalid//events/tickets')
  expect(input).toHaveValue('http://www.shop.invalid//events/tickets')
  expect(screen.queryByText('Copy embed code')).toBeNull()
  fireEvent.click(screen.getByRole('button',{name:'Use https://shop.invalid//events/tickets'}))
  expect(input).toHaveValue('https://shop.invalid//events/tickets')
  expect(screen.getByText('Copy embed code')).toBeInTheDocument()
  expect(screen.getByText('Test my installation')).toHaveAttribute('href','https://shop.invalid//events/tickets#veloce-test=block1&form=tee')
})

import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import WordPressRegistration from './WordPressRegistration'

afterEach(cleanup)
const result = {step:'confirm-signup', ticket:'private-fixture', subject:'42', email:'fan@example.invalid'}
function Check({onVerify,onExpire}) {
  return <><button type="button" onClick={()=>onVerify('test')}>Verify</button><button type="button" onClick={onExpire}>Expire</button></>
}
function show(confirm, response=result) {
  render(<MemoryRouter><WordPressRegistration result={response} confirm={confirm} Challenge={Check}/></MemoryRouter>)
}
function fill() {
  fireEvent.change(screen.getByLabelText('Workspace name'), {target:{value:'  LA sessions  '}})
  fireEvent.click(screen.getByRole('checkbox'))
  fireEvent.click(screen.getByText('Verify'))
}
it('requires fresh verification, explicit confirmation and a workspace name',async()=>{
  const send = vi.fn().mockResolvedValue(true)
  show(send)
  const button = screen.getByText('Create workspace')
  expect(button).toBeDisabled()
  expect(screen.getByRole('checkbox')).not.toBeChecked()
  expect(document.body.innerHTML).not.toContain(result.ticket)
  fill()
  fireEvent.click(screen.getByText('Expire'))
  expect(button).toBeDisabled()
  fireEvent.click(screen.getByText('Verify'))
  fireEvent.click(button)
  fireEvent.click(button)
  expect(send).toHaveBeenCalledTimes(1)
  expect(send).toHaveBeenCalledWith({ticket:result.ticket,subject:'42',email:result.email,name:'LA sessions',confirmed:true,turnstile_token:'test'})
  expect(await screen.findByRole('status')).toHaveTextContent('Confirmation accepted')
})
it.each(['require-totp','sign-in-to-link','continue-login','unavailable'])('never registers a %s response',step=>{
  const send=vi.fn()
  show(send,{step})
  expect(screen.queryByRole('checkbox')).toBeNull()
  expect(screen.getByRole('link')).toHaveAttribute('href','/login?setup=wordpress')
  expect(send).not.toHaveBeenCalled()
})
it('stops after an uncertain result',async()=>{
  show(vi.fn().mockRejectedValue(new Error('offline')))
  fill()
  fireEvent.click(screen.getByText('Create workspace'))
  expect(await screen.findByRole('alert')).toHaveTextContent('couldn’t confirm')
  expect(screen.queryByRole('checkbox')).toBeNull()
})

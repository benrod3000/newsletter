import {StrictMode} from 'react'
import {afterEach,expect,it,vi} from 'vitest'
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react'
import WordpressAccount,{authorizationUrl} from './WordpressAccount'
const m=vi.hoisted(()=>({api:vi.fn(),take:vi.fn()}))
vi.mock('../lib/api',()=>({wordpressLink:m.api}))
vi.mock('../lib/wordpress-return',()=>({takeWordpressReturn:m.take}))
afterEach(()=>{cleanup();vi.resetAllMocks()})
it('allows only WordPress.com identity authorization',()=>{
  const url='https://public-api.wordpress.com/oauth2/authenticate?scope=auth'
  expect(authorizationUrl(url)).toBe(url)
  expect(authorizationUrl(url+'&scope=global')).toBeNull()
  expect(authorizationUrl(url.replace('wordpress.com','wordpress.com.invalid'))).toBeNull()
})
it('finishes once in strict mode and checks the result',async()=>{
  m.take.mockReturnValueOnce(new URLSearchParams('state=test&code=fixture'))
  m.api.mockResolvedValue({data:{status:'linked'}})
  render(<StrictMode><WordpressAccount totp={true}/></StrictMode>)
  await screen.findByText(/Account linked/)
  expect(m.api.mock.calls.map(call=>call[0])).toEqual(['finish','status'])
  expect(screen.getByLabelText('Current authenticator code')).toBeTruthy()
})
it('keeps cancellation separate from unlink and clears credentials',async()=>{
  m.take.mockReturnValueOnce(new URLSearchParams('state=fixture'))
  m.api.mockResolvedValueOnce({data:{status:'rejected'}}).mockResolvedValueOnce({data:{status:'linked'}})
    .mockResolvedValueOnce({data:{status:'unlinked'}})
  render(<WordpressAccount totp={false}/>)
  await screen.findByText(/Link cancelled/)
  const password=screen.getByLabelText('Veloce password')
  fireEvent.change(password,{target:{value:'fixture'}})
  fireEvent.click(screen.getByText('Unlink WordPress.com'))
  await waitFor(()=>expect(m.api).toHaveBeenLastCalledWith('unlink',{password:'fixture',code:''}))
  await screen.findByText(/Account disconnected/)
  expect(password).toHaveValue('')
})

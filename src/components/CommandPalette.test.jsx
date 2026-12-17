import {describe,it,expect,vi,afterEach} from 'vitest'
import {render,screen,fireEvent,cleanup} from '@testing-library/react'
import {MemoryRouter,useLocation} from 'react-router-dom'
import CommandPalette from './CommandPalette'
import {CommandActionProvider} from './CommandActionContext'
let role='owner'
vi.mock('../stores/authStore',()=>({useAuthStore:()=>({role})}))
afterEach(()=>{cleanup();role='owner'})
function Current(){const l=useLocation();return <div data-testid="path">{l.pathname}</div>}
function page(){render(<MemoryRouter initialEntries={['/dashboard']}><CommandActionProvider><button onClick={()=>window.dispatchEvent(new CustomEvent('toggle-command-palette'))}>Search</button><CommandPalette/><Current/></CommandActionProvider></MemoryRouter>);const trigger=screen.getByRole('button',{name:'Search',exact:true});trigger.focus();fireEvent.click(trigger);return trigger}
describe('workspace command search',()=>{
 it('finds Atlas and Passport using their signature names',()=>{
   page();fireEvent.change(screen.getByRole('textbox',{name:'Search commands'}),{target:{value:'audience atlas'}})
   fireEvent.click(screen.getByRole('button',{name:/Audience Atlas/}))
   expect(screen.getByTestId('path')).toHaveTextContent('/dashboard/subscribers')
   fireEvent.click(screen.getByRole('button',{name:'Search',exact:true}))
   fireEvent.change(screen.getByRole('textbox',{name:'Search commands'}),{target:{value:'audience passport'}})
   fireEvent.click(screen.getByRole('button',{name:/Analytics/}))
   expect(screen.getByTestId('path')).toHaveTextContent('/dashboard/analytics')
 })
 it('finds the media kit and navigates to analytics',()=>{
   page();fireEvent.change(screen.getByRole('textbox',{name:'Search commands'}),{target:{value:'media kit'}})
   fireEvent.click(screen.getByRole('button',{name:/Audience Media Kit/}))
   expect(screen.getByTestId('path')).toHaveTextContent('/dashboard/analytics')
 })
 it('opens contacts for an unmatched search and restores focus on close',()=>{
   const trigger=page()
   const input=screen.getByRole('textbox',{name:'Search commands'})
   expect(input).toHaveFocus()
   fireEvent.change(input,{target:{value:'someone@example.invalid'}})
   fireEvent.click(screen.getByRole('button',{name:/Open Contacts/}))
   expect(screen.getByTestId('path')).toHaveTextContent('/dashboard/subscribers')
   expect(trigger).toHaveFocus()
 })
 it('does not advertise editor-only media kit creation to viewers',()=>{
   role='viewer';page();fireEvent.change(screen.getByRole('textbox',{name:'Search commands'}),{target:{value:'media kit'}})
   expect(screen.queryByRole('button',{name:/Audience Media Kit/})).not.toBeInTheDocument()
 })
})

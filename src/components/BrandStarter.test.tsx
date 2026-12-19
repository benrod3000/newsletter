import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen, fireEvent } from '@testing-library/react'
import { Editor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import BrandStarter, { BrandHeader, startBroadcast } from './BrandStarter'
import { brandTheme } from '../lib/brand-profile'

const get=vi.hoisted(()=>vi.fn())
vi.mock('../lib/api',()=>({brandingAPI:{get}}))
const colors={primary:'#123456',secondary:'#fffaf0',appearance:{font:'serif',radius:5}}
const editors:Editor[]=[]
function create(content='') {
  const editor=new Editor({extensions:[StarterKit,BrandHeader],content})
  editors.push(editor)
  return editor
}
afterEach(()=>{cleanup();editors.splice(0).forEach(e=>e.destroy())})
it('inserts only on confirmation and preserves editable styling after reopening',async()=>{
  get.mockResolvedValueOnce({data:{data:{brand_colors:colors}}})
  const editor=create()
  render(<BrandStarter workspaceId="west" editor={editor}/>)
  fireEvent.click(screen.getByText('Start with a branded headline'))
  fireEvent.change(await screen.findByLabelText('Newsletter headline'),{target:{value:'LA <Friday>'}})
  expect(editor.isEmpty).toBe(true)
  fireEvent.click(screen.getByText('Add headline to draft'))
  expect(editor.getHTML()).toContain('&lt;Friday&gt;')
  const reopened=create(editor.getHTML())
  expect(reopened.getJSON().content?.[0]).toMatchObject({type:'brandHeader',attrs:{...{primary:colors.primary,secondary:colors.secondary},font:'serif'}})
  reopened.commands.insertContentAt(1,'Live ')
  expect(reopened.getText()).toContain('Live LA')
  expect(reopened.getHTML()).toContain('font-family: serif')
  expect(reopened.getHTML()).toContain('<p></p>')
})
it('leaves existing content and read-only drafts alone',()=>{
  const theme=brandTheme(colors)!
  const editor=create('<p>Existing copy</p>')
  expect(startBroadcast(editor,theme,'New')).toBe(false)
  expect(editor.getHTML()).toBe('<p>Existing copy</p>')
  const locked=create()
  locked.setEditable(false)
  expect(startBroadcast(locked,theme,'New')).toBe(false)
})
it('does not carry arbitrary style declarations through imports',()=>{
  const editor=create('<h1 data-veloce-header="1" data-primary="bad" style="position:fixed">News</h1>')
  expect(editor.getHTML()).toBe('<h1>News</h1>')
})

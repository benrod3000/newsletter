import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen, fireEvent } from '@testing-library/react'
import { Editor } from '@tiptap/react'
import { TemplateImage } from './TemplateImage'
import { TemplateLink } from './TemplateLink'
import StarterKit from '@tiptap/starter-kit'
import BrandStarter, { BrandHeader, startBroadcast } from './BrandStarter'
import { brandTheme } from '../lib/brand-profile'

const get=vi.hoisted(()=>vi.fn())
vi.mock('../lib/api',()=>({brandingAPI:{get}}))
const colors={primary:'#123456',secondary:'#fffaf0',appearance:{font:'serif',radius:5}}
const editors:Editor[]=[]
function create(content='') {
  const editor=new Editor({extensions:[StarterKit.configure({link:false}),TemplateLink,TemplateImage,BrandHeader],content})
  editors.push(editor)
  return editor
}
afterEach(()=>{cleanup();editors.splice(0).forEach(e=>e.destroy())})
it('inserts only on confirmation and preserves editable styling after reopening',async()=>{
  get.mockResolvedValueOnce({data:{data:{brand_colors:colors}}})
  const editor=create()
  render(<BrandStarter workspaceId="west" editor={editor}/>)
  fireEvent.click(screen.getByText(/Start with a branded headline/))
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

it.each([
  {kind:'Announcement',fields:['What’s new','What happens next'],cta:'Read more'},
  {kind:'Event',fields:['Event description','Date and time','Venue and city'],cta:'Get tickets'},
  {kind:'Product',fields:['Product description','Price','Availability'],cta:'Shop now'},
])('round trips $kind copy, line breaks and button styling',async({kind,fields,cta})=>{
  get.mockResolvedValueOnce({data:{data:{brand_colors:colors}}})
  const editor=create()
  render(<BrandStarter workspaceId="west" editor={editor}/>)
  fireEvent.click(screen.getByText(/Start with a branded headline/))
  fireEvent.change(await screen.findByLabelText('Newsletter layout'),{target:{value:kind}})
  fireEvent.change(screen.getByLabelText('Newsletter headline'),{target:{value:'New release'}})
  fields.forEach((field,i)=>fireEvent.change(screen.getByLabelText(field),{target:{value:i?'Details '+i:'Line one\nLine two'}}))
  const submit=screen.getByText('Add template to draft')
  const url=screen.getByLabelText('Button destination')
  fireEvent.change(url,{target:{value:'https://user:pass@example.invalid'}})
  expect(submit).toBeDisabled()
  expect(editor.isEmpty).toBe(true)
  fireEvent.change(url,{target:{value:'https://example.invalid/show'}})
  fireEvent.click(submit)
  const reopened=create(editor.getHTML())
  const doc=new DOMParser().parseFromString(reopened.getHTML(),'text/html')
  const link=doc.querySelector('a')!
  expect(link.href).toBe('https://example.invalid/show')
  expect(link.textContent).toBe(cta)
  expect(link.style.borderRadius).toBe('5px')
  expect(link.style.fontFamily).toBe('serif')
  expect(doc.querySelector('br')).toBeTruthy()
  expect(doc.body.textContent).toContain('Details 1')
  expect(reopened.getText()).toContain('New release')
})

it('loads only selected images and keeps alt text, order and widths after reopening',async()=>{
  const logo='https://example.invalid/logo.png'
  const feature='https://example.invalid/show.jpg'
  get.mockResolvedValueOnce({data:{data:{brand_colors:colors,logo_url:logo}}})
  const editor=create()
  render(<BrandStarter workspaceId="west" editor={editor}/>)
  fireEvent.click(screen.getByText(/Start with a branded headline/))
  fireEvent.change(await screen.findByLabelText('Newsletter headline'),{target:{value:'Friday'}})
  expect(screen.queryByRole('img')).toBeNull()
  fireEvent.click(screen.getByLabelText('Include workspace logo'))
  fireEvent.change(screen.getByLabelText('Logo alt text'),{target:{value:'Westbound'}})
  fireEvent.load(screen.getByAltText('Westbound'))
  const field=screen.getByLabelText('Featured image URL')
  fireEvent.change(field,{target:{value:'http://example.invalid/pic.jpg'}})
  expect(screen.getByText('Preview image')).toBeDisabled()
  fireEvent.change(field,{target:{value:feature}})
  fireEvent.click(screen.getByText('Preview image'))
  const insert=screen.getByText('Add headline to draft')
  expect(insert).toBeDisabled()
  fireEvent.change(screen.getByLabelText('Featured image alt text'),{target:{value:'Stage lights'}})
  expect(insert).toBeDisabled()
  fireEvent.load(screen.getByAltText('Stage lights'))
  fireEvent.click(insert)
  const saved=create(editor.getHTML())
  const doc=new DOMParser().parseFromString(saved.getHTML(),'text/html')
  expect([...doc.body.children].slice(0,3).map(el=>el.tagName)).toEqual(['IMG','H1','IMG'])
  expect(Array.from(doc.images,img=>[img.src,img.alt,img.getAttribute('width')])).toEqual([
    [logo,'Westbound','160'],[feature,'Stage lights','600'],
  ])
})
it('recovers from a broken image without writing to the editor',async()=>{
  get.mockResolvedValueOnce({data:{data:{brand_colors:colors}}})
  const editor=create()
  render(<BrandStarter workspaceId="west" editor={editor}/>)
  fireEvent.click(screen.getByText(/Start with a branded headline/))
  fireEvent.change(await screen.findByLabelText('Newsletter headline'),{target:{value:'Friday'}})
  fireEvent.change(screen.getByLabelText('Featured image URL'),{target:{value:'https://example.invalid/missing.jpg'}})
  fireEvent.click(screen.getByText('Preview image'))
  fireEvent.error(screen.getByAltText(''))
  expect(screen.getByRole('alert')).toBeTruthy()
  expect(screen.getByText('Add headline to draft')).toBeDisabled()
  fireEvent.click(screen.getByText('Remove image'))
  expect(screen.getByText('Add headline to draft')).toBeEnabled()
  expect(editor.isEmpty).toBe(true)
})

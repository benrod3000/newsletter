import {it,expect,afterEach} from 'vitest'
import {render,screen,fireEvent,cleanup} from '@testing-library/react'
import CapturePreview from './CapturePreview'
afterEach(cleanup)
const form={type:'lead_magnet',size:'large',headline:'Live session',button_text:'Get file',success_message:'Check your inbox!',collect_location:false}
it('shows error and delivery states without enabling submission',()=>{
  const {rerender}=render(<CapturePreview form={form} previewWidth="desktop"/>)
  fireEvent.click(screen.getByText('Error'))
  expect(screen.getByText('Please enter your email.')).toBeInTheDocument()
  expect(screen.getByText('Get file').closest('button')).toBeDisabled()
  fireEvent.click(screen.getByText('Success'))
  expect(screen.getByText('Check your inbox!')).toBeInTheDocument()
  fireEvent.click(screen.getByText('No file'))
  rerender(<CapturePreview form={form} previewWidth="mobile"/>)
  expect(screen.getByText(/Contact the sender/)).toBeInTheDocument()
  expect(screen.queryByText('Check your inbox!')).toBeNull()
  expect(screen.queryByText('Open your download')).toBeNull()
})
it('keeps download states out of newsletters',()=>{
  render(<CapturePreview form={{...form,type:'newsletter'}} previewWidth="mobile"/>)
  expect(screen.queryByText('No file')).toBeNull()
})

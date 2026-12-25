import {it, expect, vi, afterEach} from 'vitest'
import {render, screen, fireEvent, cleanup} from '@testing-library/react'
import CaptureColors from './CaptureColors'
afterEach(cleanup)
const defaults={primary_color:'#f5e642',button_text_color:'#0a0a0a',text_color:'#0a0a0a',bg_color:'#f5f5f0',border_color:'#0a0a0a'}
it('measures the button and white card separately and changes only the requested color',()=>{
  const styles={...defaults,primary_color:'#fff',button_text_color:'#fff',text_color:'#000',bg_color:'#000'}
  const change=vi.fn()
  render(<CaptureColors defaults={defaults} styles={styles} onChange={change}/>)
  expect(screen.getByLabelText('Button and header picker')).toHaveValue('#ffffff')
  expect(screen.getByText(/21.00:1 contrast on the white form card/)).toBeInTheDocument()
  fireEvent.click(screen.getByText('Use black text'))
  expect(change).toHaveBeenCalledWith({...styles,button_text_color:'#000000'})
  fireEvent.click(screen.getByLabelText('Reset Outer background'))
  expect(change).toHaveBeenLastCalledWith({...styles,bg_color:defaults.bg_color})
})
it('avoids giving a contrast score for an incomplete value',()=>{
  render(<CaptureColors defaults={defaults} styles={{primary_color:'#12'}} onChange={vi.fn()}/>)
  expect(screen.getByLabelText('Button and header hex')).toHaveAttribute('aria-invalid','true')
  expect(screen.queryByText(/contrast on the button/)).toBeNull()
})

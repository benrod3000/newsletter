import {describe,it,expect,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import Btn from './Button'
describe('shared action button',()=>{
  it('exposes workspace style hooks and retains behavior',()=>{
    const click=vi.fn()
    const {rerender}=render(<Btn variant="secondary" size="md" onClick={click}>Review</Btn>)
    const button=screen.getByRole('button',{name:'Review'})
    expect(button).toHaveAttribute('data-veloce-button','secondary')
    expect(button).toHaveAttribute('data-button-size','md')
    fireEvent.click(button)
    expect(click).toHaveBeenCalledOnce()
    rerender(<Btn loading onClick={click}>Review</Btn>)
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy','true')
  })
})

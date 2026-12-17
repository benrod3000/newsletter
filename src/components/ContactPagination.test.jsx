import {describe,it,expect,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import ContactPagination from './ContactPagination'
describe('contact pagination',()=>{
  it('shows the current range and changes page size or page explicitly',()=>{
    const onPage=vi.fn(),onSize=vi.fn()
    render(<ContactPagination page={1} perPage={25} total={510} onPage={onPage} onSize={onSize}/>)
    expect(screen.getByText('1–25 of 510')).toBeInTheDocument()
    expect(screen.getByRole('button',{name:'Previous'})).toBeDisabled()
    fireEvent.click(screen.getByRole('button',{name:'Next'}))
    expect(onPage).toHaveBeenCalledWith(2)
    fireEvent.change(screen.getByLabelText('Rows'),{target:{value:'10'}})
    expect(onSize).toHaveBeenCalledWith(10)
  })
  it('does not offer another page at the end',()=>{
    render(<ContactPagination page={3} perPage={10} total={21} position="bottom" onPage={()=>{}} onSize={()=>{}}/>)
    expect(screen.getByText('21–21 of 21')).toBeInTheDocument()
    expect(screen.getByRole('button',{name:'Next'})).toBeDisabled()
    expect(screen.queryByLabelText('Rows')).not.toBeInTheDocument()
  })
})

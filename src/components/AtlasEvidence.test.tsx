import {describe,it,expect,afterEach} from 'vitest'
import {render,screen,cleanup} from '@testing-library/react'
import AtlasEvidence from './AtlasEvidence'
const props={areaCount:2,maxRadius:25,draftChanged:true,sourceFiltered:false,loading:false}
afterEach(cleanup)
describe('Atlas evidence',()=>{
 it('shows server counts and identifies unapplied areas',()=>{
   render(<AtlasEvidence {...props} matched={100} eligible={72}/>)
   expect(screen.getByText('100')).toBeInTheDocument()
   expect(screen.getByText('72')).toBeInTheDocument()
   expect(screen.getByText(/28 matches are ineligible/)).toBeVisible()
   expect(screen.getByText('Draft preview')).toBeInTheDocument()
   expect(screen.getByText('2 areas · up to 25 mi')).toBeInTheDocument()
 })
 it('does not display outdated numbers while calculating',()=>{
   render(<AtlasEvidence {...props} matched={100} eligible={72} loading/>)
   expect(screen.getAllByText('Calculating…')).toHaveLength(2)
   expect(screen.queryByText('72')).not.toBeInTheDocument()
   expect(screen.queryByText(/ineligible/)).toBeNull()
 })
 it('distinguishes zero from unavailable and rejects impossible eligibility',()=>{
   const {rerender}=render(<AtlasEvidence {...props} matched={0} eligible={0}/>)
   expect(screen.getAllByText('0')).toHaveLength(2)
   rerender(<AtlasEvidence {...props} matched={5} eligible={6}/>)
   expect(screen.getByText('Unavailable')).toBeInTheDocument()
   rerender(<AtlasEvidence {...props} matched={null} eligible={0} sourceFiltered/>)
   expect(screen.getAllByText('Unavailable')).toHaveLength(2)
   expect(screen.getByText('Source-matched contacts')).toBeInTheDocument()
 })
})

import { describe,it,expect } from 'vitest'
import { contactEntry } from './contact-entry'
describe('contact entry links',()=>{
  it('opens an explicit source selection or geography without inheriting a previous radius',()=>{
    expect(contactEntry('?coordinate_source=missing')).toEqual({explicit:true,invalid:false,source:'missing',geography:false})
    expect(contactEntry('?view=geography')).toEqual({explicit:true,invalid:false,source:'all',geography:true})
    expect(contactEntry('')).toEqual({explicit:false,invalid:false,source:'all',geography:false})
  })
  it('rejects unknown or repeated filter values instead of silently widening the audience',()=>{
    expect(contactEntry('?coordinate_source=precise').invalid).toBe(true)
    expect(contactEntry('?coordinate_source=missing&coordinate_source=all').invalid).toBe(true)
    expect(contactEntry('?view=unknown').invalid).toBe(true)
    for(const q of ['?area=', '?area=,0,25','?area=91,0,25','?area=0,0,101','?area=0,0,1&area=1,1,2','?area=0,0,25,3']) expect(contactEntry(q).invalid).toBe(true)
    expect(contactEntry('?area=0,0,1').radius.locations[0]).toMatchObject({lat:0,lng:0,radius:1})
  })
})

import {describe,it,expect} from 'vitest'
import {geoSelectionKey,isMappablePoint} from './geo-selection'
describe('geographic selection evidence',()=>{
  it('distinguishes draft radius, coordinates, and removed areas from the applied selection',()=>{
    const a=[{lat:0,lng:0,radius:10,city:'A'}]
    expect(geoSelectionKey(a)).toBe(geoSelectionKey([{...a[0],city:'B'}]))
    expect(geoSelectionKey(a)).not.toBe(geoSelectionKey([{...a[0],radius:25}]))
    expect(geoSelectionKey(a)).not.toBe(geoSelectionKey([{...a[0],lat:1}]))
    expect(geoSelectionKey(a)).not.toBe(geoSelectionKey([]))
  })
  it('accepts zero coordinates but rejects missing, invalid and nonnumeric points',()=>{
    expect(isMappablePoint(0,0)).toBe(true)
    for(const [lat,lng] of [[null,0],[0,null],[91,0],[0,181],['0',0],[NaN,0]]) expect(isMappablePoint(lat,lng)).toBe(false)
  })
})

import { isLocationSource } from './location-source'
import { normalizeRadiusFilter } from './radius-storage'

/** A command-center link starts a new, explicit selection; it never inherits a stale radius. */
export function contactEntry(search: string) {
  const params = new URLSearchParams(search)
  const source = params.getAll('coordinate_source')
  const view = params.getAll('view')
  const area = params.getAll('area')
  const explicit = source.length>0 || view.length>0 || area.length>0
  const parts = area[0]?.split(',') ?? []
  const numeric = parts.length===3 && parts.every(p=>/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(p))
  const radius = numeric ? normalizeRadiusFilter({locations:[{lat:Number(parts[0]),lng:Number(parts[1]),radius:Number(parts[2])}]}) : null
  const invalid = source.length>1 || view.length>1 || area.length>1 || (area.length===1 && !radius) ||
    (source.length===1 && !isLocationSource(source[0])) ||
    (view.length===1 && view[0]!=='geography')
  return { explicit, invalid, source: source[0] ?? 'all', geography: view[0]==='geography' || area.length>0, ...(area.length ? {radius} : {}) }
}

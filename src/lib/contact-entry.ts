import { isLocationSource } from './location-source'

/** A command-center link starts a new, explicit selection; it never inherits a stale radius. */
export function contactEntry(search: string) {
  const params = new URLSearchParams(search)
  const source = params.getAll('coordinate_source')
  const view = params.getAll('view')
  const explicit = source.length>0 || view.length>0
  const invalid = source.length>1 || view.length>1 ||
    (source.length===1 && !isLocationSource(source[0])) ||
    (view.length===1 && view[0]!=='geography')
  return { explicit, invalid, source: source[0] ?? 'all', geography: view[0]==='geography' }
}

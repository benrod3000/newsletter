// Compare targeting coordinates and radii, not presentation labels.
export function geoSelectionKey(locations = []) {
  return JSON.stringify(locations.map(({lat,lng,radius})=>[lat,lng,radius??10]))
}
export function isMappablePoint(lat,lng) {
  return Number.isFinite(lat)&&Number.isFinite(lng)&&Math.abs(lat)<=90&&Math.abs(lng)<=180
}

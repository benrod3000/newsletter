// Clear provider details before analytics and router initialization.
let pending:URLSearchParams|null=null
if (location.pathname==='/dashboard/settings' && location.hash.startsWith('#wp-link=')) {
  pending=new URLSearchParams(location.hash.slice('#wp-link='.length))
  history.replaceState(history.state,'',location.pathname+location.search)
}
export function hasWordpressReturn(){return pending!==null}
export function takeWordpressReturn(){
  const result=pending
  pending=null
  return result
}

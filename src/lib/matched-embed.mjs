export function matchedEmbed(base, widget, placement) {
  if (!/^[a-zA-Z0-9_-]{1,100}$/.test(widget) || !/^[a-zA-Z0-9_-]{1,64}$/.test(placement)) throw Error('Invalid embed ID')
  const url = new URL(base)
  if (url.protocol !== 'https:' || url.pathname !== '/w') throw Error('Invalid form base')
  const src = url.origin + '/w/' + widget
  return [
    '<iframe title="Signup form" src="'+src+'" width="100%" height="640" style="display:block;border:0"></iframe>',
    '<script src="'+url.origin+'/veloce-placement.js" data-placement="'+placement+'"></script>',
    '<a href="'+src+'">Open signup form</a>',
  ].join('\n')
}

const fields = [
  ['primary_color','Button and header'],
  ['button_text_color','Button and header text'],
  ['text_color','Description text'],
  ['bg_color','Outer background'],
  ['border_color','Border'],
]
const expand = value => /^#[0-9a-f]{3}$/i.test(value) ? '#' + value.slice(1).split('').map(c=>c+c).join('') : value
const valid = value => /^#[0-9a-f]{6}$/i.test(value)
function luminance(hex) {
  const [r,g,b] = hex.slice(1).match(/../g).map(pair=>{
    const c = parseInt(pair,16)/255
    return c <= 0.04045 ? c/12.92 : ((c+0.055)/1.055)**2.4
  })
  return 0.2126*r + 0.7152*g + 0.0722*b
}
export default function CaptureColors({styles, defaults, onChange}) {
  const colors = Object.fromEntries(fields.map(([key])=>[key,expand(styles?.[key] ?? defaults[key])]))
  function set(key,value) { onChange({...styles,[key]:value}) }
  function contrast(key,bg) {
    if (!valid(colors[key]) || !valid(bg)) return null
    const a=luminance(colors[key]), b=luminance(bg)
    const ratio=(Math.max(a,b)+0.05)/(Math.min(a,b)+0.05)
    const suggestion=b>0.179 ? '#000000' : '#ffffff'
    return <div className="text-sm mt-1" aria-live="polite">
      {ratio.toFixed(2)}:1 contrast {key==='text_color' ? 'on the white form card' : 'on the button'}
      {ratio < 4.5 && <div className="mt-1">
        Low contrast. <button type="button" className="underline font-medium min-h-10" onClick={()=>set(key,suggestion)}>
          Use {suggestion==='#000000'?'black':'white'} text
        </button>
      </div>}
    </div>
  }
  return <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
    {fields.filter(([key]) => key !== 'bg_color' || styles?.borderless !== true || !valid(colors[key])).map(([key,label])=><div className="min-w-0" key={key}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">{label}</span>
        <button type="button" className="text-xs underline min-h-10" aria-label={'Reset '+label}
          disabled={colors[key]===defaults[key]} onClick={()=>set(key,defaults[key])}>Reset</button>
      </div>
      <div className="flex gap-2">
        <input type="color" aria-label={label+' picker'} className="h-11 w-12 shrink-0 bg-white border"
          value={valid(colors[key])?colors[key]:defaults[key]} onChange={e=>set(key,e.target.value)} />
        <input type="text" aria-label={label+' hex'} className="min-w-0 w-full border p-2 font-mono text-base"
          value={colors[key]??''} aria-invalid={!valid(colors[key])} onChange={e=>set(key,e.target.value)} />
      </div>
      {!valid(colors[key]) && <p className="text-sm text-brutal-red">Use three or six hex digits, for example #123456.</p>}
      {key==='button_text_color' && contrast(key,colors.primary_color)}
      {key==='text_color' && contrast(key,'#ffffff')}
    </div>)}
  </div>
}

export type Appearance = {font:'serif'|'sans-serif'|'monospace';radius:number}

export function brandAppearance(record:unknown):Appearance|undefined {
  if (!record || typeof record!=='object' || !('appearance' in record)) return
  const value=record.appearance
  if (!value || typeof value!=='object' || !('font' in value) || !('radius' in value)) return
  const {font,radius}=value
  if ((font==='serif'||font==='sans-serif'||font==='monospace') &&
      typeof radius==='number' && Number.isInteger(radius) && radius>=0 && radius<=32) return {font,radius}
}

function color(value: unknown) {
  if (typeof value !== 'string' || !/^#([a-f0-9]{3}|[a-f0-9]{6})$/i.test(value)) return null
  return value.length === 4 ? '#' + [...value.slice(1)].map(x=>x+x).join('') : value
}

function ink(hex: string) {
  const linear = (i:number) => {
    const x = parseInt(hex.slice(i,i+2),16)/255
    return x <= 0.04045 ? x/12.92 : ((x+0.055)/1.055)**2.4
  }
  const luminance = 0.2126*linear(1)+0.7152*linear(3)+0.0722*linear(5)
  return (luminance+0.05)/0.05 >= 1.05/(luminance+0.05) ? '#000000' : '#ffffff'
}

export function brandTheme(colors: unknown) {
  if (!colors || typeof colors !== 'object') return null
  const primary = color('primary' in colors && colors.primary)
  const secondary = color('secondary' in colors && colors.secondary)
  if (!primary || !secondary) return null
  const appearance=brandAppearance(colors)
  return {
    ...(appearance ? {appearance} : {}),
    primary_color: primary, button_text_color: ink(primary),
    bg_color: secondary, text_color: ink(secondary), border_color: ink(secondary),
  }
}

export function headerStyle(theme:NonNullable<ReturnType<typeof brandTheme>>) {
  return {
    backgroundColor:theme.bg_color, color:theme.text_color,
    borderTop:'6px solid '+theme.primary_color,
    padding:'24px', fontFamily:theme.appearance?.font ?? 'sans-serif',
    fontSize:'28px', lineHeight:'1.2', fontWeight:'700', margin:'0',
  }
}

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
  return {
    primary_color: primary, button_text_color: ink(primary),
    bg_color: secondary, text_color: ink(secondary), border_color: ink(secondary),
  }
}

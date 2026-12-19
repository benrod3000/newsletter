import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { headerStyle, type brandTheme } from './brand-profile'

type Theme=NonNullable<ReturnType<typeof brandTheme>>
type Kind='newsletter'|'small'|'medium'
type Seed={workspaceId:string;kind:Kind;title:string;theme:Theme;logo?:string;brand:string}
let pending:{key:string;seed:Seed;expires:number}|undefined

// Only the random reference goes into browser history. Refreshing cannot replay it.
export function stagePreview(seed:Seed) {
  const key=crypto.randomUUID()
  pending={key,seed,expires:Date.now()+60000}
  return {previewKey:key}
}

export function usePreviewDraft(workspaceId:string,role:string,mode:'campaign'|'form') {
  const location=useLocation()
  const [seed]=useState(()=>{
    const item=pending
    if (!item || item.key!==location.state?.previewKey || item.expires<=Date.now() ||
        item.seed.workspaceId!==workspaceId || !['owner','editor'].includes(role) ||
        (mode==='campaign')!==(item.seed.kind==='newsletter')) return null
    return item.seed
  })
  useEffect(()=>{
    if (pending && pending.key===location.state?.previewKey) pending=undefined
  },[location])
  return seed
}

export function headlineHtml(seed:Seed) {
  const root=document.createElement('div')
  if (seed.logo) {
    const logo=document.createElement('img')
    logo.setAttribute('src',seed.logo)
    logo.alt=seed.brand
    logo.dataset.templateImage='logo'
    logo.width=160
    logo.referrerPolicy='no-referrer'
    logo.style.cssText='display:block;width:160px;max-width:100%;height:auto;border:0'
    root.append(logo)
  }
  const heading=document.createElement('h1')
  heading.dataset.veloceHeader='1'
  heading.dataset.primary=seed.theme.primary_color
  heading.dataset.secondary=seed.theme.bg_color
  heading.dataset.font=seed.theme.appearance?.font ?? 'sans-serif'
  Object.assign(heading.style,headerStyle(seed.theme))
  heading.textContent=seed.title
  root.append(heading,document.createElement('p'))
  return root.innerHTML
}

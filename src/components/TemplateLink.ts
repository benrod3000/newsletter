import Link from '@tiptap/extension-link'
import { brandTheme } from '../lib/brand-profile'

export const TemplateLink=Link.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      brandButton:{
        default:null,
        parseHTML:el=>el.getAttribute('data-brand-button'),
        renderHTML:attrs=>{
          const value=attrs.brandButton
          if (typeof value!=='string') return {}
          const parts=/^(#[a-fA-F0-9]{6}):(serif|sans-serif|monospace):([0-9]|[12][0-9]|3[0-2])$/.exec(value)
          if (!parts) return {}
          const [,primary,font,radius]=parts
          const theme=brandTheme({primary,secondary:'#ffffff'})
          if (!theme) return {}
          return {'data-brand-button':value,style:[
            'display:inline-block','padding:12px 20px','font-weight:700','text-decoration:none',
            'background-color:'+primary,'color:'+theme.button_text_color,'font-family:'+font,
            'border-radius:'+radius+'px',
          ].join(';')}
        },
      },
    }
  },
}).configure({openOnClick:false})

import Image from '@tiptap/extension-image'

export const TemplateImage=Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      placement:{
        default:null,
        parseHTML:el=>el.getAttribute('data-template-image'),
        renderHTML:attrs=>{
          const role=attrs.placement
          if (role!=='logo' && role!=='feature') return {}
          const width=role==='logo'?160:600
          return {'data-template-image':role,width:String(width),referrerpolicy:'no-referrer',
            style:'display:block;width:'+width+'px;max-width:100%;height:auto;border:0'}
        },
      },
    }
  },
})

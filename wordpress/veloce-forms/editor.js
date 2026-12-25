(function (wp) {
  const el = wp.element.createElement;
  const t = text => wp.i18n.__(text, 'veloce-forms');
  wp.blocks.registerBlockType('veloce/form', {
    apiVersion: 3, title: t('Veloce Form'), category: 'widgets', icon: 'email-alt',
    keywords: ['newsletter', 'signup', 'download'],
    attributes: {url: {type:'string', default:''}, linkOnly:{type:'boolean', default:false}},
    supports: {html:false},
    edit({attributes, setAttributes}) {
      const [draft, setDraft] = wp.element.useState(attributes.url);
      wp.element.useEffect(() => { setDraft(attributes.url); }, [attributes.url]);
      const url = draft.trim();
      const matches = value => /^https:\/\/newsletter\.brod3000\.com\/w\/[a-zA-Z0-9_-]+(?:\?source=[a-zA-Z0-9_-]+)?$/.test(value);
      const valid = matches(url);
      function update(value) {
        setDraft(value);
        const clean = value.trim();
        if (!clean || matches(clean)) setAttributes({url:clean});
      }
      return el('div', wp.blockEditor.useBlockProps({style:{border:'1px solid #bbb',padding:'20px'}}),
        el('strong', null, t('Veloce Form')),
        el('p', null, el('a',{href:'https://newsletter.brod3000.com/dashboard/widgets?setup=wordpress',target:'_blank',rel:'noopener noreferrer'},t('Open Capture Forms ↗')), t(' and copy the public link. Never paste an API key.')),
        el(wp.components.TextControl, {label:t('Form link'), value:draft,
          onChange:update, placeholder:'https://newsletter.brod3000.com/w/…'}),
        url && !valid && el('p',{role:'alert'},attributes.url ? t('Invalid link. The previous form is still selected. Clear the field to remove it.') : t('Paste a public Veloce form link. This value will not be saved.')),
        el(wp.components.ToggleControl,{label:t('Show only a link'), checked:attributes.linkOnly,
          onChange:value=>setAttributes({linkOnly:value})}),
        el('p',null,attributes.linkOnly ? t('Visitors open the form on Veloce.') : t('The page will load a form from Veloce. Use Preview to check it.')),
        el('a',{href:valid ? url : 'https://newsletter.brod3000.com/signup?setup=wordpress',target:'_blank',rel:'noopener noreferrer'},
          valid ? t('Check live form ↗') : t('Create a Veloce account ↗')));
    },
    save: () => null
  });
})(window.wp);

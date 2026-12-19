import BrandStarter, { BrandHeader } from './BrandStarter'
import { useCallback, useState, useEffect } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { TemplateLink as Link } from './TemplateLink'
import { TemplateImage as Image } from './TemplateImage'
import Placeholder from '@tiptap/extension-placeholder'
import DOMPurify from 'dompurify'
import { AlertTriangle, Link2, CheckCircle, X } from 'lucide-react'
import { getAuthToken } from '../lib/api'
import PromptModal from './PromptModal'

/** Reject anything that isn't an http(s) URL - notably javascript: hrefs. */
function validateUrl(value) {
  if (!value) return 'Enter a URL'
  try {
    const parsed = new URL(value)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return 'Only http:// and https:// links are allowed'
    }
    return ''
  } catch {
    return 'Enter a full URL, including https://'
  }
}

const MERGE_TAGS = [
  { tag: '{{first_name}}', label: 'First Name' },
  { tag: '{{last_name}}', label: 'Last Name' },
  { tag: '{{email}}', label: 'Email' },
  { tag: '{{unsubscribe_url}}', label: 'Unsubscribe Link' },
]

const ToolbarButton = ({ active, onClick, children, title }) => (
  <button
    type="button"
    onClick={onClick}
    title={title}
    aria-label={title}
    aria-pressed={active}
    className={`min-h-9 px-2 py-1 text-xs font-medium border transition ${
      active
        ? 'border-brutal-fg bg-brutal-yellow text-brutal-fg'
        : 'border-transparent text-brutal-fg/50 hover:text-brutal-fg hover:border-brutal-fg'
    }`}
  >
    {children}
  </button>
)

export default function EmailEditor({ starterWorkspace, content, onChange, onSave, saving, readOnly = false }) {
  const [showTags, setShowTags] = useState(false)
  const [linkPromptOpen, setLinkPromptOpen] = useState(false)
  const [imagePromptOpen, setImagePromptOpen] = useState(false)
  const [previewMode, setPreviewMode] = useState(null) // null=edit, 'mobile'
  const [splitMode, setSplitMode] = useState(false) // side-by-side editor + preview
  /*
   * The split view's preview pane read `editor.getHTML()` straight from render.
   *
   * TipTap holds its document outside React, so editing it triggers no re-render -
   * the pane painted once when split mode opened and then went stale. Typing changed
   * nothing; clicking a toolbar button did, because that set state and re-rendered
   * the component, which is exactly the "have to click around to get it to load"
   * behaviour. Whether it looked broken depended entirely on whether anything else
   * had re-rendered since.
   *
   * Mirroring the HTML into state on update makes the preview a function of
   * something React can see.
   */
  const [previewHtml, setPreviewHtml] = useState('')
  const [htmlMode, setHtmlMode] = useState(false)
  const [htmlValue, setHtmlValue] = useState('')

  const editor = useEditor({
    extensions: [
      BrandHeader,
      StarterKit.configure({ link: false, heading: { levels: [1, 2, 3] } }),
      Link.configure({ openOnClick: false, HTMLAttributes: { class: 'underline text-brutal-green' } }),
      Image.configure({ HTMLAttributes: { class: 'max-w-full border-2 border-brutal-fg' } }),
      Placeholder.configure({ placeholder: 'Start writing your newsletter...' }),
    ],
    content: content || '',
    editorProps: {
      attributes: {
        class: 'prose prose-sm max-w-none min-h-[300px] px-4 py-3 focus-visible:outline-2 text-sm leading-relaxed',
      },
    },
    onUpdate: ({ editor }) => {
      const html = editor.getHTML()
      onChange?.(html)
      setPreviewHtml(html)

    },
    autofocus: false,
  })

  useEffect(() => {
    editor?.setEditable(!readOnly)
  }, [editor, readOnly])

  const insertMergeTag = useCallback((tag) => {
    if (!editor) return
    editor.chain().focus().insertContent(tag).run()
    setShowTags(false)
  }, [editor])

  const addLink = useCallback((url) => {
    setLinkPromptOpen(false)
    if (editor && url) editor.chain().focus().setLink({ href: url }).run()
  }, [editor])

  const addImage = useCallback((url) => {
    setImagePromptOpen(false)
    if (editor && url) editor.chain().focus().setImage({ src: url }).run()
  }, [editor])

  const toggleHtmlMode = useCallback(() => {
    if (!editor || readOnly) return
    if (!htmlMode) {
      // Entering HTML mode // capture current content, exit preview
      setHtmlValue(editor.getHTML())
      setPreviewMode(null)
    } else {
      // Exiting HTML mode // apply HTML back to editor
      editor.commands.setContent(DOMPurify.sanitize(htmlValue))
      onChange?.(editor.getHTML())
      setPreviewHtml(editor.getHTML())
    }
    setHtmlMode(!htmlMode)
  }, [editor, htmlMode, htmlValue, onChange, readOnly])

  // ── Link Checker ──
  const [checkingLinks, setCheckingLinks] = useState(false)
  const [linkResults, setLinkResults] = useState(null) // null | { total, valid, broken, results: [] }

  const checkLinks = useCallback(async () => {
    if (!editor) return
    const html = editor.getHTML()
    setCheckingLinks(true)
    setLinkResults(null)
    try {
      const token = getAuthToken()
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'https://newsletter-core.vercel.app'}/api/admin/validate-links`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ html }),
      })
      if (!res.ok) throw new Error('Link validation failed')
      const data = await res.json()
      setLinkResults({
        total: data.links?.length || 0,
        valid: data.validationResults?.filter(r => r.valid)?.length || 0,
        broken: data.brokenLinks?.length || 0,
        results: data.validationResults || [],
        missingUnsub: data.unsubscribeTagMissing,
      })
    } catch {
      setLinkResults({ total: 0, valid: 0, broken: 0, results: [], missingUnsub: false, error: 'Failed to validate links' })
    } finally {
      setCheckingLinks(false)
    }
  }, [editor])

  if (!editor) return null

  return (
    <div className="border border-neutral-200 bg-white" aria-busy={saving}>
      {starterWorkspace && !htmlMode && !previewMode && !splitMode && editor.isEmpty && !readOnly &&
        <BrandStarter key={starterWorkspace} workspaceId={starterWorkspace} editor={editor}/>}
      {/* Toolbar */}
      <fieldset disabled={readOnly} aria-label="Formatting and draft tools" className="border-b border-neutral-200 bg-brutal-bg px-2 py-2 flex flex-wrap items-center gap-1 min-w-0">
        <ToolbarButton active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()} title="Bold">B</ToolbarButton>
        <ToolbarButton active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()} title="Italic">I</ToolbarButton>
        <ToolbarButton active={editor.isActive('heading', { level: 1 })} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} title="Heading 1">H1</ToolbarButton>
        <ToolbarButton active={editor.isActive('heading', { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} title="Heading 2">H2</ToolbarButton>
        <ToolbarButton active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()} title="Bullet List">• List</ToolbarButton>
        <ToolbarButton active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()} title="Numbered List">1. List</ToolbarButton>
        <ToolbarButton active={editor.isActive('link')} onClick={() => setLinkPromptOpen(true)} title="Add Link">Link</ToolbarButton>
        <ToolbarButton active={false} onClick={() => setImagePromptOpen(true)} title="Add Image">Image</ToolbarButton>

        <span className="flex-1" />

        <span className="w-px h-5 bg-brutal-fg/20 mx-1" />

        {/* Merge Tags */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowTags(!showTags)}
            className={`px-2 py-1 text-xs font-medium border-2 transition ${
              showTags
                ? 'border-brutal-fg bg-brutal-green text-white'
                : 'border-transparent text-brutal-fg/50 hover:text-brutal-fg hover:border-brutal-fg'
            }`}
          >
            {'{ }'} Tags
          </button>

          {showTags && (
            <div className="absolute top-full left-0 mt-1 border border-neutral-200 bg-white shadow-sm z-10 min-w-[180px]">
              {MERGE_TAGS.map((mt) => (
                <button
                  key={mt.tag}
                  type="button"
                  onClick={() => insertMergeTag(mt.tag)}
                  className="w-full text-left px-3 py-2 text-xs font-mono hover:bg-brutal-yellow transition-colors border-b border-brutal-fg/10 last:border-0"
                >
                  <span className="text-brutal-green font-bold">{mt.tag}</span>
                  <span className="block text-[10px] text-brutal-muted uppercase tracking-wider">{mt.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Link checker */}
        <button
          type="button"
          onClick={checkLinks}
          disabled={checkingLinks || htmlMode}
          className="px-2 py-1 text-xs font-medium border-2 border-transparent hover:border-brutal-fg transition text-brutal-fg/50 hover:text-brutal-fg disabled:opacity-40"
        >
          {checkingLinks ? 'Checking...' : 'Check links'}
        </button>

        {/* Save + Preview */}
        <span className="flex-1" />
        <button
          type="button"
          onClick={toggleHtmlMode}
          className={`px-3 py-1 border-3 font-bold text-[10px] uppercase tracking-wider transition ${
            htmlMode ? 'border-brutal-fg bg-brutal-yellow text-brutal-fg' : 'border-transparent text-brutal-fg/50 hover:text-brutal-fg hover:border-brutal-fg'
          }`}
        >
          {'<>'} HTML
        </button>
        <button
          type="button"
          disabled={htmlMode}
          onClick={() => {
            // Seed the preview from the document as it stands. Without this, opening
            // split mode on a campaign loaded from the server - or on anything not
            // edited since mount - shows an empty pane until the first keystroke,
            // which is the same "it did not load" symptom by a different route.
            if (!splitMode && editor) setPreviewHtml(editor.getHTML())
            setSplitMode(!splitMode)
            setPreviewMode(null)
            setHtmlMode(false)
          }}
          className={`px-3 py-1 border-3 font-bold text-[10px] uppercase tracking-wider transition ${
            splitMode ? 'border-brutal-fg bg-brutal-yellow text-brutal-fg' : 'border-transparent text-brutal-fg/50 hover:text-brutal-fg hover:border-brutal-fg'
          }`}
        >
          {splitMode ? 'Close split' : 'Split'}
        </button>
        <button
          type="button"
          disabled={htmlMode}
          onClick={() => { setSplitMode(false); setPreviewMode(previewMode ? null : 'mobile') }}
          className={`px-3 py-1 border-3 font-bold text-[10px] uppercase tracking-wider transition ${
            previewMode ? 'border-brutal-fg bg-brutal-yellow text-brutal-fg' : 'border-transparent text-brutal-fg/50 hover:text-brutal-fg hover:border-brutal-fg'
          }`}
        >
          {previewMode ? 'Edit' : 'Preview'}
        </button>
        <button
          type="button"
          onClick={onSave}
          disabled={saving}
          className="px-3 py-1 border border-neutral-200 bg-brutal-green text-white font-bold text-[10px] uppercase tracking-wider hover:shadow-sm active:translate-y-0.5 disabled:opacity-50 transition"
        >
          {saving ? 'Saving...' : 'Save Draft'}
        </button>
      </fieldset>

      {/* Link Checker Results */}
      {linkResults && (
        <div className="border-b border-neutral-200 bg-brutal-bg px-4 py-3 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium">
              <Link2 size={14} className="inline mr-1" aria-hidden="true"/> Link check: {linkResults.total} total,{' '}
              <span className="text-brutal-green">{linkResults.valid} valid</span>
              {linkResults.broken > 0 && (
                <><span className="text-brutal-muted">, </span><span className="text-brutal-red">{linkResults.broken} broken</span></>
              )}
            </p>
            <button onClick={() => setLinkResults(null)} aria-label="Close link results" className="text-xs font-bold text-brutal-muted hover:text-brutal-fg"><X size={15}/></button>
          </div>
          {linkResults.missingUnsub && (
            <p className="text-[10px] text-brutal-red font-bold"><AlertTriangle size={14} className="inline mr-1" aria-hidden="true"/> Missing <code className="bg-white px-1">{'{{unsubscribe_url}}'}</code> tag. Add it for CAN-SPAM compliance</p>
          )}
          {linkResults.results.filter(r => !r.valid).map((r, i) => (
            <div key={i} className="flex items-start gap-2 text-[10px]">
              <span className="text-brutal-red shrink-0">✗</span>
              <span className="font-mono break-all text-brutal-red">{r.url}</span>
              {r.statusCode && <span className="text-brutal-muted shrink-0">(HTTP {r.statusCode})</span>}
            </div>
          ))}
          {linkResults.error && <p className="text-[10px] text-brutal-red font-bold"><AlertTriangle size={14} className="inline mr-1" aria-hidden="true"/> {linkResults.error}</p>}
          {!linkResults.error && linkResults.broken === 0 && !linkResults.missingUnsub && (
            <p className="text-[10px] text-brutal-green font-bold"><CheckCircle size={14} className="inline mr-1" aria-hidden="true"/> All links look good</p>
          )}
        </div>
      )}

      {/* Editor / Preview */}
      {htmlMode ? (
        <div className="p-4 space-y-3">
          <p className="text-[10px] font-bold text-brutal-muted uppercase tracking-wider">
            Paste or edit raw HTML. Switch back to visual mode when done.
          </p>
          <textarea
            disabled={readOnly}
            value={htmlValue}
            onChange={e => { setHtmlValue(e.target.value); onChange?.(DOMPurify.sanitize(e.target.value)) }}
            className="w-full min-h-[300px] px-4 py-3 bg-brutal-bg border border-neutral-200 font-mono text-sm leading-relaxed focus-visible:outline-2 focus:bg-brutal-yellow/10 resize-y"
            spellCheck={false}
          />
        </div>
      ) : splitMode ? (
        <div className="flex flex-col lg:flex-row divide-y-3 lg:divide-y-0 lg:divide-x-3 divide-brutal-fg min-h-[300px]">
          {/* Left: Editor */}
          <div className="flex-1 min-w-0">
            <div className="border-b-2 border-brutal-fg/20 bg-brutal-surface px-3 py-1">
              <span className="text-[9px] font-bold uppercase tracking-wider text-brutal-muted">Editor</span>
            </div>
            <EditorContent editor={editor} />
          </div>
          {/* Right: Rendered Preview */}
          <div className="flex-1 min-w-0 bg-white">
            <div className="border-b-2 border-brutal-fg/20 bg-brutal-surface px-3 py-1">
              <span className="text-[9px] font-bold uppercase tracking-wider text-brutal-muted">Preview</span>
            </div>
            <div className="p-4 prose prose-sm max-w-none text-sm leading-relaxed" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(previewHtml) }} />
          </div>
        </div>
      ) : (
        previewMode === 'mobile' ? <div className="max-w-[375px] mx-auto border-x border-neutral-200"><p className="text-xs text-neutral-600 p-3 border-b border-neutral-200">Narrow preview. Actual inbox rendering may differ.</p><div className="p-4 prose prose-sm max-w-none break-words" dangerouslySetInnerHTML={{__html:DOMPurify.sanitize(editor.getHTML())}}/></div> : <EditorContent editor={editor} />
      )}

      <PromptModal
        open={linkPromptOpen}
        title="Add link"
        label="URL"
        type="url"
        placeholder="https://example.com"
        confirmLabel="Add link"
        validate={validateUrl}
        onSubmit={addLink}
        onCancel={() => setLinkPromptOpen(false)}
      />

      <PromptModal
        open={imagePromptOpen}
        title="Add image"
        label="Image URL"
        type="url"
        placeholder="https://example.com/image.png"
        confirmLabel="Add image"
        validate={validateUrl}
        onSubmit={addImage}
        onCancel={() => setImagePromptOpen(false)}
      />
    </div>
  )
}

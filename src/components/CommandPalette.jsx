import { useState, useEffect, useRef, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { LayoutDashboard, Send, Users, PieChart, BarChart3, Settings, Globe, Shield, Mail, Image } from 'lucide-react'
import { useCommandAction } from './useCommandAction'
import { useAuthStore } from '../stores/authStore'

const COMMANDS = [
  { group: 'Navigate', items: [
    { id: 'dashboard', label: 'Command Center', description: 'Review audience coverage, email eligibility and recent workspace activity.', keywords: ['home', 'overview', 'stats', 'numbers'], shortcut: 'g d', action: '/dashboard', icon: LayoutDashboard },
    { id: 'campaigns', label: 'Broadcasts', description: 'Create and send broadcasts to your audience.', keywords: ['send', 'email', 'newsletter', 'write', 'broadcast', 'message', 'campaign'], shortcut: 'g c', action: '/dashboard/campaigns', icon: Send },
    { id: 'subscribers', label: 'Contacts', description: 'View and manage your audience. See who opened and clicked.', keywords: ['people', 'who', 'list', 'audience', 'subscribers', 'where are', 'import', 'add person', 'email list', 'contacts'], shortcut: 'g s', action: '/dashboard/subscribers', icon: Users },
    { id: 'lists', label: 'Lists', description: 'Groups you put contacts into, for targeted sends.', keywords: ['group', 'segment', 'filter', 'organize', 'list'], shortcut: 'g l', action: '/dashboard/lists', icon: PieChart },
    { id: 'analytics', label: 'Analytics', description: 'Review recorded engagement, audience coverage and printable reports.', keywords: ['stats', 'open rate', 'click rate', 'growth', 'chart', 'report', 'audience reports', 'audience passport', 'passport', 'pdf'], shortcut: 'g a', action: '/dashboard/analytics', icon: BarChart3 },
    { id: 'deliverability', label: 'Deliverability', description: 'Check DNS health, bounce rates, and email reputation.', keywords: ['dns', 'spf', 'dkim', 'dmarc', 'bounce', 'spam', 'complaint', 'reputation', 'health', 'delivery'], shortcut: 'g v', action: '/dashboard/deliverability', icon: Shield },
    { id: 'widgets', label: 'Capture Forms', description: 'Embed a signup form on your website to grow your audience.', keywords: ['form', 'website', 'sign up', 'lead magnet', 'embed', 'collect', 'form on website', 'widget'], shortcut: 'g w', action: '/dashboard/widgets', icon: Globe },
    { id: 'media', label: 'Media', description: 'Files you have uploaded to give away from a capture form.', keywords: ['file', 'upload', 'pdf', 'image', 'audio', 'mp3', 'download', 'asset', 'library', 'lead magnet', 'giveaway'], shortcut: 'g m', action: '/dashboard/media', icon: Image },
    { id: 'settings', label: 'Settings', description: 'Manage your account, automations, email provider, and team.', keywords: ['account', 'password', 'automation', 'branding', 'change', 'configure', 'team', 'provider', 'sandbox'], shortcut: 'g e', action: '/dashboard/settings', icon: Settings },
  ]},
  { group: 'Actions', items: [
    { id: 'new-campaign', editorOnly: true, label: 'New Broadcast', description: 'Start writing a new broadcast to send.', keywords: ['create campaign', 'write email', 'draft', 'new campaign', 'new newsletter'], shortcut: 'n c', action: 'create-campaign' },
    { id: 'add-subscriber', editorOnly: true, label: 'Add Contact', description: 'Manually add someone to your audience.', keywords: ['new person', 'add email', 'add contact', 'add subscriber'], shortcut: 'n s', action: 'add-subscriber' },
    { id: 'new-list', editorOnly: true, label: 'New List', description: 'Create a list to organize your contacts.', keywords: ['new segment', 'create group', 'new list'], shortcut: 'n l', action: 'create-list' },
    { id: 'export', editorOnly: true, label: 'Export CSV', description: 'Download your contacts as a spreadsheet.', keywords: ['download', 'save', 'spreadsheet', 'excel'], shortcut: 'e', action: 'export-csv' },
    { id: 'import', editorOnly: true, label: 'Import CSV', description: 'Upload contacts from a spreadsheet file.', keywords: ['upload', 'from file', 'spreadsheet', 'excel', 'bulk add'], shortcut: 'i', action: 'import-csv' },
    { id: 'radius-filter', label: 'Audience Atlas', description: 'Geographic targeting: open the map to plan and compare local audiences.', keywords: ['location', 'nearby', 'zip code', 'map', 'distance', 'near me', 'market comparison', 'tour planner', 'audience compare', 'audience atlas', 'atlas'], action: '/dashboard/subscribers?view=geography' },
    { id: 'media-kit', label: 'Audience Media Kit', description: 'Prepare an external-sharing audience report in Analytics.', keywords: ['artist', 'booking', 'sponsor', 'partner', 'media kit', 'press'], action: '/dashboard/analytics', editorOnly: true },
    { id: 'capture-intelligence', label: 'Capture Intelligence', description: 'Review recorded submissions and location evidence in Capture Forms.', keywords: ['form performance', 'capture intelligence', 'location source'], action: '/dashboard/widgets', editorOnly: true },
    { id: 'sample-workspace', label: 'Explore sample workspace', description: 'Try audience intelligence with fictional data.', keywords: ['demo', 'sample', 'getting started', 'onboarding'], action: '/demo' },
    { id: 'sandbox', label: 'Sandbox Mode', description: 'Test broadcasts without sending real emails.', keywords: ['test', 'simulate', 'fake', 'no email', 'safe mode', 'dry run'], action: '/dashboard/settings' },
    { id: 'automations', label: 'Automations', description: 'Set up auto-tagging, confirm reminders, and more.', keywords: ['auto', 'automatic', 'tag', 'clean', 'remind', 'schedule'], action: '/dashboard/settings' },
  ]},
]

export default function CommandPalette() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef(null)
  const dialogRef = useRef(null)
  const {role} = useAuthStore()
  const canEdit = role === 'owner' || role === 'editor'
  const navigateTo = useNavigate()
  const { dispatch } = useCommandAction()

  const filtered = useMemo(() => {
    const available = COMMANDS.map(group => ({...group, items: group.items.filter(item => !item.editorOnly || canEdit)})).filter(group => group.items.length)
    if (!query.trim()) return available
    const q = query.trim().toLowerCase()

    // Check if query looks like an email or name search
    const looksLikeSearch = q.includes('@') || q.length >= 3

    let results = available.map((group) => ({
      ...group,
      items: group.items.filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.description?.toLowerCase().includes(q) ||
          item.keywords?.some(k => k.toLowerCase().includes(q)) ||
          item.shortcut?.toLowerCase().includes(q)
      ),
    })).filter((g) => g.items.length > 0)

    // Add a "Search subscribers for..." item if query looks like a real search
    if (looksLikeSearch && results.length === 0) {
      results = [
        { group: 'Search', items: [
          { id: 'search-subscribers', label: 'Open Contacts', description: 'Use the contact search field to look up an email or name.', keywords: [], action: '/dashboard/subscribers', icon: Users },
          { id: 'search-campaigns', label: 'Open Broadcasts', description: 'Review broadcasts in your workspace.', keywords: [], action: '/dashboard/campaigns', icon: Mail },
        ]},
      ]
    }

    return results
  }, [query, canEdit])

  const allItems = useMemo(() => filtered.flatMap((g) => g.items), [filtered])

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setOpen((prev) => !prev)
        setQuery('')
        setSelectedIndex(0)
      }
      if (e.key === 'Escape' && open) {
        setOpen(false)
      }
    }
    const togglePalette = () => { setOpen((prev) => !prev); setQuery(''); setSelectedIndex(0) }
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('toggle-command-palette', togglePalette)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('toggle-command-palette', togglePalette)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const restore = document.activeElement
    inputRef.current?.focus()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const trap = e => {
      if (e.key !== 'Tab' || !dialogRef.current) return
      const items = [...dialogRef.current.querySelectorAll('input, button:not(:disabled)')]
      const first = items[0], last = items.at(-1)
      if (!first) return
      if (!dialogRef.current.contains(document.activeElement) || (e.shiftKey && document.activeElement === first)) {
        e.preventDefault(); (e.shiftKey ? last : first).focus()
      } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', trap)
    return () => {
      document.removeEventListener('keydown', trap)
      document.body.style.overflow = overflow
      if (restore?.isConnected) restore.focus?.()
    }
  }, [open])

  // Reset selection when query changes
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelectedIndex(0)
  }, [query])

  function execute(item) {
    setOpen(false)
    if (item.action?.startsWith('/')) {
      navigateTo(item.action)
    } else if (item.action) {
      dispatch(item.action)
      // Navigate to the appropriate page based on action
      if (item.action === 'create-campaign') navigateTo('/dashboard/campaigns')
      else if (item.action === 'add-subscriber') navigateTo('/dashboard/subscribers')
      else if (item.action === 'create-list') navigateTo('/dashboard/lists')
    }
  }

  function handleKey(e) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex((i) => Math.max(0, Math.min(i + 1, allItems.length - 1)))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter' && allItems[selectedIndex]) {
      execute(allItems[selectedIndex])
    }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-3 pt-[10vh] sm:pt-[20vh]" onClick={() => setOpen(false)}>
      <div className="absolute inset-0 bg-brutal-fg/30" />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="relative w-full max-w-lg border border-neutral-200 bg-white shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b border-neutral-200 p-3 bg-white flex items-center gap-2">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKey}
            placeholder="What do you want to do?"
            aria-label="Search commands"
            className="w-full bg-transparent text-sm font-bold placeholder:text-brutal-muted focus:outline-none"
          />
          <button type="button" onClick={()=>setOpen(false)} aria-label="Close command palette" className="min-h-10 px-3 border border-neutral-200 text-sm font-medium">Close</button>
        </div>
        <div className="max-h-[50vh] overflow-y-auto p-2">
          {filtered.map((group) => (
            <div key={group.group}>
              <p className="px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-brutal-muted">
                {group.group}
              </p>
              {group.items.map((item) => {
                const itemIndex = allItems.indexOf(item)
                const isSelected = itemIndex === selectedIndex
                return (
                  <button
                    key={item.id}
                    onClick={() => execute(item)}
                    onMouseEnter={() => setSelectedIndex(itemIndex)}
                    className={`w-full text-left px-3 py-2 transition ${
                      isSelected
                        ? 'bg-brutal-yellow text-brutal-fg'
                        : 'text-brutal-fg hover:bg-brutal-surface'
                    }`}
                  >
                    <span className="font-bold text-sm flex items-center gap-2">
                      {item.icon && <item.icon size={15} />}
                      {item.label}
                    </span>
                    {item.description && (
                      <span className="block text-[10px] text-brutal-muted mt-0.5 ml-7">{item.description}</span>
                    )}
                  </button>
                )
              })}
            </div>
          ))}
          {allItems.length === 0 && (
            <p className="px-3 py-4 text-sm text-brutal-muted text-center font-bold">
              No commands found
            </p>
          )}
        </div>
        <div className="border-t border-neutral-200 p-2 flex flex-wrap gap-3 justify-center">
          <span className="text-xs font-bold text-brutal-muted uppercase tracking-wider">↑↓ navigate</span>
          <span className="text-xs font-bold text-brutal-muted uppercase tracking-wider">↵ select</span>
          <span className="text-xs font-bold text-brutal-muted uppercase tracking-wider">esc close</span>
        </div>
      </div>
    </div>
  )
}

import { useCallback, useEffect, useRef, useState, lazy, Suspense } from 'react'
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../stores/authStore'
import {
  LayoutDashboard, Send, Users, PieChart, BarChart3,
  Settings, ChevronLeft, ChevronRight, Search,
  HelpCircle, LogOut, Globe, Menu, X, Shield, Image
} from 'lucide-react'

const CommandPalette = lazy(() => import('../components/CommandPalette'))
const KeyboardShortcuts = lazy(() => import('../components/KeyboardShortcuts'))
const HelpPanel = lazy(() => import('../components/HelpPanel'))

const navGroups = [
  { label: null, items: [{ path: '/dashboard', label: 'Overview', icon: LayoutDashboard }] },
  { label: 'Audience', items: [
    { path: '/dashboard/subscribers', label: 'Contacts', icon: Users },
    { path: '/dashboard/lists', label: 'Lists', icon: PieChart },
    { path: '/dashboard/widgets', label: 'Capture Forms', icon: Globe },
  ] },
  { label: 'Publishing', items: [
    { path: '/dashboard/campaigns', label: 'Broadcasts', icon: Send },
    { path: '/dashboard/media', label: 'Media', icon: Image },
  ] },
  { label: 'Reports', items: [
    { path: '/dashboard/analytics', label: 'Analytics', icon: BarChart3 },
    { path: '/dashboard/deliverability', label: 'Deliverability', icon: Shield },
  ] },
  { label: null, items: [{ path: '/dashboard/settings', label: 'Settings', icon: Settings }] },
]

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [mobileOpen, setMobileOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const { email, role, clearAuth } = useAuthStore()

  const handleLogout = () => {
    clearAuth()
    navigate('/')
  }

  const drawerRef = useRef(null)
  const mobileToggleRef = useRef(null)
  const closeButtonRef = useRef(null)
  const headerRef = useRef(null)
  const mainRef = useRef(null)
  const desktopRef = useRef(null)
  const closeMobile = useCallback(() => setMobileOpen(false), [])

  useEffect(() => {
    if (!mobileOpen) return
    const drawer = drawerRef.current
    const restore = mobileToggleRef.current
    const background = [headerRef.current, mainRef.current, desktopRef.current].filter(Boolean)
    const previous = background.map(node => node.inert)
    const overflow = document.body.style.overflow
    closeButtonRef.current?.focus()
    background.forEach(node => { node.inert = true })
    document.body.style.overflow = 'hidden'
    const keydown = e => {
      if (e.key === 'Escape') { e.preventDefault(); closeMobile(); return }
      if (e.key !== 'Tab' || !drawer) return
      const items = [...drawer.querySelectorAll('button:not(:disabled), a[href]')]
      const first = items[0], last = items.at(-1)
      if (!first) return
      if (!drawer.contains(document.activeElement) || (e.shiftKey && document.activeElement === first)) {
        e.preventDefault(); (e.shiftKey ? last : first).focus()
      } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    const breakpoint = window.matchMedia?.('(min-width: 1024px)')
    const onResize = e => { if (e.matches) closeMobile() }
    breakpoint?.addEventListener?.('change', onResize)
    document.addEventListener('keydown', keydown)
    return () => {
      background.forEach((node, i) => { node.inert = previous[i] })
      document.body.style.overflow = overflow
      breakpoint?.removeEventListener?.('change', onResize)
      document.removeEventListener('keydown', keydown)
      if (restore?.isConnected && !breakpoint?.matches) restore.focus()
    }
  }, [mobileOpen, closeMobile])

  useEffect(() => { closeMobile() }, [location.pathname, closeMobile])
  const navLinkClick = () => { closeMobile() }
  const currentSection = navGroups.flatMap(group => group.items).find(item => location.pathname === item.path || (item.path !== '/dashboard' && location.pathname.startsWith(item.path + '/')))?.label || 'Workspace'

  const sidebarContent = (expanded) => (
    <>
      <nav aria-label="Dashboard navigation" className="flex-1 p-3 space-y-3 overflow-y-auto">
        {navGroups.map((group) => (
          <div key={group.items[0].path} className={group.label ? 'space-y-1' : 'space-y-1 last:border-t last:border-neutral-200 last:pt-3'}>
            {group.label && expanded && (
              <p className="px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-neutral-600">
                {group.label}
              </p>
            )}
            {group.items.map((item) => {
              const active = location.pathname === item.path || (item.path !== '/dashboard' && location.pathname.startsWith(`${item.path}/`))
              const Icon = item.icon
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={navLinkClick}
                  title={!expanded ? item.label : undefined}
                  aria-label={item.label}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center min-h-11 px-3 py-2 text-sm font-medium border transition-colors ${
                    active
                      ? 'border-neutral-200 border-l-4 border-l-brutal-green bg-brutal-bg text-brutal-fg font-semibold'
                      : 'border-transparent text-neutral-600 hover:text-brutal-fg hover:bg-neutral-50'
                  }`}
                >
                  <Icon size={17} className={`shrink-0 ${active ? 'text-brutal-green' : ''}`} aria-hidden="true" />
                  {expanded && <span className="ml-3 truncate">{item.label}</span>}
                </Link>
              )
            })}
          </div>
        ))}
      </nav>

      {expanded && (
        <div className="border-t border-neutral-200 p-4 space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-600">Account</p>
          <p className="text-xs font-medium truncate">{email}</p>
          <p className="text-[10px] font-bold text-brutal-muted uppercase tracking-wider">{role || 'Role not available'}</p>
        </div>
      )}
    </>
  )

  return (
    <div className="dashboard-shell min-h-screen bg-white text-brutal-fg flex flex-col font-sans">
      <a href="#dashboard-main" className="sr-only focus:not-sr-only focus:fixed focus:z-[60] focus:top-2 focus:left-2 focus:bg-white focus:p-3">Skip to main content</a>
      <Suspense fallback={null}>
        <CommandPalette />
        <KeyboardShortcuts />
        <HelpPanel />
      </Suspense>
      {/* Top Bar */}
      <header ref={headerRef} className="border-b border-neutral-200 bg-white px-3 sm:px-6 py-2 flex items-center justify-between gap-2 sticky top-0 z-40">
        <div className="flex items-center gap-2 sm:gap-4 min-w-0">
          {/* Mobile hamburger // visible on screens < lg */}
          <button
            ref={mobileToggleRef}
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden shrink-0 min-h-11 min-w-11 p-2 border border-neutral-200 bg-white hover:bg-neutral-100 transition-colors"
            aria-label="Open navigation menu"
            aria-controls="mobile-dashboard-nav"
            aria-haspopup="dialog"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>

          {/* Desktop sidebar toggle // visible on lg+ */}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="hidden lg:flex p-2 border border-neutral-200 bg-white hover:bg-neutral-100 transition-colors"
            aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
            aria-controls="desktop-dashboard-nav"
            aria-expanded={sidebarOpen}
          >
            {sidebarOpen ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
          </button>

          <div className="min-w-0"><Link to="/dashboard" className="block font-heading text-2xl tracking-wider uppercase leading-none select-none" aria-label="Veloce home"><span className="text-brutal-green">Vel</span>oce</Link><p className="lg:hidden text-[10px] text-neutral-600 truncate max-w-[120px] sm:max-w-[200px]">{currentSection}</p></div>

          {/* Current workspace */}
          <div className="hidden md:flex items-center gap-2 ml-2 px-3 py-1 border border-neutral-200 bg-white">
            <Globe size={12} className="text-brutal-muted" />
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider truncate max-w-[120px]" title={email}>
              {email?.split('@')[0] || 'Workspace'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-3 shrink-0">
          <button
            aria-label="Search"
            onClick={() => window.dispatchEvent(new CustomEvent('toggle-command-palette'))}
            className="flex min-h-11 min-w-10 justify-center items-center gap-1.5 px-2 text-xs font-medium text-neutral-600 hover:text-brutal-fg transition-colors"
          >
            <Search size={14} />
            <span className="hidden lg:inline">Search</span>
          </button>
          <button
            aria-label="Help"
            onClick={() => window.dispatchEvent(new CustomEvent('toggle-help-panel'))}
            className="flex min-h-11 min-w-10 justify-center items-center gap-1.5 px-2 text-xs font-medium text-neutral-600 hover:text-brutal-fg transition-colors"
          >
            <HelpCircle size={14} />
            <span className="hidden lg:inline">Help</span>
          </button>
          <button
            onClick={handleLogout}
            aria-label="Sign out"
            className="flex min-h-11 min-w-10 justify-center items-center gap-1.5 px-2 sm:px-3 border border-neutral-200 bg-white text-neutral-700 font-medium text-xs hover:bg-neutral-100 transition-colors"
          >
            <LogOut size={14} />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </header>

      <div className="flex flex-1 relative">
        {/* Mobile overlay backdrop */}
        {mobileOpen && (
          <div
            className="fixed inset-0 z-40 bg-brutal-fg/30 lg:hidden"
            aria-hidden="true"
            onClick={closeMobile}
          />
        )}

        {/* Mobile sidebar drawer */}
        {mobileOpen && <aside
          ref={drawerRef}
          id="mobile-dashboard-nav"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          className="fixed inset-y-0 left-0 z-50 w-72 max-w-[90vw] border-r border-neutral-200 bg-white flex flex-col shadow-lg lg:hidden"
        >
          {/* Close button for mobile drawer */}
          <div className="flex items-center justify-between p-3 border-b border-neutral-200"><span className="font-heading text-2xl tracking-wider">VELOCE</span>
            <button
              ref={closeButtonRef}
              onClick={closeMobile}
              className="p-2 border border-neutral-200 bg-white hover:bg-neutral-100 transition-colors"
              aria-label="Close menu"
            >
              <X size={16} />
            </button>
          </div>
          {sidebarContent(true)}
        </aside>}

        {/* Desktop sidebar */}
        <aside
          ref={desktopRef}
          id="desktop-dashboard-nav"
          className={`hidden lg:flex border-r border-neutral-200 bg-white transition-all duration-300 ease-out z-30 flex-col ${
            sidebarOpen ? 'w-56' : 'w-16'
          } shrink-0`}
        >
          {sidebarContent(sidebarOpen)}
        </aside>

        {/* Main Content */}
        {/*
          `min-w-0` is what makes overflow-x-hidden mean "contain" instead of
          "clip".

          A flex item defaults to `min-width: auto`, which refuses to shrink
          below its content's intrinsic width. So any page with a wide child - a
          table, a row of buttons, a long email address - pushed <main> wider
          than the viewport, and overflow-x-hidden then cut the excess off with
          no way to scroll to it. That is the "parts of the site are cut off on
          mobile" report: not a styling detail on each page, one missing
          declaration here. The Team badge, the Capture Forms delete button, the
          Settings tab row and the branding inputs were all the same bug.

          With min-w-0 the column can shrink to the viewport, and children that
          own an overflow-x-auto (the campaigns table, the settings tabs) scroll
          themselves, which is the behaviour they were always written for.
        */}
        <main id="dashboard-main" ref={mainRef} tabIndex={-1} className="flex-1 min-w-0 bg-white overflow-x-hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-8 py-5 sm:py-8">
            <div className="animate-fade-up">
              <Outlet />
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
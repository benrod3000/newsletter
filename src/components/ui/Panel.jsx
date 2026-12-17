export default function Panel({ children, className = '', title, accent = 'bg-brutal-yellow', compact = false }) {
  return (
    <div className={`${compact ? 'border border-neutral-200' : 'border-3 border-brutal-fg'} bg-white ${className}`}>
      {title && (
        <div className={compact ? 'border-b border-neutral-200 bg-brutal-bg border-l-4 border-l-brutal-yellow px-4 py-3' : `border-b-3 border-brutal-fg ${accent} px-6 py-3`}>
          <h3 className={compact ? 'text-sm font-semibold tracking-tight' : 'text-xs font-bold uppercase tracking-wider'}>{title}</h3>
        </div>
      )}
      <div className={compact ? 'p-4 sm:p-5' : 'p-6'}>{children}</div>
    </div>
  )
}

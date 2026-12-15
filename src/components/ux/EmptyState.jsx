const ICONS = {
  default: '□',
  subscribers: '✉\u2009▤\u2009▤',
  campaigns: '▷\u2009▷\u2009▷',
  lists: '⊞\u2009⊞\u2009⊞',
  widgets: '[\u2009⟐\u2009]',
  analytics: '▁\u2009▃\u2009▅\u2009▇',
  settings: '⚙',
}

import Btn from '../../components/ui/Button'

export default function EmptyState({
  title = "Nothing here",
  description = "There is no data to display yet.",
  icon = "□",
  variant,
  action,
}) {
  const displayIcon = variant ? ICONS[variant] || ICONS.default : icon
  return (
    <div className="border border-neutral-200 bg-white p-6 sm:p-8 text-center space-y-4 motion-safe:animate-fade-up">
      <div className="text-4xl text-brutal-muted/40 font-heading" aria-hidden="true">{displayIcon}</div>

      <div className="space-y-2">
        <p className="text-base font-semibold text-brutal-fg">
          {title}
        </p>
        <p className="text-sm text-neutral-600 max-w-sm mx-auto leading-relaxed">
          {description}
        </p>
      </div>

      {action && (
        <div className="pt-2">
          <Btn
            variant="primary"
            size="md"
            onClick={action.onClick}
          >
            {action.label}
          </Btn>
        </div>
      )}
    </div>
  )
}
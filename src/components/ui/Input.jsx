import { forwardRef, useId, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

const Input = forwardRef(({
  label,
  error,
  helperText,
  icon: Icon,
  type = 'text',
  className = '',
  id,
  'aria-describedby': describedBy,
  'aria-invalid': ariaInvalid,
  ...props
}, ref) => {
  const [showPassword, setShowPassword] = useState(false)
  const isPassword = type === 'password'
  const inputType = isPassword && showPassword ? 'text' : type
  const generatedId = useId()
  const inputId = id || generatedId
  const messageId = `${inputId}-message`
  const descriptionIds = [describedBy, (error || helperText) ? messageId : null].filter(Boolean).join(' ') || undefined

  return (
    <div className="space-y-1">
      {label && (
        <label htmlFor={inputId} className="block text-[10px] font-bold uppercase tracking-wider text-brutal-fg/60 mb-1">
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-brutal-muted">
            <Icon size={16} />
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          type={inputType}
          aria-describedby={descriptionIds}
          aria-invalid={error ? true : ariaInvalid}
          className={`w-full px-4 py-2.5 bg-white border-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brutal-green focus:bg-brutal-yellow/10 placeholder:text-brutal-muted transition
            ${error ? 'border-brutal-red' : 'border-brutal-fg'}
            ${Icon ? 'pl-10' : ''}
            ${isPassword ? 'pr-12' : ''}
            ${className}`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-brutal-muted hover:text-brutal-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brutal-green"
            aria-controls={inputId}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        )}
      </div>
      {error && (
        <p id={messageId} className="text-xs font-medium text-brutal-red mt-1">{error}</p>
      )}
      {helperText && !error && (
        <p id={messageId} className="text-xs text-brutal-muted mt-1">{helperText}</p>
      )}
    </div>
  )
})

Input.displayName = 'Input'
export default Input

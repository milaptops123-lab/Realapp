import React from 'react'
import { Loader2 } from 'lucide-react'

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  disabled = false,
  loading = false,
  leftIcon,
  rightIcon,
  type = 'button',
  className = '',
  ...props
}) {
  const baseClasses = 'inline-flex items-center justify-center font-semibold rounded-lg transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed'

  const variants = {
    primary: 'bg-gradient-to-r from-primary-600 to-primary-700 text-white focus:ring-primary-500 hover:from-primary-700 hover:to-primary-800 shadow-md',
    secondary: 'bg-gradient-to-r from-amber-600 to-amber-700 text-white focus:ring-amber-500 hover:from-amber-700 hover:to-amber-800 shadow-md',
    outline: 'border-2 border-primary-600 text-primary-600 bg-transparent focus:ring-primary-500 hover:bg-primary-50',
    outlineLight: 'border-2 border-white text-white bg-transparent focus:ring-white hover:bg-white/10',
    ghost: 'text-gray-600 bg-transparent focus:ring-gray-500 hover:bg-gray-100',
    danger: 'bg-gradient-to-r from-red-600 to-red-700 text-white focus:ring-red-500 hover:from-red-700 hover:to-red-800 shadow-md',
    success: 'bg-gradient-to-r from-green-600 to-green-700 text-white focus:ring-green-500 hover:from-green-700 hover:to-green-800 shadow-md',
  }

  const sizes = {
    sm: 'px-3 py-1.5 text-sm gap-1.5',
    md: 'px-4 py-2.5 text-base gap-2',
    lg: 'px-6 py-3 text-lg gap-2',
    xl: 'px-8 py-4 text-xl gap-3',
  }

  const widthClass = fullWidth ? 'w-full' : ''

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`${baseClasses} ${variants[variant]} ${sizes[size]} ${widthClass} ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
      ) : (
        <>
          {leftIcon && <span className="flex-shrink-0">{leftIcon}</span>}
          <span>{children}</span>
          {rightIcon && <span className="flex-shrink-0">{rightIcon}</span>}
        </>
      )}
    </button>
  )
}
import { Loader2 } from 'lucide-react';

const VARIANT_CLASSES = {
  primary:
    'bg-primary text-white hover:bg-primary-700 shadow-sm disabled:bg-primary/50',
  secondary:
    'bg-secondary text-white hover:bg-primary-900 shadow-sm disabled:bg-secondary/50',
  accent:
    'bg-accent-700 text-white hover:bg-accent-600 shadow-sm disabled:bg-accent-700/50',
  outline:
    'border border-slate-300 bg-white text-brand-text hover:bg-slate-50 disabled:opacity-50',
  ghost:
    'bg-transparent text-slate-600 hover:bg-slate-100 hover:text-brand-text disabled:opacity-50',
  danger:
    'bg-rose-600 text-white hover:bg-rose-700 shadow-sm disabled:bg-rose-300',
};

const SIZE_CLASSES = {
  sm: 'px-3 py-1.5 text-xs rounded-lg',
  md: 'px-4 py-2.5 text-sm rounded-xl',
  lg: 'px-6 py-3 text-base rounded-xl',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={`inline-flex items-center justify-center gap-2 font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary
      } ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...props}
    >
      {isLoading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

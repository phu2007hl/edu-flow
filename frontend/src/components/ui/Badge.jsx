const BADGE_VARIANTS = {
  primary: 'bg-light-blue text-primary border-primary/20',
  secondary: 'bg-slate-100 text-secondary border-slate-200',
  accent: 'bg-accent-50 text-accent-700 border-accent/20',
  warning: 'bg-amber-50 text-amber-700 border-amber-200',
  danger: 'bg-rose-50 text-rose-700 border-rose-200',
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
};

export function Badge({ children, variant = 'primary', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        BADGE_VARIANTS[variant] || BADGE_VARIANTS.primary
      } ${className}`}
    >
      {children}
    </span>
  );
}

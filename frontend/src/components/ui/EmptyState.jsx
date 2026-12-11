export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 rounded-2xl border border-dashed border-slate-300 bg-white">
      {Icon && (
        <div className="w-12 h-12 rounded-2xl bg-light-blue text-primary flex items-center justify-center mb-4">
          <Icon className="w-6 h-6" aria-hidden="true" />
        </div>
      )}
      <h3 className="font-display font-bold text-base text-brand-text">{title}</h3>
      {description && (
        <p className="mt-1.5 text-sm text-slate-500 max-w-md">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

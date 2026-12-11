import { Link } from 'react-router-dom';

export function Logo({ to = '/', size = 'md' }) {
  const boxSize = size === 'sm' ? 'w-8 h-8 text-base' : 'w-9 h-9 text-lg';

  return (
    <Link to={to} className="inline-flex items-center gap-2.5 group focus:outline-none">
      <div
        className={`${boxSize} rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-white font-display font-extrabold shadow-sm group-hover:shadow-md transition`}
      >
        E
      </div>
      <div className="flex flex-col">
        <span className="font-display font-extrabold text-lg tracking-tight text-brand-text leading-none">
          EduFlow
        </span>
        <span className="text-[10px] font-medium text-slate-500 tracking-wide uppercase mt-0.5">
          B2B2C Platform
        </span>
      </div>
    </Link>
  );
}

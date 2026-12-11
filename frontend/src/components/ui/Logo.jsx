import { Link } from 'react-router-dom';

export function Logo({ to = '/', size = 'md' }) {
  const boxSize = size === 'sm' ? 'w-8 h-8 text-base' : 'w-9 h-9 text-lg';

  return (
    <Link
      to={to}
      className="inline-flex items-center gap-2.5 group focus:outline-none rounded-lg"
    >
      <div
        className={`${boxSize} rounded-xl bg-primary group-hover:bg-primary-700 flex items-center justify-center text-white font-display font-extrabold shadow-sm transition-colors`}
      >
        E
      </div>
      <span className="font-display font-extrabold text-lg tracking-tight text-brand-text leading-none">
        EduFlow
      </span>
    </Link>
  );
}

import { Link } from 'react-router-dom';

export function Logo({ to = '/', size = 'md', dark = false }) {
  const boxSize = size === 'sm' ? 'w-8 h-8 text-base' : 'w-9 h-9 text-lg';

  return (
    <Link
      to={to}
      className="inline-flex items-center gap-2.5 group focus:outline-none rounded-lg"
    >
      <div
        className={`${boxSize} rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 flex items-center justify-center text-white font-display font-extrabold shadow-sm group-hover:shadow-md transition`}
      >
        E
      </div>
      <div className="flex flex-col">
        <span
          className={`font-display font-extrabold text-lg tracking-tight leading-none ${
            dark ? 'text-white' : 'text-slate-900'
          }`}
        >
          EduFlow
        </span>
        <span
          className={`text-[10px] font-medium tracking-wide uppercase mt-0.5 ${
            dark ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          B2B2C Platform
        </span>
      </div>
    </Link>
  );
}

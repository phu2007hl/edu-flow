import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { Logo } from '../../components/ui/Logo';
import { Button } from '../../components/ui/Button';
import { NAV_ITEMS } from '../../data/landingContent';
import { getRoleHomePath, useAuth } from '../../features/auth/AuthContext';

export function LandingHeader({ activeSection = 'trang-chu', onOpenAuthModal }) {
  const { user, isAuthenticated } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const headerRef = useRef(null);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setMobileOpen(false);
      }
    }

    function handleClickOutside(e) {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setMobileOpen(false);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Logo to="/" />

        <nav
          className="hidden lg:flex items-center gap-7 text-sm font-medium"
          aria-label="Điều hướng trang chủ"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                className={`relative py-1 transition-colors ${
                  isActive
                    ? 'text-indigo-600 font-semibold'
                    : 'text-slate-600 hover:text-indigo-600'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    className="absolute left-0 right-0 -bottom-1.5 h-[2.5px] rounded-full bg-indigo-600"
                    aria-hidden="true"
                  />
                )}
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          {isAuthenticated ? (
            <Link to={getRoleHomePath(user.role)}>
              <Button size="sm">Vào ứng dụng</Button>
            </Link>
          ) : (
            <>
              <Button
                variant="outline"
                size="sm"
                className="hidden sm:inline-flex"
                onClick={() => onOpenAuthModal?.('login')}
              >
                Đăng nhập
              </Button>
              <Button size="sm" onClick={() => onOpenAuthModal?.('register')}>
                Đăng ký
              </Button>
            </>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition"
            aria-label={mobileOpen ? 'Đóng menu' : 'Mở menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1 shadow-lg"
          aria-label="Menu di động"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={() => setMobileOpen(false)}
                className={`block px-3 py-2.5 rounded-lg text-sm font-medium ${
                  isActive
                    ? 'bg-light-blue text-primary font-semibold'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </a>
            );
          })}
          {!isAuthenticated && (
            <div className="pt-2 mt-2 border-t border-slate-100 flex gap-2 sm:hidden">
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAuthModal?.('login');
                }}
              >
                Đăng nhập
              </Button>
              <Button
                size="sm"
                className="flex-1"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAuthModal?.('register');
                }}
              >
                Đăng ký
              </Button>
            </div>
          )}
        </nav>
      )}
    </header>
  );
}

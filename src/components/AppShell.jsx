import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Menu, X, Home, MessageSquare, Compass, Search, Heart, Shield, Settings, LogOut, User, Bell } from 'lucide-react';
import { useApp, isAdminEmail } from '../context/AppContext';
import UnblurLogo from './UnblurLogo';

const PRIMARY_NAV = [
  { to: '/dashboard', label: 'Home', icon: Home },
  { to: '/dms', label: 'DMs', icon: MessageSquare },
  { to: '/explore', label: 'Explore', icon: Compass },
  { to: '/liked', label: 'Liked', icon: Heart },
  { to: '/search', label: 'Search', icon: Search },
];

export default function AppShell({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [navSearch, setNavSearch] = useState(() =>
    pathname.startsWith('/search') ? searchParams.get('q') || '' : ''
  );

  const handleNavSearch = (e) => {
    e.preventDefault();
    const q = navSearch.trim();
    setMobileOpen(false);
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
  };
  const { user, logout, likedProfiles, pendingIncoming, inAppNotifications, dismissNotification } = useApp();
  const likedCount = (likedProfiles?.length || 0) + (pendingIncoming?.length || 0);
  const isAdmin = Boolean(user.isAdmin || isAdminEmail(user.email));

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col relative">
      <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur-md sticky top-0 z-30 shadow-[0_1px_16px_rgba(15,23,42,0.04)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-3">
          <Link to="/dashboard" className="hover:opacity-90 transition-opacity">
            <UnblurLogo size={30} />
          </Link>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-0.5 bg-white/70 backdrop-blur-md p-1 rounded-full border border-slate-200/80 shadow-[0_1px_10px_rgba(15,23,42,0.05)]">
            {PRIMARY_NAV.map(({ to, label, icon: Icon }) => {
              const active =
                pathname === to ||
                (to === '/dms' && pathname.startsWith('/chat'));
              return (
                <Link
                  key={to}
                  to={to}
                  className={`relative flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/25 z-10 ${
                    active ? 'text-white' : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-capsule"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-full bg-[#0F172A] -z-10 shadow-md"
                    />
                  )}
                  <Icon className={`w-4 h-4 ${active && to === '/liked' ? 'fill-pink-400 text-pink-400' : ''}`} aria-hidden="true" />
                  <span>{label}</span>
                  {to === '/liked' && likedCount > 0 && (
                    <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-pink-500 text-white text-[10px] font-bold leading-none shadow-sm shadow-pink-500/40">
                      {likedCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="hidden md:flex items-center gap-1.5">
            {isAdmin && (
              <>
                <Link
                  to="/admin"
                  className="px-2.5 py-1.5 rounded-full bg-[#0F172A] text-white text-[11px] font-semibold leading-tight hover:bg-[#1E293B] transition-colors"
                >
                  Admin Panel
                </Link>
                <Link
                  to="/onboarding"
                  className="px-2.5 py-1.5 rounded-full bg-[#DBEAFE] text-[#1D4ED8] text-[11px] font-semibold leading-tight hover:bg-[#BFDBFE] transition-colors"
                >
                  Onboarding
                </Link>
              </>
            )}
            <Link
              to="/safety"
              aria-label="Safety Centre"
              title="Safety Centre"
              className="w-9 h-9 grid place-items-center rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/25"
            >
              <Shield className="w-[18px] h-[18px]" aria-hidden="true" />
            </Link>
            <Link
              to="/settings"
              aria-label="Settings"
              title="Settings"
              className="w-9 h-9 grid place-items-center rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/25"
            >
              <Settings className="w-[18px] h-[18px]" aria-hidden="true" />
            </Link>
            <Link
              to="/profile"
              aria-label="Profile"
              title="Profile"
              className="w-9 h-9 rounded-full overflow-hidden bg-[#F1F5F9] ring-1 ring-slate-200 hover:ring-slate-300 transition flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/25"
            >
              {user.profileAvatar || user.selectedAvatar || user.photoURL ? (
                <img
                  src={user.profileAvatar || user.selectedAvatar || user.photoURL}
                  alt={user.name || 'Profile'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-4 h-4 text-slate-500" aria-hidden="true" />
              )}
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/25"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>

          <div className="md:hidden flex items-center gap-1">
            <Link
              to="/search"
              aria-label="Search"
              className="w-10 h-10 grid place-items-center rounded-full text-slate-700 hover:bg-slate-100 active:bg-slate-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/25"
            >
              <Search className="w-5 h-5" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className="w-10 h-10 grid place-items-center rounded-full text-slate-700 hover:bg-slate-100 active:bg-slate-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/25"
            >
              {mobileOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav aria-label="Mobile menu" className="md:hidden border-t border-slate-200/80 bg-white/95 backdrop-blur-md px-3 py-2 space-y-0.5">
            {isAdmin && (
              <>
                <Link
                  to="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center w-auto px-3 py-1.5 rounded-full text-xs font-semibold bg-[#0F172A] text-white min-h-[32px]"
                >
                  <span>Admin Panel</span>
                </Link>
                <Link
                  to="/onboarding"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center w-auto px-3 py-1.5 rounded-full text-xs font-medium text-[#1D4ED8] min-h-[32px]"
                >
                  <span>Onboarding (Admin)</span>
                </Link>
              </>
            )}
            <Link
              to="/profile"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors min-h-[44px]"
            >
              <User className="w-[18px] h-[18px] text-slate-400" aria-hidden="true" />
              <span>My Profile</span>
            </Link>
            <Link
              to="/safety"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors min-h-[44px]"
            >
              <Shield className="w-[18px] h-[18px] text-slate-400" aria-hidden="true" />
              <span>Safety Centre</span>
            </Link>
            <Link
              to="/settings"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors min-h-[44px]"
            >
              <Settings className="w-[18px] h-[18px] text-slate-400" aria-hidden="true" />
              <span>Settings</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors min-h-[44px]"
            >
              <LogOut className="w-[18px] h-[18px] text-slate-400" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </nav>
        )}
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 pb-24 md:py-8 md:pb-8 relative z-10">
        {inAppNotifications.length > 0 && (
          <div className="mb-4 space-y-2">
            {inAppNotifications.map((n) => (
              <div
                key={n.id}
                className="rounded-xl bg-[#0F172A] text-white px-4 py-3 flex items-center justify-between gap-3 shadow-md"
              >
                <Link to={n.url} className="flex items-center gap-2.5 min-w-0 flex-1">
                  <Bell className="w-4 h-4 text-rose-400 flex-shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{n.title}</p>
                    <p className="text-xs text-slate-300 truncate">{n.body}</p>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={() => dismissNotification(n.id)}
                  aria-label="Dismiss notification"
                  className="p-1 text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
        {children}
      </main>

      <nav
        aria-label="Mobile bottom navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-200/80 bg-white/90 backdrop-blur-md px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] shadow-[0_-6px_24px_rgba(15,23,42,0.06)]"
      >
        <div className="grid grid-cols-4 gap-1">
          {PRIMARY_NAV.filter((item) => item.to !== '/search').map(({ to, label, icon: Icon }) => {
            const active =
              pathname === to ||
              (to === '/dms' && pathname.startsWith('/chat'));
            return (
              <Link
                key={to}
                to={to}
                aria-current={active ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-1 py-1.5 rounded-2xl text-[10px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/25 ${
                  active ? 'bg-slate-100 text-slate-900' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <Icon
                  className={`w-5 h-5 ${active && to === '/liked' ? 'fill-pink-500 text-pink-500' : ''}`}
                  aria-hidden="true"
                />
                <span>{label}</span>
                {to === '/liked' && likedCount > 0 && (
                  <span className="absolute top-1 right-2 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-pink-500 text-white text-[10px] font-bold leading-none shadow-sm shadow-pink-500/40">
                    {likedCount}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

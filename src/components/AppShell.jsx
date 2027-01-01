import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, Home, MessageSquare, Compass, Search, Shield, Settings, LogOut } from 'lucide-react';
import { useApp } from '../context/AppContext';
import UnblurLogo from './UnblurLogo';
import AmbientHeartsBg from './AmbientHeartsBg';

const PRIMARY_NAV = [
  { to: '/dashboard', label: 'Home', icon: Home },
  { to: '/dms', label: 'DMs', icon: MessageSquare },
  { to: '/explore', label: 'Explore', icon: Compass },
  { to: '/search', label: 'Search', icon: Search },
];

export default function AppShell({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useApp();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col relative">
      <AmbientHeartsBg />
      <header className="border-b border-[#E2E8F0] bg-white/95 backdrop-blur-sm sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/dashboard" className="hover:opacity-90 transition-opacity">
            <UnblurLogo size={30} />
          </Link>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-1">
            {PRIMARY_NAV.map(({ to, label, icon: Icon }) => {
              const active =
                pathname === to ||
                (to === '/dms' && pathname.startsWith('/chat'));
              return (
                <Link
                  key={to}
                  to={to}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors min-h-[44px] ${
                    active
                      ? 'bg-[#0F172A] text-white'
                      : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
                  }`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="hidden md:flex items-center gap-2">
            {user.isAdmin && (
              <Link
                to="/onboarding"
                className="px-3 py-1.5 rounded-lg bg-[#DBEAFE] text-[#1D4ED8] text-xs font-semibold hover:bg-[#BFDBFE] transition-colors"
              >
                Onboarding
              </Link>
            )}
            <Link
              to="/safety"
              aria-label="Safety Centre"
              className="p-2.5 rounded-lg text-[#5E5463] hover:text-[#18131A] hover:bg-black/5 min-w-[44px] min-h-[44px] flex items-center justify-center"
            >
              <Shield className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              to="/settings"
              aria-label="Settings"
              className="p-2.5 rounded-lg text-[#5E5463] hover:text-[#18131A] hover:bg-black/5 min-w-[44px] min-h-[44px] flex items-center justify-center"
            >
              <Settings className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              to="/profile"
              className="text-sm font-medium text-[#5E5463] hover:text-[#1A1423] px-2"
            >
              {user.name || 'Profile'}
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm text-[#5E5463] hover:text-[#18131A] hover:bg-black/5 transition-colors min-h-[44px]"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden p-2.5 rounded-lg text-[#18131A] hover:bg-black/5 min-w-[44px] min-h-[44px] flex items-center justify-center"
          >
            {mobileOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
          </button>
        </div>

        {mobileOpen && (
          <nav aria-label="Mobile menu" className="md:hidden border-t border-black/10 bg-white px-4 py-3 space-y-1">
            <Link to="/profile" onClick={() => setMobileOpen(false)} className="flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium min-h-[44px]">
              My profile
            </Link>
            {user.isAdmin && (
              <Link
                to="/onboarding"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium text-[#1D4ED8] min-h-[44px]"
              >
                <span>Onboarding (Admin)</span>
              </Link>
            )}
            <Link
              to="/safety"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium text-[#5E5463] hover:text-[#18131A] min-h-[44px]"
            >
              <Shield className="w-4 h-4" aria-hidden="true" />
              <span>Safety Centre</span>
            </Link>
            <Link
              to="/settings"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium text-[#5E5463] hover:text-[#18131A] min-h-[44px]"
            >
              <Settings className="w-4 h-4" aria-hidden="true" />
              <span>Settings</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium text-[#5E5463] hover:text-[#18131A] min-h-[44px]"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </nav>
        )}
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 pb-[calc(6rem+env(safe-area-inset-bottom))] md:py-8 md:pb-8 relative z-10">
        {children}
      </main>

      <nav
        aria-label="Mobile bottom navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#E2E8F0] bg-white pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-4 h-16">
          {PRIMARY_NAV.map(({ to, label, icon: Icon }) => {
            const active =
              pathname === to ||
              (to === '/dms' && pathname.startsWith('/chat'));
            return (
              <Link
                key={to}
                to={to}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                  active ? 'text-[#0F172A] font-semibold' : 'text-[#64748B]'
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

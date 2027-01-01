import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Menu, X, Home, MessageSquare, Compass, Search, Shield, Settings, LogOut, User } from 'lucide-react';
import { useApp, isAdminEmail } from '../context/AppContext';
import UnblurLogo from './UnblurLogo';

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
  const isAdmin = Boolean(user.isAdmin || isAdminEmail(user.email));

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col relative">
      <header className="border-b border-[#E2E8F0] bg-white/95 backdrop-blur-sm sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/dashboard" className="hover:opacity-90 transition-opacity">
            <UnblurLogo size={30} />
          </Link>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-1.5 bg-[#F1F5F9] p-1 rounded-full border border-[#E2E8F0]">
            {PRIMARY_NAV.map(({ to, label, icon: Icon }) => {
              const active =
                pathname === to ||
                (to === '/dms' && pathname.startsWith('/chat'));
              return (
                <Link
                  key={to}
                  to={to}
                  className={`relative flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all min-h-[40px] z-10 ${
                    active ? 'text-white' : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-capsule"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-full bg-[#0F172A] -z-10 shadow-sm"
                    />
                  )}
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="hidden md:flex items-center gap-2">
            {isAdmin && (
              <>
                <Link
                  to="/admin"
                  className="px-3.5 py-2 rounded-full bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B] transition-colors"
                >
                  Admin Panel
                </Link>
                <Link
                  to="/onboarding"
                  className="px-3.5 py-2 rounded-full bg-[#DBEAFE] text-[#1D4ED8] text-xs font-semibold hover:bg-[#BFDBFE] transition-colors"
                >
                  Onboarding
                </Link>
              </>
            )}
            <Link
              to="/safety"
              aria-label="Safety Centre"
              className="p-2.5 rounded-full text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9] min-w-[42px] min-h-[42px] flex items-center justify-center transition-colors"
            >
              <Shield className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              to="/settings"
              aria-label="Settings"
              className="p-2.5 rounded-full text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9] min-w-[42px] min-h-[42px] flex items-center justify-center transition-colors"
            >
              <Settings className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              to="/profile"
              aria-label="Profile"
              className="flex flex-col items-center justify-center gap-0.5 px-2 py-1 rounded-xl hover:bg-[#F1F5F9] transition-colors"
            >
              <span className="w-8 h-8 rounded-full overflow-hidden border border-[#CBD5E1] bg-[#F1F5F9] flex items-center justify-center">
                {user.profileAvatar || user.photoURL ? (
                  <img
                    src={user.profileAvatar || user.photoURL}
                    alt={user.name || 'Profile'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-4 h-4 text-[#475569]" aria-hidden="true" />
                )}
              </span>
              <span className="text-[10px] font-semibold text-[#475569] leading-none">
                Profile
              </span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors min-h-[42px]"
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
            className="md:hidden p-2.5 rounded-full text-[#0F172A] hover:bg-[#F1F5F9] min-w-[44px] min-h-[44px] flex items-center justify-center"
          >
            {mobileOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
          </button>
        </div>

        {mobileOpen && (
          <nav aria-label="Mobile menu" className="md:hidden border-t border-[#E2E8F0] bg-white px-4 py-3 space-y-1">
            {isAdmin && (
              <>
                <Link
                  to="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 rounded-full text-sm font-semibold bg-[#0F172A] text-white min-h-[44px]"
                >
                  <span>Admin Panel</span>
                </Link>
                <Link
                  to="/onboarding"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 rounded-full text-sm font-medium text-[#1D4ED8] min-h-[44px]"
                >
                  <span>Onboarding (Admin)</span>
                </Link>
              </>
            )}
            <Link
              to="/safety"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-3 px-4 py-3 rounded-full text-sm font-medium text-[#475569] hover:text-[#0F172A] min-h-[44px]"
            >
              <Shield className="w-4 h-4" aria-hidden="true" />
              <span>Safety Centre</span>
            </Link>
            <Link
              to="/settings"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-3 px-4 py-3 rounded-full text-sm font-medium text-[#475569] hover:text-[#0F172A] min-h-[44px]"
            >
              <Settings className="w-4 h-4" aria-hidden="true" />
              <span>Settings</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-full text-sm font-medium text-[#475569] hover:text-[#0F172A] min-h-[44px]"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </nav>
        )}
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 pb-24 md:py-8 md:pb-8 relative z-10">
        {children}
      </main>

      <nav
        aria-label="Mobile bottom navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#E2E8F0] bg-white/95 backdrop-blur-sm px-3 py-2"
      >
        <div className="grid grid-cols-4 gap-1">
          {PRIMARY_NAV.map(({ to, label, icon: Icon }) => {
            const active =
              pathname === to ||
              (to === '/dms' && pathname.startsWith('/chat'));
            return (
              <Link
                key={to}
                to={to}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-full text-[11px] font-medium transition-all ${
                  active ? 'bg-[#0F172A] text-white' : 'text-[#64748B]'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

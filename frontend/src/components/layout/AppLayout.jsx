import React, { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Pill,
  History,
  Droplets,
  Sparkles,
  Bell,
  UserCircle2,
  LogOut,
  MoreHorizontal,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Logo } from '../common/Logo';
import { useAuth } from '../../context/AuthContext';
import { useConfirm } from '../../context/ConfirmContext';
import { getDisplayName, getInitials } from '../../utils/doseUtils';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { to: '/medicines', label: 'Medicines', shortLabel: 'Meds', icon: Pill },
  { to: '/history', label: 'Dose History', shortLabel: 'History', icon: History },
  { to: '/water', label: 'Water Intake', shortLabel: 'Water', icon: Droplets },
  { to: '/smart-reminders', label: 'Smart Reminders', shortLabel: 'AI', icon: Sparkles },
  { to: '/notifications', label: 'Notifications', shortLabel: 'Alerts', icon: Bell },
  { to: '/profile', label: 'Profile', shortLabel: 'Profile', icon: UserCircle2 },
];

function resolvePageTitle(pathname) {
  if (pathname.startsWith('/medicines/new')) return 'Add Medicine';
  if (/^\/medicines\/[^/]+\/edit/.test(pathname)) return 'Edit Medicine';
  if (pathname.startsWith('/medicines')) return 'Medicines';
  if (pathname.startsWith('/history')) return 'Dose History';
  if (pathname.startsWith('/water')) return 'Water Intake';
  if (pathname.startsWith('/smart-reminders')) return 'Smart Reminders';
  if (pathname.startsWith('/notifications')) return 'Notifications';
  if (pathname.startsWith('/profile')) return 'Profile';
  return 'Dashboard';
}

export function AppLayout({ pageTitle, unreadCount = 0 }) {
  const { user, isAdmin, logout } = useAuth();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const location = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);
  const mobileTitle = pageTitle || resolvePageTitle(location.pathname);

  const displayName = getDisplayName(user);
  const firstName = displayName.split(' ')[0];
  const initials = getInitials(user);

  const handleLogout = async () => {
    const ok = await confirm({
      title: 'Log out of MediRemind?',
      message: 'Your session token will be cleared from this device. You can log back in anytime.',
      confirmLabel: 'Log out',
      variant: 'primary',
    });
    if (!ok) return;
    setMoreOpen(false);
    logout();
    navigate('/login');
  };

  const mobilePrimary = [
    NAV_ITEMS[0], // Home
    NAV_ITEMS[1], // Meds
    NAV_ITEMS[3], // Water
    NAV_ITEMS[4], // AI
  ];

  return (
    <div className="min-h-screen bg-[#F4F6F9]">
      {/* Desktop Left Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col border-r border-[#DCE3EB] bg-white lg:flex">
        <div className="flex h-16 items-center border-b border-[#DCE3EB] px-5">
          <Link to="/dashboard">
            <Logo />
          </Link>
        </div>

        <nav className="flex flex-1 flex-col gap-1 px-3 py-4" aria-label="Sidebar navigation">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex min-h-[44px] items-center gap-3 rounded-lg px-3.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-[#E6F4F4] font-semibold text-[#0F888D]'
                    : 'text-[#5C6675] hover:bg-[#F4F6F9] hover:text-[#1B365D]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`h-[18px] w-[18px] shrink-0 ${
                      isActive ? 'text-[#0F888D]' : 'text-[#8A94A6]'
                    }`}
                  />
                  <span className="flex-1">{label}</span>
                  {to === '/notifications' && unreadCount > 0 && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#C0392B] px-1.5 text-[11px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}

          {isAdmin && (
            <NavLink
              to="/admin/users"
              className={({ isActive }) =>
                `mt-2 flex min-h-[44px] items-center gap-3 rounded-lg border border-dashed border-[#0F888D]/40 px-3.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-[#E6F4F4] text-[#0F888D]'
                    : 'text-[#1B365D] hover:bg-[#E6F4F4]/60'
                }`
              }
            >
              <ShieldCheck className="h-[18px] w-[18px] shrink-0 text-[#0F888D]" />
              <span>Admin Panel</span>
            </NavLink>
          )}
        </nav>

        <div className="border-t border-[#DCE3EB] p-3">
          <button
            type="button"
            onClick={handleLogout}
            className="flex min-h-[44px] w-full cursor-pointer items-center gap-3 rounded-lg px-3.5 text-sm font-medium text-[#5C6675] transition hover:bg-[#FBEAEA] hover:text-[#C0392B]"
          >
            <LogOut className="h-[18px] w-[18px]" />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-h-screen flex-col lg:pl-60">
        {/* Top Bar — Teal header on mobile (Wireframe 13), clean white bar on desktop */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[#0B6E72] bg-[#0F888D] px-4 text-white lg:border-[#DCE3EB] lg:bg-white lg:px-8 lg:text-[#1B365D]">
          <div className="flex items-center gap-3">
            <Link to="/dashboard" className="lg:hidden">
              <span className="text-lg font-bold tracking-tight text-white">
                {mobileTitle}
              </span>
            </Link>
            <span className="hidden text-sm font-medium text-[#5C6675] lg:inline">
              AI Based Medicine Reminder System
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/notifications"
              className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25 lg:bg-[#F4F6F9] lg:text-[#5C6675] lg:hover:bg-[#E6ECEF]"
              aria-label="Notifications"
            >
              <Bell className="h-[18px] w-[18px]" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#C0392B] px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </Link>

            <Link
              to="/profile"
              className="flex items-center gap-2.5 rounded-full py-1 pr-2 pl-1 transition hover:bg-white/10 lg:hover:bg-[#F4F6F9]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-xs font-bold text-[#0F888D] lg:bg-[#E6F4F4]">
                {initials}
              </span>
              <span className="hidden text-sm font-semibold text-white sm:inline lg:text-[#1B365D]">
                {firstName}
              </span>
            </Link>
          </div>
        </header>

        {/* Page Body */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-24 sm:px-6 lg:px-8 lg:py-7">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (Wireframe 13: Home | Meds | Water | AI | More) */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[#DCE3EB] bg-white px-1 py-1.5 shadow-[0_-2px_8px_rgba(27,54,93,0.06)] lg:hidden"
        aria-label="Mobile navigation"
      >
        {mobilePrimary.map(({ to, shortLabel, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex min-h-[48px] min-w-[56px] flex-col items-center justify-center gap-1 rounded-lg px-2 text-[11px] font-medium transition ${
                isActive ? 'text-[#0F888D]' : 'text-[#5C6675]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`flex h-6 w-10 items-center justify-center rounded-full ${
                    isActive ? 'bg-[#E6F4F4]' : ''
                  }`}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span>{shortLabel}</span>
              </>
            )}
          </NavLink>
        ))}

        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className="flex min-h-[48px] min-w-[56px] cursor-pointer flex-col items-center justify-center gap-1 rounded-lg px-2 text-[11px] font-medium text-[#5C6675]"
          aria-label="More navigation options"
        >
          <span className="flex h-6 w-10 items-center justify-center">
            <MoreHorizontal className="h-[18px] w-[18px]" />
          </span>
          <span>More</span>
        </button>
      </nav>

      {/* Mobile "More" Sheet */}
      {moreOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end bg-[#1B365D]/40 lg:hidden"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="animate-fade-in w-full rounded-t-2xl bg-white p-5 pb-8 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="text-base font-bold text-[#1B365D]">More options</span>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-lg text-[#5C6675] hover:bg-[#F4F6F9]"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex flex-col gap-1">
              {[NAV_ITEMS[2], NAV_ITEMS[5], NAV_ITEMS[6]].map(({ to, label, icon: Icon }) => (
                <Link
                  key={to}
                  to={to}
                  onClick={() => setMoreOpen(false)}
                  className="flex min-h-[48px] items-center gap-3 rounded-lg px-3 text-sm font-medium text-[#1B365D] hover:bg-[#F4F6F9]"
                >
                  <Icon className="h-5 w-5 text-[#0F888D]" />
                  <span className="flex-1">{label}</span>
                  {to === '/notifications' && unreadCount > 0 && (
                    <span className="rounded-full bg-[#C0392B] px-2 py-0.5 text-xs font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </Link>
              ))}
              {isAdmin && (
                <Link
                  to="/admin/users"
                  onClick={() => setMoreOpen(false)}
                  className="flex min-h-[48px] items-center gap-3 rounded-lg px-3 text-sm font-medium text-[#1B365D] hover:bg-[#F4F6F9]"
                >
                  <ShieldCheck className="h-5 w-5 text-[#0F888D]" />
                  <span>Admin Panel</span>
                </Link>
              )}
              <div className="my-2 border-t border-[#DCE3EB]" />
              <button
                type="button"
                onClick={handleLogout}
                className="flex min-h-[48px] items-center gap-3 rounded-lg px-3 text-sm font-medium text-[#C0392B] hover:bg-[#FBEAEA]"
              >
                <LogOut className="h-5 w-5" />
                <span>Log out</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

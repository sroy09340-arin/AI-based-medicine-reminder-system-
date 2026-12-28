import React from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Users, Activity, LogOut, LayoutDashboard } from 'lucide-react';
import { Logo } from '../common/Logo';
import { StatusBadge } from '../common/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useConfirm } from '../../context/ConfirmContext';
import { getDisplayName, getInitials } from '../../utils/doseUtils';

export function AdminLayout() {
  const { user, logout } = useAuth();
  const confirm = useConfirm();
  const navigate = useNavigate();

  const handleLogout = async () => {
    const ok = await confirm({
      title: 'Log out of Admin Panel?',
      message: 'Your administrator session will end on this device.',
      confirmLabel: 'Log out',
      variant: 'primary',
    });
    if (!ok) return;
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9]">
      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col border-r border-[#DCE3EB] bg-white lg:flex">
        <div className="flex h-16 items-center border-b border-[#DCE3EB] px-5">
          <Link to="/admin/users">
            <Logo />
          </Link>
        </div>

        <nav className="flex flex-1 flex-col gap-1 px-3 py-4" aria-label="Admin navigation">
          <NavLink
            to="/admin/users"
            className={({ isActive }) =>
              `flex min-h-[44px] items-center gap-3 rounded-lg px-3.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-[#E6F4F4] font-semibold text-[#0F888D]'
                  : 'text-[#5C6675] hover:bg-[#F4F6F9]'
              }`
            }
          >
            <Users className="h-[18px] w-[18px]" />
            <span>Users</span>
          </NavLink>
          <NavLink
            to="/admin/activity"
            className={({ isActive }) =>
              `flex min-h-[44px] items-center gap-3 rounded-lg px-3.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-[#E6F4F4] font-semibold text-[#0F888D]'
                  : 'text-[#5C6675] hover:bg-[#F4F6F9]'
              }`
            }
          >
            <Activity className="h-[18px] w-[18px]" />
            <span>System Activity</span>
          </NavLink>

          <Link
            to="/dashboard"
            className="mt-4 flex min-h-[44px] items-center gap-3 rounded-lg border border-dashed border-[#CBD5E1] px-3.5 text-sm font-medium text-[#5C6675] hover:bg-[#F4F6F9] hover:text-[#1B365D]"
          >
            <LayoutDashboard className="h-[18px] w-[18px]" />
            <span>User Dashboard</span>
          </Link>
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

      <div className="flex min-h-screen flex-col lg:pl-60">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[#DCE3EB] bg-white px-4 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="lg:hidden">
              <Logo compact />
            </span>
            <span className="text-sm font-semibold text-[#1B365D]">Administrator Panel</span>
          </div>
          <div className="flex items-center gap-3">
            <StatusBadge status="Admin" />
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E6F4F4] text-xs font-bold text-[#0F888D]">
              {getInitials(user)}
            </span>
            <span className="hidden text-sm font-semibold text-[#1B365D] sm:inline">
              {getDisplayName(user).split(' ')[0]}
            </span>
          </div>
        </header>

        {/* Mobile sub-nav */}
        <div className="flex items-center gap-2 overflow-x-auto border-b border-[#DCE3EB] bg-white px-4 py-2 lg:hidden">
          <NavLink
            to="/admin/users"
            className={({ isActive }) =>
              `min-h-[38px] shrink-0 rounded-full px-4 py-2 text-xs font-semibold ${
                isActive ? 'bg-[#0F888D] text-white' : 'bg-[#F4F6F9] text-[#5C6675]'
              }`
            }
          >
            Users
          </NavLink>
          <NavLink
            to="/admin/activity"
            className={({ isActive }) =>
              `min-h-[38px] shrink-0 rounded-full px-4 py-2 text-xs font-semibold ${
                isActive ? 'bg-[#0F888D] text-white' : 'bg-[#F4F6F9] text-[#5C6675]'
              }`
            }
          >
            System Activity
          </NavLink>
          <button
            type="button"
            onClick={handleLogout}
            className="ml-auto shrink-0 rounded-full border border-[#DCE3EB] px-3.5 py-2 text-xs font-semibold text-[#C0392B]"
          >
            Log out
          </button>
        </div>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

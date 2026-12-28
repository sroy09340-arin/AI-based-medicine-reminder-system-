import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Search, ShieldCheck, Activity, Trash2 } from 'lucide-react';
import { extendedApi } from '../api/extendedApi';
import { extractApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../context/ConfirmContext';
import { Button, Card } from '../components/common/UI';
import { StatusBadge } from '../components/common/StatusBadge';
import { ErrorBanner, LoadingSpinner, PreviewNotice } from '../components/common/Feedback';

export function AdminUsersPage() {
  const { user } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();

  const [users, setUsers] = useState([]);
  const [mode, setMode] = useState('preview');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await extendedApi.listAdminUsers();
      if (res.users) {
        setUsers(res.users);
        setMode('live');
      } else {
        setMode('preview');
        // Show the signed-in admin account when /api/admin/users/ is not yet implemented
        setUsers([
          {
            id: user?.id || 1,
            name: `${user?.first_name || ''} ${user?.last_name || ''}`.trim() || user?.username,
            email: user?.email || 'admin@example.com',
            role: 'Admin',
            is_active: true,
          },
        ]);
      }
    } catch (err) {
      setError(extractApiError(err, 'Could not load registered users.'));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        (u.name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.username || '').toLowerCase().includes(q)
    );
  }, [users, query]);

  const totalCount = users.length;
  const activeCount = users.filter((u) => u.is_active !== false).length;
  const inactiveCount = totalCount - activeCount;

  const handleToggleStatus = async (target) => {
    const nextActive = !target.is_active;
    const actionLabel = nextActive ? 'Activate' : 'Deactivate';
    const ok = await confirm({
      title: `${actionLabel} ${target.name}?`,
      message: nextActive
        ? 'This user will regain access to their account.'
        : 'This user will not be able to log in until reactivated.',
      confirmLabel: actionLabel,
      variant: nextActive ? 'primary' : 'danger',
    });
    if (!ok) return;

    try {
      await extendedApi.setUserActiveStatus(target.id, nextActive);
      setUsers((prev) =>
        prev.map((u) => (u.id === target.id ? { ...u, is_active: nextActive } : u))
      );
      toast.success(`${target.name} marked as ${nextActive ? 'Active' : 'Deactivated'}.`);
    } catch (err) {
      toast.error(extractApiError(err, 'Could not update user status.'));
    }
  };

  const handleDelete = async (target) => {
    const ok = await confirm({
      title: `Delete account for ${target.name}?`,
      message: 'This action cannot be undone. Are you sure you want to delete this account?',
      confirmLabel: 'Delete user',
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await extendedApi.deleteAdminUser(target.id);
      setUsers((prev) => prev.filter((u) => u.id !== target.id));
      toast.success(`Deleted ${target.name}.`);
    } catch (err) {
      toast.error(extractApiError(err, 'Could not delete user.'));
    }
  };

  if (loading) return <LoadingSpinner label="Loading user directory..." />;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold text-[#1B365D]">User Management</h1>
        <p className="mt-0.5 text-sm text-[#5C6675]">Administrator panel</p>
      </div>

      {mode === 'preview' && (
        <PreviewNotice message="Admin endpoints (/api/admin/users/) are planned for Week 09 on the Django backend. Currently displaying the authenticated administrator session only." />
      )}

      <ErrorBanner message={error} onRetry={loadUsers} />

      {/* Summary Tiles (Wireframe 12 #1) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-3xl font-bold text-[#1B365D]">{totalCount}</p>
          <p className="mt-1 text-xs font-medium text-[#5C6675]">Total users</p>
        </Card>
        <Card className="p-5">
          <p className="text-3xl font-bold text-[#2E9E5B]">{activeCount}</p>
          <p className="mt-1 text-xs font-medium text-[#5C6675]">Active</p>
        </Card>
        <Card className="p-5">
          <p className="text-3xl font-bold text-[#5C6675]">{inactiveCount}</p>
          <p className="mt-1 text-xs font-medium text-[#5C6675]">Deactivated</p>
        </Card>
      </div>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8A94A6]" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name or email"
          aria-label="Search users"
          className="min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-white pr-4 pl-10 text-sm text-[#222222] placeholder:text-[#8A94A6] focus:border-[#0F888D] focus:ring-2 focus:ring-[#0F888D]/15 focus:outline-none"
        />
      </div>

      <Card className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#DCE3EB] bg-[#F8FAFC] text-xs font-semibold text-[#5C6675]">
              <tr>
                <th className="px-5 py-3">Name</th>
                <th className="px-5 py-3">Email</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEFF3]">
              {filtered.map((u) => (
                <tr key={u.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-5 py-4 font-semibold text-[#1B365D]">
                    {u.name || u.username}
                  </td>
                  <td className="px-5 py-4 text-[#5C6675]">{u.email}</td>
                  <td className="px-5 py-4 text-[#222222]">{u.role || 'Patient'}</td>
                  <td className="px-5 py-4">
                    <StatusBadge status={u.is_active !== false ? 'Active' : 'Off'} />
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={u.id === user?.id}
                        onClick={() => handleToggleStatus(u)}
                      >
                        {u.is_active !== false ? 'Deactivate' : 'Activate'}
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={u.id === user?.id}
                        onClick={() => handleDelete(u)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Privacy Notice (Wireframe 12 #5) */}
      <div className="flex items-start gap-2.5 rounded-xl border border-[#DCE3EB] bg-[#F8FAFC] px-5 py-3.5 text-xs italic text-[#5C6675]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0F888D]" />
        <span>
          Privacy: administrators can manage accounts but cannot open users&apos; medicine or dose
          records (NFR-2.3).
        </span>
      </div>
    </div>
  );
}

export function AdminActivityPage() {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold text-[#1B365D]">System Activity</h1>
        <p className="mt-0.5 text-sm text-[#5C6675]">High-level operational status (no patient records)</p>
      </div>

      <PreviewNotice message="Aggregate service telemetry will connect to the backend monitoring endpoints in Weeks 09–11." />

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#5C6675]">Django REST API</span>
            <Activity className="h-4 w-4 text-[#0F888D]" />
          </div>
          <p className="mt-2 text-lg font-bold text-[#1B365D]">Week 06 Ready</p>
          <p className="mt-1 text-xs text-[#5C6675]">Auth, Medicines, Schedules &amp; Dose Logs</p>
        </Card>
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#5C6675]">ML Risk Service</span>
            <Activity className="h-4 w-4 text-[#E8A317]" />
          </div>
          <p className="mt-2 text-lg font-bold text-[#1B365D]">Scheduled (Week 08)</p>
          <p className="mt-1 text-xs text-[#5C6675]">FastAPI Random Forest predictor</p>
        </Card>
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#5C6675]">Notification Jobs</span>
            <Activity className="h-4 w-4 text-[#E8A317]" />
          </div>
          <p className="mt-2 text-lg font-bold text-[#1B365D]">Scheduled (Week 09)</p>
          <p className="mt-1 text-xs text-[#5C6675]">In-app, Web Push &amp; SMTP caregiver alerts</p>
        </Card>
      </div>
    </div>
  );
}

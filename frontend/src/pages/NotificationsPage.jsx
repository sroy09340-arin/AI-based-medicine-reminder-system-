import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { medicinesApi } from '../api/medicinesApi';
import { remindersApi } from '../api/remindersApi';
import { extendedApi } from '../api/extendedApi';
import { extractApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button, Card } from '../components/common/UI';
import { StatusBadge } from '../components/common/StatusBadge';
import {
  EmptyState,
  ErrorBanner,
  LoadingSpinner,
  PreviewNotice,
} from '../components/common/Feedback';
import {
  buildTodayDoses,
  computeLocalRiskPreview,
  countConsecutiveMisses,
  formatLitres,
  formatTime12h,
} from '../utils/doseUtils';

const TABS = [
  { id: 'All', label: 'All' },
  { id: 'Unread', label: 'Unread' },
  { id: 'Medicine', label: 'Medicine' },
  { id: 'Water', label: 'Water' },
  { id: 'Caregiver', label: 'Caregiver' },
];

export function NotificationsPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [tab, setTab] = useState('All');
  const [items, setItems] = useState([]);
  const [readIds, setReadIds] = useState(
    () => new Set(extendedApi.getReadNotificationIds(user?.id))
  );
  const [mode, setMode] = useState('preview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const serverRes = await extendedApi.fetchNotifications();
      if (serverRes.items) {
        setItems(serverRes.items);
        setMode('live');
        return;
      }

      // Build dynamic in-app notifications from real Django schedules, logs & local water state
      const [medicines, schedules, logs, waterState] = await Promise.all([
        medicinesApi.list(),
        remindersApi.listSchedules(),
        remindersApi.listLogs(),
        extendedApi.getWaterState(user?.id).catch(() => ({ goalMl: 2400, logs: [] })),
      ]);

      const todayDoses = buildTodayDoses(medicines, schedules, logs);
      const prefs = extendedApi.getLocalPrefs(user?.id);
      const generated = [];

      todayDoses.forEach((dose) => {
        const risk = computeLocalRiskPreview(dose, logs);
        generated.push({
          id: `dose-${dose.scheduleId}`,
          type: 'Medicine',
          badge: 'Dose',
          message:
            risk.leadMinutes > 0 && dose.status === 'UPCOMING'
              ? `${dose.medicineName} ${dose.dosage} is due at ${formatTime12h(
                  dose.scheduledTime
                )} (sent ${risk.leadMinutes} min early because of ${risk.riskClass.toLowerCase()} risk).`
              : `${dose.medicineName} ${dose.dosage} is scheduled for ${formatTime12h(
                  dose.scheduledTime
                )}.`,
          time: formatTime12h(dose.scheduledTime),
        });
      });

      const loggedMl = (waterState.logs || []).reduce(
        (sum, item) => sum + Number(item.amount_ml || 0),
        0
      );
      generated.push({
        id: 'water-today',
        type: 'Water',
        badge: 'Water',
        message: `Time for a glass of water. You are at ${formatLitres(loggedMl)} of ${formatLitres(
          waterState.goalMl || 2400
        )}.`,
        time: 'Today',
      });

      const misses = countConsecutiveMisses(logs);
      if (prefs.caregiver?.notifyEnabled && misses >= (prefs.caregiver?.threshold || 3)) {
        generated.push({
          id: 'caregiver-alert',
          type: 'Caregiver',
          badge: 'Caregiver',
          message: `${prefs.caregiver.name || 'Your caregiver'} was queued for notification after ${misses} missed doses in a row.`,
          time: 'Recent',
        });
      }

      setItems(generated);
      setMode('preview');
    } catch (err) {
      setError(extractApiError(err, 'Could not load notifications.'));
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const enriched = useMemo(
    () =>
      items.map((item) => ({
        ...item,
        unread: item.unread !== undefined ? item.unread && !readIds.has(item.id) : !readIds.has(item.id),
      })),
    [items, readIds]
  );

  const filtered = useMemo(() => {
    if (tab === 'All') return enriched;
    if (tab === 'Unread') return enriched.filter((i) => i.unread);
    return enriched.filter((i) => i.type === tab);
  }, [enriched, tab]);

  const markRead = (id) => {
    extendedApi.markNotificationsRead(user?.id, [id]);
    setReadIds((prev) => new Set([...prev, id]));
  };

  const markAllRead = () => {
    const allIds = enriched.map((i) => i.id);
    extendedApi.markNotificationsRead(user?.id, allIds);
    setReadIds(new Set(allIds));
    toast.success('All notifications marked as read.');
  };

  const unreadCount = enriched.filter((i) => i.unread).length;

  if (loading) return <LoadingSpinner label="Loading notifications..." />;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1B365D]">Notifications</h1>
          <p className="mt-0.5 text-sm text-[#5C6675]">Reminders and alerts sent to you</p>
        </div>
        {unreadCount > 0 && (
          <Button variant="secondary" size="sm" onClick={markAllRead}>
            <CheckCheck className="h-4 w-4" />
            Mark all read
          </Button>
        )}
      </div>

      {mode === 'preview' && (
        <PreviewNotice message="Notifications are derived live from your real Django medicine schedules and dose logs (plus local hydration status) until /api/notifications/ is added in Week 09." />
      )}

      <ErrorBanner message={error} onRetry={loadNotifications} />

      {/* Filter Tabs (Wireframe 11 #1) */}
      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist">
        {TABS.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={`min-h-[40px] shrink-0 cursor-pointer rounded-full px-4 text-sm font-semibold transition ${
                active
                  ? 'bg-[#0F888D] text-white'
                  : 'border border-[#DCE3EB] bg-white text-[#5C6675] hover:bg-[#F4F6F9]'
              }`}
            >
              {t.label}
              {t.id === 'Unread' && unreadCount > 0 && (
                <span className="ml-1.5 opacity-90">({unreadCount})</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Notification Cards */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications here"
          description={
            tab === 'Unread'
              ? 'You are all caught up — no unread notifications.'
              : 'No notifications match this category yet.'
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((item) => (
            <Card
              key={item.id}
              onClick={() => item.unread && markRead(item.id)}
              className={`flex cursor-pointer items-start gap-3.5 p-4 transition sm:p-5 ${
                item.unread
                  ? 'border-[#0F888D]/35 bg-[#EFF8F8]'
                  : 'bg-white hover:bg-[#F8FAFC]'
              }`}
            >
              <span
                className={`mt-2 h-2.5 w-2.5 shrink-0 rounded-full ${
                  item.unread ? 'bg-[#0F888D]' : 'bg-transparent'
                }`}
                aria-hidden="true"
              />
              <div className="flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StatusBadge status={item.badge || item.type} />
                  <span className="text-xs font-medium text-[#5C6675]">{item.time}</span>
                </div>
                <p className="mt-2 text-sm text-[#1B365D]">{item.message}</p>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

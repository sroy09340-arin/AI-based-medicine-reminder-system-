import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, AlertTriangle, Check, X, Pill } from 'lucide-react';
import { medicinesApi } from '../api/medicinesApi';
import { remindersApi } from '../api/remindersApi';
import { extendedApi } from '../api/extendedApi';
import { extractApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button, Card } from '../components/common/UI';
import { StatusBadge } from '../components/common/StatusBadge';
import { ProgressRing } from '../components/common/ProgressRing';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../components/common/Feedback';
import {
  buildTodayDoses,
  calculateAdherence,
  computeLocalRiskPreview,
  countConsecutiveMisses,
  formatFullDate,
  formatGreeting,
  formatLitres,
  formatTime12h,
  getDisplayName,
  getRelativeTimeText,
} from '../utils/doseUtils';

export function DashboardPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [medicines, setMedicines] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [logs, setLogs] = useState([]);
  const [water, setWater] = useState({ goalMl: 2400, loggedMl: 0, mode: 'preview' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [loggingKey, setLoggingKey] = useState(null);
  const [addingWater, setAddingWater] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [medList, schedList, logList, waterState] = await Promise.all([
        medicinesApi.list(),
        remindersApi.listSchedules(),
        remindersApi.listLogs(),
        extendedApi.getWaterState(user?.id).catch(() => ({
          goalMl: 2400,
          logs: [],
          mode: 'preview',
        })),
      ]);
      setMedicines(medList);
      setSchedules(schedList);
      setLogs(logList);
      const totalMl = (waterState.logs || []).reduce(
        (sum, item) => sum + Number(item.amount_ml || 0),
        0
      );
      setWater({
        goalMl: waterState.goalMl || 2400,
        loggedMl: totalMl,
        mode: waterState.mode || 'preview',
      });
    } catch (err) {
      setError(extractApiError(err, 'Failed to load dashboard data from the backend API.'));
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const todayDoses = useMemo(
    () => buildTodayDoses(medicines, schedules, logs),
    [medicines, schedules, logs]
  );

  const adherence7 = useMemo(() => calculateAdherence(logs, 7), [logs]);
  const adherence30 = useMemo(() => calculateAdherence(logs, 30), [logs]);

  const nextDose = useMemo(() => {
    const upcoming = todayDoses.filter((d) => d.status === 'UPCOMING');
    if (upcoming.length === 0) return null;
    const recentCutoff = Date.now() - 60 * 60 * 1000;
    return upcoming.find((d) => d.scheduledDate.getTime() >= recentCutoff) || upcoming[0];
  }, [todayDoses]);

  const riskPreview = useMemo(
    () => computeLocalRiskPreview(nextDose, logs),
    [nextDose, logs]
  );

  const prefs = useMemo(() => extendedApi.getLocalPrefs(user?.id), [user?.id]);
  const consecutiveMisses = useMemo(() => countConsecutiveMisses(logs), [logs]);
  const showCaregiverBanner =
    prefs.caregiver?.notifyEnabled && consecutiveMisses > 0;

  const waterPercent = Math.min(
    100,
    Math.round((water.loggedMl / Math.max(water.goalMl, 1)) * 100)
  );

  const handleQuickLog = async (dose, status) => {
    const key = `${dose.scheduleId}_${status}`;
    setLoggingKey(key);
    try {
      const created = await remindersApi.createLog({
        reminder: dose.scheduleId,
        scheduled_for: dose.scheduledForISO,
        status,
        note: `Quick-logged ${status.toLowerCase()} from Dashboard`,
      });
      setLogs((prev) => [created, ...prev]);
      toast.success(
        `${dose.medicineName} marked as ${status === 'TAKEN' ? 'Taken' : 'Skipped'}.`
      );
    } catch (err) {
      toast.error(extractApiError(err, 'Could not save dose log.'));
    } finally {
      setLoggingKey(null);
    }
  };

  const handleAddWater = async (amountMl = 250) => {
    setAddingWater(true);
    try {
      await extendedApi.logWater(user?.id, amountMl);
      setWater((prev) => ({ ...prev, loggedMl: prev.loggedMl + amountMl }));
      toast.success(`Added +${amountMl} ml water intake.`);
    } catch (err) {
      toast.error(extractApiError(err, 'Could not log water intake.'));
    } finally {
      setAddingWater(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading your medication dashboard..." />;
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Greeting Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1B365D]">
            {formatGreeting(getDisplayName(user))}
          </h1>
          <p className="mt-0.5 text-sm text-[#5C6675]">Today, {formatFullDate()}</p>
        </div>
        <Link to="/medicines/new" className="sm:self-auto">
          <Button variant="primary" className="w-full sm:w-auto">
            <Plus className="h-4 w-4" />
            Add Medicine
          </Button>
        </Link>
      </div>

      <ErrorBanner message={error} onRetry={loadData} />

      {/* Top 3 Summary Cards (Wireframe 4) */}
      <div className="grid gap-4 md:grid-cols-3">
        {/* Adherence Ring */}
        <Card className="flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#1B365D]">Adherence</h2>
            <span className="text-xs font-medium text-[#5C6675]">
              30d {adherence30.percent === null ? '—' : `${adherence30.percent}%`}
            </span>
          </div>
          <div className="mt-4 flex flex-col items-center">
            <ProgressRing
              value={adherence7.percent ?? 0}
              size={112}
              strokeWidth={11}
              label={adherence7.percent === null ? '—' : `${adherence7.percent}%`}
            />
            <span className="mt-2.5 text-xs text-[#5C6675]">
              {adherence7.total > 0
                ? `Last 7 days (${adherence7.taken}/${adherence7.total} taken)`
                : 'No logs yet in last 7 days'}
            </span>
          </div>
        </Card>

        {/* Water Progress */}
        <Card className="flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#1B365D]">Water progress</h2>
            <Link to="/water" className="text-xs font-semibold text-[#0F888D] hover:underline">
              Details
            </Link>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-bold text-[#1B365D]">
              {formatLitres(water.loggedMl).replace(' L', '')} / {formatLitres(water.goalMl)}
            </p>
            <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-[#E6ECEF]">
              <div
                className="h-full rounded-full bg-[#0F888D] transition-all duration-300"
                style={{ width: `${waterPercent}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-[#5C6675]">{waterPercent}% of today&apos;s goal</p>
          </div>
          <div className="mt-4">
            <Button
              variant="secondary"
              size="sm"
              disabled={addingWater}
              onClick={() => handleAddWater(250)}
            >
              {addingWater ? 'Adding...' : '+250 ml'}
            </Button>
          </div>
        </Card>

        {/* Next Dose Card */}
        <Card className="flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#1B365D]">Next dose</h2>
            <Link
              to="/smart-reminders"
              className="text-xs font-semibold text-[#0F888D] hover:underline"
            >
              AI plan
            </Link>
          </div>
          {nextDose ? (
            <div className="mt-3 flex flex-1 flex-col justify-between">
              <div>
                <p className="text-base font-bold text-[#1B365D]">
                  {nextDose.medicineName} {nextDose.dosage}
                </p>
                <p className="mt-1 text-sm text-[#5C6675]">
                  {formatTime12h(nextDose.scheduledTime)} ({getRelativeTimeText(nextDose.scheduledDate)})
                </p>
                <div className="mt-3">
                  <StatusBadge
                    status={riskPreview.riskClass}
                    label={`${riskPreview.riskClass} risk ${riskPreview.score.toFixed(2)}`}
                  />
                </div>
              </div>
              <p className="mt-3 text-xs text-[#5C6675]">
                {riskPreview.leadMinutes > 0
                  ? `Reminder adapts: ${riskPreview.leadMinutes} min earlier`
                  : riskPreview.hasEnoughHistory
                    ? 'Reminder stays at your normal time'
                    : 'Fixed-time reminder until more logs are recorded'}
              </p>
            </div>
          ) : (
            <div className="mt-4 flex flex-1 flex-col justify-center">
              <p className="text-sm font-semibold text-[#2E9E5B]">All caught up for today!</p>
              <p className="mt-1 text-xs text-[#5C6675]">
                {medicines.length === 0
                  ? 'Add a medicine to start receiving dose reminders.'
                  : 'No remaining upcoming doses scheduled today.'}
              </p>
            </div>
          )}
        </Card>
      </div>

      {/* Today's Doses (Wireframe 4 Table on Desktop / Cards on Mobile) */}
      <Card className="overflow-hidden p-0">
        <div className="flex items-center justify-between border-b border-[#DCE3EB] px-5 py-4">
          <h2 className="text-base font-bold text-[#1B365D]">Today&apos;s doses</h2>
          <Link to="/history" className="text-xs font-semibold text-[#0F888D] hover:underline">
            View full history
          </Link>
        </div>

        {todayDoses.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Pill}
              title="No doses scheduled for today"
              description="Add your medicines and set reminder times so today's doses appear here for one-tap logging."
              action={
                <Link to="/medicines/new">
                  <Button variant="primary">
                    <Plus className="h-4 w-4" />
                    Add your first medicine
                  </Button>
                </Link>
              }
            />
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#DCE3EB] bg-[#F8FAFC] text-xs font-semibold text-[#5C6675]">
                  <tr>
                    <th className="px-5 py-3">Time</th>
                    <th className="px-5 py-3">Medicine</th>
                    <th className="px-5 py-3">Dose</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Quick log</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEFF3]">
                  {todayDoses.map((dose) => {
                    const isUpcoming = dose.status === 'UPCOMING';
                    return (
                      <tr key={dose.scheduleId} className="hover:bg-[#F8FAFC]">
                        <td className="px-5 py-3.5 font-medium whitespace-nowrap text-[#1B365D]">
                          {formatTime12h(dose.scheduledTime)}
                        </td>
                        <td className="px-5 py-3.5 font-medium text-[#222222]">
                          {dose.medicineName}
                        </td>
                        <td className="px-5 py-3.5 text-[#5C6675]">{dose.dosage || '—'}</td>
                        <td className="px-5 py-3.5">
                          <StatusBadge status={dose.status} />
                        </td>
                        <td className="px-5 py-3.5">
                          {isUpcoming ? (
                            <div className="flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="primary"
                                className="!bg-[#2E9E5B] hover:!bg-[#248049]"
                                disabled={loggingKey === `${dose.scheduleId}_TAKEN`}
                                onClick={() => handleQuickLog(dose, 'TAKEN')}
                              >
                                <Check className="h-3.5 w-3.5" />
                                Taken
                              </Button>
                              <Button
                                size="sm"
                                variant="neutral"
                                disabled={loggingKey === `${dose.scheduleId}_SKIPPED`}
                                onClick={() => handleQuickLog(dose, 'SKIPPED')}
                              >
                                <X className="h-3.5 w-3.5" />
                                Skip
                              </Button>
                            </div>
                          ) : (
                            <span className="text-xs text-[#8A94A6]">Logged</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List (Wireframe 13) */}
            <div className="flex flex-col divide-y divide-[#ECEFF3] md:hidden">
              {todayDoses.map((dose) => {
                const isUpcoming = dose.status === 'UPCOMING';
                return (
                  <div key={dose.scheduleId} className="flex flex-col gap-3 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-[#5C6675]">
                          {formatTime12h(dose.scheduledTime)}
                        </p>
                        <p className="text-sm font-bold text-[#1B365D]">
                          {dose.medicineName}{' '}
                          <span className="font-normal text-[#5C6675]">{dose.dosage}</span>
                        </p>
                      </div>
                      <StatusBadge status={dose.status} />
                    </div>
                    {isUpcoming && (
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          variant="primary"
                          className="!bg-[#2E9E5B] hover:!bg-[#248049]"
                          disabled={loggingKey === `${dose.scheduleId}_TAKEN`}
                          onClick={() => handleQuickLog(dose, 'TAKEN')}
                        >
                          <Check className="h-4 w-4" />
                          Taken
                        </Button>
                        <Button
                          variant="neutral"
                          disabled={loggingKey === `${dose.scheduleId}_SKIPPED`}
                          onClick={() => handleQuickLog(dose, 'SKIPPED')}
                        >
                          <X className="h-4 w-4" />
                          Skip
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </Card>

      {/* Caregiver Alert Banner (only shown when caregiver notifications enabled — Wireframe 4 #6) */}
      {showCaregiverBanner && (
        <div className="flex items-start gap-3 rounded-xl border border-[#E8A317]/60 bg-[#FDF3DD] px-5 py-4 text-sm text-[#7A5200]">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#C8880A]" />
          <div>
            <p className="font-bold">Caregiver alert</p>
            <p className="mt-0.5">
              {consecutiveMisses} dose{consecutiveMisses === 1 ? '' : 's'} missed in a row.{' '}
              {consecutiveMisses >= (prefs.caregiver.threshold || 3)
                ? `Threshold reached — ${prefs.caregiver.name || 'your caregiver'} is scheduled to be notified.`
                : `Your caregiver will be notified if you miss ${
                    (prefs.caregiver.threshold || 3) - consecutiveMisses
                  } more (threshold ${prefs.caregiver.threshold || 3}).`}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

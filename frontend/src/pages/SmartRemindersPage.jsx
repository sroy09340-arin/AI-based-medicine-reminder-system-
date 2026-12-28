import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, Sparkles, Info } from 'lucide-react';
import { medicinesApi } from '../api/medicinesApi';
import { remindersApi } from '../api/remindersApi';
import { extendedApi } from '../api/extendedApi';
import { extractApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button, Card, ToggleSwitch } from '../components/common/UI';
import { StatusBadge } from '../components/common/StatusBadge';
import { ErrorBanner, LoadingSpinner, PreviewNotice } from '../components/common/Feedback';
import {
  bucketMissedByTimeOfDay,
  buildTodayDoses,
  computeLocalRiskPreview,
  formatTime12h,
  getDisplayName,
  shiftTimeMinutes,
} from '../utils/doseUtils';

export function SmartRemindersPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [medicines, setMedicines] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [logs, setLogs] = useState([]);
  const [aiResult, setAiResult] = useState(null);
  const [aiMode, setAiMode] = useState('preview');
  const [friendlyEnabled, setFriendlyEnabled] = useState(
    () => extendedApi.getLocalPrefs(user?.id).friendlyAiMessages
  );
  const [loading, setLoading] = useState(true);
  const [refreshingAi, setRefreshingAi] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [medList, schedList, logList] = await Promise.all([
        medicinesApi.list(),
        remindersApi.listSchedules(),
        remindersApi.listLogs(),
      ]);
      setMedicines(medList);
      setSchedules(schedList);
      setLogs(logList);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load reminder analytics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const todayDoses = useMemo(
    () => buildTodayDoses(medicines, schedules, logs),
    [medicines, schedules, logs]
  );

  const nextDose = useMemo(() => {
    const upcoming = todayDoses.filter((d) => d.status === 'UPCOMING');
    const recentCutoff = Date.now() - 60 * 60 * 1000;
    return (
      upcoming.find((d) => d.scheduledDate.getTime() >= recentCutoff) ||
      upcoming[0] ||
      todayDoses[0] ||
      null
    );
  }, [todayDoses]);

  const localRisk = useMemo(
    () => computeLocalRiskPreview(nextDose, logs),
    [nextDose, logs]
  );

  const requestPrediction = useCallback(
    async (silent = false) => {
      if (!nextDose) return;
      setRefreshingAi(true);
      try {
        const recentStreak = logs
          .slice(0, 7)
          .filter((l) => l.status !== 'TAKEN').length;
        const features = {
          hour_of_day: nextDose.scheduledDate.getHours(),
          day_of_week: nextDose.scheduledDate.getDay(),
          recent_streak: recentStreak,
          avg_response_latency_min: localRisk.avgLatencyMin || 8,
        };
        const res = await extendedApi.predictRisk(features);
        setAiMode(res.mode);
        if (res.data) {
          setAiResult(res.data);
          if (!silent) toast.success('Updated risk prediction from AI service.');
        } else {
          setAiResult(null);
          if (!silent) {
            toast.info('FastAPI AI service not connected — showing live history heuristic.');
          }
        }
      } catch (err) {
        if (!silent) toast.error(extractApiError(err, 'AI prediction request failed.'));
      } finally {
        setRefreshingAi(false);
      }
    },
    [nextDose, logs, localRisk.avgLatencyMin, toast]
  );

  useEffect(() => {
    if (!loading && nextDose) {
      requestPrediction(true);
    }
  }, [loading, nextDose, requestPrediction]);

  const effectiveScore = aiResult?.risk_score ?? localRisk.score;
  const effectiveClass = aiResult?.risk_class ?? localRisk.riskClass;
  const leadMinutes =
    effectiveClass === 'High' ? 30 : effectiveClass === 'Medium' ? 15 : 0;

  const barColor =
    effectiveClass === 'High'
      ? '#C0392B'
      : effectiveClass === 'Medium'
        ? '#E8A317'
        : '#2E9E5B';

  const missedBuckets = useMemo(() => bucketMissedByTimeOfDay(logs), [logs]);
  const maxMissed = Math.max(1, ...missedBuckets.map((b) => b.count));

  const firstName = getDisplayName(user).split(' ')[0];
  const slotWord = nextDose
    ? nextDose.scheduledDate.getHours() < 12
      ? 'Morning'
      : nextDose.scheduledDate.getHours() < 17
        ? 'Afternoon'
        : 'Evening'
    : 'Hello';

  const messagePreview = nextDose
    ? friendlyEnabled
      ? `${slotWord}, ${firstName}! Your ${nextDose.medicineName}${
          nextDose.dosage ? ` (${nextDose.dosage})` : ''
        } is due at ${formatTime12h(
          nextDose.scheduledTime
        )}. A quick dose now keeps your streak going.`
      : `Reminder: Take ${nextDose.medicineName} ${nextDose.dosage} at ${formatTime12h(
          nextDose.scheduledTime
        )}.`
    : 'Add a medicine schedule to preview personalized AI reminder messages.';

  const planSteps = useMemo(() => {
    if (!nextDose) return [];
    if (leadMinutes === 0) {
      return [
        {
          time: formatTime12h(nextDose.scheduledTime),
          label: 'Nominal reminder (on time)',
          dot: '#0F888D',
        },
      ];
    }
    return [
      {
        time: shiftTimeMinutes(nextDose.scheduledDate, -leadMinutes),
        label: 'Early reminder',
        dot: '#0F888D',
      },
      {
        time: shiftTimeMinutes(nextDose.scheduledDate, -Math.round(leadMinutes / 2)),
        label: 'Follow-up nudge',
        dot: '#0F888D',
      },
      {
        time: shiftTimeMinutes(nextDose.scheduledDate, 15),
        label: 'Final follow-up',
        dot: '#0F888D',
      },
    ];
  }, [nextDose, leadMinutes]);

  const handleToggleFriendly = (val) => {
    setFriendlyEnabled(val);
    extendedApi.saveFriendlyToggle(user?.id, val);
    toast.info(
      val ? 'Friendly AI reminder messages enabled.' : 'Switched to standard reminder templates.'
    );
  };

  if (loading) return <LoadingSpinner label="Analyzing your adherence patterns..." />;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1B365D]">Smart Reminders</h1>
          <p className="mt-0.5 text-sm text-[#5C6675]">How the AI plans your next reminders</p>
        </div>
        <Button
          variant="secondary"
          disabled={refreshingAi || !nextDose}
          onClick={() => requestPrediction(false)}
        >
          <RefreshCw className={`h-4 w-4 ${refreshingAi ? 'animate-spin' : ''}`} />
          {refreshingAi ? 'Predicting...' : 'Run risk prediction'}
        </Button>
      </div>

      {aiMode === 'preview' && (
        <PreviewNotice message="The Python FastAPI ML service (Week 08) is not currently running on this backend. Risk scores and charts below are computed dynamically from your real dose logs using the fallback heuristic (NFR-3.1)." />
      )}

      <ErrorBanner message={error} onRetry={loadData} />

      {/* Top Row: Risk Score & Adaptive Reminder Plan (Wireframe 9) */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#1B365D]">Next dose risk</h2>
            <Sparkles className="h-4 w-4 text-[#0F888D]" />
          </div>

          {nextDose ? (
            <>
              <p className="mt-3 text-base font-bold text-[#1B365D]">
                {nextDose.medicineName} {nextDose.dosage},{' '}
                {formatTime12h(nextDose.scheduledTime)}
              </p>

              {/* Progress risk meter */}
              <div className="mt-4 h-3.5 w-full overflow-hidden rounded-full bg-[#E6ECEF]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.min(100, Math.round(effectiveScore * 100))}%`,
                    backgroundColor: barColor,
                  }}
                />
              </div>

              <div className="mt-3 flex items-center justify-between">
                <span className="text-sm font-bold" style={{ color: barColor }}>
                  Risk score {Number(effectiveScore).toFixed(2)}
                </span>
                <StatusBadge status={effectiveClass} label={effectiveClass} />
              </div>

              <div className="mt-5">
                <p className="text-xs font-bold text-[#1B365D]">Why?</p>
                <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-[#5C6675]">
                  {localRisk.reasons.map((reason, i) => (
                    <li key={i}>{reason}</li>
                  ))}
                </ul>
              </div>
            </>
          ) : (
            <p className="mt-4 text-sm text-[#5C6675]">
              No active medicines scheduled for today yet. Add a medicine to see AI risk
              estimates.
            </p>
          )}
        </Card>

        <Card className="flex flex-col justify-between p-6">
          <div>
            <h2 className="text-sm font-bold text-[#1B365D]">Reminder plan</h2>
            {planSteps.length > 0 ? (
              <ol className="relative mt-5 space-y-5 border-l-2 border-[#DCE3EB] pl-5">
                {planSteps.map((step, idx) => (
                  <li key={idx} className="relative">
                    <span
                      className="absolute top-1 -left-[25px] h-3 w-3 rounded-full border-2 border-white"
                      style={{ backgroundColor: step.dot }}
                    />
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="w-20 text-sm font-bold text-[#1B365D]">{step.time}</span>
                      <span className="text-sm text-[#5C6675]">{step.label}</span>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-4 text-sm text-[#5C6675]">
                Your adaptive timeline will appear once a dose is scheduled.
              </p>
            )}
          </div>
          <p className="mt-6 text-xs italic text-[#8A94A6]">
            Low-risk doses stay at the normal time.
          </p>
        </Card>
      </div>

      {/* Middle Row: Message Preview & Missed Doses Chart */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="flex flex-col justify-between p-6">
          <div>
            <h2 className="text-sm font-bold text-[#1B365D]">Message preview</h2>
            <div className="mt-4 rounded-xl bg-[#E6F4F4] p-4 text-sm leading-relaxed text-[#0B5A5D]">
              {messagePreview}
            </div>
          </div>
          <div className="mt-5">
            <ToggleSwitch
              id="friendly-ai-msg"
              checked={friendlyEnabled}
              onChange={handleToggleFriendly}
              label="Friendly AI messages (optional)"
            />
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-sm font-bold text-[#1B365D]">Missed doses by time of day</h2>
          <div className="mt-6 flex h-36 items-end justify-around gap-4 border-b border-[#DCE3EB] px-2 pb-1">
            {missedBuckets.map((bucket) => {
              const heightPct =
                bucket.count === 0 ? 10 : Math.max(18, Math.round((bucket.count / maxMissed) * 100));
              const isPeak = bucket.count > 0 && bucket.count === maxMissed;
              return (
                <div key={bucket.label} className="flex flex-1 flex-col items-center gap-1.5">
                  <span className="text-xs font-semibold text-[#5C6675]">{bucket.count}</span>
                  <div className="flex h-24 w-full items-end justify-center">
                    <div
                      className="w-10 max-w-full rounded-t-md transition-all duration-300"
                      style={{
                        height: `${heightPct}%`,
                        backgroundColor: isPeak ? '#C0392B' : '#0F888D',
                        opacity: bucket.count === 0 ? 0.25 : 1,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex justify-around text-xs font-medium text-[#5C6675]">
            {missedBuckets.map((b) => (
              <span key={b.label} className="flex-1 text-center">
                {b.label}
              </span>
            ))}
          </div>
        </Card>
      </div>

      {/* New-user learning state banner (Wireframe 9 #6) */}
      <div className="flex items-start gap-3 rounded-xl border border-[#DCE3EB] bg-[#F8FAFC] px-5 py-4 text-sm">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0F888D]" />
        <div>
          <p className="font-semibold text-[#1B365D]">
            {localRisk.hasEnoughHistory
              ? `Personalized model active (${logs.length} dose logs recorded)`
              : 'Learning your routine (new user state)'}
          </p>
          <p className="mt-0.5 text-xs text-[#5C6675]">
            {localRisk.hasEnoughHistory
              ? 'Each dose you log continues to refine future risk predictions and reminder timing.'
              : 'Not enough dose history yet. Fixed-time reminders are used until more data is collected (SRS 2.5).'}
          </p>
        </div>
      </div>
    </div>
  );
}

import React, { useCallback, useEffect, useState } from 'react';
import { Droplets, X } from 'lucide-react';
import { extendedApi } from '../api/extendedApi';
import { extractApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button, Card } from '../components/common/UI';
import { StatusBadge } from '../components/common/StatusBadge';
import { ProgressRing } from '../components/common/ProgressRing';
import {
  ErrorBanner,
  LoadingSpinner,
  PreviewNotice,
  inputClass,
} from '../components/common/Feedback';
import { formatActionTime, formatLitres, suggestWaterGoalMl } from '../utils/doseUtils';

const REMINDER_SLOTS = [
  { hour: 10, label: '10:00 AM' },
  { hour: 12.5, label: '12:30 PM' },
  { hour: 15, label: '3:00 PM' },
  { hour: 18, label: '6:00 PM' },
];

export function WaterIntakePage() {
  const { user } = useAuth();
  const toast = useToast();

  const [goalMl, setGoalMl] = useState(2400);
  const [isCustom, setIsCustom] = useState(false);
  const [logs, setLogs] = useState([]);
  const [mode, setMode] = useState('preview');
  const [customInput, setCustomInput] = useState('');
  const [customError, setCustomError] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [goalDraft, setGoalDraft] = useState('2400');
  const [goalError, setGoalError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const state = await extendedApi.getWaterState(user?.id);
      setGoalMl(state.goalMl);
      setIsCustom(state.isCustom);
      setLogs(state.logs);
      setMode(state.mode);
      setGoalDraft(String(state.goalMl));
    } catch (err) {
      setError(extractApiError(err, 'Could not load water intake data.'));
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const totalMl = logs.reduce((sum, item) => sum + Number(item.amount_ml || 0), 0);
  const percent = Math.min(100, Math.round((totalMl / Math.max(goalMl, 1)) * 100));
  const prefs = extendedApi.getLocalPrefs(user?.id);
  const suggestedMl = suggestWaterGoalMl({
    age: prefs.age,
    heightCm: prefs.heightCm,
    weightKg: prefs.weightKg,
  });

  const handleLog = async (amountMl) => {
    try {
      const res = await extendedApi.logWater(user?.id, amountMl);
      if (res.logs) {
        setLogs(res.logs);
      } else {
        setLogs((prev) => [
          ...prev,
          { id: `${Date.now()}`, amount_ml: amountMl, logged_at: new Date().toISOString() },
        ]);
      }
      setMode(res.mode);
      toast.success(`Logged +${amountMl} ml of water.`);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to log water intake.'));
    }
  };

  const handleCustomSubmit = async (e) => {
    e.preventDefault();
    const num = Number(customInput);
    if (!customInput.trim() || Number.isNaN(num) || num < 50 || num > 3000) {
      setCustomError('Enter an amount between 50 ml and 3000 ml.');
      return;
    }
    setCustomError('');
    await handleLog(Math.round(num));
    setCustomInput('');
  };

  const handleSaveGoal = async (e) => {
    e.preventDefault();
    const num = Number(goalDraft);
    if (!goalDraft.trim() || Number.isNaN(num) || num < 500 || num > 6000) {
      setGoalError('Enter a daily goal between 500 ml and 6000 ml.');
      return;
    }
    setGoalError('');
    try {
      const res = await extendedApi.setWaterGoal(user?.id, Math.round(num));
      setGoalMl(res.goalMl);
      setIsCustom(true);
      setMode(res.mode);
      setGoalModalOpen(false);
      toast.success(`Daily water goal updated to ${formatLitres(res.goalMl)}.`);
    } catch (err) {
      toast.error(extractApiError(err, 'Could not update daily goal.'));
    }
  };

  const currentHourDec = new Date().getHours() + new Date().getMinutes() / 60;
  let nextMarked = false;

  if (loading) return <LoadingSpinner label="Loading water tracker..." />;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold text-[#1B365D]">Water Intake</h1>
        <p className="mt-0.5 text-sm text-[#5C6675]">Stay hydrated through the day</p>
      </div>

      {mode === 'preview' && (
        <PreviewNotice message="Water intake endpoints (/api/water/goal/, /api/water/log/) are scheduled for Week 09 on the Django backend. Entries are saved locally in this browser until those backend routes go live." />
      )}

      <ErrorBanner message={error} onRetry={loadData} />

      {/* Top Row: Daily Goal & Progress Ring (Wireframe 8) */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="flex flex-col justify-between p-6">
          <div>
            <h2 className="text-sm font-bold text-[#1B365D]">Daily goal</h2>
            <p className="mt-3 text-4xl font-bold text-[#1B365D]">{formatLitres(goalMl)}</p>
            <p className="mt-1.5 text-xs text-[#5C6675]">
              {isCustom
                ? `Custom goal (profile suggests ${formatLitres(suggestedMl)})`
                : 'Suggested from your age, height and weight'}
            </p>
            <div className="mt-5">
              <Button variant="secondary" onClick={() => setGoalModalOpen(true)}>
                Edit goal
              </Button>
            </div>
          </div>
          <p className="mt-5 text-xs italic text-[#8A94A6]">
            Suggestion only. You can change it any time.
          </p>
        </Card>

        <Card className="flex flex-col p-6">
          <h2 className="text-sm font-bold text-[#1B365D]">Today&apos;s progress</h2>
          <div className="my-auto flex flex-col items-center justify-center gap-5 pt-4 sm:flex-row">
            <ProgressRing value={percent} size={136} strokeWidth={13} />
            <div className="text-center sm:text-left">
              <p className="text-2xl font-bold text-[#1B365D]">{formatLitres(totalMl)}</p>
              <p className="text-sm text-[#5C6675]">of {formatLitres(goalMl)}</p>
              <p className="mt-2 text-xs font-medium text-[#0F888D]">
                {totalMl >= goalMl
                  ? 'Daily hydration goal reached!'
                  : `${formatLitres(goalMl - totalMl)} remaining today`}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Middle Row: Log Water & Reminder Times */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="p-6">
          <h2 className="text-sm font-bold text-[#1B365D]">Log water</h2>
          <div className="mt-4 grid grid-cols-3 gap-2.5">
            {[100, 250, 500].map((amt) => (
              <Button
                key={amt}
                variant="secondary"
                className="px-2 text-sm"
                onClick={() => handleLog(amt)}
              >
                +{amt} ml
              </Button>
            ))}
          </div>

          <form onSubmit={handleCustomSubmit} noValidate className="mt-4 flex flex-col gap-2">
            <div className="flex gap-2.5">
              <input
                type="number"
                min="50"
                max="3000"
                placeholder="Custom amount (ml)"
                aria-label="Custom water amount in milliliters"
                value={customInput}
                onChange={(e) => {
                  setCustomInput(e.target.value);
                  if (customError) setCustomError('');
                }}
                className={inputClass(Boolean(customError))}
              />
              <Button type="submit" variant="primary" className="shrink-0">
                Add
              </Button>
            </div>
            {customError && (
              <p className="text-xs font-medium text-[#C0392B]" role="alert">
                {customError}
              </p>
            )}
          </form>
        </Card>

        <Card className="p-6">
          <h2 className="text-sm font-bold text-[#1B365D]">Reminder times</h2>
          <ul className="mt-4 flex flex-col gap-3">
            {REMINDER_SLOTS.map((slot) => {
              let status = 'Planned';
              if (currentHourDec >= slot.hour) {
                status = 'Sent';
              } else if (!nextMarked) {
                status = 'Next';
                nextMarked = true;
              }
              return (
                <li
                  key={slot.label}
                  className="flex items-center justify-between border-b border-[#ECEFF3] pb-2.5 last:border-b-0 last:pb-0"
                >
                  <span className="text-sm font-medium text-[#1B365D]">{slot.label}</span>
                  <StatusBadge status={status} />
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-xs italic text-[#8A94A6]">
            Timing adapts to when you usually respond.
          </p>
        </Card>
      </div>

      {/* Today's Log */}
      <Card className="p-6">
        <div className="flex items-center gap-2">
          <Droplets className="h-4 w-4 text-[#0F888D]" />
          <h2 className="text-sm font-bold text-[#1B365D]">Today&apos;s log</h2>
        </div>
        {logs.length === 0 ? (
          <p className="mt-3 text-sm text-[#5C6675]">
            No water logged yet today. Tap +250 ml above to start tracking.
          </p>
        ) : (
          <div className="mt-3 flex flex-wrap gap-3">
            {logs.map((entry) => (
              <span
                key={entry.id}
                className="inline-flex items-center gap-2 rounded-lg border border-[#DCE3EB] bg-[#F8FAFC] px-3.5 py-2 text-sm"
              >
                <span className="text-[#5C6675]">{formatActionTime(entry.logged_at)}</span>
                <strong className="text-[#0F888D]">+{entry.amount_ml} ml</strong>
              </span>
            ))}
          </div>
        )}
      </Card>

      {/* Edit Goal Modal */}
      {goalModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B365D]/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <Card className="animate-fade-in w-full max-w-sm p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#1B365D]">Edit daily water goal</h2>
              <button
                type="button"
                onClick={() => setGoalModalOpen(false)}
                className="rounded-lg p-1 text-[#5C6675] hover:bg-[#F4F6F9]"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveGoal} noValidate className="mt-4 flex flex-col gap-3">
              <label htmlFor="goal-ml" className="text-xs font-semibold text-[#5C6675]">
                Daily target (ml)
              </label>
              <input
                id="goal-ml"
                type="number"
                min="500"
                max="6000"
                step="100"
                value={goalDraft}
                onChange={(e) => {
                  setGoalDraft(e.target.value);
                  if (goalError) setGoalError('');
                }}
                className={inputClass(Boolean(goalError))}
              />
              {goalError && (
                <p className="text-xs font-medium text-[#C0392B]">{goalError}</p>
              )}
              <p className="text-xs text-[#5C6675]">
                Profile suggestion: <strong>{suggestedMl} ml</strong> ({formatLitres(suggestedMl)})
              </p>
              <div className="mt-2 flex justify-end gap-2">
                <Button variant="neutral" onClick={() => setGoalModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary">
                  Save goal
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}

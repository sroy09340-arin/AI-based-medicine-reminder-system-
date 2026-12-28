export const ALL_DAYS = [
  { code: 'MON', label: 'Mon', full: 'Monday' },
  { code: 'TUE', label: 'Tue', full: 'Tuesday' },
  { code: 'WED', label: 'Wed', full: 'Wednesday' },
  { code: 'THU', label: 'Thu', full: 'Thursday' },
  { code: 'FRI', label: 'Fri', full: 'Friday' },
  { code: 'SAT', label: 'Sat', full: 'Saturday' },
  { code: 'SUN', label: 'Sun', full: 'Sunday' },
];

const JS_DAY_TO_CODE = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

export function getTodayDayCode(date = new Date()) {
  return JS_DAY_TO_CODE[date.getDay()];
}

export function getLocalDateString(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatTime12h(timeStr) {
  if (!timeStr) return '—';
  const [hRaw, mRaw] = String(timeStr).split(':');
  const h = Number(hRaw);
  const m = Number(mRaw ?? 0);
  if (Number.isNaN(h) || Number.isNaN(m)) return timeStr;
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 || 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

export function normalizeTimeHHMM(timeStr) {
  if (!timeStr) return '08:00';
  const parts = String(timeStr).split(':');
  return `${String(parts[0] ?? '08').padStart(2, '0')}:${String(parts[1] ?? '00').padStart(2, '0')}`;
}

export function toDjangoTime(timeStr) {
  return `${normalizeTimeHHMM(timeStr)}:00`;
}

export function formatFriendlyDate(isoDate) {
  if (!isoDate) return '—';
  const dt = new Date(isoDate);
  if (Number.isNaN(dt.getTime())) return isoDate;
  return dt.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
  });
}

export function formatFullDate(date = new Date()) {
  return date.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

export function formatActionTime(isoDateTime) {
  if (!isoDateTime) return '—';
  const dt = new Date(isoDateTime);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatGreeting(name) {
  const hour = new Date().getHours();
  const part = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const first = name ? String(name).trim().split(/\s+/)[0] : 'there';
  return `${part}, ${first}`;
}

export function getInitials(user) {
  const full = [user?.first_name, user?.last_name].filter(Boolean).join(' ').trim();
  const source = full || user?.username || 'U';
  const parts = source.split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

export function getDisplayName(user) {
  const full = [user?.first_name, user?.last_name].filter(Boolean).join(' ').trim();
  return full || user?.username || 'User';
}

export function splitFullName(fullName) {
  const parts = String(fullName || '').trim().split(/\s+/);
  return {
    first_name: parts[0] || '',
    last_name: parts.slice(1).join(' '),
  };
}

export function parseDosage(dosageStr) {
  const match = String(dosageStr || '').trim().match(/^(\d+(?:\.\d+)?)\s*(.*)$/);
  if (!match) return { amount: '', unit: 'mg' };
  const knownUnits = ['mg', 'ml', 'tablet', 'tablets', 'capsule', 'capsules', 'drop', 'drops', 'mcg', 'g'];
  const rawUnit = (match[2] || 'mg').trim();
  const lower = rawUnit.toLowerCase();
  return {
    amount: match[1],
    unit: knownUnits.includes(lower) ? lower : rawUnit || 'mg',
  };
}

export function deriveFrequencyLabel(schedules = []) {
  const active = schedules.filter((s) => s.is_active !== false);
  const list = active.length ? active : schedules;
  if (list.length === 0) return 'No schedule';
  const uniqueTimes = new Set(list.map((s) => normalizeTimeHHMM(s.scheduled_time)));
  const count = uniqueTimes.size;
  const allWeek = list.every(
    (s) => !s.days || s.days.length === 0 || s.days.length === 7
  );
  if (!allWeek) {
    const daySet = new Set();
    list.forEach((s) => (s.days || []).forEach((d) => daySet.add(d)));
    return `${daySet.size} days/wk`;
  }
  if (count === 1) return 'Once daily';
  if (count === 2) return 'Twice daily';
  if (count === 3) return '3 times daily';
  return `${count} times daily`;
}

export function suggestWaterGoalMl({ age, weightKg, heightCm }) {
  const w = Number(weightKg);
  if (!w || Number.isNaN(w)) return 2400;
  let ml = w * 35;
  const a = Number(age);
  if (!Number.isNaN(a) && a >= 55) ml *= 0.92;
  const h = Number(heightCm);
  if (!Number.isNaN(h) && h >= 180) ml += 150;
  // Round to nearest 100 ml and clamp sensibly
  return Math.min(4500, Math.max(1500, Math.round(ml / 100) * 100));
}

export function formatLitres(ml) {
  return `${(Number(ml || 0) / 1000).toFixed(1)} L`;
}

export function buildScheduledForISO(timeStr, date = new Date()) {
  const [h, m] = normalizeTimeHHMM(timeStr).split(':').map(Number);
  const dt = new Date(date.getFullYear(), date.getMonth(), date.getDate(), h, m, 0, 0);
  const offsetMin = -dt.getTimezoneOffset();
  const sign = offsetMin >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMin);
  const oh = String(Math.floor(abs / 60)).padStart(2, '0');
  const om = String(abs % 60).padStart(2, '0');
  const pad = (n) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(
    dt.getHours()
  )}:${pad(dt.getMinutes())}:00${sign}${oh}:${om}`;
}

export function isScheduleActiveToday(schedule, medicine, date = new Date()) {
  if (!schedule || schedule.is_active === false) return false;
  if (medicine && medicine.is_active === false) return false;
  const todayStr = getLocalDateString(date);
  if (medicine?.start_date && medicine.start_date > todayStr) return false;
  if (medicine?.end_date && medicine.end_date < todayStr) return false;
  const days = schedule.days;
  if (!Array.isArray(days) || days.length === 0) return true;
  return days.includes(getTodayDayCode(date));
}

export function buildTodayDoses(medicines = [], schedules = [], logs = [], now = new Date()) {
  const medMap = new Map(medicines.map((m) => [m.id, m]));
  const todayStr = getLocalDateString(now);

  // Map today's logs by reminder id (latest wins)
  const logByReminder = new Map();
  logs.forEach((log) => {
    const logDate = getLocalDateString(new Date(log.scheduled_for));
    if (logDate === todayStr) {
      const existing = logByReminder.get(log.reminder);
      if (
        !existing ||
        new Date(log.recorded_at || log.scheduled_for) >
          new Date(existing.recorded_at || existing.scheduled_for)
      ) {
        logByReminder.set(log.reminder, log);
      }
    }
  });

  return schedules
    .filter((s) => isScheduleActiveToday(s, medMap.get(s.medicine), now))
    .map((s) => {
      const med = medMap.get(s.medicine);
      const log = logByReminder.get(s.id) || null;
      const [h, m] = normalizeTimeHHMM(s.scheduled_time).split(':').map(Number);
      const scheduledDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0);
      const status = log ? log.status : 'UPCOMING';
      return {
        scheduleId: s.id,
        medicineId: s.medicine,
        medicineName: med?.name || s.medicine_name || 'Medicine',
        dosage: med?.dosage || '',
        instructions: med?.instructions || '',
        scheduledTime: s.scheduled_time,
        scheduledDate,
        scheduledForISO: buildScheduledForISO(s.scheduled_time, now),
        status,
        log,
      };
    })
    .sort((a, b) => a.scheduledDate - b.scheduledDate);
}

export function calculateAdherence(logs = [], daysWindow = 7, now = new Date()) {
  const cutoff = new Date(now.getTime() - daysWindow * 24 * 60 * 60 * 1000);
  const filtered = logs.filter((l) => {
    const dt = new Date(l.scheduled_for);
    return !Number.isNaN(dt.getTime()) && dt >= cutoff && dt <= now;
  });
  const total = filtered.length;
  if (total === 0) return { percent: null, taken: 0, skipped: 0, missed: 0, total: 0 };
  const taken = filtered.filter((l) => l.status === 'TAKEN').length;
  const skipped = filtered.filter((l) => l.status === 'SKIPPED').length;
  const missed = filtered.filter((l) => l.status === 'MISSED').length;
  return {
    percent: Math.round((taken / total) * 100),
    taken,
    skipped,
    missed,
    total,
  };
}

export function countConsecutiveMisses(logs = []) {
  const sorted = [...logs].sort(
    (a, b) => new Date(b.scheduled_for) - new Date(a.scheduled_for)
  );
  let count = 0;
  for (const log of sorted) {
    if (log.status === 'MISSED') count += 1;
    else break;
  }
  return count;
}

export function bucketMissedByTimeOfDay(logs = []) {
  const buckets = { Morning: 0, Noon: 0, Afternoon: 0, Evening: 0 };
  logs
    .filter((l) => l.status === 'MISSED')
    .forEach((l) => {
      const h = new Date(l.scheduled_for).getHours();
      if (h < 11) buckets.Morning += 1;
      else if (h < 14) buckets.Noon += 1;
      else if (h < 18) buckets.Afternoon += 1;
      else buckets.Evening += 1;
    });
  return [
    { label: 'Morning', count: buckets.Morning },
    { label: 'Noon', count: buckets.Noon },
    { label: 'Afternoon', count: buckets.Afternoon },
    { label: 'Evening', count: buckets.Evening },
  ];
}

export function computeLocalRiskPreview(nextDose, logs = []) {
  if (!nextDose) {
    return {
      hasEnoughHistory: false,
      score: 0.18,
      riskClass: 'Low',
      leadMinutes: 0,
      reasons: ['No upcoming doses scheduled for today.'],
      avgLatencyMin: 0,
      sameSlotMisses: 0,
    };
  }
  if (logs.length < 3) {
    return {
      hasEnoughHistory: false,
      score: 0.25,
      riskClass: 'Low',
      leadMinutes: 0,
      reasons: [
        'Not enough dose history yet. Fixed-time reminders are used until more logs are recorded.',
      ],
      avgLatencyMin: 0,
      sameSlotMisses: 0,
    };
  }

  const targetHour = nextDose.scheduledDate.getHours();
  const bucketName =
    targetHour < 11
      ? 'Morning'
      : targetHour < 14
      ? 'Noon'
      : targetHour < 18
      ? 'Afternoon'
      : 'Evening';

  const cutoff7 = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const recentLogs = logs.filter((l) => new Date(l.scheduled_for) >= cutoff7);
  const pool = recentLogs.length ? recentLogs : logs;

  const sameSlot = pool.filter((l) => {
    const h = new Date(l.scheduled_for).getHours();
    if (bucketName === 'Morning') return h < 11;
    if (bucketName === 'Noon') return h >= 11 && h < 14;
    if (bucketName === 'Afternoon') return h >= 14 && h < 18;
    return h >= 18;
  });

  const sameSlotMisses = sameSlot.filter((l) => l.status === 'MISSED' || l.status === 'SKIPPED').length;
  const totalMissRate = pool.filter((l) => l.status !== 'TAKEN').length / Math.max(pool.length, 1);
  const slotMissRate = sameSlot.length ? sameSlotMisses / sameSlot.length : totalMissRate;

  const latencies = pool
    .filter((l) => l.recorded_at && l.scheduled_for && l.status === 'TAKEN')
    .map((l) => Math.max(0, (new Date(l.recorded_at) - new Date(l.scheduled_for)) / 60000))
    .filter((m) => m <= 180);
  const avgLatencyMin = latencies.length
    ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length)
    : 8;

  let score = 0.15 + slotMissRate * 0.55 + totalMissRate * 0.2 + Math.min(avgLatencyMin / 60, 0.18);
  score = Math.min(0.95, Math.max(0.08, Number(score.toFixed(2))));

  const riskClass = score >= 0.65 ? 'High' : score >= 0.35 ? 'Medium' : 'Low';
  const leadMinutes = riskClass === 'High' ? 30 : riskClass === 'Medium' ? 15 : 0;

  const reasons = [];
  if (sameSlotMisses > 0) {
    reasons.push(
      `${bucketName} doses were missed or skipped ${sameSlotMisses} of the last ${sameSlot.length} scheduled times.`
    );
  } else {
    reasons.push(`${bucketName} doses have been taken consistently in recent logs.`);
  }
  reasons.push(`Average response delay is ${avgLatencyMin} minutes.`);

  return {
    hasEnoughHistory: true,
    score,
    riskClass,
    leadMinutes,
    reasons,
    avgLatencyMin,
    sameSlotMisses,
  };
}

export function shiftTimeMinutes(date, minutesDelta) {
  const shifted = new Date(date.getTime() + minutesDelta * 60000);
  return shifted.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

export function getRelativeTimeText(targetDate, now = new Date()) {
  const diffMin = Math.round((targetDate - now) / 60000);
  if (diffMin < -60) return `${Math.abs(Math.round(diffMin / 60))} h ago`;
  if (diffMin < 0) return `${Math.abs(diffMin)} min ago`;
  if (diffMin < 60) return `in ${diffMin} min`;
  const hrs = Math.round(diffMin / 60);
  return `in ${hrs} h`;
}

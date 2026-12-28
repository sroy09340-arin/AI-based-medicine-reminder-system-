import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { History, ChevronLeft, ChevronRight } from 'lucide-react';
import { medicinesApi } from '../api/medicinesApi';
import { remindersApi } from '../api/remindersApi';
import { extractApiError } from '../api/client';
import { Button, Card } from '../components/common/UI';
import { StatusBadge } from '../components/common/StatusBadge';
import { EmptyState, ErrorBanner, LoadingSpinner, inputClass } from '../components/common/Feedback';
import {
  formatActionTime,
  formatFriendlyDate,
  getLocalDateString,
} from '../utils/doseUtils';

const PAGE_SIZE = 8;

function getDefaultFromDate() {
  const dt = new Date();
  dt.setDate(dt.getDate() - 30);
  return getLocalDateString(dt);
}

export function DoseHistoryPage() {
  const [medicines, setMedicines] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [draftFilters, setDraftFilters] = useState({
    from: getDefaultFromDate(),
    to: getLocalDateString(),
    medicineId: 'ALL',
    status: 'ALL',
  });
  const [appliedFilters, setAppliedFilters] = useState(draftFilters);
  const [page, setPage] = useState(1);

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
      setError(extractApiError(err, 'Failed to load dose history.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const scheduleMap = useMemo(
    () => new Map(schedules.map((s) => [s.id, s])),
    [schedules]
  );
  const medicineMap = useMemo(
    () => new Map(medicines.map((m) => [m.id, m])),
    [medicines]
  );

  const enrichedLogs = useMemo(() => {
    return logs.map((l) => {
      const sched = scheduleMap.get(l.reminder);
      const med = sched ? medicineMap.get(sched.medicine) : null;
      return {
        ...l,
        medicineId: sched?.medicine ?? null,
        medicineName: med?.name || sched?.medicine_name || 'Medicine',
        dosage: med?.dosage || '',
        dateKey: getLocalDateString(new Date(l.scheduled_for)),
      };
    });
  }, [logs, scheduleMap, medicineMap]);

  const filteredLogs = useMemo(() => {
    return enrichedLogs.filter((l) => {
      if (appliedFilters.from && l.dateKey < appliedFilters.from) return false;
      if (appliedFilters.to && l.dateKey > appliedFilters.to) return false;
      if (
        appliedFilters.medicineId !== 'ALL' &&
        String(l.medicineId) !== String(appliedFilters.medicineId)
      ) {
        return false;
      }
      if (appliedFilters.status !== 'ALL' && l.status !== appliedFilters.status) return false;
      return true;
    });
  }, [enrichedLogs, appliedFilters]);

  const stats = useMemo(() => {
    const taken = filteredLogs.filter((l) => l.status === 'TAKEN').length;
    const skipped = filteredLogs.filter((l) => l.status === 'SKIPPED').length;
    const missed = filteredLogs.filter((l) => l.status === 'MISSED').length;
    const total = filteredLogs.length;
    const adherence = total > 0 ? Math.round((taken / total) * 100) : 0;
    return { taken, skipped, missed, total, adherence };
  }, [filteredLogs]);

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / PAGE_SIZE));
  const pagedLogs = filteredLogs.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleApplyFilters = (e) => {
    e.preventDefault();
    setAppliedFilters(draftFilters);
    setPage(1);
  };

  if (loading) {
    return <LoadingSpinner label="Loading dose history..." />;
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold text-[#1B365D]">Dose History</h1>
        <p className="mt-0.5 text-sm text-[#5C6675]">Filter and review your logged doses</p>
      </div>

      <ErrorBanner message={error} onRetry={loadData} />

      {/* Filter Bar (Wireframe 7 #1) */}
      <Card className="p-4">
        <form
          onSubmit={handleApplyFilters}
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12 lg:items-end"
        >
          <div className="lg:col-span-3">
            <label htmlFor="hist-from" className="mb-1 block text-xs font-semibold text-[#5C6675]">
              From
            </label>
            <input
              id="hist-from"
              type="date"
              value={draftFilters.from}
              onChange={(e) => setDraftFilters((p) => ({ ...p, from: e.target.value }))}
              className={inputClass(false)}
            />
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="hist-to" className="mb-1 block text-xs font-semibold text-[#5C6675]">
              To
            </label>
            <input
              id="hist-to"
              type="date"
              value={draftFilters.to}
              onChange={(e) => setDraftFilters((p) => ({ ...p, to: e.target.value }))}
              className={inputClass(false)}
            />
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="hist-med" className="mb-1 block text-xs font-semibold text-[#5C6675]">
              Medicine
            </label>
            <select
              id="hist-med"
              value={draftFilters.medicineId}
              onChange={(e) => setDraftFilters((p) => ({ ...p, medicineId: e.target.value }))}
              className={inputClass(false)}
            >
              <option value="ALL">All</option>
              {medicines.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="hist-status" className="mb-1 block text-xs font-semibold text-[#5C6675]">
              Status
            </label>
            <select
              id="hist-status"
              value={draftFilters.status}
              onChange={(e) => setDraftFilters((p) => ({ ...p, status: e.target.value }))}
              className={inputClass(false)}
            >
              <option value="ALL">All</option>
              <option value="TAKEN">Taken</option>
              <option value="SKIPPED">Skipped</option>
              <option value="MISSED">Missed</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <Button type="submit" variant="primary" className="w-full">
              Go
            </Button>
          </div>
        </form>
      </Card>

      {/* Summary Tiles (Wireframe 7 #2) */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-2xl font-bold text-[#2E9E5B]">{stats.taken}</p>
          <p className="mt-0.5 text-xs font-medium text-[#5C6675]">Taken</p>
        </Card>
        <Card className="p-4">
          <p className="text-2xl font-bold text-[#5C6675]">{stats.skipped}</p>
          <p className="mt-0.5 text-xs font-medium text-[#5C6675]">Skipped</p>
        </Card>
        <Card className="p-4">
          <p className="text-2xl font-bold text-[#C0392B]">{stats.missed}</p>
          <p className="mt-0.5 text-xs font-medium text-[#5C6675]">Missed</p>
        </Card>
        <Card className="p-4">
          <p className="text-2xl font-bold text-[#0F888D]">
            {stats.total > 0 ? `${stats.adherence}%` : '—'}
          </p>
          <p className="mt-0.5 text-xs font-medium text-[#5C6675]">Adherence</p>
        </Card>
      </div>

      {/* Results Table / Mobile Cards */}
      {pagedLogs.length === 0 ? (
        <EmptyState
          icon={History}
          title="No dose logs match these filters"
          description="Try widening the date range or log today's doses from the Dashboard."
          action={
            <Button
              variant="neutral"
              onClick={() => {
                const reset = {
                  from: '',
                  to: '',
                  medicineId: 'ALL',
                  status: 'ALL',
                };
                setDraftFilters(reset);
                setAppliedFilters(reset);
                setPage(1);
              }}
            >
              Show all logs
            </Button>
          }
        />
      ) : (
        <Card className="overflow-hidden p-0">
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#DCE3EB] bg-[#F8FAFC] text-xs font-semibold text-[#5C6675]">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Medicine</th>
                  <th className="px-5 py-3">Scheduled</th>
                  <th className="px-5 py-3">Action time</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEFF3]">
                {pagedLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-5 py-3.5 whitespace-nowrap text-[#1B365D]">
                      {formatFriendlyDate(log.scheduled_for)}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-[#222222]">
                      {log.medicineName}
                      {log.dosage && (
                        <span className="ml-1.5 text-xs font-normal text-[#5C6675]">
                          {log.dosage}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-[#5C6675]">
                      {formatActionTime(log.scheduled_for)}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-[#5C6675]">
                      {log.status === 'MISSED' ? '—' : formatActionTime(log.recorded_at)}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={log.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="flex flex-col divide-y divide-[#ECEFF3] md:hidden">
            {pagedLogs.map((log) => (
              <div key={log.id} className="flex items-center justify-between gap-3 p-4">
                <div>
                  <p className="text-sm font-bold text-[#1B365D]">{log.medicineName}</p>
                  <p className="mt-0.5 text-xs text-[#5C6675]">
                    {formatFriendlyDate(log.scheduled_for)} • Scheduled{' '}
                    {formatActionTime(log.scheduled_for)}
                  </p>
                  <p className="text-xs text-[#8A94A6]">
                    Action: {log.status === 'MISSED' ? '—' : formatActionTime(log.recorded_at)}
                  </p>
                </div>
                <StatusBadge status={log.status} />
              </div>
            ))}
          </div>

          {/* Pagination (Wireframe 7 #5) */}
          <div className="flex items-center justify-between border-t border-[#DCE3EB] px-5 py-3 text-xs text-[#5C6675]">
            <span>
              Page <strong className="text-[#1B365D]">{page}</strong> of{' '}
              <strong className="text-[#1B365D]">{totalPages}</strong> ({filteredLogs.length} logs)
            </span>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="neutral"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </Button>
              <Button
                size="sm"
                variant="neutral"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}

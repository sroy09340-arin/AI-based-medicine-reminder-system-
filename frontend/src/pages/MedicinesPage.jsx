import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Pill, Pencil, Trash2 } from 'lucide-react';
import { medicinesApi } from '../api/medicinesApi';
import { remindersApi } from '../api/remindersApi';
import { extractApiError } from '../api/client';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../context/ConfirmContext';
import { Button, Card } from '../components/common/UI';
import { StatusBadge } from '../components/common/StatusBadge';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../components/common/Feedback';
import { deriveFrequencyLabel, formatTime12h } from '../utils/doseUtils';

export function MedicinesPage() {
  const toast = useToast();
  const confirm = useConfirm();

  const [medicines, setMedicines] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [medList, schedList] = await Promise.all([
        medicinesApi.list(),
        remindersApi.listSchedules(),
      ]);
      setMedicines(medList);
      setSchedules(schedList);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load medicines.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const schedulesByMed = useMemo(() => {
    const map = new Map();
    schedules.forEach((s) => {
      const arr = map.get(s.medicine) || [];
      arr.push(s);
      map.set(s.medicine, arr);
    });
    return map;
  }, [schedules]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return medicines;
    return medicines.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        (m.dosage || '').toLowerCase().includes(q) ||
        (m.instructions || '').toLowerCase().includes(q)
    );
  }, [medicines, query]);

  const handleDelete = async (med) => {
    const ok = await confirm({
      title: `Delete ${med.name}?`,
      message:
        'This will permanently remove the medicine along with its reminder schedules and dose logs from your account.',
      confirmLabel: 'Delete medicine',
      variant: 'danger',
    });
    if (!ok) return;

    setDeletingId(med.id);
    try {
      await medicinesApi.remove(med.id);
      setMedicines((prev) => prev.filter((item) => item.id !== med.id));
      setSchedules((prev) => prev.filter((s) => s.medicine !== med.id));
      toast.success(`${med.name} deleted.`);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to delete medicine.'));
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading your medicines..." />;
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Header (Wireframe 5) */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1B365D]">My Medicines</h1>
          <p className="mt-0.5 text-sm text-[#5C6675]">
            Manage the medicines you take and their dose times
          </p>
        </div>
        <Link to="/medicines/new">
          <Button variant="primary" className="w-full sm:w-auto">
            <Plus className="h-4 w-4" />
            Add Medicine
          </Button>
        </Link>
      </div>

      <ErrorBanner message={error} onRetry={loadData} />

      {/* Search Bar */}
      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8A94A6]" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search medicines"
          aria-label="Search medicines"
          className="min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-white pr-4 pl-10 text-sm text-[#222222] placeholder:text-[#8A94A6] focus:border-[#0F888D] focus:ring-2 focus:ring-[#0F888D]/15 focus:outline-none"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Pill}
          title={query ? 'No matching medicines found' : 'No medicines added yet'}
          description={
            query
              ? 'Try clearing your search or check the spelling.'
              : 'Add your first medicine with dosage and dose times to start tracking adherence.'
          }
          action={
            query ? (
              <Button variant="neutral" onClick={() => setQuery('')}>
                Clear search
              </Button>
            ) : (
              <Link to="/medicines/new">
                <Button variant="primary">
                  <Plus className="h-4 w-4" />
                  Add Medicine
                </Button>
              </Link>
            )
          }
        />
      ) : (
        <Card className="overflow-hidden p-0">
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#DCE3EB] bg-[#F8FAFC] text-xs font-semibold text-[#5C6675]">
                <tr>
                  <th className="px-5 py-3">Medicine</th>
                  <th className="px-5 py-3">Dosage</th>
                  <th className="px-5 py-3">Frequency</th>
                  <th className="px-5 py-3">Times</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEFF3]">
                {filtered.map((med) => {
                  const medSchedules = schedulesByMed.get(med.id) || [];
                  const timesText =
                    medSchedules.length > 0
                      ? medSchedules.map((s) => formatTime12h(s.scheduled_time)).join(', ')
                      : 'Not set';
                  return (
                    <tr key={med.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-5 py-4 font-semibold text-[#1B365D]">
                        {med.name}
                        {med.instructions && (
                          <p className="mt-0.5 text-xs font-normal text-[#5C6675]">
                            {med.instructions}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap text-[#222222]">{med.dosage}</td>
                      <td className="px-5 py-4 whitespace-nowrap text-[#5C6675]">
                        {deriveFrequencyLabel(medSchedules)}
                      </td>
                      <td className="px-5 py-4 text-[#222222]">{timesText}</td>
                      <td className="px-5 py-4">
                        <StatusBadge status={med.is_active ? 'Active' : 'Paused'} />
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <Link to={`/medicines/${med.id}/edit`}>
                            <Button size="sm" variant="secondary">
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </Button>
                          </Link>
                          <Button
                            size="sm"
                            variant="danger"
                            disabled={deletingId === med.id}
                            onClick={() => handleDelete(med)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="flex flex-col divide-y divide-[#ECEFF3] md:hidden">
            {filtered.map((med) => {
              const medSchedules = schedulesByMed.get(med.id) || [];
              const timesText =
                medSchedules.length > 0
                  ? medSchedules.map((s) => formatTime12h(s.scheduled_time)).join(', ')
                  : 'Not set';
              return (
                <div key={med.id} className="flex flex-col gap-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-base font-bold text-[#1B365D]">{med.name}</p>
                      <p className="text-xs text-[#5C6675]">
                        {med.dosage} • {deriveFrequencyLabel(medSchedules)}
                      </p>
                    </div>
                    <StatusBadge status={med.is_active ? 'Active' : 'Paused'} />
                  </div>
                  <p className="text-sm text-[#222222]">
                    <span className="font-semibold text-[#5C6675]">Times:</span> {timesText}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <Link to={`/medicines/${med.id}/edit`}>
                      <Button variant="secondary" className="w-full">
                        <Pencil className="h-4 w-4" />
                        Edit
                      </Button>
                    </Link>
                    <Button
                      variant="danger"
                      disabled={deletingId === med.id}
                      onClick={() => handleDelete(med)}
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <p className="text-xs text-[#5C6675]">
        Showing {filtered.length} medicine{filtered.length === 1 ? '' : 's'}
      </p>
    </div>
  );
}

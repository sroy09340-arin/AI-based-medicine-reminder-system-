import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronRight, Plus, X } from 'lucide-react';
import { medicinesApi } from '../api/medicinesApi';
import { remindersApi } from '../api/remindersApi';
import { extractApiError } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Button, Card, ToggleSwitch } from '../components/common/UI';
import { ErrorBanner, FormField, LoadingSpinner, inputClass } from '../components/common/Feedback';
import {
  ALL_DAYS,
  formatTime12h,
  getLocalDateString,
  normalizeTimeHHMM,
  parseDosage,
  toDjangoTime,
} from '../utils/doseUtils';
import { validateMedicineForm } from '../utils/validation';

const UNITS = ['mg', 'mcg', 'g', 'ml', 'tablet', 'tablets', 'capsule', 'capsules', 'drop', 'drops'];
const FREQUENCIES = [
  { value: 'once', label: 'Once daily', defaultTimes: ['08:00'] },
  { value: 'twice', label: 'Twice daily', defaultTimes: ['08:00', '20:00'] },
  { value: 'thrice', label: 'Three times daily', defaultTimes: ['08:00', '14:00', '20:00'] },
  { value: 'custom', label: 'Custom schedule', defaultTimes: null },
];

export function MedicineFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();

  const [values, setValues] = useState({
    name: '',
    dosageAmount: '',
    unit: 'mg',
    frequency: 'twice',
    times: ['08:00', '20:00'],
    days: ALL_DAYS.map((d) => d.code),
    startDate: getLocalDateString(),
    endDate: '',
    instructions: '',
    isActive: true,
  });
  const [existingSchedules, setExistingSchedules] = useState([]);
  const [newTimeInput, setNewTimeInput] = useState('14:00');
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    let active = true;
    async function load() {
      try {
        const [med, schedList] = await Promise.all([
          medicinesApi.get(id),
          remindersApi.listSchedules(),
        ]);
        if (!active) return;
        const medScheds = schedList.filter((s) => String(s.medicine) === String(id));
        setExistingSchedules(medScheds);
        const parsed = parseDosage(med.dosage);
        const times = medScheds.length
          ? medScheds.map((s) => normalizeTimeHHMM(s.scheduled_time))
          : ['08:00'];
        const days = medScheds[0]?.days?.length
          ? medScheds[0].days
          : ALL_DAYS.map((d) => d.code);
        const freq =
          times.length === 1 ? 'once' : times.length === 2 ? 'twice' : times.length === 3 ? 'thrice' : 'custom';

        setValues({
          name: med.name || '',
          dosageAmount: parsed.amount || '',
          unit: UNITS.includes(parsed.unit) ? parsed.unit : 'mg',
          frequency: freq,
          times,
          days,
          startDate: med.start_date || getLocalDateString(),
          endDate: med.end_date || '',
          instructions: med.instructions || '',
          isActive: med.is_active !== false,
        });
      } catch (err) {
        if (active) setFormError(extractApiError(err, 'Could not load medicine details.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id, isEdit]);

  const handleField = (field) => (e) => {
    setValues((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
    if (formError) setFormError('');
  };

  const handleFrequencyChange = (e) => {
    const val = e.target.value;
    const match = FREQUENCIES.find((f) => f.value === val);
    setValues((prev) => ({
      ...prev,
      frequency: val,
      times: match?.defaultTimes ? [...match.defaultTimes] : prev.times,
    }));
    if (errors.times) setErrors((prev) => ({ ...prev, times: '' }));
  };

  const handleAddTime = () => {
    if (!newTimeInput) return;
    if (values.times.includes(newTimeInput)) {
      setErrors((prev) => ({ ...prev, times: 'That dose time is already added.' }));
      return;
    }
    const nextTimes = [...values.times, newTimeInput].sort();
    setValues((prev) => ({
      ...prev,
      times: nextTimes,
      frequency:
        nextTimes.length === 1
          ? 'once'
          : nextTimes.length === 2
            ? 'twice'
            : nextTimes.length === 3
              ? 'thrice'
              : 'custom',
    }));
    setShowTimePicker(false);
    setErrors((prev) => ({ ...prev, times: '' }));
  };

  const handleRemoveTime = (timeToRemove) => {
    setValues((prev) => ({
      ...prev,
      times: prev.times.filter((t) => t !== timeToRemove),
    }));
  };

  const toggleDay = (code) => {
    setValues((prev) => {
      const exists = prev.days.includes(code);
      const next = exists ? prev.days.filter((d) => d !== code) : [...prev.days, code];
      return { ...prev, days: next };
    });
    if (errors.days) setErrors((prev) => ({ ...prev, days: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateMedicineForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    setFormError('');

    const payload = {
      name: values.name.trim(),
      dosage: `${values.dosageAmount.trim()} ${values.unit}`.trim(),
      instructions: values.instructions.trim(),
      start_date: values.startDate,
      end_date: values.endDate || null,
      is_active: values.isActive,
    };

    try {
      let medicineRecord;
      if (isEdit) {
        medicineRecord = await medicinesApi.update(id, payload);
      } else {
        medicineRecord = await medicinesApi.create(payload);
      }

      // Sync reminder schedules with the medicine's selected dose times & days
      const desiredTimes = new Set(values.times.map(normalizeTimeHHMM));
      const existingByTime = new Map(
        existingSchedules.map((s) => [normalizeTimeHHMM(s.scheduled_time), s])
      );

      const tasks = [];

      // Delete removed times
      existingSchedules.forEach((s) => {
        const key = normalizeTimeHHMM(s.scheduled_time);
        if (!desiredTimes.has(key)) {
          tasks.push(remindersApi.deleteSchedule(s.id));
        }
      });

      // Update kept times or create new ones
      desiredTimes.forEach((t) => {
        const existing = existingByTime.get(t);
        if (existing) {
          tasks.push(
            remindersApi.updateSchedule(existing.id, {
              days: values.days,
              is_active: values.isActive,
            })
          );
        } else {
          tasks.push(
            remindersApi.createSchedule({
              medicine: medicineRecord.id,
              scheduled_time: toDjangoTime(t),
              days: values.days,
              is_active: values.isActive,
            })
          );
        }
      });

      await Promise.all(tasks);

      toast.success(
        isEdit
          ? `${medicineRecord.name} updated successfully.`
          : `${medicineRecord.name} added with ${desiredTimes.size} reminder${
              desiredTimes.size === 1 ? '' : 's'
            }.`
      );
      navigate('/medicines');
    } catch (err) {
      setFormError(extractApiError(err, 'Failed to save medicine. Please check your inputs.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading medicine details..." />;
  }

  const previewTimes = values.times.length
    ? values.times.map(formatTime12h).join(' and ')
    : 'your selected times';

  return (
    <div className="flex flex-col gap-5">
      {/* Header & Breadcrumb (Wireframe 6) */}
      <div>
        <h1 className="text-2xl font-bold text-[#1B365D]">
          {isEdit ? 'Edit Medicine' : 'Add Medicine'}
        </h1>
        <nav className="mt-1 flex items-center gap-1.5 text-xs text-[#5C6675]" aria-label="Breadcrumb">
          <Link to="/medicines" className="hover:text-[#0F888D] hover:underline">
            Medicines
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-medium text-[#1B365D]">{isEdit ? 'Edit' : 'Add'}</span>
        </nav>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Form Card */}
        <Card className="p-6 lg:col-span-8">
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
            <ErrorBanner message={formError} />

            <FormField label="Medicine name" htmlFor="med-name" error={errors.name} required>
              <input
                id="med-name"
                type="text"
                placeholder="e.g. Metformin"
                value={values.name}
                onChange={handleField('name')}
                className={inputClass(Boolean(errors.name))}
              />
            </FormField>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                label="Dosage amount"
                htmlFor="med-dosage"
                error={errors.dosageAmount}
                required
              >
                <input
                  id="med-dosage"
                  type="number"
                  step="any"
                  min="0"
                  placeholder="500"
                  value={values.dosageAmount}
                  onChange={handleField('dosageAmount')}
                  className={inputClass(Boolean(errors.dosageAmount))}
                />
              </FormField>

              <FormField label="Unit" htmlFor="med-unit">
                <select
                  id="med-unit"
                  value={values.unit}
                  onChange={handleField('unit')}
                  className={inputClass(false)}
                >
                  {UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>

            <FormField label="Frequency" htmlFor="med-frequency">
              <select
                id="med-frequency"
                value={values.frequency}
                onChange={handleFrequencyChange}
                className={inputClass(false)}
              >
                {FREQUENCIES.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
            </FormField>

            {/* Dose Times as removable chips (Wireframe 6 #5) */}
            <FormField label="Dose times" error={errors.times} required>
              <div className="flex flex-wrap items-center gap-2.5">
                {values.times.map((t) => (
                  <span
                    key={t}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[#0F888D]/40 bg-[#E6F4F4] px-3.5 text-sm font-semibold text-[#0B6E72]"
                  >
                    {formatTime12h(t)}
                    <button
                      type="button"
                      onClick={() => handleRemoveTime(t)}
                      className="cursor-pointer rounded-full p-0.5 hover:bg-[#0F888D]/15"
                      aria-label={`Remove ${formatTime12h(t)}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}

                {!showTimePicker ? (
                  <button
                    type="button"
                    onClick={() => setShowTimePicker(true)}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full border border-[#0F888D] bg-white px-4 text-sm font-semibold text-[#0F888D] transition hover:bg-[#E6F4F4]"
                  >
                    <Plus className="h-4 w-4" />
                    Add time
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <input
                      type="time"
                      value={newTimeInput}
                      onChange={(e) => setNewTimeInput(e.target.value)}
                      className="min-h-[40px] rounded-lg border border-[#0F888D] bg-white px-3 text-sm"
                    />
                    <Button size="sm" variant="primary" onClick={handleAddTime}>
                      Add
                    </Button>
                    <Button
                      size="sm"
                      variant="neutral"
                      onClick={() => setShowTimePicker(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                )}
              </div>
            </FormField>

            {/* Days of Week Selector (required for Django Reminder.days JSONField) */}
            <FormField label="Repeat days" error={errors.days} required>
              <div className="flex flex-wrap gap-2">
                {ALL_DAYS.map((d) => {
                  const selected = values.days.includes(d.code);
                  return (
                    <button
                      key={d.code}
                      type="button"
                      onClick={() => toggleDay(d.code)}
                      className={`min-h-[40px] min-w-[52px] cursor-pointer rounded-lg border px-3 text-xs font-semibold transition ${
                        selected
                          ? 'border-[#0F888D] bg-[#0F888D] text-white'
                          : 'border-[#CBD5E1] bg-white text-[#5C6675] hover:bg-[#F4F6F9]'
                      }`}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </div>
            </FormField>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                label="Start date"
                htmlFor="med-start"
                error={errors.startDate}
                required
              >
                <input
                  id="med-start"
                  type="date"
                  value={values.startDate}
                  onChange={handleField('startDate')}
                  className={inputClass(Boolean(errors.startDate))}
                />
              </FormField>

              <FormField
                label="End date (optional)"
                htmlFor="med-end"
                error={errors.endDate}
              >
                <input
                  id="med-end"
                  type="date"
                  value={values.endDate}
                  onChange={handleField('endDate')}
                  className={inputClass(Boolean(errors.endDate))}
                />
              </FormField>
            </div>

            <FormField
              label="Instructions (optional)"
              htmlFor="med-instructions"
              hint="e.g. After breakfast, with a glass of water"
            >
              <input
                id="med-instructions"
                type="text"
                placeholder="e.g. Take after meal"
                value={values.instructions}
                onChange={handleField('instructions')}
                className={inputClass(false)}
              />
            </FormField>

            <div className="pt-1">
              <ToggleSwitch
                id="med-active"
                checked={values.isActive}
                onChange={(val) => setValues((prev) => ({ ...prev, isActive: val }))}
                label={values.isActive ? 'Active' : 'Paused'}
              />
            </div>

            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={submitting}
                className="sm:min-w-[160px]"
              >
                {submitting ? 'Saving...' : isEdit ? 'Save changes' : 'Save medicine'}
              </Button>
              <Link to="/medicines">
                <Button variant="neutral" size="lg" className="w-full sm:w-auto">
                  Cancel
                </Button>
              </Link>
            </div>
          </form>
        </Card>

        {/* Right Column Preview & Tip (Wireframe 6) */}
        <div className="flex flex-col gap-4 lg:col-span-4">
          <Card>
            <h2 className="text-sm font-bold text-[#1B365D]">Reminder preview</h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#5C6675]">
              <strong className="text-[#1B365D]">
                {values.name.trim() || 'Your medicine'}{' '}
                {values.dosageAmount ? `${values.dosageAmount} ${values.unit}` : ''}
              </strong>{' '}
              will remind you at <strong className="text-[#1B365D]">{previewTimes}</strong>. The AI
              may send reminders earlier when a dose is likely to be missed.
            </p>
            {values.instructions.trim() && (
              <p className="mt-3 rounded-lg bg-[#F4F6F9] px-3 py-2 text-xs text-[#5C6675]">
                Note: {values.instructions.trim()}
              </p>
            )}
            <p className="mt-3 text-xs text-[#5C6675]">
              Status:{' '}
              <strong className={values.isActive ? 'text-[#2E9E5B]' : 'text-[#5C6675]'}>
                {values.isActive ? 'Active' : 'Paused'}
              </strong>{' '}
              • {values.days.length} day{values.days.length === 1 ? '' : 's'}/week
            </p>
          </Card>

          <div className="rounded-xl bg-[#E6F4F4] p-5 text-sm text-[#0B5A5D]">
            <p className="font-semibold">Tip: you can edit times later.</p>
            <p className="mt-1 text-xs leading-relaxed">
              Changes apply to future doses only and won&apos;t overwrite past dose logs in your
              history.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

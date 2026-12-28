import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extendedApi } from '../api/extendedApi';
import { extractApiError } from '../api/client';
import { Button, Card, ToggleSwitch } from '../components/common/UI';
import { ErrorBanner, FormField, PreviewNotice, inputClass } from '../components/common/Feedback';
import { formatLitres, getDisplayName, suggestWaterGoalMl } from '../utils/doseUtils';
import { validateCaregiverForm, validateProfileForm } from '../utils/validation';

export function ProfilePage() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const initialPrefs = extendedApi.getLocalPrefs(user?.id);

  const [profile, setProfile] = useState({
    fullName: initialPrefs.localFullName || getDisplayName(user),
    email: initialPrefs.localEmail || user?.email || '',
    age: initialPrefs.age ?? '',
    heightCm: initialPrefs.heightCm ?? '',
    weightKg: initialPrefs.weightKg ?? '',
  });
  const [profileErrors, setProfileErrors] = useState({});
  const [profileError, setProfileError] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [caregiver, setCaregiver] = useState({
    notifyEnabled: Boolean(initialPrefs.caregiver?.notifyEnabled),
    name: initialPrefs.caregiver?.name || '',
    email: initialPrefs.caregiver?.email || '',
    threshold: initialPrefs.caregiver?.threshold || 3,
  });
  const [caregiverErrors, setCaregiverErrors] = useState({});
  const [savingCaregiver, setSavingCaregiver] = useState(false);

  const [channels, setChannels] = useState({
    inApp: initialPrefs.channels?.inApp !== false,
    webPush: initialPrefs.channels?.webPush !== false,
    email: initialPrefs.channels?.email !== false,
  });
  const [previewMode, setPreviewMode] = useState(false);

  const suggestedMl = suggestWaterGoalMl({
    age: profile.age,
    heightCm: profile.heightCm,
    weightKg: profile.weightKg,
  });

  const handleProfileSave = async (e) => {
    e.preventDefault();
    const errs = validateProfileForm(profile);
    if (Object.keys(errs).length > 0) {
      setProfileErrors(errs);
      return;
    }
    setSavingProfile(true);
    setProfileError('');
    try {
      const [first_name, ...rest] = profile.fullName.trim().split(/\s+/);
      const res = await extendedApi.updateProfile(user?.id, {
        first_name,
        last_name: rest.join(' '),
        full_name: profile.fullName.trim(),
        email: profile.email.trim(),
        age: profile.age === '' ? null : Number(profile.age),
        height_cm: profile.heightCm === '' ? null : Number(profile.heightCm),
        weight_kg: profile.weightKg === '' ? null : Number(profile.weightKg),
      });
      if (res.mode === 'preview') {
        setPreviewMode(true);
        toast.info('Profile metrics saved locally. Connect PATCH /api/auth/me/ to persist on server.');
      } else {
        setUser((prev) => ({
          ...prev,
          first_name,
          last_name: rest.join(' '),
          email: profile.email.trim(),
        }));
        toast.success('Profile updated.');
      }
    } catch (err) {
      setProfileError(extractApiError(err, 'Could not update profile.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCaregiverSave = async (e) => {
    e.preventDefault();
    const errs = validateCaregiverForm(caregiver);
    if (Object.keys(errs).length > 0) {
      setCaregiverErrors(errs);
      return;
    }
    setSavingCaregiver(true);
    try {
      const res = await extendedApi.updateCaregiver(user?.id, caregiver);
      extendedApi.saveChannels(user?.id, channels);
      if (res.mode === 'preview') {
        setPreviewMode(true);
        toast.info('Caregiver & notification settings saved locally (Week 09 backend endpoint pending).');
      } else {
        toast.success('Caregiver and notification preferences saved.');
      }
    } catch (err) {
      toast.error(extractApiError(err, 'Could not save caregiver settings.'));
    } finally {
      setSavingCaregiver(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold text-[#1B365D]">Profile and Caregiver</h1>
        <p className="mt-0.5 text-sm text-[#5C6675]">Personal details and alert settings</p>
      </div>

      {previewMode && (
        <PreviewNotice message="Profile updates, caregiver alerts and notification channels are saved locally because the Week 06 Django starter exposes read-only GET /api/auth/me/." />
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Personal Details (Wireframe 10 Left Card) */}
        <Card className="p-6 lg:col-span-6">
          <h2 className="text-base font-bold text-[#1B365D]">Personal details</h2>
          <form onSubmit={handleProfileSave} noValidate className="mt-5 flex flex-col gap-4">
            <ErrorBanner message={profileError} />

            <FormField
              label="Full name"
              htmlFor="prof-name"
              error={profileErrors.fullName}
              required
            >
              <input
                id="prof-name"
                type="text"
                value={profile.fullName}
                onChange={(e) => {
                  setProfile((p) => ({ ...p, fullName: e.target.value }));
                  if (profileErrors.fullName) setProfileErrors((p) => ({ ...p, fullName: '' }));
                }}
                className={inputClass(Boolean(profileErrors.fullName))}
              />
            </FormField>

            <FormField label="Username" htmlFor="prof-username" hint="Managed by Django auth.">
              <input
                id="prof-username"
                type="text"
                value={user?.username || ''}
                disabled
                className={`${inputClass(false)} cursor-not-allowed bg-[#F4F6F9] text-[#5C6675]`}
              />
            </FormField>

            <FormField label="Email" htmlFor="prof-email" error={profileErrors.email} required>
              <input
                id="prof-email"
                type="email"
                value={profile.email}
                onChange={(e) => {
                  setProfile((p) => ({ ...p, email: e.target.value }));
                  if (profileErrors.email) setProfileErrors((p) => ({ ...p, email: '' }));
                }}
                className={inputClass(Boolean(profileErrors.email))}
              />
            </FormField>

            <div className="grid grid-cols-3 gap-3">
              <FormField label="Age" htmlFor="prof-age" error={profileErrors.age}>
                <input
                  id="prof-age"
                  type="number"
                  placeholder="24"
                  value={profile.age}
                  onChange={(e) => {
                    setProfile((p) => ({ ...p, age: e.target.value }));
                    if (profileErrors.age) setProfileErrors((p) => ({ ...p, age: '' }));
                  }}
                  className={inputClass(Boolean(profileErrors.age))}
                />
              </FormField>

              <FormField label="Height (cm)" htmlFor="prof-height" error={profileErrors.heightCm}>
                <input
                  id="prof-height"
                  type="number"
                  placeholder="170"
                  value={profile.heightCm}
                  onChange={(e) => {
                    setProfile((p) => ({ ...p, heightCm: e.target.value }));
                    if (profileErrors.heightCm) setProfileErrors((p) => ({ ...p, heightCm: '' }));
                  }}
                  className={inputClass(Boolean(profileErrors.heightCm))}
                />
              </FormField>

              <FormField label="Weight (kg)" htmlFor="prof-weight" error={profileErrors.weightKg}>
                <input
                  id="prof-weight"
                  type="number"
                  placeholder="68"
                  value={profile.weightKg}
                  onChange={(e) => {
                    setProfile((p) => ({ ...p, weightKg: e.target.value }));
                    if (profileErrors.weightKg) setProfileErrors((p) => ({ ...p, weightKg: '' }));
                  }}
                  className={inputClass(Boolean(profileErrors.weightKg))}
                />
              </FormField>
            </div>

            <div className="rounded-xl bg-[#E6F4F4] px-4 py-3.5">
              <p className="text-xs font-medium text-[#0B5A5D]">Suggested water goal</p>
              <p className="mt-0.5 text-lg font-bold text-[#0F888D]">
                {formatLitres(suggestedMl)} per day
              </p>
            </div>

            <div className="pt-1">
              <Button type="submit" variant="primary" disabled={savingProfile}>
                {savingProfile ? 'Saving...' : 'Save changes'}
              </Button>
            </div>
          </form>
        </Card>

        {/* Right Column: Caregiver & Notification Channels (Wireframe 10) */}
        <form onSubmit={handleCaregiverSave} noValidate className="flex flex-col gap-5 lg:col-span-6">
          <Card className="p-6">
            <h2 className="text-base font-bold text-[#1B365D]">Caregiver (optional)</h2>
            <div className="mt-4">
              <ToggleSwitch
                id="caregiver-toggle"
                checked={caregiver.notifyEnabled}
                onChange={(val) => setCaregiver((p) => ({ ...p, notifyEnabled: val }))}
                label="Notify my caregiver"
              />
            </div>

            <div className="mt-5 flex flex-col gap-4">
              <FormField
                label="Caregiver name"
                htmlFor="cg-name"
                error={caregiverErrors.name}
                required={caregiver.notifyEnabled}
              >
                <input
                  id="cg-name"
                  type="text"
                  placeholder="e.g. Rafiq Rahman"
                  value={caregiver.name}
                  onChange={(e) => {
                    setCaregiver((p) => ({ ...p, name: e.target.value }));
                    if (caregiverErrors.name) setCaregiverErrors((p) => ({ ...p, name: '' }));
                  }}
                  className={inputClass(Boolean(caregiverErrors.name))}
                />
              </FormField>

              <FormField
                label="Caregiver email"
                htmlFor="cg-email"
                error={caregiverErrors.email}
                required={caregiver.notifyEnabled}
              >
                <input
                  id="cg-email"
                  type="email"
                  placeholder="caregiver@example.com"
                  value={caregiver.email}
                  onChange={(e) => {
                    setCaregiver((p) => ({ ...p, email: e.target.value }));
                    if (caregiverErrors.email) setCaregiverErrors((p) => ({ ...p, email: '' }));
                  }}
                  className={inputClass(Boolean(caregiverErrors.email))}
                />
              </FormField>

              <FormField label="Alert after" htmlFor="cg-threshold">
                <select
                  id="cg-threshold"
                  value={caregiver.threshold}
                  onChange={(e) =>
                    setCaregiver((p) => ({ ...p, threshold: Number(e.target.value) }))
                  }
                  className={inputClass(false)}
                >
                  {[2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n} missed doses in a row
                    </option>
                  ))}
                </select>
              </FormField>
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="text-base font-bold text-[#1B365D]">Notification channels</h2>
            <div className="mt-4 flex flex-col gap-3">
              {[
                { key: 'inApp', label: 'In-app' },
                { key: 'webPush', label: 'Web push' },
                { key: 'email', label: 'Email' },
              ].map((ch) => (
                <label
                  key={ch.key}
                  className="flex cursor-pointer items-center gap-3 text-sm font-medium text-[#222222]"
                >
                  <input
                    type="checkbox"
                    checked={channels[ch.key]}
                    onChange={(e) =>
                      setChannels((prev) => ({ ...prev, [ch.key]: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-[#CBD5E1] accent-[#0F888D]"
                  />
                  <span>{ch.label}</span>
                </label>
              ))}
            </div>
            <div className="mt-5 flex justify-end">
              <Button type="submit" variant="primary" disabled={savingCaregiver}>
                {savingCaregiver ? 'Saving...' : 'Save'}
              </Button>
            </div>
          </Card>
        </form>
      </div>
    </div>
  );
}

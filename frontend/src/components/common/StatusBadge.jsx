import React from 'react';

const STATUS_MAP = {
  TAKEN: { bg: 'bg-[#E7F6EC]', text: 'text-[#1E6F3F]', label: 'Taken' },
  Taken: { bg: 'bg-[#E7F6EC]', text: 'text-[#1E6F3F]', label: 'Taken' },
  ACTIVE: { bg: 'bg-[#E7F6EC]', text: 'text-[#1E6F3F]', label: 'Active' },
  Active: { bg: 'bg-[#E7F6EC]', text: 'text-[#1E6F3F]', label: 'Active' },
  Sent: { bg: 'bg-[#E7F6EC]', text: 'text-[#1E6F3F]', label: 'Sent' },
  UPCOMING: { bg: 'bg-[#FDF3DD]', text: 'text-[#966607]', label: 'Upcoming' },
  Due: { bg: 'bg-[#FDF3DD]', text: 'text-[#966607]', label: 'Due' },
  Next: { bg: 'bg-[#FDF3DD]', text: 'text-[#966607]', label: 'Next' },
  Medium: { bg: 'bg-[#FDF3DD]', text: 'text-[#966607]', label: 'Medium risk' },
  MISSED: { bg: 'bg-[#FBEAEA]', text: 'text-[#9E2D20]', label: 'Missed' },
  Missed: { bg: 'bg-[#FBEAEA]', text: 'text-[#9E2D20]', label: 'Missed' },
  High: { bg: 'bg-[#FBEAEA]', text: 'text-[#9E2D20]', label: 'High risk' },
  Low: { bg: 'bg-[#E7F6EC]', text: 'text-[#1E6F3F]', label: 'Low risk' },
  SKIPPED: { bg: 'bg-[#ECEFF3]', text: 'text-[#4B5563]', label: 'Skipped' },
  Skipped: { bg: 'bg-[#ECEFF3]', text: 'text-[#4B5563]', label: 'Skipped' },
  Paused: { bg: 'bg-[#ECEFF3]', text: 'text-[#4B5563]', label: 'Paused' },
  Off: { bg: 'bg-[#ECEFF3]', text: 'text-[#4B5563]', label: 'Off' },
  Planned: { bg: 'bg-[#ECEFF3]', text: 'text-[#4B5563]', label: 'Planned' },
  Dose: { bg: 'bg-[#E6F4F4]', text: 'text-[#0B6E72]', label: 'Dose reminder' },
  Water: { bg: 'bg-[#E6F4F4]', text: 'text-[#0B6E72]', label: 'Water reminder' },
  Caregiver: { bg: 'bg-[#FDF3DD]', text: 'text-[#966607]', label: 'Caregiver alert' },
  Admin: { bg: 'bg-[#E6F4F4]', text: 'text-[#0B6E72]', label: 'Admin' },
};

export function StatusBadge({ status, label, className = '' }) {
  const cfg = STATUS_MAP[status] || {
    bg: 'bg-[#ECEFF3]',
    text: 'text-[#4B5563]',
    label: status || 'Unknown',
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap ${cfg.bg} ${cfg.text} ${className}`}
    >
      {label || cfg.label}
    </span>
  );
}

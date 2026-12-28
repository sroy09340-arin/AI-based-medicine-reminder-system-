import React from 'react';

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  disabled = false,
  className = '',
  ...props
}) {
  const variants = {
    primary: 'bg-[#0F888D] text-white hover:bg-[#0B6E72] border border-transparent',
    secondary:
      'bg-white text-[#0F888D] border border-[#0F888D] hover:bg-[#E6F4F4]',
    neutral:
      'bg-white text-[#222222] border border-[#DCE3EB] hover:bg-[#F4F6F9]',
    danger:
      'bg-white text-[#C0392B] border border-[#C0392B] hover:bg-[#FBEAEA]',
    dangerSolid:
      'bg-[#C0392B] text-white border border-transparent hover:bg-[#A33023]',
    subtle:
      'bg-[#F4F6F9] text-[#1B365D] border border-transparent hover:bg-[#E6ECEF]',
  };

  const sizes = {
    sm: 'min-h-[38px] px-3.5 text-sm',
    md: 'min-h-[44px] px-5 text-sm',
    lg: 'min-h-[48px] px-6 text-base',
  };

  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg font-semibold transition disabled:cursor-not-allowed disabled:opacity-55 ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Card({ children, className = '', ...props }) {
  return (
    <div
      className={`rounded-xl border border-[#DCE3EB] bg-white p-5 shadow-[0_1px_2px_rgba(27,54,93,0.04)] ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function ToggleSwitch({ checked, onChange, label, id, disabled = false }) {
  return (
    <label
      htmlFor={id}
      className={`inline-flex items-center gap-3 select-none ${
        disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
      }`}
    >
      <span className="relative inline-flex h-7 w-12 shrink-0 items-center">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <span className="block h-7 w-12 rounded-full bg-[#CBD5E1] transition peer-checked:bg-[#0F888D] peer-focus-visible:ring-2 peer-focus-visible:ring-[#0F888D] peer-focus-visible:ring-offset-2" />
        <span className="pointer-events-none absolute left-1 h-5 w-5 rounded-full bg-white shadow-sm transition peer-checked:translate-x-5" />
      </span>
      {label && <span className="text-sm font-medium text-[#222222]">{label}</span>}
    </label>
  );
}

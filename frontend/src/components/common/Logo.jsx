import React from 'react';
import { Plus } from 'lucide-react';

export function Logo({ compact = false }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0F888D] text-white shadow-xs">
        <Plus className="h-5 w-5 stroke-[2.8]" />
      </span>
      {!compact && (
        <span className="text-lg font-bold tracking-tight text-[#1B365D]">
          MediRemind
        </span>
      )}
    </span>
  );
}

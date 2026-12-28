import React, { createContext, useCallback, useContext, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';

const ConfirmContext = createContext(null);

export function ConfirmProvider({ children }) {
  const [dialog, setDialog] = useState(null);

  const confirm = useCallback(
    ({
      title = 'Confirm action',
      message = 'Are you sure you want to continue?',
      confirmLabel = 'Confirm',
      cancelLabel = 'Cancel',
      variant = 'danger',
    }) => {
      return new Promise((resolve) => {
        setDialog({ title, message, confirmLabel, cancelLabel, variant, resolve });
      });
    },
    []
  );

  const handleClose = (result) => {
    if (dialog) dialog.resolve(result);
    setDialog(null);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {dialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B365D]/40 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
        >
          <div className="animate-fade-in w-full max-w-md rounded-2xl border border-[#DCE3EB] bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  dialog.variant === 'danger'
                    ? 'bg-[#FBEAEA] text-[#C0392B]'
                    : 'bg-[#E6F4F4] text-[#0F888D]'
                }`}
              >
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <h2
                  id="confirm-dialog-title"
                  className="text-base font-bold text-[#1B365D]"
                >
                  {dialog.title}
                </h2>
                <p className="mt-1.5 text-sm text-[#5C6675]">{dialog.message}</p>
              </div>
              <button
                type="button"
                onClick={() => handleClose(false)}
                className="rounded-lg p-1 text-[#5C6675] hover:bg-[#F4F6F9]"
                aria-label="Close dialog"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => handleClose(false)}
                className="min-h-[44px] rounded-lg border border-[#DCE3EB] bg-white px-4 text-sm font-medium text-[#222222] transition hover:bg-[#F4F6F9]"
              >
                {dialog.cancelLabel}
              </button>
              <button
                type="button"
                onClick={() => handleClose(true)}
                className={`min-h-[44px] rounded-lg px-4 text-sm font-semibold text-white transition ${
                  dialog.variant === 'danger'
                    ? 'bg-[#C0392B] hover:bg-[#A33023]'
                    : 'bg-[#0F888D] hover:bg-[#0B6E72]'
                }`}
              >
                {dialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm must be used inside ConfirmProvider');
  return ctx;
}

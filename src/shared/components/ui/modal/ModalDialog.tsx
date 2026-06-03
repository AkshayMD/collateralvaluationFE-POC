import * as React from 'react';

import { cn } from '@/shared/lib/utils';
import '@/components/shared/SharedDialogs.css';

export type ModalDialogProps = {
  /** When false, nothing is rendered (parent typically unmounts when done). */
  open: boolean;
  onClose: () => void;
  /** Extra classes on the inner panel (e.g. width). `shad-modal` is always applied. */
  className?: string;
  children: React.ReactNode;
};

/**
 * App-standard modal: dimmed full-screen overlay + centered panel (SharedDialogs `shad-modal*`).
 */
export function ModalDialog({ open, onClose, className, children }: ModalDialogProps) {
  if (!open) return null;

  return (
    <div className="shad-modal-overlay" onClick={onClose} role="presentation" aria-hidden="true">
      <div
        className={cn('shad-modal', className)}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {children}
      </div>
    </div>
  );
}

// src/hooks/useToast.ts
// Global toast notification system — replaces all window.alert() calls.
// Usage:
//   const { toast } = useToast();
//   toast.success('Evidence saved!');
//   toast.error('Failed to save');
//   toast.info('Copied to clipboard');
//   toast.warning('No items found');

import { useCallback } from 'react';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastMessage {
  id: string;
  type: ToastType;
  message: string;
  duration?: number;
}

// Global event bus — no React context needed
const TOAST_EVENT = 'compass-toast';

export function dispatchToast(type: ToastType, message: string, duration = 3500): void {
  const event = new CustomEvent<ToastMessage>(TOAST_EVENT, {
    detail: {
      id: `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type,
      message,
      duration
    }
  });
  window.dispatchEvent(event);
}

export function useToast() {
  const success = useCallback((msg: string, duration?: number) => dispatchToast('success', msg, duration), []);
  const error   = useCallback((msg: string, duration?: number) => dispatchToast('error',   msg, duration ?? 5000), []);
  const info    = useCallback((msg: string, duration?: number) => dispatchToast('info',    msg, duration), []);
  const warning = useCallback((msg: string, duration?: number) => dispatchToast('warning', msg, duration), []);

  return { toast: { success, error, info, warning } };
}

import { useState, useEffect } from 'react';
import { X, CheckCircle2, AlertCircle, Info, AlertTriangle } from 'lucide-react';
import { ToastMessage } from '../hooks/useToast';

const ICONS = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
  warning: AlertTriangle,
};

const COLOURS = {
  success: { bg: '#16a34a', border: '#15803d', text: '#ffffff' },
  error:   { bg: '#dc2626', border: '#b91c1c', text: '#ffffff' },
  info:    { bg: '#2563eb', border: '#1d4ed8', text: '#ffffff' },
  warning: { bg: '#d97706', border: '#b45309', text: '#ffffff' },
};

export default function ToastContainer() {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const handler = (e: Event) => {
      const toast = (e as CustomEvent<ToastMessage>).detail;
      setToasts(prev => [...prev.slice(-4), toast]);
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== toast.id));
      }, toast.duration ?? 3500);
    };
    window.addEventListener('compass-toast', handler);
    return () => window.removeEventListener('compass-toast', handler);
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '24px',
        right: '24px',
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        maxWidth: '380px',
        width: '100%',
        pointerEvents: 'none',
      }}
    >
      {toasts.map(toast => {
        const Icon = ICONS[toast.type];
        const colours = COLOURS[toast.type];
        return (
          <div
            key={toast.id}
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
              padding: '12px 16px',
              borderRadius: '12px',
              backgroundColor: colours.bg,
              border: `1px solid ${colours.border}`,
              color: colours.text,
              boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
              pointerEvents: 'all',
              animation: 'fadeIn 0.2s ease-out',
            }}
          >
            <Icon style={{ width: 18, height: 18, flexShrink: 0, marginTop: 1 }} />
            <span style={{ fontSize: '13px', fontWeight: 500, lineHeight: 1.5, flex: 1 }}>
              {toast.message}
            </span>
            <button
              onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
              style={{
                background: 'none',
                border: 'none',
                color: colours.text,
                cursor: 'pointer',
                opacity: 0.7,
                padding: 0,
                flexShrink: 0,
              }}
            >
              <X style={{ width: 14, height: 14 }} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

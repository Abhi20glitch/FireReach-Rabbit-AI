import { useState, useCallback } from 'react';

export interface ToastMsg { id: number; message: string; type: 'success' | 'error' | 'info'; }

let _addToast: ((msg: string, type?: ToastMsg['type']) => void) | null = null;

export function toast(msg: string, type: ToastMsg['type'] = 'info') {
  _addToast?.(msg, type);
}

export function ToastProvider() {
  const [toasts, setToasts] = useState<ToastMsg[]>([]);

  const add = useCallback((message: string, type: ToastMsg['type'] = 'info') => {
    const id = Date.now();
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);

  _addToast = add;

  return (
    <div className="toast-container">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.type}`}>{t.message}</div>
      ))}
    </div>
  );
}

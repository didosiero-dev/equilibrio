import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { CheckCircle2, Info, AlertTriangle } from 'lucide-react';

type ToastKind = 'success' | 'info' | 'warn';
interface ToastItem {
  id: number;
  message: string;
  kind: ToastKind;
}

const ToastContext = createContext<(message: string, kind?: ToastKind) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const notify = useCallback((message: string, kind: ToastKind = 'info') => {
    const id = Date.now() + Math.random();
    setItems((prev) => [...prev, { id, message, kind }]);
    setTimeout(() => setItems((prev) => prev.filter((t) => t.id !== id)), 3200);
  }, []);

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-3 z-[60] flex flex-col items-center gap-2 px-4" aria-live="polite">
        {items.map((t) => {
          const Icon = t.kind === 'success' ? CheckCircle2 : t.kind === 'warn' ? AlertTriangle : Info;
          const tone =
            t.kind === 'success' ? 'text-success' : t.kind === 'warn' ? 'text-warn' : 'text-primary';
          return (
            <div
              key={t.id}
              className="pointer-events-auto flex w-full max-w-md items-start gap-2.5 rounded-xl border border-border bg-surface px-4 py-3 shadow-card animate-slide-up"
            >
              <Icon size={20} className={`mt-0.5 shrink-0 ${tone}`} aria-hidden />
              <p className="text-sm text-ink">{t.message}</p>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

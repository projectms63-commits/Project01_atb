import { createContext, useContext, useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { toastVariant } from '../animations/variants';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = 'success', duration = 3800) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      if (duration > 0) {
        setTimeout(() => dismiss(id), duration);
      }
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ showToast, dismiss }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none"
      >
        <AnimatePresence>
          {toasts.map((t) => {
            const Icon =
              t.type === 'error' ? AlertCircle : t.type === 'info' ? Info : CheckCircle2;
            const style =
              t.type === 'error'
                ? 'bg-[#FFFEFC] border-rose-300 text-[#332C38]'
                : t.type === 'info'
                ? 'bg-[#FFFEFC] border-[#B9A3D6] text-[#332C38]'
                : 'bg-[#FFFEFC] border-[#B89A65] text-[#332C38]';
            const iconColor =
              t.type === 'error'
                ? 'text-rose-600'
                : t.type === 'info'
                ? 'text-[#9277B7]'
                : 'text-[#B89A65]';

            return (
              <motion.div
                key={t.id}
                variants={toastVariant}
                initial="initial"
                animate="animate"
                exit="exit"
                className={`pointer-events-auto flex items-start gap-3 px-4 py-3.5 rounded-xl border shadow-lg ${style}`}
              >
                <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${iconColor}`} />
                <p className="text-sm leading-snug flex-1">{t.message}</p>
                <button
                  type="button"
                  onClick={() => dismiss(t.id)}
                  aria-label="Close notification"
                  className="text-[#887F8E] hover:text-[#332C38] p-0.5"
                >
                  <X className="w-4 h-4" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

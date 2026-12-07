import type { ToastMessage } from './types'

const palette = {
  success: 'bg-slate-900 text-emerald-200 border-emerald-500/40',
  error: 'bg-rose-950 text-rose-200 border-rose-500/50',
  warning: 'bg-amber-950 text-amber-200 border-amber-500/50',
  info: 'bg-slate-900 text-blue-200 border-blue-500/40',
}

export function AdminToasts({ toasts }: { toasts: ToastMessage[] }) {
  return (
    <div className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex items-center gap-2.5 rounded-sm border px-4 py-3 text-xs font-semibold shadow-md transition-all duration-300 ${palette[toast.type]} ${toast.shown ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}
        >
          <span>{toast.message}</span>
        </div>
      ))}
    </div>
  )
}

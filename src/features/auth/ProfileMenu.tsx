import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ChevronDown, KeyRound, LogOut, Moon, Sun, UserCircle, X } from 'lucide-react'
import { logoutWithApi, updatePassword } from './loginApi'
import { useTheme } from '../theme/ThemeProvider'

interface ProfileMenuProps {
  name: string
  email: string
  role: string
  onSignOut: () => void
}

const itemClass =
  'flex w-full items-center gap-2 rounded-sm px-2.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-200 dark:hover:bg-slate-800'
const inputClass =
  'mt-1 w-full rounded-sm border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100'
const labelClass = 'block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400'

function UpdatePasswordDialog({ onClose }: { onClose: () => void }) {
  const [currentPassword, setCurrentPassword] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose, submitting])

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (submitting) return
    setError('')
    setSuccess('')
    if (!currentPassword || !password || !confirmation) {
      setError('All password fields are required.')
      return
    }
    if (password.length < 8) {
      setError('The new password must be at least 8 characters.')
      return
    }
    if (password !== confirmation) {
      setError('The new password and confirmation do not match.')
      return
    }
    if (password === currentPassword) {
      setError('The new password must be different from the current password.')
      return
    }
    setSubmitting(true)
    try {
      await updatePassword({ currentPassword, password, passwordConfirmation: confirmation })
      setCurrentPassword('')
      setPassword('')
      setConfirmation('')
      setSuccess('Password updated successfully.')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Your password could not be updated.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-slate-950/70 px-4 py-10 backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="update-password-title"
        className="w-full max-w-md rounded-none border border-slate-300 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-sm border border-slate-300 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              <KeyRound className="h-4 w-4" />
            </span>
            <div>
              <h2 id="update-password-title" className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                Update Password
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Account security</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close update password dialog"
            className="rounded-sm p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <label className={labelClass}>
            Current Password
            <input
              type="password"
              autoFocus
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              className={inputClass}
            />
          </label>
          <label className={labelClass}>
            New Password
            <input
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className={inputClass}
            />
          </label>
          <label className={labelClass}>
            Confirm New Password
            <input
              type="password"
              autoComplete="new-password"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              className={inputClass}
            />
          </label>

          {error && (
            <p className="rounded-sm border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
              {error}
            </p>
          )}
          {success && (
            <p className="rounded-sm border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
              {success}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-sm border border-slate-300 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {success ? 'Close' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-sm bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-60"
            >
              {submitting ? 'Updating…' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export function ProfileMenu({ name, email, role, onSignOut }: ProfileMenuProps) {
  const { theme, toggleTheme } = useTheme()
  const [open, setOpen] = useState(false)
  const [passwordOpen, setPasswordOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!open) return
    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) setOpen(false)
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  return (
    <>
      <div className="relative" ref={containerRef}>
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          aria-haspopup="menu"
          aria-expanded={open}
          className="flex items-center gap-2 rounded-sm px-2 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <UserCircle className="h-5 w-5 text-slate-500 dark:text-slate-400" />
          <span className="hidden max-w-40 truncate sm:inline">{name}</span>
          <ChevronDown className={`h-3.5 w-3.5 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>

        {open && (
          <div
            role="menu"
            className="absolute right-0 z-50 mt-1.5 w-64 rounded-sm border border-slate-300 bg-white p-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-900"
          >
            <div className="border-b border-slate-200 px-2.5 pt-1.5 pb-2.5 dark:border-slate-800">
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{name}</p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">{email}</p>
              <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">{role}</p>
            </div>

            <div className="py-1">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false)
                  setPasswordOpen(true)
                }}
                className={itemClass}
              >
                <KeyRound className="h-4 w-4" />
                <span>Update password</span>
              </button>
              <button type="button" role="menuitem" onClick={toggleTheme} className={itemClass}>
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                <span>{theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}</span>
              </button>
              <button
                type="button"
                role="menuitem"
                disabled={signingOut}
                onClick={async () => {
                  setSigningOut(true)
                  try {
                    await logoutWithApi()
                  } catch {
                  }
                  setOpen(false)
                  onSignOut()
                }}
                className={`${itemClass} text-rose-600 hover:bg-rose-50 disabled:opacity-60 dark:text-rose-400 dark:hover:bg-rose-950/40`}
              >
                <LogOut className="h-4 w-4" />
                <span>{signingOut ? 'Signing out…' : 'Sign out'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {passwordOpen && <UpdatePasswordDialog onClose={() => setPasswordOpen(false)} />}
    </>
  )
}

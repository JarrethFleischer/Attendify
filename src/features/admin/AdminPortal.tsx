import { useEffect } from 'react'
import { Navigate } from 'react-router-dom'
import { useSession } from '../auth/useSession'
import { useAdmin } from './AdminContext'
import { AdminShell } from './AdminShell'
import { AdminToasts } from './AdminToasts'

function AdminGate() {
  const session = useSession()
  const { toasts } = useAdmin()

  useEffect(() => {
    document.title = 'Attendify Admin'
  }, [])

  if (session?.role !== 'admin') return <Navigate to="/" replace />

  return (
    <div className="admin-console min-h-screen bg-slate-50 dark:bg-slate-950 font-sans text-slate-800 dark:text-slate-100 antialiased selection:bg-blue-500/30 selection:text-blue-200">
      <AdminToasts toasts={toasts} />
      <AdminShell />
    </div>
  )
}

export function AdminPortal() {
  return <AdminGate />
}

export function AdminIndexRedirect() {
  return <Navigate to="main" replace />
}

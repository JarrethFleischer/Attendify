import { useEffect } from 'react'
import { Navigate } from 'react-router-dom'
import { useSession } from '../auth/useSession'
import { StaffProvider, useStaff } from './StaffContext'
import { StaffShell } from './StaffShell'
import { StaffToasts } from './StaffToasts'

function StaffGate() {
  const session = useSession()
  const { toasts } = useStaff()

  useEffect(() => {
    document.title = 'Attendify Staff'
  }, [])

  if (session?.role !== 'staff') return <Navigate to="/" replace />

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans text-slate-800 dark:text-slate-100 antialiased selection:bg-blue-100 selection:text-blue-900">
      <StaffToasts toasts={toasts} />
      <StaffShell />
    </div>
  )
}

export function StaffPortal() {
  return (
    <StaffProvider>
      <StaffGate />
    </StaffProvider>
  )
}

export function StaffIndexRedirect() {
  return <Navigate to="main" replace />
}

import { Outlet } from 'react-router-dom'
import { Sidebar } from '../components/Sidebar'
import type { UserRole } from '../types'

type RoleLayoutProps = {
  role: UserRole
}

const roleLabels: Record<UserRole, string> = {
  admin: 'Admin workspace',
  hr: 'HR workspace',
  staff: 'Staff workspace',
}

export function RoleLayout({ role }: RoleLayoutProps) {
  return (
    <div className="app-shell">
      <Sidebar role={role} />
      <main className="main-content">
        <header className="topbar">
          <span>{roleLabels[role]}</span>
        </header>
        <div className="page-content">
          <Outlet />
        </div>
      </main>
    </div>
  )
}

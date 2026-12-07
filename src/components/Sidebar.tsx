import { NavLink } from 'react-router-dom'
import type { UserRole } from '../types'
import { ROUTE_PATHS } from '../routes/paths'

type SidebarProps = {
  role: UserRole
}

const navigation = {
  admin: [
    { label: 'Main page', to: ROUTE_PATHS.admin.main },
    { label: 'Employees', to: ROUTE_PATHS.admin.employees },
    { label: 'History', to: ROUTE_PATHS.admin.history },
    { label: 'Report', to: ROUTE_PATHS.admin.report },
  ],
  hr: [
    { label: 'Staff attendance', to: ROUTE_PATHS.hr.attendance },
    { label: 'Reports', to: ROUTE_PATHS.hr.reports },
  ],
  staff: [{ label: 'Check in', to: ROUTE_PATHS.staff.checkIn }],
} satisfies Record<UserRole, { label: string; to: string }[]>

const roleNames: Record<UserRole, string> = {
  admin: 'Administrator',
  hr: 'Human Resources',
  staff: 'Staff member',
}

export function Sidebar({ role }: SidebarProps) {
  return (
    <aside className="sidebar">
      <NavLink className="brand" to={ROUTE_PATHS.home}>
        <span className="brand-mark" aria-hidden="true">A</span>
        <span>Attendify</span>
      </NavLink>
      <div className="sidebar-section-label">WORKSPACE</div>
      <nav className="sidebar-nav" aria-label={`${roleNames[role]} navigation`}>
        {navigation[role].map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === ROUTE_PATHS.staff.checkIn}
            className={({ isActive }) => `sidebar-link${isActive ? ' is-active' : ''}`}
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-footer">
        <span className="avatar" aria-hidden="true">{roleNames[role][0]}</span>
        <span>
          <strong>{roleNames[role]}</strong>
        </span>
      </div>
    </aside>
  )
}

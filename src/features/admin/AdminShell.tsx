import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { clearSession } from '../auth/session'
import { useSession } from '../auth/useSession'
import { ProfileMenu } from '../auth/ProfileMenu'
import { ROUTE_PATHS } from '../../routes/paths'
import { useAdmin } from './AdminContext'

const navItems = [
  { label: 'Attendance', to: ROUTE_PATHS.admin.main },
  { label: 'Employees', to: ROUTE_PATHS.admin.employees },
  { label: 'History', to: ROUTE_PATHS.admin.history },
  { label: 'Report', to: ROUTE_PATHS.admin.report },
  { label: 'Leave', to: ROUTE_PATHS.admin.leave },
]

const navBase = 'flex h-14 items-center border-b-2 px-3 text-xs font-semibold uppercase tracking-wide transition-colors'
const desktopActive = `${navBase} border-blue-600 text-blue-700 dark:border-blue-400 dark:text-blue-300`
const desktopIdle = `${navBase} border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white`
const mobileBase = 'shrink-0 border-b-2 px-3 py-2 text-[11px] font-semibold uppercase tracking-wide transition-colors'
const mobileActive = `${mobileBase} border-blue-600 text-blue-700 dark:border-blue-400 dark:text-blue-300`
const mobileIdle = `${mobileBase} border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white`

export function AdminShell() {
  const { admin, logout } = useAdmin()
  const session = useSession()
  const navigate = useNavigate()
  const location = useLocation()
  const isMapPage = location.pathname === ROUTE_PATHS.admin.main

  function signOut() {
    clearSession()
    logout()
    navigate('/')
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-14 items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <img src="/icon.svg" alt="Attendify Logo" className="h-6 w-6 object-contain" />
              <span className="text-base font-semibold tracking-tight text-slate-900 dark:text-white">Attendify</span>
            </div>

            <nav className="hidden h-14 items-stretch lg:flex" aria-label="Admin navigation">
              {navItems.map((item) => (
                <NavLink key={item.to} to={item.to} className={({ isActive }) => (isActive ? desktopActive : desktopIdle)}>
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <ProfileMenu name={session?.name || admin.name} email={session?.email || admin.email} role={session?.jobTitle || admin.role} onSignOut={signOut} />
          </div>
        </div>

        <div className="flex items-center gap-0 overflow-x-auto border-t border-slate-200 px-3 lg:hidden dark:border-slate-800">
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => (isActive ? mobileActive : mobileIdle)}>
              {item.label}
            </NavLink>
          ))}
        </div>
      </header>

      <main className={isMapPage ? 'relative flex-1' : 'mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6 lg:px-8'}>
        <Outlet />
      </main>
    </div>
  )
}

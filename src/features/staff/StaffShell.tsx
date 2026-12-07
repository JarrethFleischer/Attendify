import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { clearSession } from '../auth/session'
import { ProfileMenu } from '../auth/ProfileMenu'
import { ROUTE_PATHS } from '../../routes/paths'
import { useStaff } from './StaffContext'

const navItems = [
  { label: 'Attendance', to: ROUTE_PATHS.staff.checkIn },
  { label: 'History', to: ROUTE_PATHS.staff.history },
  { label: 'Leave', to: ROUTE_PATHS.staff.leave },
]

const navBase = 'flex h-14 items-center border-b-2 px-3 text-xs font-semibold uppercase tracking-wide transition-colors'
const desktopActive = `${navBase} border-blue-600 text-blue-700 dark:border-blue-400 dark:text-blue-300`
const desktopIdle = `${navBase} border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white`
const mobileBase = 'flex flex-1 items-center justify-center border-b-2 px-3 py-2 text-[11px] font-semibold uppercase tracking-wide transition-colors'
const mobileActive = `${mobileBase} border-blue-600 text-blue-700 dark:border-blue-400 dark:text-blue-300`
const mobileIdle = `${mobileBase} border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white`

export function StaffShell() {
  const { staff, logout } = useStaff()
  const navigate = useNavigate()
  const location = useLocation()
  const isMapPage = location.pathname === ROUTE_PATHS.staff.checkIn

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

            <nav className="hidden h-14 items-stretch md:flex" aria-label="Staff navigation">
              {navItems.map((item) => (
                <NavLink key={item.to} to={item.to} className={({ isActive }) => (isActive ? desktopActive : desktopIdle)}>
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <ProfileMenu name={staff.name} email={staff.email} role={`${staff.role} · ${staff.department}`} onSignOut={signOut} />
          </div>
        </div>

        <div className="flex items-center border-t border-slate-200 px-3 md:hidden dark:border-slate-800">
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => (isActive ? mobileActive : mobileIdle)}>
              {item.label}
            </NavLink>
          ))}
        </div>
      </header>

      <main className={isMapPage ? 'relative flex-1' : 'mx-auto w-full max-w-6xl flex-1 px-4 py-5 sm:px-6 lg:px-8'}>
        <Outlet />
      </main>
    </div>
  )
}

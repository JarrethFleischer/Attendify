import { Navigate, createBrowserRouter } from 'react-router-dom'
import { AdminEmployeesView } from '../features/admin/AdminEmployeesView'
import { AdminHistoryView } from '../features/admin/AdminHistoryView'
import { AdminMainView } from '../features/admin/AdminMainView'
import { AdminIndexRedirect, AdminPortal } from '../features/admin/AdminPortal'
import { AdminReportView } from '../features/admin/AdminReportView'
import { AdminLeaveView } from '../features/admin/AdminLeaveView'
import { RoleLayout } from '../layouts/RoleLayout'
import { LoginPage } from '../features/auth/LoginPage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { AttendancePage } from '../pages/hr/AttendancePage'
import { ReportsPage } from '../pages/hr/ReportsPage'
import { StaffHistoryView } from '../features/staff/StaffHistoryView'
import { StaffLeaveView } from '../features/staff/StaffLeaveView'
import { StaffMainView } from '../features/staff/StaffMainView'
import { StaffIndexRedirect, StaffPortal } from '../features/staff/StaffPortal'
import { ROUTE_PATHS } from './paths'

export const router = createBrowserRouter([
  { path: ROUTE_PATHS.home, element: <LoginPage /> },
  {
    path: ROUTE_PATHS.admin.root,
    element: <AdminPortal />,
    children: [
      { index: true, element: <AdminIndexRedirect /> },
      { path: 'main', element: <AdminMainView /> },
      { path: 'employees', element: <AdminEmployeesView /> },
      { path: 'history', element: <AdminHistoryView /> },
      { path: 'report', element: <AdminReportView /> },
      { path: 'leave', element: <AdminLeaveView /> },
    ],
  },
  {
    path: ROUTE_PATHS.hr.root,
    element: <RoleLayout role="hr" />,
    children: [
      { index: true, element: <Navigate to={ROUTE_PATHS.hr.attendance} replace /> },
      { path: 'attendance', element: <AttendancePage /> },
      { path: 'reports', element: <ReportsPage /> },
    ],
  },
  {
    path: ROUTE_PATHS.staff.root,
    element: <StaffPortal />,
    children: [
      { index: true, element: <StaffIndexRedirect /> },
      { path: 'main', element: <StaffMainView /> },
      { path: 'history', element: <StaffHistoryView /> },
      { path: 'leave', element: <StaffLeaveView /> },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
])

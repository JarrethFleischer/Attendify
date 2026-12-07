export const ROUTE_PATHS = {
  home: '/',
  admin: {
    root: '/admin',
    main: '/admin/main',
    employees: '/admin/employees',
    history: '/admin/history',
    report: '/admin/report',
    leave: '/admin/leave',
  },
  hr: {
    root: '/hr',
    attendance: '/hr/attendance',
    reports: '/hr/reports',
  },
  staff: {
    root: '/staff',
    checkIn: '/staff/main',
    history: '/staff/history',
    leave: '/staff/leave',
  },
} as const

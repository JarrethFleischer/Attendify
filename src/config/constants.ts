const trimTrailingSlashes = (value: string | undefined) => value?.replace(/\/+$/, '') ?? ''

export const APP_CONFIG = {
  api: {
    baseUrl: trimTrailingSlashes(import.meta.env.VITE_API_BASE_URL) || 'https://api.attendify.lol',
    endpoints: {
      auth: {
        login: '/api/login',
        logout: '/api/logout',
        me: '/api/me',
        updatePassword: '/api/update-password',
      },
      attendance: {
        list: '/attendance',
        history: '/api/attendance/history',
        today: '/api/attendance/today',
        chart: '/api/attendance/chart',
        admin: '/api/admin/attendances',
        checkIn: '/api/attendance/check-in',
        checkOut: '/api/attendance/check-out',
        reports: '/api/admin/reports/attendance',
      },
      offices: {
        list: '/api/admin/offices',
        create: '/api/admin/offices',
        get: (id: number) => `/api/admin/offices/${id}`,
        update: (id: number) => `/api/admin/offices/${id}`,
        delete: (id: number) => `/api/admin/offices/${id}`,
        employees: '/api/admin/employees',
      },
      boundaries: {
        list: '/boundaries',
        create: '/boundaries',
        update: (id: string) => `/boundaries/${id}`,
      },
      workHours: {
        list: '/work-hours',
        update: (id: string) => `/work-hours/${id}`,
      },
      staff: {
        list: '/staff',
      },
      employees: {
        list: '/api/admin/employees',
        staff: '/api/admin/staff',
        updateStaff: (id: number) => `/api/admin/staff/${id}`,
        register: '/api/employees/register',
        updateProfile: '/api/update-profile',
        deactivate: (id: number) => `/api/admin/users/${id}/deactivate`,
      },
      departments: {
        list: '/api/admin/departments',
        create: '/api/admin/departments',
        get: (id: number) => `/api/admin/departments/${id}`,
        update: (id: number) => `/api/admin/departments/${id}`,
        delete: (id: number) => `/api/admin/departments/${id}`,
      },
      leaves: {
        list: '/api/admin/leaves',
        options: '/api/leave-options',
        create: '/api/leaves',
        mine: '/api/leaves',
        update: (id: number) => `/api/leaves/${id}`,
        delete: (id: number) => `/api/leaves/${id}`,
        review: (id: number) => `/api/admin/leaves/${id}/review`,
        forEmployee: (employeeId: number) => `/api/admin/employees/${employeeId}/leaves`,
        report: '/api/admin/reports/leave',
      },
    },
  },
  mapbox: {
    accessToken: import.meta.env.VITE_MAPBOX_TOKEN ?? '',
    styleUrl: import.meta.env.VITE_MAPBOX_STYLE_URL ?? '',
    fallbackStyleUrl: import.meta.env.VITE_MAPBOX_FALLBACK_STYLE_URL ?? 'mapbox://styles/mapbox/streets-v12',
  },
  externalLinks: {
    mapbox: 'https://www.mapbox.com/',
  },
} as const

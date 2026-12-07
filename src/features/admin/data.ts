import type { AdminProfile, AttendanceLog, Employee, GpsReading, LeaveRequest, TodayShift } from './types'

export const STORAGE_KEY = 'attendify_admin_console_v1'

export const HQ_COORDS = { lat: 2.9228809, lng: 101.6612704, radiusMeters: 100 }

export const DEPARTMENTS = [
  'IT Infrastructure',
  'Software Engineering',
  'Human Resources',
  'Finance & Admin',
  'Field Operations',
] as const

export const ADMIN_PROFILE: AdminProfile = {
  id: 'ADM-001',
  name: 'Nurul Aisyah',
  email: 'nurul.aisyah@attendify.my',
  role: 'HR & Operations Manager',
  department: 'Human Resources',
}

export const INSIDE_GPS: GpsReading = {
  lat: 2.92289,
  lng: 101.66125,
  accuracy: 7,
  distance: 15,
  isInside: true,
}

export const OUTSIDE_GPS: GpsReading = {
  lat: 2.9255,
  lng: 101.6645,
  accuracy: 13,
  distance: 320,
  isInside: false,
}

export const EMPTY_SHIFT: TodayShift = {
  activeLogId: null,
  clockedIn: false,
  clockedOut: false,
  clockInTimestamp: null,
  clockInTimeStr: null,
  clockOutTimeStr: null,
  coordsStr: null,
  punctuality: null,
}

export const DEFAULT_EMPLOYEES: Employee[] = [
  { id: 'EMP-101', name: 'Hafiz Zulkifli', department: 'Software Engineering', role: 'Senior Backend Dev', email: 'hafiz.z@attendify.my', phone: '+60 13-812 4401', status: 'Active', joined: '2024-02-12' },
  { id: 'EMP-102', name: 'Melissa Wong', department: 'Finance & Admin', role: 'Payroll Specialist', email: 'melissa.w@attendify.my', phone: '+60 16-830 9912', status: 'Active', joined: '2024-05-19' },
  { id: 'EMP-103', name: 'Darren Liew', department: 'Field Operations', role: 'Site Supervisor', email: 'darren.l@attendify.my', phone: '+60 19-880 3310', status: 'Active', joined: '2023-11-04' },
  { id: 'EMP-104', name: 'Ahmad Danial', department: 'IT Infrastructure', role: 'Network Technician', email: 'ahmad.danial@attendify.my', phone: '+60 12-845 7720', status: 'Active', joined: '2025-01-15' },
  { id: 'EMP-105', name: 'Farah Nabila', department: 'Human Resources', role: 'HR Coordinator', email: 'farah.n@attendify.my', phone: '+60 11-2604 8812', status: 'On Leave', joined: '2024-08-22' },
  { id: 'EMP-106', name: 'Kevin Tan', department: 'Software Engineering', role: 'Frontend Engineer', email: 'kevin.t@attendify.my', phone: '+60 14-671 2290', status: 'Active', joined: '2025-03-03' },
]

export const DEFAULT_ADMIN_LOGS: AttendanceLog[] = [
  { id: 9004, staffId: 'ADM-001', name: 'Nurul Aisyah', department: 'Human Resources', date: '2026-11-21', displayDate: 'Sat, 21 Nov 2026', clockIn: '08:12 AM', clockOut: '05:40 PM', duration: '9h 28m', durationHours: 9.47, coords: '2.9229° N, 101.6613° E (14m)', punctuality: 'On Time', shiftState: 'Completed' },
  { id: 9003, staffId: 'ADM-001', name: 'Nurul Aisyah', department: 'Human Resources', date: '2026-11-20', displayDate: 'Fri, 20 Nov 2026', clockIn: '08:19 AM', clockOut: '05:35 PM', duration: '9h 16m', durationHours: 9.27, coords: '2.9229° N, 101.6613° E (17m)', punctuality: 'On Time', shiftState: 'Completed' },
  { id: 9002, staffId: 'ADM-001', name: 'Nurul Aisyah', department: 'Human Resources', date: '2026-11-19', displayDate: 'Thu, 19 Nov 2026', clockIn: '08:36 AM', clockOut: '05:48 PM', duration: '9h 12m', durationHours: 9.2, coords: '2.9229° N, 101.6613° E (22m)', punctuality: 'Late', shiftState: 'Completed' },
  { id: 9001, staffId: 'ADM-001', name: 'Nurul Aisyah', department: 'Human Resources', date: '2026-11-18', displayDate: 'Wed, 18 Nov 2026', clockIn: '08:10 AM', clockOut: '05:31 PM', duration: '9h 21m', durationHours: 9.35, coords: '2.9229° N, 101.6613° E (12m)', punctuality: 'On Time', shiftState: 'Completed' },
]

export const DEFAULT_EMPLOYEE_LOGS: AttendanceLog[] = [
  { id: 5010, staffId: 'EMP-101', name: 'Hafiz Zulkifli', department: 'Software Engineering', date: '2026-11-21', displayDate: 'Sat, 21 Nov 2026', clockIn: '08:21 AM', clockOut: '05:33 PM', duration: '9h 12m', durationHours: 9.2, coords: '2.9229° N, 101.6613° E (19m)', punctuality: 'On Time', shiftState: 'Completed' },
  { id: 5009, staffId: 'EMP-102', name: 'Melissa Wong', department: 'Finance & Admin', date: '2026-11-21', displayDate: 'Sat, 21 Nov 2026', clockIn: '08:14 AM', clockOut: '05:30 PM', duration: '9h 16m', durationHours: 9.27, coords: '2.9229° N, 101.6613° E (11m)', punctuality: 'On Time', shiftState: 'Completed' },
  { id: 5008, staffId: 'EMP-103', name: 'Darren Liew', department: 'Field Operations', date: '2026-11-21', displayDate: 'Sat, 21 Nov 2026', clockIn: '08:45 AM', clockOut: '05:50 PM', duration: '9h 05m', durationHours: 9.08, coords: '2.9229° N, 101.6613° E (34m)', punctuality: 'Late', shiftState: 'Completed' },
  { id: 5007, staffId: 'EMP-104', name: 'Ahmad Danial', department: 'IT Infrastructure', date: '2026-11-21', displayDate: 'Sat, 21 Nov 2026', clockIn: '08:18 AM', clockOut: '05:34 PM', duration: '9h 16m', durationHours: 9.27, coords: '2.9229° N, 101.6613° E (16m)', punctuality: 'On Time', shiftState: 'Completed' },
  { id: 5006, staffId: 'EMP-106', name: 'Kevin Tan', department: 'Software Engineering', date: '2026-11-21', displayDate: 'Sat, 21 Nov 2026', clockIn: '08:28 AM', clockOut: '05:36 PM', duration: '9h 08m', durationHours: 9.13, coords: '2.9229° N, 101.6613° E (23m)', punctuality: 'On Time', shiftState: 'Completed' },
  { id: 5005, staffId: 'EMP-101', name: 'Hafiz Zulkifli', department: 'Software Engineering', date: '2026-11-20', displayDate: 'Fri, 20 Nov 2026', clockIn: '08:39 AM', clockOut: '05:41 PM', duration: '9h 02m', durationHours: 9.03, coords: '2.9229° N, 101.6613° E (27m)', punctuality: 'Late', shiftState: 'Completed' },
  { id: 5004, staffId: 'EMP-102', name: 'Melissa Wong', department: 'Finance & Admin', date: '2026-11-20', displayDate: 'Fri, 20 Nov 2026', clockIn: '08:16 AM', clockOut: '05:32 PM', duration: '9h 16m', durationHours: 9.27, coords: '2.9229° N, 101.6613° E (15m)', punctuality: 'On Time', shiftState: 'Completed' },
  { id: 5003, staffId: 'EMP-104', name: 'Ahmad Danial', department: 'IT Infrastructure', date: '2026-11-20', displayDate: 'Fri, 20 Nov 2026', clockIn: '08:24 AM', clockOut: '05:31 PM', duration: '9h 07m', durationHours: 9.12, coords: '2.9229° N, 101.6613° E (21m)', punctuality: 'On Time', shiftState: 'Completed' },
  { id: 5002, staffId: 'EMP-103', name: 'Darren Liew', department: 'Field Operations', date: '2026-11-19', displayDate: 'Thu, 19 Nov 2026', clockIn: '08:22 AM', clockOut: '05:35 PM', duration: '9h 13m', durationHours: 9.22, coords: '2.9229° N, 101.6613° E (18m)', punctuality: 'On Time', shiftState: 'Completed' },
  { id: 5001, staffId: 'EMP-106', name: 'Kevin Tan', department: 'Software Engineering', date: '2026-11-19', displayDate: 'Thu, 19 Nov 2026', clockIn: '08:48 AM', clockOut: '05:52 PM', duration: '9h 04m', durationHours: 9.07, coords: '2.9229° N, 101.6613° E (31m)', punctuality: 'Late', shiftState: 'Completed' },
]

export const DEFAULT_LEAVE_REQUESTS: LeaveRequest[] = [
  { id: 1, employeeId: 'EMP-101', name: 'Hafiz Zulkifli', department: 'Software Engineering', days: 1, startDate: '2026-11-21', endDate: '2026-11-21', type: 'Annual Leave', status: 'Pending', appliedDate: '2026-11-21', reason: 'Family visit in Kota Kinabalu.' },
  { id: 2, employeeId: 'EMP-102', name: 'Melissa Wong', department: 'Finance & Admin', days: 1, startDate: '2026-11-21', endDate: '2026-11-21', type: 'Annual Leave', status: 'Pending', appliedDate: '2026-11-21', reason: 'Personal errand during office hours.' },
  { id: 3, employeeId: 'EMP-103', name: 'Darren Liew', department: 'Field Operations', days: 1, startDate: '2026-11-21', endDate: '2026-11-21', type: 'Sick Leave', status: 'Pending', appliedDate: '2026-11-21', reason: 'Follow up medical checkup with doctors.' },
  { id: 4, employeeId: 'EMP-104', name: 'Ahmad Danial', department: 'IT Infrastructure', days: 1, startDate: '2026-11-21', endDate: '2026-11-21', type: 'Annual Leave', status: 'Pending', appliedDate: '2026-11-21', reason: 'Attending a family event.' },
  { id: 5, employeeId: 'EMP-106', name: 'Kevin Tan', department: 'Software Engineering', days: 1, startDate: '2026-11-21', endDate: '2026-11-21', type: 'Annual Leave', status: 'Pending', appliedDate: '2026-11-21', reason: 'Moving house and settling in.' },
]

export function clone<T>(value: T): T {
  return structuredClone(value)
}

export function initials(name: string) {
  return name
    .split(' ')
    .map((part) => part[0] ?? '')
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

export function formatDuration(totalMins: number) {
  const hrs = Math.floor(totalMins / 60)
  const mins = totalMins % 60
  return `${hrs}h ${String(mins).padStart(2, '0')}m`
}

export function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number) {
  const earthRadius = 6371e3
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return Math.round(earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)))
}

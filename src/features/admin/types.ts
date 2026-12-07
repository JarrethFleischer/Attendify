export type Punctuality = 'On Time' | 'Late'
export type ShiftState = 'Active' | 'Completed'
export type EmployeeStatus = 'Active' | 'On Leave' | 'Inactive'
export type ToastType = 'success' | 'error' | 'warning' | 'info'
export type LeaveStatus = 'Pending' | 'Approved' | 'Rejected'

export interface AdminProfile {
  id: string
  name: string
  email: string
  role: string
  department: string
}

export interface Employee {
  id: string
  name: string
  department: string
  role: string
  email: string
  phone: string
  status: EmployeeStatus
  joined: string
}

export interface LeaveRequest {
  id: number
  employeeId: string
  name: string
  department: string
  days: number
  startDate: string
  endDate: string
  type: string
  status: LeaveStatus
  appliedDate: string
  reason: string
}

export interface AttendanceLog {
  id: number
  staffId: string
  name: string
  department: string
  date: string
  displayDate: string
  clockIn: string
  clockOut: string
  duration: string
  durationHours: number
  coords: string
  punctuality: Punctuality
  shiftState: ShiftState
}

export interface TodayShift {
  activeLogId: number | null
  clockedIn: boolean
  clockedOut: boolean
  clockInTimestamp: number | null
  clockInTimeStr: string | null
  clockOutTimeStr: string | null
  coordsStr: string | null
  punctuality: Punctuality | null
}

export interface GpsReading {
  lat: number
  lng: number
  accuracy: number
  distance: number
  isInside: boolean
}

export interface ToastMessage {
  id: number
  message: string
  type: ToastType
  shown: boolean
}

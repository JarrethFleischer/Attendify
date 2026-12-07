export type Punctuality = 'On Time' | 'Late'
export type ShiftState = 'Active' | 'Completed'
export type ToastType = 'success' | 'error' | 'warning' | 'info'
export type StaffView = 'main' | 'history'

export interface StaffProfile {
  id: string
  name: string
  email: string
  role: string
  department: string
}

export interface AttendanceLog {
  id: number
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

export type UserRole = 'admin' | 'hr' | 'staff'

export type AttendanceStatus = 'present' | 'late' | 'absent' | 'pending'

export interface User {
  id: string
  name: string
  email: string
  role: UserRole
}

export interface AttendanceRecord {
  id: string
  staffName: string
  date: string
  checkInTime: string | null
  checkOutTime: string | null
  status: AttendanceStatus
}

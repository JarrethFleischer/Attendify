import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  ADMIN_PROFILE,
  DEFAULT_ADMIN_LOGS,
  DEFAULT_EMPLOYEE_LOGS,
  DEFAULT_EMPLOYEES,
  DEFAULT_LEAVE_REQUESTS,
  EMPTY_SHIFT,
  HQ_COORDS,
  OUTSIDE_GPS,
  STORAGE_KEY,
  clone,
  formatDuration,
  haversineMeters,
} from './data'
import type { AttendanceLog, Employee, GpsReading, LeaveRequest, LeaveStatus, TodayShift, ToastMessage, ToastType } from './types'

interface PersistedAdminState {
  isAuthenticated?: boolean
  todayShift?: TodayShift
  employees?: Employee[]
  adminLogs?: AttendanceLog[]
  employeeLogs?: AttendanceLog[]
  leaveRequests?: LeaveRequest[]
}

interface AdminContextValue {
  isAuthenticated: boolean
  admin: typeof ADMIN_PROFILE
  gps: GpsReading
  todayShift: TodayShift
  employees: Employee[]
  adminLogs: AttendanceLog[]
  employeeLogs: AttendanceLog[]
  leaveRequests: LeaveRequest[]
  toasts: ToastMessage[]
  now: Date
  login: (adminId: string, welcomeMessage?: string) => void
  logout: () => void
  useRealBrowserGps: () => void
  clockIn: () => void
  clockOut: () => void
  saveEmployee: (employee: Employee, mode: 'add' | 'edit', originalId: string) => boolean
  deleteEmployee: (employeeId: string) => void
  addLeaveRequest: (request: Omit<LeaveRequest, 'id'>) => void
  updateLeaveStatus: (id: number, status: LeaveStatus) => void
  deleteLeaveRequest: (id: number) => void
  resetDemoData: () => void
  showToast: (message: string, type?: ToastType) => void
}

const AdminContext = createContext<AdminContextValue | null>(null)

function readPersisted(): PersistedAdminState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as PersistedAdminState
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}

export function AdminProvider({ children }: { children: ReactNode }) {
  const persisted = useMemo(() => readPersisted(), [])
  const [isAuthenticated, setIsAuthenticated] = useState(persisted?.isAuthenticated ?? false)
  const [gps, setGps] = useState<GpsReading>(OUTSIDE_GPS)
  const [todayShift, setTodayShift] = useState<TodayShift>(persisted?.todayShift ?? EMPTY_SHIFT)
  const [employees, setEmployees] = useState<Employee[]>(
    Array.isArray(persisted?.employees) ? persisted.employees : clone(DEFAULT_EMPLOYEES),
  )
  const [adminLogs, setAdminLogs] = useState<AttendanceLog[]>(
    Array.isArray(persisted?.adminLogs) ? persisted.adminLogs : clone(DEFAULT_ADMIN_LOGS),
  )
  const [employeeLogs, setEmployeeLogs] = useState<AttendanceLog[]>(
    Array.isArray(persisted?.employeeLogs) ? persisted.employeeLogs : clone(DEFAULT_EMPLOYEE_LOGS),
  )
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>(() => {
    const requests = Array.isArray(persisted?.leaveRequests) ? persisted.leaveRequests : clone(DEFAULT_LEAVE_REQUESTS)
    const directory = employees.length > 0 ? employees : DEFAULT_EMPLOYEES
    return requests.map((request) => ({
      ...request,
      employeeId: request.employeeId || directory.find((item) => item.name === request.name)?.id || '',
    }))
  })
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const [now, setNow] = useState(() => new Date())
  const gpsWatchRef = useRef<number | null>(null)
  const lastInsideRef = useRef<boolean | null>(null)

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ isAuthenticated, todayShift, employees, adminLogs, employeeLogs, leaveRequests }),
    )
  }, [adminLogs, employeeLogs, employees, isAuthenticated, leaveRequests, todayShift])

  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    const id = Date.now() + Math.random()
    setToasts((current) => [...current, { id, message, type, shown: false }])
    window.requestAnimationFrame(() => {
      setToasts((current) => current.map((toast) => (toast.id === id ? { ...toast, shown: true } : toast)))
    })
    window.setTimeout(() => {
      setToasts((current) => current.map((toast) => (toast.id === id ? { ...toast, shown: false } : toast)))
      window.setTimeout(() => {
        setToasts((current) => current.filter((toast) => toast.id !== id))
      }, 300)
    }, 3200)
  }, [])

  const login = useCallback(
    (adminId: string, welcomeMessage?: string) => {
      if (!adminId.trim()) {
        showToast('Please enter your Admin ID or Email.', 'error')
        return
      }
      setIsAuthenticated(true)
      showToast(welcomeMessage ?? `Signed in as ${ADMIN_PROFILE.name} (${ADMIN_PROFILE.id})`, 'success')
    },
    [showToast],
  )

  const logout = useCallback(() => {
    setIsAuthenticated(false)
    showToast('Signed out of Admin Console.', 'info')
  }, [showToast])

  const startGpsWatch = useCallback(() => {
    if (!navigator.geolocation) {
      showToast('Browser geolocation not supported. Use simulator toggles.', 'warning')
      return
    }
    if (gpsWatchRef.current != null) return
    showToast('Acquiring live GPS coordinates...', 'info')
    gpsWatchRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const lat = Number(position.coords.latitude.toFixed(6))
        const lng = Number(position.coords.longitude.toFixed(6))
        const accuracy = Math.round(position.coords.accuracy || 10)
        const distance = haversineMeters(lat, lng, HQ_COORDS.lat, HQ_COORDS.lng)
        const isInside = distance <= HQ_COORDS.radiusMeters
        setGps({ lat, lng, accuracy, distance, isInside })
        if (lastInsideRef.current === null) {
          showToast(
            isInside ? `Live GPS: Inside Zone (${distance}m from HQ)` : `Live GPS: Outside Geofence (${distance}m from HQ)`,
            isInside ? 'success' : 'warning',
          )
        } else if (lastInsideRef.current !== isInside) {
          showToast(
            isInside ? `Entered office zone (${distance}m from HQ)` : `Left office zone (${distance}m from HQ)`,
            isInside ? 'success' : 'warning',
          )
        }
        lastInsideRef.current = isInside
      },
      () => showToast('GPS permission unavailable. Enable location access to clock in.', 'warning'),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 },
    )
  }, [showToast])

  const useRealBrowserGps = useCallback(() => {
    startGpsWatch()
  }, [startGpsWatch])

  useEffect(() => {
    startGpsWatch()
    return () => {
      if (gpsWatchRef.current != null) {
        navigator.geolocation.clearWatch(gpsWatchRef.current)
        gpsWatchRef.current = null
      }
    }
  }, [startGpsWatch])

  const clockIn = useCallback(() => {
    if (todayShift.clockedIn) return
    if (!gps.isInside) {
      showToast('Clock-In blocked: You are outside the 100m HQ geofence.', 'error')
      return
    }
    const clockNow = new Date()
    const timeStr = clockNow.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    const isoDate = clockNow.toISOString().split('T')[0]
    const displayDate = clockNow.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
    const isLate = clockNow.getHours() > 8 || (clockNow.getHours() === 8 && clockNow.getMinutes() > 30)
    const punctuality = isLate ? 'Late' : 'On Time'
    const coordsStr = `${gps.lat.toFixed(4)}° N, ${gps.lng.toFixed(4)}° E (${gps.distance}m)`
    const logId = Date.now()

    setTodayShift({
      activeLogId: logId,
      clockedIn: true,
      clockedOut: false,
      clockInTimestamp: clockNow.getTime(),
      clockInTimeStr: timeStr,
      clockOutTimeStr: null,
      coordsStr,
      punctuality,
    })
    setAdminLogs((current) => [
      {
        id: logId,
        staffId: ADMIN_PROFILE.id,
        name: ADMIN_PROFILE.name,
        department: ADMIN_PROFILE.department,
        date: isoDate,
        displayDate,
        clockIn: timeStr,
        clockOut: '-- : --',
        duration: 'In Progress',
        durationHours: 0,
        coords: coordsStr,
        punctuality,
        shiftState: 'Active',
      },
      ...current,
    ])
    showToast(`Admin Clocked In at ${timeStr} (${punctuality})`, 'success')
  }, [gps, showToast, todayShift.clockedIn])

  const clockOut = useCallback(() => {
    if (!todayShift.clockedIn || todayShift.clockedOut || todayShift.activeLogId == null) return
    const clockNow = new Date()
    const timeStr = clockNow.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    const startTs = todayShift.clockInTimestamp ?? clockNow.getTime() - 3_600_000
    const totalMins = Math.floor(Math.max(60_000, clockNow.getTime() - startTs) / 60_000)
    const duration = formatDuration(totalMins)
    const durationHours = Number((totalMins / 60).toFixed(2))
    const activeLogId = todayShift.activeLogId

    setTodayShift((current) => ({ ...current, clockedOut: true, clockOutTimeStr: timeStr }))
    setAdminLogs((current) =>
      current.map((log) =>
        log.id === activeLogId ? { ...log, clockOut: timeStr, duration, durationHours, shiftState: 'Completed' } : log,
      ),
    )
    showToast(`Admin Clocked Out at ${timeStr} (${duration})`, 'success')
  }, [showToast, todayShift])

  const saveEmployee = useCallback(
    (employee: Employee, mode: 'add' | 'edit', originalId: string) => {
      if (mode === 'add' && employees.some((item) => item.id === employee.id)) {
        showToast(`Employee ID ${employee.id} already exists.`, 'error')
        return false
      }
      if (mode === 'add') {
        setEmployees((current) => [employee, ...current])
        showToast(`Added employee ${employee.name} (${employee.id})`, 'success')
        return true
      }
      setEmployees((current) => current.map((item) => (item.id === originalId ? { ...item, ...employee } : item)))
      showToast(`Updated profile for ${employee.name}`, 'success')
      return true
    },
    [employees, showToast],
  )

  const deleteEmployee = useCallback(
    (employeeId: string) => {
      const employee = employees.find((item) => item.id === employeeId)
      if (!employee) return
      setEmployees((current) => current.filter((item) => item.id !== employeeId))
      showToast(`Removed ${employee.name} (${employee.id}) from directory.`, 'info')
    },
    [employees, showToast],
  )

  const addLeaveRequest = useCallback(
    (request: Omit<LeaveRequest, 'id'>) => {
      const id = Date.now()
      setLeaveRequests((current) => [{ ...request, id }, ...current])
      showToast(`Leave request filed for ${request.name}`, 'success')
    },
    [showToast],
  )

  const updateLeaveStatus = useCallback(
    (id: number, status: LeaveStatus) => {
      setLeaveRequests((current) =>
        current.map((request) => (request.id === id ? { ...request, status } : request)),
      )
      showToast(`Leave request #${id} marked ${status}.`, status === 'Rejected' ? 'warning' : 'success')
    },
    [showToast],
  )

  const deleteLeaveRequest = useCallback(
    (id: number) => {
      setLeaveRequests((current) => current.filter((request) => request.id !== id))
      showToast(`Leave request #${id} deleted.`, 'info')
    },
    [showToast],
  )

  const resetDemoData = useCallback(() => {
    setEmployees(clone(DEFAULT_EMPLOYEES))
    setAdminLogs(clone(DEFAULT_ADMIN_LOGS))
    setEmployeeLogs(clone(DEFAULT_EMPLOYEE_LOGS))
    setLeaveRequests(clone(DEFAULT_LEAVE_REQUESTS))
    setTodayShift(EMPTY_SHIFT)
    showToast('All employee, attendance & leave demo records have been reset.', 'info')
  }, [showToast])

  const value = useMemo<AdminContextValue>(
    () => ({
      isAuthenticated,
      admin: ADMIN_PROFILE,
      gps,
      todayShift,
      employees,
      adminLogs,
      employeeLogs,
      leaveRequests,
      toasts,
      now,
      login,
      logout,
      useRealBrowserGps,
      clockIn,
      clockOut,
      saveEmployee,
      deleteEmployee,
      addLeaveRequest,
      updateLeaveStatus,
      deleteLeaveRequest,
      resetDemoData,
      showToast,
    }),
    [
      adminLogs,
      addLeaveRequest,
      clockIn,
      clockOut,
      deleteEmployee,
      deleteLeaveRequest,
      employeeLogs,
      employees,
      gps,
      isAuthenticated,
      leaveRequests,
      login,
      logout,
      now,
      resetDemoData,
      saveEmployee,
      showToast,
      toasts,
      todayShift,
      updateLeaveStatus,
      useRealBrowserGps,
    ],
  )

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>
}

export function useAdmin() {
  const context = useContext(AdminContext)
  if (!context) throw new Error('useAdmin must be used within AdminProvider')
  return context
}

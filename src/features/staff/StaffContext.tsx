import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useSession } from '../auth/useSession'
import {
  DEFAULT_LOGS,
  DEFAULT_STAFF,
  EMPTY_SHIFT,
  HQ_COORDS,
  OUTSIDE_GPS,
  STORAGE_KEY,
  formatDuration,
  haversineMeters,
} from './data'
import type { AttendanceLog, GpsReading, TodayShift, ToastMessage, ToastType } from './types'

interface PersistedStaffState {
  isAuthenticated?: boolean
  todayShift?: TodayShift
  logs?: AttendanceLog[]
}

interface StaffContextValue {
  isAuthenticated: boolean
  staff: typeof DEFAULT_STAFF
  gps: GpsReading
  todayShift: TodayShift
  logs: AttendanceLog[]
  toasts: ToastMessage[]
  now: Date
  login: (staffId: string, welcomeMessage?: string) => void
  logout: () => void
  useRealBrowserGps: () => void
  clockIn: () => void
  clockOut: () => void
  resetDemoData: () => void
  showToast: (message: string, type?: ToastType) => void
}

const StaffContext = createContext<StaffContextValue | null>(null)

function readPersisted(): PersistedStaffState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as PersistedStaffState
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}

export function StaffProvider({ children }: { children: ReactNode }) {
  const session = useSession()
  const staff = session?.role === 'staff'
    ? {
        id: session.id,
        name: session.name,
        email: session.email,
        role: session.jobTitle,
        department: session.department,
      }
    : DEFAULT_STAFF
  const persisted = useMemo(() => readPersisted(), [])
  const [isAuthenticated, setIsAuthenticated] = useState(persisted?.isAuthenticated ?? false)
  const [gps, setGps] = useState<GpsReading>(OUTSIDE_GPS)
  const [todayShift, setTodayShift] = useState<TodayShift>(persisted?.todayShift ?? EMPTY_SHIFT)
  const [logs, setLogs] = useState<AttendanceLog[]>(
    Array.isArray(persisted?.logs) ? persisted.logs : DEFAULT_LOGS,
  )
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
      JSON.stringify({ isAuthenticated, todayShift, logs }),
    )
  }, [isAuthenticated, todayShift, logs])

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
    (staffId: string, welcomeMessage?: string) => {
      if (!staffId.trim()) {
        showToast('Please enter your Staff ID or Work Email.', 'error')
        return
      }
      setIsAuthenticated(true)
      showToast(welcomeMessage ?? `Signed in as ${DEFAULT_STAFF.name} (${DEFAULT_STAFF.id})`, 'success')
    },
    [showToast],
  )

  const logout = useCallback(() => {
    setIsAuthenticated(false)
    showToast('You have been logged out.', 'info')
  }, [showToast])

  const startGpsWatch = useCallback(() => {
    if (!navigator.geolocation) {
      showToast('Browser geolocation is not supported. Use simulator toggles.', 'warning')
      return
    }
    if (gpsWatchRef.current != null) return
    showToast('Requesting live GPS coordinates from browser...', 'info')
    gpsWatchRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const lat = Number(position.coords.latitude.toFixed(6))
        const lng = Number(position.coords.longitude.toFixed(6))
        const accuracy = Math.round(position.coords.accuracy || 12)
        const distance = haversineMeters(lat, lng, HQ_COORDS.lat, HQ_COORDS.lng)
        const isInside = distance <= HQ_COORDS.radiusMeters
        setGps({ lat, lng, accuracy, distance, isInside })
        if (lastInsideRef.current === null) {
          showToast(
            isInside
              ? `Live GPS verified: Within Office Zone (${distance}m from HQ)`
              : `Live GPS detected: Outside Geofence (${distance}m from HQ)`,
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
      () => {
        showToast('GPS access blocked or unavailable. Enable location access to clock in.', 'warning')
      },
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
    if (todayShift.clockedIn) {
      showToast("You have already clocked in for today's shift.", 'warning')
      return
    }
    if (!gps.isInside) {
      showToast('Clock-In blocked: Move inside the 100m HQ geofence first.', 'error')
      return
    }

    const clockNow = new Date()
    const timeStr = clockNow.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    const isoDate = clockNow.toISOString().split('T')[0]
    const displayDate = clockNow.toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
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
    setLogs((current) => [
      {
        id: logId,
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
    showToast(`Clocked In at ${timeStr} (${punctuality})`, 'success')
  }, [gps, showToast, todayShift.clockedIn])

  const clockOut = useCallback(() => {
    if (!todayShift.clockedIn || todayShift.clockedOut || todayShift.activeLogId == null) return

    const clockNow = new Date()
    const timeStr = clockNow.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    const startTs = todayShift.clockInTimestamp ?? clockNow.getTime() - 3_600_000
    const diffMs = Math.max(60_000, clockNow.getTime() - startTs)
    const totalMins = Math.floor(diffMs / 60_000)
    const duration = formatDuration(totalMins)
    const durationHours = Number((totalMins / 60).toFixed(2))
    const activeLogId = todayShift.activeLogId

    setTodayShift((current) => ({ ...current, clockedOut: true, clockOutTimeStr: timeStr }))
    setLogs((current) =>
      current.map((log) =>
        log.id === activeLogId
          ? { ...log, clockOut: timeStr, duration, durationHours, shiftState: 'Completed' }
          : log,
      ),
    )
    showToast(`Clocked Out at ${timeStr} • Shift Completed (${duration})`, 'success')
  }, [showToast, todayShift])

  const resetDemoData = useCallback(() => {
    setLogs(DEFAULT_LOGS)
    setTodayShift(EMPTY_SHIFT)
    showToast('Demo attendance history has been reset.', 'info')
  }, [showToast])

  const value = useMemo<StaffContextValue>(
    () => ({
      isAuthenticated,
      staff,
      gps,
      todayShift,
      logs,
      toasts,
      now,
      login,
      logout,
      useRealBrowserGps,
      clockIn,
      clockOut,
      resetDemoData,
      showToast,
    }),
    [
      clockIn,
      clockOut,
      gps,
      isAuthenticated,
      login,
      logout,
      logs,
      now,
      resetDemoData,
      showToast,
      staff,
      toasts,
      todayShift,
      useRealBrowserGps,
    ],
  )

  return <StaffContext.Provider value={value}>{children}</StaffContext.Provider>
}

export function useStaff() {
  const context = useContext(StaffContext)
  if (!context) throw new Error('useStaff must be used within StaffProvider')
  return context
}

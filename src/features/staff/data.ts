import type { AttendanceLog, GpsReading, StaffProfile, TodayShift } from './types'

export const STORAGE_KEY = 'attendify_staff_portal_v1'

export const HQ_COORDS = { lat: 2.9228809, lng: 101.6612704, radiusMeters: 100 }

export const DEFAULT_STAFF: StaffProfile = {
  id: 'EMP-104',
  name: 'Ahmad Danial',
  email: 'ahmad.danial@attendify.my',
  role: 'Network Technician',
  department: 'IT Infrastructure',
}

export const INSIDE_GPS: GpsReading = {
  lat: 2.92289,
  lng: 101.66125,
  accuracy: 8,
  distance: 18,
  isInside: true,
}

export const OUTSIDE_GPS: GpsReading = {
  lat: 2.9255,
  lng: 101.6645,
  accuracy: 14,
  distance: 340,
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

export const DEFAULT_LOGS: AttendanceLog[] = [
  {
    id: 1005,
    date: '2026-11-21',
    displayDate: 'Sat, 21 Nov 2026',
    clockIn: '08:18 AM',
    clockOut: '05:34 PM',
    duration: '9h 16m',
    durationHours: 9.27,
    coords: '2.9229° N, 101.6613° E (16m)',
    punctuality: 'On Time',
    shiftState: 'Completed',
  },
  {
    id: 1004,
    date: '2026-11-20',
    displayDate: 'Fri, 20 Nov 2026',
    clockIn: '08:24 AM',
    clockOut: '05:31 PM',
    duration: '9h 07m',
    durationHours: 9.12,
    coords: '2.9229° N, 101.6613° E (21m)',
    punctuality: 'On Time',
    shiftState: 'Completed',
  },
  {
    id: 1003,
    date: '2026-11-19',
    displayDate: 'Thu, 19 Nov 2026',
    clockIn: '08:42 AM',
    clockOut: '05:45 PM',
    duration: '9h 03m',
    durationHours: 9.05,
    coords: '2.9229° N, 101.6613° E (29m)',
    punctuality: 'Late',
    shiftState: 'Completed',
  },
  {
    id: 1002,
    date: '2026-11-18',
    displayDate: 'Wed, 18 Nov 2026',
    clockIn: '08:15 AM',
    clockOut: '05:30 PM',
    duration: '9h 15m',
    durationHours: 9.25,
    coords: '2.9229° N, 101.6613° E (14m)',
    punctuality: 'On Time',
    shiftState: 'Completed',
  },
  {
    id: 1001,
    date: '2026-11-17',
    displayDate: 'Tue, 17 Nov 2026',
    clockIn: '08:27 AM',
    clockOut: '05:38 PM',
    duration: '9h 11m',
    durationHours: 9.18,
    coords: '2.9229° N, 101.6613° E (24m)',
    punctuality: 'On Time',
    shiftState: 'Completed',
  },
]

export function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number) {
  const earthRadius = 6371e3
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2)
  return Math.round(earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)))
}

export function formatDuration(totalMins: number) {
  const hrs = Math.floor(totalMins / 60)
  const mins = totalMins % 60
  return `${hrs}h ${String(mins).padStart(2, '0')}m`
}

import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, LogIn, LogOut, MapPin } from 'lucide-react'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { addBoundaryLayer, FALLBACK_MAP_STYLE, MAP_CENTER, MAP_STYLE } from '../map/mapConfig'
import { useTheme } from '../theme/ThemeProvider'
import { checkInAttendance, checkOutAttendance } from '../attendance/attendanceApi'
import { useStaff } from './StaffContext'

export function StaffMainView() {
  const { gps, todayShift, now, clockIn, clockOut } = useStaff()
  const { theme } = useTheme()
  const [confirmClockOut, setConfirmClockOut] = useState(false)
  const [attendanceError, setAttendanceError] = useState('')
  const [savingAttendance, setSavingAttendance] = useState(false)
  const [mapReady, setMapReady] = useState(false)
  const [mapError, setMapError] = useState<string | null>(null)
  const mapContainer = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const markerRef = useRef<mapboxgl.Marker | null>(null)
  const userMarkerRef = useRef<mapboxgl.Marker | null>(null)
  const rotationRef = useRef(0)

  useEffect(() => {
    if (!mapContainer.current || mapRef.current) return

    if (!mapboxgl.supported()) {
      setMapError('Your browser does not support WebGL, so the map cannot be displayed.')
      return
    }

    let map: mapboxgl.Map
    try {
      map = new mapboxgl.Map({
        container: mapContainer.current,
        style: MAP_STYLE,
        center: [0, 20],
        zoom: 0.5,
        attributionControl: false,
      })
    } catch {
      setMapError('The map could not be initialized in this browser.')
      return
    }

    mapRef.current = map
    let loaded = false
    let usedFallback = false
    map.addControl(new mapboxgl.AttributionControl({ compact: true }))

    map.on('load', () => {
      loaded = true
      addBoundaryLayer(map)
      setMapReady(true)
    })
    map.on('style.load', () => addBoundaryLayer(map))
    map.on('error', (event) => {
      if (loaded) return
      const message = (event?.error?.message ?? '').toLowerCase()
      if (!usedFallback && message.includes('style')) {
        usedFallback = true
        map.setStyle(FALLBACK_MAP_STYLE)
        return
      }
      setMapError('The map style could not be loaded. Check the network connection.')
    })

    markerRef.current = new mapboxgl.Marker({ color: '#2563eb' }).setLngLat(MAP_CENTER).addTo(map)

    const userDot = document.createElement('div')
    userDot.className = 'h-4 w-4 rounded-full border-2 border-white bg-emerald-500 shadow-sm'
    userMarkerRef.current = new mapboxgl.Marker({ element: userDot }).setLngLat([gps.lng, gps.lat]).addTo(map)

    return () => {
      markerRef.current?.remove()
      markerRef.current = null
      userMarkerRef.current?.remove()
      userMarkerRef.current = null
      map.remove()
      mapRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    userMarkerRef.current?.setLngLat([gps.lng, gps.lat])
  }, [gps.lat, gps.lng])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady) return
    const preset = theme === 'dark' ? 'night' : 'day'
    try {
      map.setConfigProperty('basemap', 'lightPreset', preset)
    } catch {
      // The custom style may not expose basemap config; lighting below still applies.
    }
    try {
      map.setLight({
        anchor: 'viewport',
        color: '#ffffff',
        intensity: theme === 'dark' ? 0.12 : 0.35,
        position: [1.15, 210, 30],
      })
    } catch {
      // Lighting is optional for styles without 3D lighting support.
    }
  }, [mapReady, theme])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady || !gps.isInside) return
    map.flyTo({ center: MAP_CENTER, zoom: 18, pitch: 60, bearing: map.getBearing() + 35, duration: 2000, essential: true })
    const timer = window.setTimeout(() => {
      let frame = 0
      const rotate = () => {
        map.setBearing((map.getBearing() + 0.08) % 360)
        frame = window.requestAnimationFrame(rotate)
      }
      frame = window.requestAnimationFrame(rotate)
      rotationRef.current = frame
    }, 2000)
    return () => {
      window.clearTimeout(timer)
      if (rotationRef.current) window.cancelAnimationFrame(rotationRef.current)
      rotationRef.current = 0
    }
  }, [gps.isInside, mapReady])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady || gps.isInside) return
    const bounds = new mapboxgl.LngLatBounds([gps.lng, gps.lat], [gps.lng, gps.lat])
    bounds.extend(MAP_CENTER)
    map.fitBounds(bounds, {
      padding: { top: 96, bottom: 380, left: 80, right: 80 },
      maxZoom: 17,
      duration: 1000,
    })
  }, [gps.isInside, gps.lat, gps.lng, mapReady])

  const isClockedIn = todayShift.clockedIn && !todayShift.clockedOut

  async function handlePrimaryAction() {
    if (!isClockedIn) {
      setSavingAttendance(true)
      setAttendanceError('')
      try {
        await checkInAttendance(gps.lat, gps.lng)
        clockIn()
      } catch (cause) {
        setAttendanceError(cause instanceof Error ? cause.message : 'Clock in could not be recorded.')
      } finally {
        setSavingAttendance(false)
      }
      return
    }
    setConfirmClockOut(true)
  }

  return (
    <div className="fixed inset-0 z-0 overflow-hidden bg-slate-200">
      <div ref={mapContainer} className="absolute inset-0 h-full w-full" />

      {!mapReady && !mapError && (
        <div className="absolute inset-0 z-[1] flex items-center justify-center bg-slate-100/80">
          <span className="rounded bg-white px-4 py-2 text-sm font-medium text-slate-600 shadow">Loading map…</span>
        </div>
      )}

      {mapError && (
        <div className="absolute inset-0 z-[1] flex items-center justify-center p-6">
          <div className="max-w-sm rounded-sm border border-slate-200 bg-white p-5 text-center shadow-sm">
            <MapPin className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-3 text-sm font-medium text-slate-700">{mapError}</p>
          </div>
        </div>
      )}

      <div className="absolute bottom-6 left-1/2 z-10 w-full max-w-md -translate-x-1/2 px-4">
        <div className="rounded-sm border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-base font-semibold text-slate-900 dark:text-white">Shift attendance</p>
              <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">Standard shift 08:30 – 17:30</p>
            </div>
            <div className="text-right">
              <p className="text-lg font-semibold tabular-nums text-slate-900 dark:text-white">
                {now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {now.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}
              </p>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between gap-3">
            <span
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium ${gps.isInside ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${gps.isInside ? 'bg-emerald-500' : 'bg-rose-500'}`} />
              {gps.isInside ? `Within zone - ${gps.distance}m` : `Outside zone - ${gps.distance}m`}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {todayShift.clockInTimeStr ? `In ${todayShift.clockInTimeStr}` : 'No clock-in'}
              {todayShift.clockOutTimeStr ? ` · Out ${todayShift.clockOutTimeStr}` : ''}
            </span>
          </div>

          {!gps.isInside && !isClockedIn && (
            <div className="mt-3 flex items-start gap-2 rounded border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>Clock-in is disabled outside the 100m office perimeter.</span>
            </div>
          )}

          <button
            type="button"
            onClick={handlePrimaryAction}
            disabled={savingAttendance || (!gps.isInside && !isClockedIn)}
            className={`mt-4 flex min-h-14 w-full items-center justify-center gap-2 rounded-sm px-4 text-base font-semibold text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ${isClockedIn
                ? 'bg-amber-600 hover:bg-amber-700'
                : 'bg-blue-600 hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500'
              }`}
          >
            {isClockedIn ? <LogOut className="h-5 w-5" /> : <LogIn className="h-5 w-5" />}
            {savingAttendance ? 'Saving…' : isClockedIn ? 'Clock out' : 'Clock in'}
          </button>
          {attendanceError && <p className="mt-2 text-xs text-rose-600">{attendanceError}</p>}
        </div>
      </div>

      {confirmClockOut && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-sm bg-white p-6 shadow-md dark:bg-slate-900">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">End shift?</h3>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmClockOut(false)}
                className="flex-1 rounded border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  setSavingAttendance(true)
                  setAttendanceError('')
                  try {
                    await checkOutAttendance(gps.lat, gps.lng)
                    clockOut()
                    setConfirmClockOut(false)
                  } catch (cause) {
                    setAttendanceError(cause instanceof Error ? cause.message : 'Clock out could not be recorded.')
                    setConfirmClockOut(false)
                  } finally {
                    setSavingAttendance(false)
                  }
                }}
                className="flex-1 rounded bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                Clock out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
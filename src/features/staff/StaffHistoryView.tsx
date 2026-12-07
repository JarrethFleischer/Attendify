import { useEffect, useMemo, useState } from 'react'
import { CalendarX, Search } from 'lucide-react'
import { fetchAttendanceChart, fetchStaffHistory, type AttendanceChartPoint, type AttendanceMonth, type StaffAttendance } from '../attendance/attendanceApi'

export function StaffHistoryView() {
  const [rows, setRows] = useState<StaffAttendance[]>([])
  const [chart, setChart] = useState<AttendanceChartPoint[]>([])
  const [month, setMonth] = useState<AttendanceMonth | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('ALL')

  useEffect(() => {
    let cancelled = false
    fetchAttendanceChart()
      .then((result) => {
        if (cancelled) return
        setChart(result.chart)
        setMonth(result.month)
      })
      .catch(() => {
        if (!cancelled) {
          setChart([])
          setMonth(null)
        }
      })
    fetchStaffHistory()
      .then((records) => {
        if (!cancelled) setRows(records)
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : 'Attendance history could not be loaded.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const chartMax = Math.max(1, ...chart.map((point) => point.hours))
  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase()
    return rows.filter((row) => {
      if (status !== 'ALL' && row.status !== status) return false
      if (!search) return true
      return [row.date, row.office?.name, row.status, row.check_in_at, row.check_out_at].filter(Boolean).some((value) => value!.toLowerCase().includes(search))
    })
  }, [query, rows, status])

  return (
    <section className="space-y-5">
      <h2 className="text-2xl font-semibold text-slate-900 dark:text-white">My Attendance History</h2>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <div className="rounded-sm border border-slate-300 bg-white p-4 shadow-sm lg:col-span-2 dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Hours worked</h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{month?.label ?? 'This month'}</p>
            </div>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{chart.reduce((sum, point) => sum + point.hours, 0).toFixed(1)} hrs</span>
          </div>
          <div className="mt-4 flex h-40 items-end gap-3 border-b border-slate-200 pb-1 dark:border-slate-800">
            {[...chart].reverse().map((point) => (
              <div key={point.full_date} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${point.full_date}: ${point.hours}h`}>
                <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">{point.hours.toFixed(1)}</span>
                <div className="w-full rounded-t bg-blue-600/80" style={{ height: `${Math.max(8, Math.round((point.hours / chartMax) * 100))}%` }} />
                <span className="text-[10px] text-slate-500 dark:text-slate-400">{point.date}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-1">
          <div className="rounded-sm border border-slate-300 bg-white px-3 py-2.5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Total days present</p>
            <p className="mt-0.5 text-xl font-semibold leading-tight text-slate-900 dark:text-white">{month?.total ?? rows.length}<span className="ml-1 text-xs font-medium text-slate-500 dark:text-slate-400">days</span></p>
          </div>
          <div className="rounded-sm border border-slate-300 bg-white px-3 py-2.5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">On-time rate</p>
            <p className="mt-0.5 text-xl font-semibold leading-tight text-emerald-600">{month?.on_time_rate ?? 0}%</p>
          </div>
        </div>
      </div>

      <div className="flex flex-col items-stretch gap-3 rounded-sm border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search" className="w-full rounded-sm border border-slate-200 bg-slate-50 py-2 pr-4 pl-10 text-sm text-slate-700 focus:ring-2 focus:ring-blue-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200" />
        </div>
        <select value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-sm border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-700 focus:ring-2 focus:ring-blue-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 sm:w-44">
          <option value="ALL">All Statuses</option>
          <option value="On Time">On Time</option>
          <option value="Late">Late</option>
        </select>
      </div>

      {loading ? (
        <p className="rounded-sm border border-slate-200 bg-white px-5 py-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">Loading attendance…</p>
      ) : error ? (
        <p className="rounded-sm border border-rose-200 bg-rose-50 px-5 py-10 text-center text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">{error}</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-sm border border-slate-200 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-sm bg-slate-100 text-slate-400 dark:bg-slate-800"><CalendarX className="h-6 w-6" /></div>
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">No attendance records found</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-sm border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-300 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400">
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Office</th>
                  <th className="px-5 py-3">Check in</th>
                  <th className="px-5 py-3">Check out</th>
                  <th className="px-5 py-3">Duration</th>
                  <th className="px-5 py-3">Location</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filtered.map((row) => (
                  <tr key={row.id}>
                    <td className="px-5 py-3 font-medium text-slate-900 dark:text-slate-100">{row.date}</td>
                    <td className="px-5 py-3 text-slate-600 dark:text-slate-300">{row.office?.name ?? '—'}</td>
                    <td className="px-5 py-3 text-emerald-600 dark:text-emerald-400">{row.check_in_at ?? '—'}</td>
                    <td className="px-5 py-3 text-slate-700 dark:text-slate-300">{row.check_out_at ?? '—'}</td>
                    <td className="px-5 py-3 text-blue-600 dark:text-blue-300">{row.working_duration ?? '—'}</td>
                    <td className="px-5 py-3 font-mono text-xs text-slate-500">{row.check_in_lat ?? '—'}, {row.check_in_lng ?? '—'}</td>
                    <td className="px-5 py-3">{row.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  )
}

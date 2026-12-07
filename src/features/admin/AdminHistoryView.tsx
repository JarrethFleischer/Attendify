import { useEffect, useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { fetchAdminAttendances, type AdminAttendance, type AdminAttendanceSummary } from '../attendance/attendanceApi'

export function AdminHistoryView() {
  const [rows, setRows] = useState<AdminAttendance[]>([])
  const [summary, setSummary] = useState<AdminAttendanceSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('ALL')

  useEffect(() => {
    let cancelled = false
    fetchAdminAttendances()
      .then((result) => {
        if (cancelled) return
        setRows(result.rows)
        setSummary(result.summary)
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : 'Attendance records could not be loaded.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase()
    return rows.filter((row) => {
      if (status !== 'ALL' && row.status !== status) return false
      if (!search) return true
      const employeeName = row.employee?.name ?? ''
      const employeeRef = String(row.employee?.employee_code ?? row.employee?.employee_id ?? '')
      const department = row.employee?.department ?? String(row.employee?.department_id ?? '')
      return [employeeName, employeeRef, department, row.date, row.status].some((value) => value.toLowerCase().includes(search))
    })
  }, [query, rows, status])

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-2xl font-semibold text-slate-900 dark:text-white">Attendance History</h2>
        {summary && <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">{summary.period.from} – {summary.period.to}</p>}
      </div>
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <Stat label="Records" value={String(summary?.total_records ?? rows.length)} />
        <Stat label="On time" value={`${summary?.on_time_rate ?? 0}%`} />
        <Stat label="Late" value={String(summary?.late_count ?? 0)} />
        <Stat label="Total hours" value={summary?.total_duration ?? '—'} />
      </div>
      <div className="flex flex-col gap-3 rounded-sm border border-slate-200 bg-white p-4 sm:flex-row dark:border-slate-800 dark:bg-slate-900">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search" className="w-full rounded-sm border border-slate-200 bg-slate-50 py-2 pr-4 pl-10 text-sm text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100" />
        </div>
        <select value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-sm border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-700 focus:ring-2 focus:ring-blue-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 sm:w-44">
          <option value="ALL">All Status</option>
          <option value="On Time">On Time</option>
          <option value="Late">Late</option>
        </select>
      </div>
      <div className="overflow-hidden rounded-sm border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-300 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-700 dark:bg-slate-950/80 dark:text-slate-400">
                <th className="px-5 py-3">Employee</th>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Check in</th>
                <th className="px-5 py-3">Check out</th>
                <th className="px-5 py-3">Duration</th>
                <th className="px-5 py-3">Location</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {loading ? (
                <tr><td colSpan={7} className="px-5 py-10 text-center text-slate-500">Loading attendance…</td></tr>
              ) : error ? (
                <tr><td colSpan={7} className="px-5 py-10 text-center text-rose-600">{error}</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} className="px-5 py-10 text-center text-slate-500">No attendance records.</td></tr>
              ) : filtered.map((row) => (
                <tr key={row.id}>
                   <td className="px-5 py-3">
                     <p className="font-medium text-slate-800 dark:text-slate-100">{row.employee?.name ?? '—'}</p>
                     <p className="text-xs text-slate-500">{row.employee?.employee_code ?? row.employee?.employee_id ?? '—'} · {row.employee?.department ?? row.employee?.department_id ?? '—'}</p>
                   </td>
                   <td className="px-5 py-3 text-slate-700 dark:text-slate-200">{row.date}</td>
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
    </section>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-sm border border-slate-300 bg-white px-3 py-2.5 dark:border-slate-700 dark:bg-slate-900">
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-0.5 text-lg font-semibold leading-tight text-slate-900 dark:text-white">{value}</p>
    </div>
  )
}

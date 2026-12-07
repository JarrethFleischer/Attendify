import { useEffect, useMemo, useState } from 'react'
import { Download, Filter } from 'lucide-react'
import { exportAttendanceReport, fetchAdminAttendances, type AdminAttendance } from '../attendance/attendanceApi'
import { fetchDepartments, type ApiDepartment } from '../leave/employeesApi'
import { useAdmin } from './AdminContext'

const fieldClass =
  'mt-1 w-full rounded-sm border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none sm:text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 scheme-light dark:scheme-dark'

function toIsoDate(value: string) {
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return ''
  const month = String(parsed.getMonth() + 1).padStart(2, '0')
  const day = String(parsed.getDate()).padStart(2, '0')
  return `${parsed.getFullYear()}-${month}-${day}`
}

export function AdminReportView() {
  const { showToast } = useAdmin()
  const [records, setRecords] = useState<AdminAttendance[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [status, setStatus] = useState('ALL')
  const [search, setSearch] = useState('')
  const [employeeId, setEmployeeId] = useState('')
  const [departmentId, setDepartmentId] = useState('')
  const [departments, setDepartments] = useState<ApiDepartment[]>([])
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetchDepartments()
      .then((rows) => {
        if (!cancelled) setDepartments(rows.filter((item) => item.status === 'Active'))
      })
      .catch(() => {
        if (!cancelled) setDepartments([])
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    fetchAdminAttendances()
      .then(({ rows }) => {
        if (!cancelled) setRecords(rows)
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : 'Attendance report could not be loaded.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const rows = useMemo(() => {
    const query = search.trim().toLowerCase()
    const empQuery = employeeId.trim().toLowerCase()

    return records.filter((row) => {
      const date = toIsoDate(row.date)
      if (fromDate && date && date < fromDate) return false
      if (toDate && date && date > toDate) return false
      if (status !== 'ALL' && row.status !== status) return false

      if (query) {
        const employeeName =
          typeof row.employee === 'object' && row.employee !== null && 'name' in row.employee
            ? String((row.employee as { name?: string }).name ?? '')
            : ''
        const officeName = row.office?.name ?? ''
        const combined = `${employeeName} ${officeName}`.toLowerCase()
        if (!combined.includes(query)) return false
      }

      if (empQuery) {
        const rowEmpCode =
          typeof row.employee === 'object' && row.employee !== null
            ? String(
                (row.employee as { employee_code?: string; employee_id?: string | number }).employee_code ??
                  (row.employee as { employee_id?: string | number }).employee_id ??
                  ''
              )
            : ''
        if (!rowEmpCode.toLowerCase().includes(empQuery)) return false
      }

      if (departmentId) {
        const rowDeptId =
          typeof row.employee === 'object' && row.employee !== null && 'department_id' in row.employee
            ? String((row.employee as { department_id?: string | number }).department_id ?? '')
            : ''
        if (rowDeptId !== departmentId) return false
      }

      return true
    })
  }, [departmentId, employeeId, fromDate, records, search, status, toDate])

  const onTime = rows.filter((row) => row.status === 'On Time').length
  const late = rows.filter((row) => row.status === 'Late').length
  const hours = rows.reduce((sum, row) => sum + (row.working_minutes ?? 0) / 60, 0)

  async function exportCsv() {
    setExporting(true)
    try {
      await exportAttendanceReport({
        search: search.trim(),
        employeeId: employeeId.trim(),
        departmentId: departmentId ? Number(departmentId) : undefined,
        dateFrom: fromDate,
        dateTo: toDate,
        status: status === 'Late' ? 2 : status === 'On Time' ? 1 : undefined,
      })
      showToast('Exported the attendance report to .csv', 'success')
    } catch (cause) {
      showToast(cause instanceof Error ? cause.message : 'The report could not be exported.', 'error')
    } finally {
      setExporting(false)
    }
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-2xl font-semibold text-slate-900 dark:text-white">Attendance Report</h2>
        <button
          type="button"
          onClick={exportCsv}
          disabled={exporting}
          className="flex items-center gap-2 self-start rounded-sm bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-emerald-500 disabled:opacity-60"
        >
          <Download className="h-4 w-4" />
          <span>{exporting ? 'Exporting…' : 'Export .csv'}</span>
        </button>
      </div>

      <div className="space-y-3 rounded-sm border border-slate-300 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <Filter className="h-3.5 w-3.5" />
            Filters
          </span>
          <button
            type="button"
            onClick={() => {
              setFromDate('')
              setToDate('')
              setStatus('ALL')
              setSearch('')
              setEmployeeId('')
              setDepartmentId('')
            }}
            className="text-xs font-semibold text-slate-500 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            Reset
          </button>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="block text-[11px] font-bold text-slate-500">
            Search
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Name"
              className={fieldClass}
            />
          </label>
          <label className="block text-[11px] font-bold text-slate-500">
            Employee ID
            <input
              value={employeeId}
              onChange={(event) => setEmployeeId(event.target.value)}
              placeholder="EMP-A001"
              className={fieldClass}
            />
          </label>
          <label className="block text-[11px] font-bold text-slate-500">
            Department
            <select
              value={departmentId}
              onChange={(event) => setDepartmentId(event.target.value)}
              className={fieldClass}
            >
              <option value="">All Departments</option>
              {departments.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-[11px] font-bold text-slate-500">
            From
            <input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} className={fieldClass} />
          </label>
          <label className="block text-[11px] font-bold text-slate-500">
            To
            <input type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} className={fieldClass} />
          </label>
          <label className="block text-[11px] font-bold text-slate-500">
            Status
            <select value={status} onChange={(event) => setStatus(event.target.value)} className={fieldClass}>
              <option value="ALL">All Statuses</option>
              <option value="On Time">On Time</option>
              <option value="Late">Late</option>
            </select>
          </label>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {[
          ['Total Records', String(rows.length)],
          ['On-Time Rate', `${rows.length === 0 ? 0 : Math.round((onTime / rows.length) * 100)}%`],
          ['Late Count', String(late)],
          ['Total Hours', `${hours.toFixed(1)} hrs`],
        ].map(([label, value]) => (
          <div
            key={label}
            className="rounded-sm border border-slate-300 bg-white px-3 py-2.5 dark:border-slate-700 dark:bg-slate-900"
          >
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</p>
            <p className="mt-0.5 text-lg font-semibold leading-tight text-slate-900 dark:text-white">{value}</p>
          </div>
        ))}
      </div>

      <div className="overflow-hidden rounded-sm border border-slate-300 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-300 bg-slate-50 px-4 py-2.5 dark:border-slate-700 dark:bg-slate-950/80">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Preview</span>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{rows.length} rows</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-300 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-700 dark:bg-slate-950/80 dark:text-slate-400">
                {['Date', 'Office', 'Check In', 'Check Out', 'Duration', 'Location', 'Status'].map((heading) => (
                  <th key={heading} className="px-5 py-3">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs sm:text-sm dark:divide-slate-800/80">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-slate-500">
                    Loading attendance…
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-rose-600">
                    {error}
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-sm text-slate-500">
                    No matching records.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id} className="transition-colors hover:bg-slate-100 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-3 font-medium text-slate-800 dark:text-slate-100">{row.date}</td>
                    <td className="px-5 py-3 text-slate-600 dark:text-slate-300">{row.office?.name ?? '—'}</td>
                    <td className="px-5 py-3 font-semibold text-emerald-600 dark:text-emerald-400">
                      {row.check_in_at ?? '—'}
                    </td>
                    <td className="px-5 py-3 text-slate-600 dark:text-slate-300">{row.check_out_at ?? '—'}</td>
                    <td className="px-5 py-3 font-medium text-blue-600 dark:text-blue-300">
                      {row.working_duration ?? '—'}
                    </td>
                    <td className="px-5 py-3 font-mono text-xs text-slate-500">
                      {row.check_in_lat ?? '—'}, {row.check_in_lng ?? '—'}
                    </td>
                    <td className="px-5 py-3">{row.status}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Search } from 'lucide-react'
import { useSession } from '../auth/useSession'
import { employeesForSession, fetchEmployees, type ApiEmployee } from './employeesApi'

export function EmployeeDirectory({ scope, title, description, action, onView }: { scope: 'own' | 'all'; title: string; description: string; action?: ReactNode; onView?: (employee: ApiEmployee) => void }) {
  const session = useSession()
  const [employees, setEmployees] = useState<ApiEmployee[]>([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    fetchEmployees()
      .then((rows) => {
        if (!cancelled) setEmployees(rows)
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : 'Employees could not be loaded.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [session?.token])

  const visible = useMemo(() => {
    const search = query.trim().toLowerCase()
    return employeesForSession(employees, session, scope).filter((employee) => {
      if (!search) return true
      return [employee.full_name, employee.employee_id, employee.email, employee.department?.name, employee.office?.name]
        .filter(Boolean)
        .some((value) => value!.toLowerCase().includes(search))
    })
  }, [employees, query, scope, session])

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900 dark:text-white">{title}</h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{description}</p>
        </div>
        {action}
      </div>

      <div className="rounded-sm border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="relative sm:max-w-sm">
          <Search className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name, department, or office"
            className="w-full rounded-sm border border-slate-200 bg-slate-50 py-2 pr-4 pl-10 text-sm text-slate-800 placeholder:text-slate-500 focus:ring-2 focus:ring-blue-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-sm border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold tracking-wider text-slate-500 uppercase dark:border-slate-800 dark:bg-slate-950/80 dark:text-slate-400">
                <th className="px-5 py-3.5">Employee</th>
                <th className="px-5 py-3.5">Department</th>
                <th className="px-5 py-3.5">Office</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Leaves</th>
                {onView ? <th className="px-5 py-3.5">Action</th> : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm dark:divide-slate-800/80">
              {loading ? (
                <tr><td colSpan={onView ? 6 : 5} className="px-5 py-10 text-center text-sm text-slate-500">Loading employees…</td></tr>
              ) : error ? (
                <tr><td colSpan={onView ? 6 : 5} className="px-5 py-10 text-center text-sm text-rose-600">{error}</td></tr>
              ) : visible.length === 0 ? (
                <tr><td colSpan={onView ? 6 : 5} className="px-5 py-10 text-center text-sm text-slate-500">No employees match this view.</td></tr>
              ) : visible.map((employee) => (
                <tr key={employee.id} className="transition-colors hover:bg-slate-100 dark:hover:bg-slate-800/40">
                  <td className="px-5 py-3.5">
                    <div className="font-semibold text-slate-800 dark:text-slate-100">{employee.full_name}</div>
                    <div className="text-xs text-slate-500">{employee.employee_id} · {employee.email}</div>
                  </td>
                  <td className="px-5 py-3.5 text-slate-700 dark:text-slate-200">{employee.department?.name ?? '—'}</td>
                  <td className="px-5 py-3.5 text-slate-700 dark:text-slate-200">{employee.office?.name ?? '—'}</td>
                  <td className="px-5 py-3.5 text-slate-700 dark:text-slate-200">{employee.status}</td>
                  <td className="px-5 py-3.5 font-semibold tabular-nums text-slate-800 dark:text-slate-100">{employee.leaves_count}</td>
                  {onView ? (
                    <td className="px-5 py-3.5">
                      <button type="button" onClick={() => onView(employee)} className="rounded-sm bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500">View</button>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}

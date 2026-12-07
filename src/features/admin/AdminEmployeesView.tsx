import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Eye, Pencil, Search, Trash2, UserPlus, UserX, X } from 'lucide-react'
import { ADMIN_ROLE_ID, EMPLOYEE_ROLE_ID, deactivateEmployee, fetchAdminStaff, fetchDepartments, registerEmployee, updateProfile, type ApiDepartment } from '../leave/employeesApi'
import { toIsoDate } from '../leave/leavesApi'
import { fetchOffices, type ApiOffice } from '../office/officesApi'
import { useSession } from '../auth/useSession'
import { EmployeeStatusBadge } from './badges'
import type { Employee, EmployeeStatus } from './types'

type DirectoryEmployee = Employee & {
  firstName: string
  lastName: string
  dob: string
  departmentId: string
  officeId: number
  roleId: number
  userId: number
}

const ROLE_OPTIONS = [
  { value: ADMIN_ROLE_ID, label: 'Admin' },
  { value: EMPLOYEE_ROLE_ID, label: 'Employee' },
] as const

function isSuperAdminRole(value: string | undefined) {
  const normalized = (value ?? '').toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim()
  return normalized === 'super admin' || normalized === 'superadmin'
}

function resolveRoleId(employee: { role_id?: number; role: string }) {
  if (employee.role_id) return employee.role_id
  return /\badmin\b/i.test(employee.role) ? ADMIN_ROLE_ID : EMPLOYEE_ROLE_ID
}

const fieldClass = 'w-full rounded-sm border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white'
const selectClass = 'mt-1 w-full rounded-sm border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white'
const dateField = `${fieldClass} scheme-light dark:scheme-dark`
const emptyForm = {
  mode: 'add' as 'add' | 'edit',
  originalId: '',
  id: '',
  firstName: '',
  lastName: '',
  dob: '',
  departmentId: '',
  role: '',
  roleId: EMPLOYEE_ROLE_ID,
  email: '',
  originalEmail: '',
  phone: '',
  status: 'Active' as EmployeeStatus,
  officeId: 1,
  userId: 0,
}

function toEmployeeStatus(status: string): EmployeeStatus {
  if (status === 'On Leave' || status === 'Inactive') return status
  return 'Active'
}

export function AdminEmployeesView() {
  const [employees, setEmployees] = useState<DirectoryEmployee[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [query, setQuery] = useState('')
  const [department, setDepartment] = useState('ALL')
  const [status, setStatus] = useState<'ALL' | EmployeeStatus>('ALL')
  const [form, setForm] = useState<typeof emptyForm | null>(null)
  const [viewId, setViewId] = useState<string | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [deactivating, setDeactivating] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [departmentsCatalog, setDepartmentsCatalog] = useState<ApiDepartment[]>([])
  const [reloadKey, setReloadKey] = useState(0)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [offices, setOffices] = useState<ApiOffice[]>([])
  const session = useSession()

  const canAssignAdmin = useMemo(() => isSuperAdminRole(session?.jobTitle), [session?.jobTitle])
  const roleOptions = useMemo(
    () => (canAssignAdmin ? ROLE_OPTIONS : ROLE_OPTIONS.filter((option) => option.value === EMPLOYEE_ROLE_ID)),
    [canAssignAdmin],
  )

  useEffect(() => {
    let cancelled = false
    fetchDepartments()
      .then((rows) => {
        if (!cancelled) setDepartmentsCatalog(rows)
      })
      .catch(() => {
        if (!cancelled) setDepartmentsCatalog([])
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    fetchOffices()
      .then((rows) => {
        if (!cancelled) setOffices(rows)
      })
      .catch(() => {
        if (!cancelled) setOffices([])
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    fetchAdminStaff()
      .then((rows) => {
        if (cancelled) return
        setEmployees(rows.map((employee) => ({
          id: employee.employee_id,
          name: employee.full_name,
          department: employee.department?.name ?? '—',
          role: employee.role,
          email: employee.email,
          phone: employee.phone,
          status: toEmployeeStatus(employee.status),
          joined: '',
          firstName: employee.first_name ?? employee.full_name.split(' ')[0] ?? '',
          lastName: employee.last_name ?? employee.full_name.split(' ').slice(1).join(' '),
          dob: employee.dob ? toIsoDate(employee.dob) : '',
          departmentId: employee.department ? String(employee.department.id) : '',
          officeId: employee.office?.id ?? 1,
          roleId: resolveRoleId(employee),
          userId: employee.id,
        })))
        setLoadError('')
      })
      .catch((cause: unknown) => {
        if (!cancelled) setLoadError(cause instanceof Error ? cause.message : 'Employees could not be loaded.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  const departments = useMemo(
    () => [...new Set(employees.map((employee) => employee.department))].sort(),
    [employees],
  )
  const filtered = employees.filter((employee) => {
    const search = query.trim().toLowerCase()
    return (
      (department === 'ALL' || employee.department === department) &&
      (status === 'ALL' || employee.status === status) &&
      (!search ||
        employee.name.toLowerCase().includes(search) ||
        employee.id.toLowerCase().includes(search) ||
        employee.role.toLowerCase().includes(search) ||
        employee.email.toLowerCase().includes(search))
    )
  })
  const viewing = employees.find((employee) => employee.id === viewId) ?? null
  const deleting = employees.find((employee) => employee.id === deleteId) ?? null
  const activeCount = employees.filter((employee) => employee.status === 'Active').length

  function openAdd() {
    const first = departmentsCatalog.find((item) => item.status === 'Active')
    const firstOffice = offices.find((item) => item.status !== 'Inactive')
    setFormError('')
    setForm({
      ...emptyForm,
      departmentId: first ? String(first.id) : '',
      officeId: firstOffice?.id ?? 1,
      roleId: EMPLOYEE_ROLE_ID,
    })
  }

  function openEdit(employee: DirectoryEmployee) {
    setViewId(null)
    setFormError('')
    setForm({
      mode: 'edit',
      originalId: employee.id,
      id: employee.id,
      firstName: employee.firstName,
      lastName: employee.lastName,
      dob: employee.dob,
      departmentId: employee.departmentId,
      role: employee.role,
      roleId: canAssignAdmin ? employee.roleId : EMPLOYEE_ROLE_ID,
      email: employee.email,
      originalEmail: employee.email,
      phone: employee.phone,
      status: employee.status === 'Inactive' ? 'Inactive' : 'Active',
      officeId: employee.officeId,
      userId: employee.userId,
    })
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault()
    if (!form) return
    const departmentId = Number(form.departmentId)
    if (!form.firstName.trim() || !form.lastName.trim() || !form.dob || !form.phone.trim() || !departmentId) return
    setSaving(true)
    setFormError('')
    if (form.mode === 'add') {
      try {
        await registerEmployee({
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          dob: form.dob,
          email: form.email.trim(),
          phone: form.phone.trim(),
          departmentId,
          officeId: form.officeId,
          role: form.roleId,
        })
        setForm(null)
        setReloadKey((current) => current + 1)
      } catch (cause) {
        setFormError(cause instanceof Error ? cause.message : 'Employee could not be added.')
      } finally {
        setSaving(false)
      }
      return
    }
    try {
      await updateProfile({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        dob: form.dob,
        email: form.email.trim(),
        phone: form.phone.trim(),
        departmentId,
        officeId: form.officeId,
        role: canAssignAdmin ? form.roleId : undefined,
        userId: form.userId,
      })
      setForm(null)
      setReloadKey((current) => current + 1)
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : 'Profile could not be updated.')
    } finally {
      setSaving(false)
    }
  }

  async function confirmDeactivate() {
    if (!deleting) return
    setDeactivating(true)
    setDeleteError('')
    try {
      await deactivateEmployee(deleting.userId)
      setDeleteId(null)
      setReloadKey((current) => current + 1)
    } catch (cause) {
      setDeleteError(cause instanceof Error ? cause.message : 'Employee could not be deactivated.')
    } finally {
      setDeactivating(false)
    }
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-2xl font-semibold text-slate-900 dark:text-white">Employee Directory</h2>
        <button type="button" onClick={openAdd} className="flex items-center gap-1.5 self-start rounded-sm bg-blue-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-blue-500">
          <UserPlus className="h-4 w-4" />
          <span>Add Employee</span>
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {[
          ['Total Staff', String(employees.length)],
          ['Active Accounts', String(activeCount)],
          ['On Leave / Inactive', String(employees.length - activeCount)],
          ['Departments', String(new Set(employees.map((employee) => employee.department)).size)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-sm border border-slate-300 bg-white px-3 py-2.5 dark:border-slate-700 dark:bg-slate-900">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</p>
            <p className="mt-0.5 text-lg font-semibold leading-tight text-slate-900 dark:text-white">{value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col items-stretch gap-3 rounded-sm border border-slate-300 bg-white p-3.5 sm:flex-row sm:items-center dark:border-slate-700 dark:bg-slate-900">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search employees" className="w-full rounded-sm border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 py-2 pr-4 pl-10 text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-500 focus:ring-2 focus:ring-blue-500 focus:outline-none" />
        </div>
        <div className="flex items-center gap-2">
          <select value={department} onChange={(event) => setDepartment(event.target.value)} className="flex-1 rounded-sm border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-blue-500 focus:outline-none sm:w-48">
            <option value="ALL">All Departments</option>
            {departments.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <select value={status} onChange={(event) => setStatus(event.target.value as 'ALL' | EmployeeStatus)} className="rounded-sm border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-blue-500 focus:outline-none">
            <option value="ALL">All Status</option>
            <option value="Active">Active</option>
            <option value="On Leave">On Leave</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
      </div>

      {loading ? (
        <p className="rounded-sm border border-slate-200 bg-white px-5 py-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">Loading employees…</p>
      ) : loadError ? (
        <p className="rounded-sm border border-rose-200 bg-rose-50 px-5 py-10 text-center text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">{loadError}</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-sm border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-sm bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"><UserX className="h-6 w-6" /></div>
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">No matching employees found</p>
        </div>
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-sm border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-300 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-700 dark:bg-slate-950/80">
                    <th className="px-5 py-3">Employee</th>
                    <th className="px-5 py-3">Department & Role</th>
                    <th className="px-5 py-3">Contact</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80 text-sm">
                  {filtered.map((employee) => (
                    <tr key={employee.id} className="transition-colors hover:bg-slate-100 dark:hover:bg-slate-800/40">
                      <td className="px-5 py-3">
                        <div>
                          <div className="font-medium text-slate-800 dark:text-slate-100">{employee.name}</div>
                          <div className="font-mono text-xs text-slate-500 dark:text-slate-400">{employee.id}</div>
                        </div>
                      </td>
                      <td className="px-5 py-3"><div className="font-semibold text-slate-700 dark:text-slate-200">{employee.department}</div><div className="text-xs text-slate-500 dark:text-slate-400">{employee.role}</div></td>
                      <td className="px-5 py-3"><div className="text-xs text-slate-600 dark:text-slate-300">{employee.email}</div><div className="text-xs text-slate-500">{employee.phone}</div></td>
                      <td className="px-5 py-3"><EmployeeStatusBadge status={employee.status} /></td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button type="button" title="View Details" onClick={() => setViewId(employee.id)} className="rounded-sm border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-2 text-slate-600 dark:text-slate-300 transition-all hover:border-blue-500/40 hover:bg-blue-600/20 hover:text-blue-700 dark:hover:text-blue-300"><Eye className="h-4 w-4" /></button>
                          <button type="button" title="Edit Employee" onClick={() => openEdit(employee)} className="rounded-sm border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-2 text-slate-600 dark:text-slate-300 transition-all hover:border-amber-500/40 hover:bg-amber-600/20 hover:text-amber-700 dark:hover:text-amber-300"><Pencil className="h-4 w-4" /></button>
                          <button type="button" title="Deactivate employee" onClick={() => { setDeleteError(''); setDeleteId(employee.id) }} className="rounded-sm border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-2 text-slate-600 dark:text-slate-300 transition-all hover:border-rose-500/40 hover:bg-rose-600/20 hover:text-rose-700 dark:hover:text-rose-400"><Trash2 className="h-4 w-4" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="space-y-3 md:hidden">
            {filtered.map((employee) => (
              <div key={employee.id} className="space-y-3 rounded-sm border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-white">{employee.name}</p>
                    <p className="font-mono text-xs text-slate-500 dark:text-slate-400">{employee.id} · {employee.role}</p>
                  </div>
                  <EmployeeStatusBadge status={employee.status} />
                </div>
                <div className="space-y-1 border-t border-slate-200 dark:border-slate-800 pt-2 text-xs text-slate-500 dark:text-slate-400">
                  <p><span className="text-slate-500">Dept:</span> {employee.department}</p>
                  <p><span className="text-slate-500">Email:</span> {employee.email}</p>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <button type="button" onClick={() => setViewId(employee.id)} className="flex items-center justify-center gap-1 rounded-sm border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 py-2 text-xs font-bold text-blue-700 dark:text-blue-300"><Eye className="h-3.5 w-3.5" /> View</button>
                  <button type="button" onClick={() => openEdit(employee)} className="flex items-center justify-center gap-1 rounded-sm border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 py-2 text-xs font-bold text-amber-700 dark:text-amber-300"><Pencil className="h-3.5 w-3.5" /> Edit</button>
                  <button type="button" onClick={() => setDeleteId(employee.id)} className="flex items-center justify-center gap-1 rounded-sm border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 py-2 text-xs font-bold text-rose-600 dark:text-rose-400"><Trash2 className="h-3.5 w-3.5" /> Delete</button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {form && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg overflow-hidden rounded-sm border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-md">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{form.mode === 'add' ? 'Add New Employee' : 'Edit Employee'}</h3>
              <button type="button" onClick={() => setForm(null)} className="rounded-sm p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-white"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleSave} className="space-y-4 p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400">Role
                  <select value={String(form.roleId)} onChange={(event) => setForm({ ...form, roleId: Number(event.target.value) })} className={selectClass}>
                    {roleOptions.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </label>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400">Office
                  <select value={String(form.officeId)} onChange={(event) => setForm({ ...form, officeId: Number(event.target.value) })} className={selectClass}>
                    {offices
                      .filter((office) => office.status !== 'Inactive' || office.id === form.officeId)
                      .map((office) => (
                        <option key={office.id} value={office.id}>{office.name}</option>
                      ))}
                    {offices.length === 0 && <option value={form.officeId}>Office #{form.officeId}</option>}
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400">First Name<input required value={form.firstName} onChange={(event) => setForm({ ...form, firstName: event.target.value })} placeholder="e.g. Zainal" className={`${fieldClass} mt-1 normal-case`} /></label>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400">Last Name<input required value={form.lastName} onChange={(event) => setForm({ ...form, lastName: event.target.value })} placeholder="e.g. Amir" className={`${fieldClass} mt-1 normal-case`} /></label>
              </div>
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400">Date of birth
                <input required type="date" value={form.dob} onChange={(event) => setForm({ ...form, dob: event.target.value })} className={`${dateField} mt-1`} />
              </label>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400">Department
                  <select required value={form.departmentId} onChange={(event) => setForm({ ...form, departmentId: event.target.value })} className={`${fieldClass} mt-1`}>
                    <option value="">Select a department</option>
                    {departmentsCatalog
                      .filter((item) => item.status === 'Active' || String(item.id) === form.departmentId)
                      .map((item) => (
                        <option key={item.id} value={String(item.id)}>{item.name}</option>
                      ))}
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400">Work Email<input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="name@attendify.my" className={`${fieldClass} mt-1 normal-case`} /></label>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400">Phone Number<input required value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="01133235584" className={`${fieldClass} mt-1 normal-case`} /></label>
              </div>
              {formError && <p className="text-sm text-rose-600">{formError}</p>}
              <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 dark:border-slate-800 pt-3">
                <button type="button" onClick={() => setForm(null)} className="rounded-sm border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">Cancel</button>
                <button type="submit" disabled={saving} className="rounded-sm bg-blue-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-500 disabled:opacity-60">{saving ? 'Saving…' : 'Save Employee'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-sm border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-md">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">Employee Profile</h3>
              <button type="button" onClick={() => setViewId(null)} className="rounded-sm p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-white"><X className="h-5 w-5" /></button>
            </div>
            <EmployeeProfile employee={viewing} onEdit={() => openEdit(viewing)} onClose={() => setViewId(null)} />
          </div>
        </div>
      )}

      {deleting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm space-y-4 rounded-sm border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-center shadow-md">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-sm border border-rose-500/30 bg-rose-500/15 text-rose-600 dark:text-rose-400"><Trash2 className="h-6 w-6" /></div>
            <div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Deactivate employee?</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">This will deactivate {deleting.name} ({deleting.id}).</p>
              {deleteError && <p className="text-sm text-rose-600">{deleteError}</p>}
            </div>
            <div className="flex items-center gap-2.5 pt-2">
              <button type="button" onClick={() => setDeleteId(null)} className="flex-1 rounded-sm border border-slate-300 dark:border-slate-700 py-2.5 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">Cancel</button>
              <button type="button" disabled={deactivating} onClick={confirmDeactivate} className="flex-1 rounded-sm bg-rose-600 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-rose-500 disabled:opacity-60">{deactivating ? 'Deactivating…' : 'Deactivate'}</button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

function EmployeeProfile({ employee, onEdit, onClose }: { employee: Employee; onEdit: () => void; onClose: () => void }) {
  return (
    <div className="space-y-5 p-6">
      <div className="flex items-center gap-4">
        <div>
          <div className="flex items-center gap-2"><h4 className="text-lg font-semibold text-slate-900 dark:text-white">{employee.name}</h4><EmployeeStatusBadge status={employee.status} /></div>
          <p className="mt-0.5 font-mono text-xs text-slate-500 dark:text-slate-400">{employee.id}{employee.joined ? ` · Joined ${employee.joined}` : ''}</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 rounded-sm border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 text-xs">
        <div><span className="block text-slate-500">Department</span><span className="font-bold text-slate-700 dark:text-slate-200">{employee.department}</span></div>
        <div><span className="block text-slate-500">Role</span><span className="font-bold text-slate-700 dark:text-slate-200">{employee.role}</span></div>
        <div><span className="block text-slate-500">Corporate Email</span><span className="font-semibold break-all text-slate-600 dark:text-slate-300">{employee.email}</span></div>
        <div><span className="block text-slate-500">Phone</span><span className="font-semibold text-slate-600 dark:text-slate-300">{employee.phone}</span></div>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onEdit} className="rounded-sm bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-500">Edit Profile</button>
        <button type="button" onClick={onClose} className="rounded-sm border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">Close</button>
      </div>
    </div>
  )
}

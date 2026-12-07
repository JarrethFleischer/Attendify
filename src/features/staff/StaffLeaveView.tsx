import { useEffect, useState, type FormEvent } from 'react'
import { Eye, Pencil, Plus, Trash2, X } from 'lucide-react'
import { useSession } from '../auth/useSession'
import {
  createLeave,
  deleteLeave,
  fetchMyLeaves,
  isLeaveOwnedBy,
  isLeaveResolved,
  leaveStatusLabel,
  leaveTypeId,
  normalizeLeaveStatus,
  toIsoDate,
  updateLeave,
  type AdminLeave,
} from '../leave/leavesApi'
import { useLeaveTypes } from '../leave/useLeaveTypes'

const fieldClass = 'mt-1.5 w-full rounded-sm border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-800 normal-case focus:ring-2 focus:ring-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100'
const dateField = `${fieldClass} scheme-light dark:scheme-dark`
const actionBase = 'inline-flex items-center gap-1 rounded-sm border px-2 py-1 text-[10px] font-bold uppercase tracking-wide transition-colors'
const actionView = `${actionBase} border-slate-300 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800`
const actionEdit = `${actionBase} border-amber-300 text-amber-700 hover:bg-amber-50 dark:border-amber-800 dark:text-amber-300 dark:hover:bg-amber-950/40`
const actionDelete = `${actionBase} border-rose-300 text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-300 dark:hover:bg-rose-950/40`

const emptyDraft = { type: '', days: '', startDate: '', endDate: '', reason: '' }

type PendingEdit = {
  leave: AdminLeave
  leaveType: number
  startDate: string
  endDate: string
  reason: string
}

export function StaffLeaveView() {
  const session = useSession()
  const [adding, setAdding] = useState(false)
  const [draft, setDraft] = useState(emptyDraft)
  const [leaves, setLeaves] = useState<AdminLeave[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [viewing, setViewing] = useState<AdminLeave | null>(null)
  const [editing, setEditing] = useState<AdminLeave | null>(null)
  const [editDraft, setEditDraft] = useState(emptyDraft)
  const [editError, setEditError] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)
  const [pendingEdit, setPendingEdit] = useState<PendingEdit | null>(null)
  const [pendingDelete, setPendingDelete] = useState<AdminLeave | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const { types: leaveTypes, error: leaveTypesError } = useLeaveTypes()

  async function loadLeaves() {
    setLoading(true)
    try {
      setLeaves(await fetchMyLeaves())
      setLoadError('')
    } catch (cause) {
      setLeaves([])
      setLoadError(cause instanceof Error ? cause.message : 'Leave records could not be loaded.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    fetchMyLeaves()
      .then((rows) => {
        if (!cancelled) setLeaves(rows)
      })
      .catch((cause: unknown) => {
        if (!cancelled) setLoadError(cause instanceof Error ? cause.message : 'Leave records could not be loaded.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [session?.name])

  function updateDates(next: { startDate?: string; endDate?: string }) {
    setDraft((current) => {
      const startDate = next.startDate ?? current.startDate
      const endDate = next.endDate ?? current.endDate
      const days = inclusiveDays(startDate, endDate)
      return { ...current, startDate, endDate, days: days === null ? current.days : String(days) }
    })
  }

  async function submitLeave(event: FormEvent) {
    event.preventDefault()
    const leaveType = Number(draft.type)
    const days = Number(draft.days)
    if (!leaveType || !draft.startDate || !draft.endDate || !draft.reason.trim() || !Number.isFinite(days) || days <= 0) return
    if (draft.endDate < draft.startDate) return
    setSubmitting(true)
    setFormError('')
    try {
      await createLeave({
        leaveType,
        startDate: draft.startDate,
        endDate: draft.endDate,
        reason: draft.reason.trim(),
      })
      setDraft(emptyDraft)
      setAdding(false)
      await loadLeaves()
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : 'Leave could not be submitted.')
    } finally {
      setSubmitting(false)
    }
  }

  function openEdit(leave: AdminLeave) {
    if (!isLeaveOwnedBy(leave, session?.id) || isLeaveResolved(leave.status)) return
    setViewing(null)
    setEditing(leave)
    setEditError('')
    setEditDraft({
      type: String(leaveTypeId(leave.leave_type, leaveTypes)),
      days: String(leave.days),
      startDate: toIsoDate(leave.start_date),
      endDate: toIsoDate(leave.end_date),
      reason: leave.reason,
    })
  }

  function saveEdit(event: FormEvent) {
    event.preventDefault()
    if (!editing) return
    const leaveType = Number(editDraft.type)
    if (!leaveType || !editDraft.startDate || !editDraft.endDate || !editDraft.reason.trim()) {
      setEditError('Select a leave type, both dates, and a reason.')
      return
    }
    if (editDraft.endDate < editDraft.startDate) {
      setEditError('The end date cannot be before the start date.')
      return
    }
    setEditError('')
    setPendingEdit({
      leave: editing,
      leaveType,
      startDate: editDraft.startDate,
      endDate: editDraft.endDate,
      reason: editDraft.reason.trim(),
    })
  }

  async function confirmEdit() {
    if (!pendingEdit) return
    setSavingEdit(true)
    setEditError('')
    try {
      await updateLeave(pendingEdit.leave.id, {
        leaveType: pendingEdit.leaveType,
        startDate: pendingEdit.startDate,
        endDate: pendingEdit.endDate,
        reason: pendingEdit.reason,
        officeId: pendingEdit.leave.office?.id ?? 1,
      })
      setPendingEdit(null)
      setEditing(null)
      setViewing(null)
      await loadLeaves()
    } catch (cause) {
      setPendingEdit(null)
      setEditError(cause instanceof Error ? cause.message : 'Leave could not be updated.')
    } finally {
      setSavingEdit(false)
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return
    setDeleting(true)
    setDeleteError('')
    try {
      await deleteLeave(pendingDelete.id)
      setPendingDelete(null)
      setViewing(null)
      await loadLeaves()
    } catch (cause) {
      setDeleteError(cause instanceof Error ? cause.message : 'Leave could not be deleted.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <section className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-2xl font-semibold text-slate-900 dark:text-white">My Leave</h2>
          <button type="button" onClick={() => { setDraft(emptyDraft); setFormError(''); setAdding(true) }} className="inline-flex items-center justify-center gap-2 self-start rounded-sm bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500">
            <Plus className="h-4 w-4" />
            Add Leave
          </button>
        </div>
        <div className="overflow-hidden rounded-sm border border-slate-300 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-300 bg-slate-50 text-[11px] font-bold tracking-wider text-slate-500 uppercase dark:border-slate-700 dark:bg-slate-950/80">
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">Dates</th>
                  <th className="px-5 py-3">Days</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Reason</th>
                  <th className="px-5 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {loading ? (
                  <tr><td colSpan={6} className="px-5 py-10 text-center text-slate-500">Loading leave…</td></tr>
                ) : loadError ? (
                  <tr><td colSpan={6} className="px-5 py-10 text-center text-rose-600">{loadError}</td></tr>
                ) : leaves.length === 0 ? (
                  <tr><td colSpan={6} className="px-5 py-10 text-center text-slate-500">No leave records for {session?.name ?? 'this account'}.</td></tr>
                ) : leaves.map((leave) => {
                  const resolved = isLeaveResolved(leave.status)
                  const owned = isLeaveOwnedBy(leave, session?.id)
                  return (
                    <tr key={leave.id}>
                      <td className="px-5 py-3 font-medium text-slate-800 dark:text-slate-100">{leave.leave_type}</td>
                      <td className="px-5 py-3 text-slate-600 dark:text-slate-300">{leave.start_date} – {leave.end_date}</td>
                      <td className="px-5 py-3 tabular-nums">{leave.days}</td>
                      <td className="px-5 py-3"><LeaveStatusBadge status={leave.status} /></td>
                      <td className="px-5 py-3 text-slate-600 dark:text-slate-300">{leave.reason}</td>
                      <td className="px-5 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button type="button" onClick={() => setViewing(leave)} className={actionView}>
                            <Eye className="h-3 w-3" />
                            View
                          </button>
                          {!resolved && owned && (
                            <button type="button" onClick={() => openEdit(leave)} className={actionEdit}>
                              <Pencil className="h-3 w-3" />
                              Edit
                            </button>
                          )}
                          {!resolved && owned && (
                            <button type="button" onClick={() => { setDeleteError(''); setPendingDelete(leave) }} className={actionDelete}>
                              <Trash2 className="h-3 w-3" />
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {viewing && (() => {
        const resolved = isLeaveResolved(viewing.status)
        const owned = isLeaveOwnedBy(viewing, session?.id)
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
            <section className="w-full max-w-lg overflow-hidden rounded-none border border-slate-300 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
              <div className="flex items-start justify-between gap-4 border-b border-slate-300 px-5 py-4 dark:border-slate-700">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Leave request</p>
                  <h3 className="mt-0.5 text-lg font-semibold text-slate-900 dark:text-white">{viewing.leave_type}</h3>
                  <p className="text-xs text-slate-500">{leaveStatusLabel(viewing.status)} · {viewing.days} day(s)</p>
                </div>
                <button type="button" aria-label="Close" onClick={() => setViewing(null)} className="rounded-sm p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"><X className="h-5 w-5" /></button>
              </div>
              <dl className="space-y-3 px-5 py-4 text-sm">
                <div className="flex justify-between gap-4"><dt className="text-slate-500">Dates</dt><dd className="text-slate-800 dark:text-slate-100">{viewing.start_date} – {viewing.end_date}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-slate-500">Office</dt><dd className="text-slate-800 dark:text-slate-100">{viewing.office?.name ?? '—'}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-slate-500">Reason</dt><dd className="mt-1 text-slate-800 dark:text-slate-100">{viewing.reason}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-slate-500">Submitted</dt><dd className="text-slate-800 dark:text-slate-100">{viewing.created_at}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-slate-500">Reviewed</dt><dd className="text-slate-800 dark:text-slate-100">{viewing.reviewed_at ?? '—'}</dd></div>
              </dl>
              <div className="flex flex-wrap justify-end gap-2 border-t border-slate-300 px-5 py-4 dark:border-slate-700">
                <button type="button" onClick={() => setViewing(null)} className={`${actionView} px-4 py-2 text-xs`}>Close</button>
                {!resolved && owned && (
                  <>
                    <button type="button" onClick={() => openEdit(viewing)} className={`${actionEdit} px-4 py-2 text-xs`}>
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button type="button" onClick={() => { setDeleteError(''); setPendingDelete(viewing) }} className={`${actionDelete} px-4 py-2 text-xs`}>
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </>
                )}
              </div>
            </section>
          </div>
        )
      })()}

      {editing && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg overflow-hidden rounded-none border border-slate-300 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-300 px-6 py-4 dark:border-slate-700">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Pending request</p>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Edit leave</h3>
              </div>
              <button type="button" onClick={() => setEditing(null)} aria-label="Close" className="rounded-sm p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={saveEdit} className="space-y-4 p-6">
              <label className="block text-xs font-bold tracking-wider text-slate-500 uppercase">Type
                <select required value={editDraft.type} onChange={(event) => setEditDraft({ ...editDraft, type: event.target.value })} className={fieldClass}>
                  {leaveTypes.map((type) => <option key={type.id} value={type.id}>{type.label}</option>)}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-4">
                <label className="block text-xs font-bold tracking-wider text-slate-500 uppercase">Start date
                  <input required type="date" value={editDraft.startDate} onChange={(event) => setEditDraft({ ...editDraft, startDate: event.target.value })} className={dateField} />
                </label>
                <label className="block text-xs font-bold tracking-wider text-slate-500 uppercase">End date
                  <input required type="date" min={editDraft.startDate || undefined} value={editDraft.endDate} onChange={(event) => setEditDraft({ ...editDraft, endDate: event.target.value })} className={dateField} />
                </label>
              </div>
              <label className="block text-xs font-bold tracking-wider text-slate-500 uppercase">Reason
                <textarea required rows={3} value={editDraft.reason} onChange={(event) => setEditDraft({ ...editDraft, reason: event.target.value })} className={`${fieldClass} resize-none`} />
              </label>
              {editError && <p className="text-sm text-rose-600">{editError}</p>}
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setEditing(null)} className="rounded-sm border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300">Cancel</button>
                <button type="submit" disabled={savingEdit} className="rounded-sm bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{savingEdit ? 'Saving…' : 'Review changes'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {pendingEdit && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-none border border-slate-300 bg-white p-6 dark:border-slate-700 dark:bg-slate-900">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Verification</p>
            <h3 className="mt-0.5 text-lg font-semibold text-slate-900 dark:text-white">Save leave changes?</h3>
            <p className="mt-1 text-sm text-slate-500">Request #{pendingEdit.leave.id} · {pendingEdit.leave.leave_type}</p>
            <dl className="mt-4 space-y-2 rounded-sm border border-slate-300 bg-slate-50 px-3 py-3 text-xs dark:border-slate-700 dark:bg-slate-950">
              <div className="flex justify-between gap-4"><dt className="text-slate-500">Type</dt><dd className="font-semibold text-slate-800 dark:text-slate-100">{leaveTypes.find((type) => type.id === pendingEdit.leaveType)?.label ?? pendingEdit.leaveType}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-slate-500">Dates</dt><dd className="font-semibold text-slate-800 dark:text-slate-100">{pendingEdit.startDate} – {pendingEdit.endDate}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-slate-500">Reason</dt><dd className="max-w-[60%] text-right font-medium text-slate-800 dark:text-slate-100">{pendingEdit.reason}</dd></div>
            </dl>
            {editError && <p className="mt-3 text-sm text-rose-600">{editError}</p>}
            <div className="mt-5 flex gap-2">
              <button type="button" onClick={() => setPendingEdit(null)} className="flex-1 rounded-sm border border-slate-300 py-2 text-sm font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300">Cancel</button>
              <button type="button" onClick={confirmEdit} disabled={savingEdit} className="flex-1 rounded-sm bg-blue-600 py-2 text-sm font-semibold text-white disabled:opacity-60">{savingEdit ? 'Saving…' : 'Confirm save'}</button>
            </div>
          </div>
        </div>
      )}

      {pendingDelete && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-none border border-slate-300 bg-white p-6 dark:border-slate-700 dark:bg-slate-900">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Verification</p>
            <h3 className="mt-0.5 text-lg font-semibold text-slate-900 dark:text-white">Delete this leave?</h3>
            <p className="mt-1 text-sm text-slate-500">{pendingDelete.leave_type} · {pendingDelete.start_date} – {pendingDelete.end_date}</p>
            <p className="mt-3 rounded-sm border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
              This permanently deletes request #{pendingDelete.id}. This action cannot be undone.
            </p>
            {deleteError && <p className="mt-3 text-sm text-rose-600">{deleteError}</p>}
            <div className="mt-5 flex gap-2">
              <button type="button" onClick={() => setPendingDelete(null)} className="flex-1 rounded-sm border border-slate-300 py-2 text-sm font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300">Cancel</button>
              <button type="button" onClick={confirmDelete} disabled={deleting} className="flex-1 rounded-sm bg-rose-600 py-2 text-sm font-semibold text-white disabled:opacity-60">{deleting ? 'Deleting…' : 'Confirm delete'}</button>
            </div>
          </div>
        </div>
      )}

      {adding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-none border border-slate-300 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-300 px-6 py-4 dark:border-slate-700">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Add a Leave</h3>
              <button type="button" onClick={() => setAdding(false)} aria-label="Close" className="rounded-sm p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={submitLeave} className="flex min-h-0 flex-1 flex-col">
              <div className="space-y-4 overflow-y-auto px-6 py-5">
                <label className="block text-xs font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">Type
                  <select required value={draft.type} onChange={(event) => setDraft({ ...draft, type: event.target.value })} className={fieldClass}>
                    <option value="">Select a leave type</option>
                    {leaveTypes.map((type) => <option key={type.id} value={type.id}>{type.label}</option>)}
                  </select>
                </label>
                <label className="block text-xs font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">Day(s) requested
                  <input required min={1} step={1} type="number" value={draft.days} onChange={(event) => setDraft({ ...draft, days: event.target.value })} placeholder="1" className={fieldClass} />
                </label>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block text-xs font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">Start date
                    <input required type="date" value={draft.startDate} onChange={(event) => updateDates({ startDate: event.target.value })} className={dateField} />
                  </label>
                  <label className="block text-xs font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">End date
                    <input required type="date" min={draft.startDate || undefined} value={draft.endDate} onChange={(event) => updateDates({ endDate: event.target.value })} className={dateField} />
                  </label>
                </div>
                <label className="block text-xs font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">Reason
                  <textarea required rows={4} value={draft.reason} onChange={(event) => setDraft({ ...draft, reason: event.target.value })} placeholder="Why is this leave needed?" className={`${fieldClass} resize-none`} />
                </label>
                {leaveTypesError && <p className="text-sm text-rose-600">{leaveTypesError}</p>}
                {formError && <p className="rounded-sm border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">{formError}</p>}
              </div>
              <div className="flex items-center justify-end gap-2.5 border-t border-slate-300 px-6 py-4 dark:border-slate-700">
                <button type="button" onClick={() => setAdding(false)} className="rounded-sm border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">Discard</button>
                <button type="submit" disabled={submitting} className="rounded-sm bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60">{submitting ? 'Submitting…' : 'Submit'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}

function LeaveStatusBadge({ status }: { status: string | number }) {
  const normalized = normalizeLeaveStatus(status)
  const tone = normalized === 'approved'
    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
    : normalized === 'rejected'
      ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
      : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
  return <span className={`rounded-sm px-2.5 py-0.5 text-xs font-medium ${tone}`}>{leaveStatusLabel(status)}</span>
}

function inclusiveDays(startDate: string, endDate: string) {
  if (!startDate || !endDate || endDate < startDate) return null
  const start = new Date(`${startDate}T00:00:00`)
  const end = new Date(`${endDate}T00:00:00`)
  return Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1
}

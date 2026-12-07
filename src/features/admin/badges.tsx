import type { EmployeeStatus, Punctuality } from './types'

export function PunctualityPill({ value }: { value: Punctuality }) {
  const onTime = value === 'On Time'
  const tone = onTime
    ? 'bg-green-100 text-green-800 dark:bg-green-500/20 dark:text-green-400'
    : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-400'
  return <span className={`rounded px-2.5 py-0.5 text-xs font-medium ${tone}`}>{value}</span>
}

export function EmployeeStatusBadge({ status }: { status: EmployeeStatus }) {
  const styles = {
    Active: 'bg-green-100 text-green-800 dark:bg-green-500/20 dark:text-green-400',
    'On Leave': 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-400',
    Inactive: 'bg-slate-200 text-slate-700 dark:bg-slate-700/60 dark:text-slate-300',
  }
  return <span className={`rounded px-2.5 py-0.5 text-xs font-medium ${styles[status]}`}>{status}</span>
}
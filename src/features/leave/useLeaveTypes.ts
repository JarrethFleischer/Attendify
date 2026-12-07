import { useEffect, useState } from 'react'
import { fetchLeaveTypes, type LeaveOption } from './leavesApi'

export function useLeaveTypes() {
  const [types, setTypes] = useState<LeaveOption[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    fetchLeaveTypes()
      .then((rows) => {
        if (!cancelled) setTypes(rows)
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : 'Leave types could not be loaded.')
      })
    return () => {
      cancelled = true
    }
  }, [])

  return { types, error }
}

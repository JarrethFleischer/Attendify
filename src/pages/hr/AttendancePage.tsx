import type { AttendanceRecord } from '../../types'

const records: AttendanceRecord[] = [
  {
    id: '1',
    staffName: 'Amina Yusuf',
    date: '2026-11-22',
    checkInTime: '08:52',
    checkOutTime: null,
    status: 'present',
  },
  {
    id: '2',
    staffName: 'Daniel Okonkwo',
    date: '2026-11-22',
    checkInTime: '09:18',
    checkOutTime: null,
    status: 'late',
  },
]

export function AttendancePage() {
  return (
    <section>
      <h1>Staff attendance</h1>
      <div className="overflow-x-auto">
        <table>
        <thead>
          <tr>
            <th>Staff</th>
            <th>Date</th>
            <th>Check in</th>
            <th>Check out</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {records.map((record) => (
            <tr key={record.id}>
              <td>{record.staffName}</td>
              <td>{record.date}</td>
              <td>{record.checkInTime ?? '—'}</td>
              <td>{record.checkOutTime ?? '—'}</td>
              <td>{record.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </section>
  )
}

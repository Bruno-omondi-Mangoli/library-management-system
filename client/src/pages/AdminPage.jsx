import { useEffect, useState } from 'react'
import axios from 'axios'
import { useAuth } from '../context/AuthContext.jsx'
import { getErrorMessage } from '../utils/getErrorMessage.js'

const API = import.meta.env.VITE_API_URL

// The buttons shown for each status, mirroring the backend's allowed transitions
const ACTIONS = {
  REQUESTED: [
    { label: 'Approve', status: 'APPROVED' },
    { label: 'Reject', status: 'CANCELLED' },
  ],
  APPROVED: [
    { label: 'Mark borrowed', status: 'BORROWED' },
    { label: 'Cancel', status: 'CANCELLED' },
  ],
  BORROWED: [
    { label: 'Mark returned', status: 'RETURNED' },
    { label: 'Mark overdue', status: 'OVERDUE' },
  ],
  OVERDUE: [{ label: 'Mark returned', status: 'RETURNED' }],
  RETURNED: [],
  CANCELLED: [],
}

const BORROW_STATUSES = Object.keys(ACTIONS)

const cell = 'whitespace-nowrap px-3 py-2 text-left text-sm'
const smallButton =
  'rounded-md border border-gray-300 px-2 py-1 text-xs font-medium hover:bg-gray-100'

function formatDate(value) {
  return value ? new Date(value).toLocaleDateString() : '-'
}

function BorrowRequestsTab({ token }) {
  const [requests, setRequests] = useState([])
  const [filter, setFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)

    axios
      .get(`${API}/admin/borrow-requests`, {
        headers: { Authorization: `Bearer ${token}` },
        params: filter ? { status: filter } : {},
        signal: controller.signal,
      })
      .then((res) => setRequests(res.data))
      .catch((err) => {
        if (axios.isCancel(err)) return
        setError(getErrorMessage(err))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [token, filter, reload])

  const changeStatus = async (id, status) => {
    setError(null)
    try {
      await axios.patch(
        `${API}/admin/borrow-requests/${id}`,
        { status },
        { headers: { Authorization: `Bearer ${token}` } },
      )
      setReload((n) => n + 1)
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  return (
    <div>
      <div className="mb-3 flex items-center gap-2">
        <label htmlFor="statusFilter" className="text-sm font-medium">
          Status
        </label>
        <select
          id="statusFilter"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm"
        >
          <option value="">All</option>
          {BORROW_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <p role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-gray-600">Loading requests...</p>
      ) : requests.length === 0 ? (
        <p className="rounded-lg border border-dashed border-gray-300 bg-white p-6 text-center text-sm text-gray-600">
          No borrow requests found.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                {['ID', 'Patron', 'Book', 'Status', 'Requested', 'Due', 'Fine', 'Actions'].map(
                  (h) => (
                    <th key={h} className={cell}>
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {requests.map((r) => (
                <tr key={r.id}>
                  <td className={cell}>{r.id}</td>
                  <td className={cell}>{r.user?.name}</td>
                  <td className={cell}>
                    {r.bookTitle}
                    <span className="block text-xs text-gray-500">{r.bookAuthor}</span>
                  </td>
                  <td className={cell}>{r.status}</td>
                  <td className={cell}>{formatDate(r.requestDate)}</td>
                  <td className={cell}>{formatDate(r.dueDate)}</td>
                  <td className={cell}>{r.fineAmount > 0 ? r.fineAmount : '-'}</td>
                  <td className={cell}>
                    <div className="flex gap-2">
                      {ACTIONS[r.status].map((a) => (
                        <button
                          key={a.status}
                          onClick={() => changeStatus(r.id, a.status)}
                          className={smallButton}
                        >
                          {a.label}
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function BookingsTab({ token }) {
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)

    axios
      .get(`${API}/admin/bookings`, {
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal,
      })
      .then((res) => setBookings(res.data))
      .catch((err) => {
        if (axios.isCancel(err)) return
        setError(getErrorMessage(err))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [token, reload])

  const cancelBooking = async (id) => {
    setError(null)
    try {
      await axios.patch(
        `${API}/admin/bookings/${id}/cancel`,
        {},
        { headers: { Authorization: `Bearer ${token}` } },
      )
      setReload((n) => n + 1)
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  if (loading) return <p className="text-sm text-gray-600">Loading bookings...</p>

  return (
    <div>
      {error && (
        <p role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {bookings.length === 0 ? (
        <p className="rounded-lg border border-dashed border-gray-300 bg-white p-6 text-center text-sm text-gray-600">
          No bookings found.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                {['ID', 'Patron', 'Space', 'Date', 'Time', 'Status', 'Actions'].map((h) => (
                  <th key={h} className={cell}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td className={cell}>{b.id}</td>
                  <td className={cell}>{b.user?.name}</td>
                  <td className={cell}>{b.space?.name}</td>
                  <td className={cell}>{b.date}</td>
                  <td className={cell}>
                    {b.startTime} to {b.endTime}
                  </td>
                  <td className={cell}>{b.status}</td>
                  <td className={cell}>
                    {b.status === 'CONFIRMED' && (
                      <button onClick={() => cancelBooking(b.id)} className={smallButton}>
                        Cancel booking
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function AdminPage() {
  const { token } = useAuth()
  const [tab, setTab] = useState('borrow')

  const tabClasses = (name) =>
    `rounded-md px-4 py-2 text-sm font-medium ${
      tab === name ? 'bg-indigo-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-100'
    }`

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Librarian dashboard</h1>
      <div className="mb-4 flex gap-2">
        <button onClick={() => setTab('borrow')} className={tabClasses('borrow')}>
          Borrow requests
        </button>
        <button onClick={() => setTab('bookings')} className={tabClasses('bookings')}>
          Space bookings
        </button>
      </div>
      {tab === 'borrow' ? <BorrowRequestsTab token={token} /> : <BookingsTab token={token} />}
    </div>
  )
}

export default AdminPage
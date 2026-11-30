import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { useReadingList } from '../context/ReadingListContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { getErrorMessage } from '../utils/getErrorMessage.js'

function ReadingListPage() {
  const { readingList, dispatch } = useReadingList()
  const { token } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [notice, setNotice] = useState(null)
  const [errors, setErrors] = useState({})

  const requestBorrow = async (book) => {
    if (!token) {
      navigate('/login', { state: { from: location } })
      return
    }

    setErrors((prev) => ({ ...prev, [book.id]: null }))
    try {
      await axios.post(
        `${import.meta.env.VITE_API_URL}/borrow-requests`,
        { bookId: book.id },
        { headers: { Authorization: `Bearer ${token}` } },
      )
      dispatch({ type: 'REMOVE_BOOK', payload: book.id })
      setNotice(`Borrow request sent for "${book.title}". A librarian will review it.`)
    } catch (err) {
      setErrors((prev) => ({ ...prev, [book.id]: getErrorMessage(err) }))
    }
  }

  const noticeBox = notice && (
    <p role="status" className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">
      {notice}
    </p>
  )

  if (readingList.length === 0) {
    return (
      <div>
        {noticeBox}
        <div className="rounded-lg border border-dashed border-gray-300 bg-white p-10 text-center">
          <p className="font-medium">Your reading list is empty</p>
          <p className="mt-1 text-sm text-gray-600">
            Browse the catalog and add books you want to read.
          </p>
          <Link to="/" className="mt-4 inline-block text-indigo-600 hover:underline">
            Go to the catalog
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div>
      {noticeBox}
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Reading list ({readingList.length})</h1>
        <button
          onClick={() => dispatch({ type: 'CLEAR_LIST' })}
          className="rounded-lg border border-red-300 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
        >
          Clear list
        </button>
      </div>

      <ul className="space-y-3">
        {readingList.map((book) => (
          <li
            key={book.id}
            className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <Link
                  to={`/books/${book.id}`}
                  className="font-semibold text-indigo-700 hover:underline"
                >
                  {book.title}
                </Link>
                <p className="text-sm text-gray-600">
                  by {book.author}
                  {book.genre && ` · ${book.genre}`}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => requestBorrow(book)}
                  className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                >
                  Request to borrow
                </button>
                <button
                  onClick={() => dispatch({ type: 'REMOVE_BOOK', payload: book.id })}
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm hover:bg-gray-100"
                >
                  Remove
                </button>
              </div>
            </div>
            {errors[book.id] && (
              <p role="alert" className="mt-2 text-sm text-red-700">
                {errors[book.id]}
              </p>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

export default ReadingListPage
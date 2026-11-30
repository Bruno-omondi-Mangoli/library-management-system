import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

function ProtectedRoute({ children, role }) {
  const { token, user } = useAuth()
  const location = useLocation()

  // No token: send the user to /login and remember where they were going
  if (!token) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  // Optional role check (for example the librarian-only admin page)
  if (role && user?.role !== role) {
    return <Navigate to="/" replace />
  }

  return children
}

export default ProtectedRoute
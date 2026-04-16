import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { getAccessToken } from './services/api'
import Login from './pages/Login'
import Register from './pages/Register'
import Home from './pages/Home'
import Dashboard from './pages/Dashboard'
import Orders from './pages/Orders'
import CreateOrder from './pages/CreateOrder'

const RequireAuth = () => {
  const location = useLocation()
  const isAuthenticated = Boolean(getAccessToken())

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <Outlet />
}

function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={<Navigate to={getAccessToken() ? '/home' : '/login'} replace />}
      />

      <Route
        path="/login"
        element={<Login />}
      />

      <Route
        path="/register"
        element={<Register />}
      />

      <Route element={<RequireAuth />}>
        <Route
          path="/home"
          element={<Home />}
        />
        <Route
          path="/dashboard"
          element={<Dashboard />}
        />
        <Route
          path="/orders"
          element={<Orders />}
        />
        <Route
          path="/orders/new"
          element={<CreateOrder />}
        />
      </Route>

      <Route
        path="*"
        element={<Navigate to={getAccessToken() ? '/home' : '/login'} replace />}
      />
    </Routes>
  )
}

export default App

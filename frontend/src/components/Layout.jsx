import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const loc = useLocation()

  const handleLogout = () => { logout(); navigate('/login') }
  const isActive = (path) => loc.pathname.startsWith(path) ? 'nav-link active' : 'nav-link'

  return (
    <div className="layout">
      <aside className="sidebar">
        <Link to="/" className="sidebar-logo">
          <span className="logo-icon">◎</span>
          <span className="logo-text">EduLearn</span>
        </Link>
        <div className="sidebar-user">
          <div className="user-avatar-lg">{user?.name?.[0]?.toUpperCase()}</div>
          <div className="user-info">
            <div className="user-name-sm">{user?.name}</div>
            <div className="user-role-badge">{user?.role}</div>
          </div>
        </div>
        <nav className="sidebar-nav">
          <Link to="/dashboard" className={isActive('/dashboard')}>
            <span>⊞</span> Dashboard
          </Link>
          <Link to="/courses" className={isActive('/courses')}>
            <span>◫</span> Courses
          </Link>
          {user?.role === 'admin' && (
            <Link to="/dashboard" className="nav-link">
              <span>⚙</span> Admin Panel
            </Link>
          )}
        </nav>
        <button onClick={handleLogout} className="logout-btn">
          <span>→</span> Sign Out
        </button>
      </aside>
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  )
}

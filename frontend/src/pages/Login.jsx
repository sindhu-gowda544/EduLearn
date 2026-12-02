import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true); setError('')
    try {
      const user = await login(form.email, form.password)
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.detail || 'Login failed')
    } finally { setLoading(false) }
  }

  const fillDemo = (role) => {
    const creds = {
      admin:   { email: 'admin@edulearn.com',   password: 'admin123' },
      teacher: { email: 'teacher@edulearn.com', password: 'teacher123' },
      student: { email: 'student@edulearn.com', password: 'student123' },
    }
    setForm(creds[role])
  }

  return (
    <div className="auth-page">
      <div className="auth-bg">
        <div className="auth-orb orb1"></div>
        <div className="auth-orb orb2"></div>
        <div className="auth-orb orb3"></div>
      </div>
      <div className="auth-card">
        <div className="auth-logo">
          <span className="logo-icon-lg">◎</span>
          <span className="logo-text-lg">EduLearn</span>
        </div>
        <h2 className="auth-title">Welcome back</h2>
        <p className="auth-sub">Sign in to continue learning</p>

        {error && <div className="error-box">✕ {error}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label>Email</label>
            <input type="email" value={form.email} placeholder="your@email.com"
              onChange={e => setForm({...form, email: e.target.value})} required />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input type="password" value={form.password} placeholder="••••••••"
              onChange={e => setForm({...form, password: e.target.value})} required />
          </div>
          <button type="submit" className="auth-btn" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In →'}
          </button>
        </form>

        <div className="demo-section">
          <div className="demo-label">Quick Demo Login</div>
          <div className="demo-btns">
            <button onClick={() => fillDemo('student')} className="demo-btn student">Student</button>
            <button onClick={() => fillDemo('teacher')} className="demo-btn teacher">Teacher</button>
            <button onClick={() => fillDemo('admin')} className="demo-btn admin">Admin</button>
          </div>
        </div>

        <p className="auth-switch">
          Don't have an account? <Link to="/register">Register here</Link>
        </p>
      </div>
    </div>
  )
}

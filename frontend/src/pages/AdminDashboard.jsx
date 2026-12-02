import { useState, useEffect } from 'react'
import api from '../api/client'

export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [users, setUsers] = useState([])
  const [courses, setCourses] = useState([])
  const [tab, setTab] = useState('overview')
  const [newCat, setNewCat] = useState('')
  const [msg, setMsg] = useState('')

  useEffect(() => {
    api.get('/api/admin/stats').then(r => setStats(r.data))
    api.get('/api/users/').then(r => setUsers(r.data))
    api.get('/api/courses/').then(r => setCourses(r.data))
  }, [])

  const toggleUser = async (id) => {
    const res = await api.put(`/api/users/${id}/toggle`)
    setUsers(users.map(u => u.id === id ? {...u, is_active: res.data.is_active} : u))
  }

  const addCategory = async (e) => {
    e.preventDefault()
    await api.post(`/api/admin/categories?name=${newCat}`)
    setMsg(`Category "${newCat}" added!`)
    setNewCat('')
  }

  return (
    <div className="dashboard">
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Dashboard</h1>
          <p className="page-sub">Manage the entire EduLearn platform</p>
        </div>
      </div>

      {msg && <div className="success-box">✓ {msg}</div>}

      {/* Stats */}
      {stats && (
        <div className="stats-grid">
          <div className="stat-card blue"><div className="stat-icon">👥</div>
            <div className="stat-num">{stats.total_users}</div><div className="stat-label">Total Users</div></div>
          <div className="stat-card green"><div className="stat-icon">◫</div>
            <div className="stat-num">{stats.total_courses}</div><div className="stat-label">Courses</div></div>
          <div className="stat-card purple"><div className="stat-icon">📝</div>
            <div className="stat-num">{stats.total_enrollments}</div><div className="stat-label">Enrollments</div></div>
          <div className="stat-card gold"><div className="stat-icon">★</div>
            <div className="stat-num">{stats.avg_rating}</div><div className="stat-label">Avg Rating</div></div>
        </div>
      )}

      {/* Tabs */}
      <div className="tab-bar">
        {['overview','users','courses','settings'].map(t => (
          <button key={t} onClick={() => setTab(t)} className={`tab-btn ${tab===t?'active':''}`}>
            {t.charAt(0).toUpperCase()+t.slice(1)}
          </button>
        ))}
      </div>

      {tab === 'users' && (
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id}>
                  <td><strong>{u.name}</strong></td>
                  <td>{u.email}</td>
                  <td><span className={`role-badge ${u.role}`}>{u.role}</span></td>
                  <td><span className={`status-badge ${u.is_active?'active':'inactive'}`}>
                    {u.is_active ? 'Active' : 'Disabled'}
                  </span></td>
                  <td>
                    <button onClick={() => toggleUser(u.id)}
                      className={`btn-xs ${u.is_active?'red':'green'}`}>
                      {u.is_active ? 'Disable' : 'Enable'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'courses' && (
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Title</th><th>Teacher</th><th>Category</th><th>Level</th><th>Status</th></tr></thead>
            <tbody>
              {courses.map(c => (
                <tr key={c.id}>
                  <td><strong>{c.title}</strong></td>
                  <td>{c.teacher?.name || '-'}</td>
                  <td>{c.category?.name || '-'}</td>
                  <td><span className={`level-badge ${c.level}`}>{c.level}</span></td>
                  <td><span className={`status-badge ${c.is_active?'active':'inactive'}`}>
                    {c.is_active ? 'Active' : 'Inactive'}
                  </span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'settings' && (
        <div className="card form-card">
          <h2 className="card-title">Add Course Category</h2>
          <form onSubmit={addCategory} style={{display:'flex', gap:'12px', alignItems:'flex-end'}}>
            <div className="form-group" style={{flex:1, marginBottom:0}}>
              <label>Category Name</label>
              <input type="text" value={newCat} placeholder="e.g. Blockchain"
                onChange={e => setNewCat(e.target.value)} required />
            </div>
            <button type="submit" className="btn-primary">Add Category</button>
          </form>
        </div>
      )}

      {tab === 'overview' && stats && (
        <div className="overview-cards">
          <div className="card">
            <h3 className="card-title">User Breakdown</h3>
            <div className="breakdown">
              <div className="breakdown-item">
                <span>Students</span><strong>{stats.total_students}</strong>
              </div>
              <div className="breakdown-item">
                <span>Teachers</span><strong>{stats.total_teachers}</strong>
              </div>
              <div className="breakdown-item">
                <span>Total Ratings</span><strong>{stats.total_ratings}</strong>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

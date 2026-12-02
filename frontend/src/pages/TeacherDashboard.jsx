import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import api from '../api/client'

export default function TeacherDashboard() {
  const { user } = useAuth()
  const [courses, setCourses] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [categories, setCategories] = useState([])
  const [form, setForm] = useState({ title:'', description:'', level:'beginner', duration:'', category_id:'', thumbnail:'' })
  const [msg, setMsg] = useState('')

  useEffect(() => {
    api.get('/api/courses/').then(r => setCourses(r.data.filter(c => c.teacher?.email === user.email)))
    api.get('/api/admin/categories').then(r => setCategories(r.data))
  }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    try {
      const res = await api.post('/api/courses/', form)
      setCourses([...courses, res.data])
      setShowForm(false)
      setMsg('Course created successfully!')
      setForm({ title:'', description:'', level:'beginner', duration:'', category_id:'', thumbnail:'' })
    } catch(err) { setMsg('Error: ' + (err.response?.data?.detail || 'Failed')) }
  }

  return (
    <div className="dashboard">
      <div className="page-header">
        <div>
          <h1 className="page-title">Teacher Dashboard</h1>
          <p className="page-sub">Manage your courses and students</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary">
          {showForm ? '✕ Cancel' : '+ New Course'}
        </button>
      </div>

      {msg && <div className="success-box">✓ {msg}</div>}

      <div className="stats-grid">
        <div className="stat-card blue"><div className="stat-icon">◫</div>
          <div className="stat-num">{courses.length}</div><div className="stat-label">My Courses</div></div>
        <div className="stat-card green"><div className="stat-icon">👥</div>
          <div className="stat-num">-</div><div className="stat-label">Total Students</div></div>
        <div className="stat-card purple"><div className="stat-icon">★</div>
          <div className="stat-num">-</div><div className="stat-label">Avg Rating</div></div>
      </div>

      {showForm && (
        <div className="card form-card">
          <h2 className="card-title">Create New Course</h2>
          <form onSubmit={handleCreate} className="grid-form">
            <div className="form-group full">
              <label>Course Title</label>
              <input type="text" value={form.title} placeholder="e.g. Python for Beginners"
                onChange={e => setForm({...form, title: e.target.value})} required />
            </div>
            <div className="form-group full">
              <label>Description</label>
              <textarea rows={3} value={form.description} placeholder="Describe what students will learn..."
                onChange={e => setForm({...form, description: e.target.value})} />
            </div>
            <div className="form-group">
              <label>Level</label>
              <select value={form.level} onChange={e => setForm({...form, level: e.target.value})}>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
            <div className="form-group">
              <label>Duration</label>
              <input type="text" value={form.duration} placeholder="e.g. 8 weeks"
                onChange={e => setForm({...form, duration: e.target.value})} />
            </div>
            <div className="form-group">
              <label>Category</label>
              <select value={form.category_id} onChange={e => setForm({...form, category_id: e.target.value})}>
                <option value="">Select category</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Thumbnail URL (optional)</label>
              <input type="text" value={form.thumbnail} placeholder="https://..."
                onChange={e => setForm({...form, thumbnail: e.target.value})} />
            </div>
            <div className="form-actions full">
              <button type="submit" className="btn-primary">Create Course</button>
            </div>
          </form>
        </div>
      )}

      <section className="section">
        <h2 className="section-title">My Courses</h2>
        {courses.length === 0 ? (
          <div className="empty-state"><p>No courses yet. Create your first course!</p></div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Title</th><th>Level</th><th>Category</th><th>Duration</th><th>Status</th></tr></thead>
              <tbody>
                {courses.map(c => (
                  <tr key={c.id}>
                    <td><strong>{c.title}</strong></td>
                    <td><span className={`level-badge ${c.level}`}>{c.level}</span></td>
                    <td>{c.category?.name || '-'}</td>
                    <td>{c.duration || '-'}</td>
                    <td><span className={`status-badge ${c.is_active ? 'active' : 'inactive'}`}>
                      {c.is_active ? 'Active' : 'Inactive'}
                    </span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/client'

export default function Courses() {
  const [courses, setCourses] = useState([])
  const [search, setSearch] = useState('')
  const [level, setLevel] = useState('')
  const [loading, setLoading] = useState(true)

  const fetchCourses = () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (search) params.append('search', search)
    if (level) params.append('level', level)
    api.get(`/api/courses/?${params}`).then(r => setCourses(r.data)).finally(() => setLoading(false))
  }

  useEffect(() => { fetchCourses() }, [])

  return (
    <div className="dashboard">
      <div className="page-header">
        <div>
          <h1 className="page-title">Browse Courses</h1>
          <p className="page-sub">{courses.length} courses available</p>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="search-bar">
        <input type="text" placeholder="Search courses..." value={search}
          onChange={e => setSearch(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && fetchCourses()}
          className="search-input" />
        <select value={level} onChange={e => { setLevel(e.target.value); fetchCourses() }} className="filter-select">
          <option value="">All Levels</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
        <button onClick={fetchCourses} className="btn-primary">Search</button>
      </div>

      {loading ? <div className="loading">Loading courses...</div> : (
        <div className="course-grid">
          {courses.map(c => (
            <div key={c.id} className="course-card">
              <div className="course-thumb">
                {c.thumbnail ? <img src={c.thumbnail} alt={c.title} /> : <span className="course-icon">📚</span>}
              </div>
              <div className="course-body">
                <div className="rec-category">{c.category?.name || 'General'}</div>
                <h3 className="course-title">{c.title}</h3>
                <p className="course-desc">{c.description?.slice(0,80)}...</p>
                <div className="course-meta">
                  <span className={`level-badge ${c.level}`}>{c.level}</span>
                  {c.duration && <span className="duration">⏱ {c.duration}</span>}
                </div>
                <div className="course-teacher">👨‍🏫 {c.teacher?.name || 'Unknown'}</div>
                <Link to={`/courses/${c.id}`} className="btn-sm">View Course →</Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

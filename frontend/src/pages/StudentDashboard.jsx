import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../api/client'

export default function StudentDashboard() {
  const { user } = useAuth()
  const [enrollments, setEnrollments] = useState([])
  const [recommendations, setRecommendations] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/api/users/me/enrollments'),
      api.get('/api/recommendations/')
    ]).then(([eRes, rRes]) => {
      setEnrollments(eRes.data)
      setRecommendations(rRes.data.recommendations)
    }).finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="loading">Loading your dashboard...</div>

  return (
    <div className="dashboard">
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome back, <span className="accent">{user.name}</span> 👋</h1>
          <p className="page-sub">Continue your learning journey</p>
        </div>
        <Link to="/courses" className="btn-primary">Browse Courses</Link>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card blue">
          <div className="stat-icon">◫</div>
          <div className="stat-num">{enrollments.length}</div>
          <div className="stat-label">Enrolled Courses</div>
        </div>
        <div className="stat-card green">
          <div className="stat-icon">✓</div>
          <div className="stat-num">{enrollments.filter(e => e.completed).length}</div>
          <div className="stat-label">Completed</div>
        </div>
        <div className="stat-card purple">
          <div className="stat-icon">◎</div>
          <div className="stat-num">
            {enrollments.length > 0
              ? Math.round(enrollments.reduce((a, e) => a + e.progress, 0) / enrollments.length)
              : 0}%
          </div>
          <div className="stat-label">Avg Progress</div>
        </div>
      </div>

      {/* My Courses */}
      <section className="section">
        <h2 className="section-title">📚 My Courses</h2>
        {enrollments.length === 0 ? (
          <div className="empty-state">
            <p>You haven't enrolled in any courses yet.</p>
            <Link to="/courses" className="btn-primary">Browse Courses</Link>
          </div>
        ) : (
          <div className="course-grid">
            {enrollments.map(e => (
              <div key={e.id} className="course-card">
                <div className="course-thumb">
                  <span className="course-icon">📖</span>
                </div>
                <div className="course-body">
                  <h3 className="course-title">{e.course.title}</h3>
                  <div className="level-badge">{e.course.level}</div>
                  <div className="progress-wrap">
                    <div className="progress-bar">
                      <div className="progress-fill" style={{width: `${e.progress}%`}}></div>
                    </div>
                    <span className="progress-pct">{Math.round(e.progress)}%</span>
                  </div>
                  {e.completed && <div className="completed-badge">✓ Completed</div>}
                  <Link to={`/courses/${e.course.id}`} className="btn-sm">Continue →</Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* AI Recommendations */}
      <section className="section">
        <div className="section-header">
          <h2 className="section-title">🤖 AI Recommended For You</h2>
          <span className="ai-badge">Powered by AI</span>
        </div>
        <div className="course-grid">
          {recommendations.slice(0,6).map(r => (
            <div key={r.id} className="course-card rec">
              <div className="course-thumb rec-thumb">
                <span className="course-icon">⭐</span>
              </div>
              <div className="course-body">
                <div className="rec-category">{r.category}</div>
                <h3 className="course-title">{r.title}</h3>
                <p className="course-desc">{r.description?.slice(0,80)}...</p>
                <div className="course-meta">
                  <span className="level-badge">{r.level}</span>
                  <span className="rating">★ {r.avg_rating || 'New'}</span>
                  <span className="enrollments">{r.total_enrollments} enrolled</span>
                </div>
                <Link to={`/courses/${r.id}`} className="btn-sm green">Enroll Now →</Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

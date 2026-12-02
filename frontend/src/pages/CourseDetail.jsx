import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../api/client'

export default function CourseDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const [course, setCourse] = useState(null)
  const [resources, setResources] = useState([])
  const [ratings, setRatings] = useState([])
  const [enrolled, setEnrolled] = useState(false)
  const [msg, setMsg] = useState('')
  const [rating, setRating] = useState({ score: 5, review: '' })

  useEffect(() => {
    api.get(`/api/courses/${id}`).then(r => setCourse(r.data))
    api.get(`/api/courses/${id}/ratings`).then(r => setRatings(r.data))
    if (user?.role === 'student') {
      api.get('/api/users/me/enrollments').then(r => {
        setEnrolled(r.data.some(e => e.course.id === parseInt(id)))
      })
      api.get(`/api/users/resources/course/${id}`).then(r => setResources(r.data)).catch(() => {})
    }
  }, [id])

  const enroll = async () => {
    try {
      await api.post(`/api/courses/${id}/enroll`)
      setEnrolled(true)
      setMsg('Successfully enrolled!')
    } catch(err) { setMsg(err.response?.data?.detail || 'Error') }
  }

  const submitRating = async (e) => {
    e.preventDefault()
    try {
      await api.post(`/api/courses/${id}/rate`, { course_id: parseInt(id), ...rating })
      setMsg('Rating submitted!')
      api.get(`/api/courses/${id}/ratings`).then(r => setRatings(r.data))
    } catch(err) { setMsg('Error submitting rating') }
  }

  if (!course) return <div className="loading">Loading course...</div>

  const avgRating = ratings.length > 0
    ? (ratings.reduce((a, r) => a + r.score, 0) / ratings.length).toFixed(1) : 0

  return (
    <div className="dashboard">
      {msg && <div className="success-box">✓ {msg}</div>}

      <div className="course-detail-header">
        <div className="course-detail-info">
          <div className="rec-category">{course.category?.name}</div>
          <h1 className="page-title">{course.title}</h1>
          <p className="course-full-desc">{course.description}</p>
          <div className="course-detail-meta">
            <span className={`level-badge ${course.level}`}>{course.level}</span>
            {course.duration && <span>⏱ {course.duration}</span>}
            <span>👨‍🏫 {course.teacher?.name}</span>
            <span>★ {avgRating} ({ratings.length} ratings)</span>
          </div>
          {user?.role === 'student' && !enrolled && (
            <button onClick={enroll} className="btn-primary lg">Enroll Now — Free</button>
          )}
          {enrolled && (
            <div className="course-detail-actions">
              <div className="enrolled-badge">✓ You are enrolled in this course</div>
              <Link to={`/courses/${id}/quiz`} className="btn-primary quiz-cta">⚡ Take Quick Quiz</Link>
            </div>
          )}
        </div>
      </div>

      {/* Resources */}
      {enrolled && resources.length > 0 && (
        <section className="section">
          <h2 className="section-title">📋 Course Content</h2>
          <div className="resource-list">
            {resources.map((r, i) => (
              <div key={r.id} className="resource-item">
                <div className="resource-num">{i + 1}</div>
                <div className="resource-icon">
                  {r.type === 'video' ? '▶' : r.type === 'pdf' ? '📄' : r.type === 'quiz' ? '❓' : '📝'}
                </div>
                <div className="resource-info">
                  <div className="resource-title">{r.title}</div>
                  <div className="resource-type">{r.type}</div>
                </div>
                {r.type === 'quiz'
                  ? <Link to={`/courses/${id}/quiz`} className="btn-xs green">Start</Link>
                  : (r.url && <a href={r.url} target="_blank" rel="noreferrer" className="btn-xs green">Open</a>)}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Rate Course */}
      {enrolled && (
        <section className="section">
          <h2 className="section-title">⭐ Rate This Course</h2>
          <form onSubmit={submitRating} className="rating-form">
            <div className="form-group">
              <label>Score (1–5)</label>
              <select value={rating.score} onChange={e => setRating({...rating, score: parseFloat(e.target.value)})}>
                {[5,4,3,2,1].map(n => <option key={n} value={n}>{'★'.repeat(n)} {n}/5</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Review (optional)</label>
              <textarea rows={3} value={rating.review} placeholder="Share your thoughts..."
                onChange={e => setRating({...rating, review: e.target.value})} />
            </div>
            <button type="submit" className="btn-primary">Submit Rating</button>
          </form>
        </section>
      )}

      {/* Reviews */}
      <section className="section">
        <h2 className="section-title">💬 Student Reviews ({ratings.length})</h2>
        {ratings.length === 0 ? (
          <div className="empty-state"><p>No reviews yet. Be the first!</p></div>
        ) : (
          <div className="reviews-list">
            {ratings.map(r => (
              <div key={r.id} className="review-card">
                <div className="review-header">
                  <div className="reviewer-avatar">{r.user?.name?.[0]}</div>
                  <div>
                    <div className="reviewer-name">{r.user?.name}</div>
                    <div className="review-stars">{'★'.repeat(Math.round(r.score))}{'☆'.repeat(5 - Math.round(r.score))}</div>
                  </div>
                </div>
                {r.review && <p className="review-text">{r.review}</p>}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

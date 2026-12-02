import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const FEATURES = [
  { icon: '🎯', title: 'Personalized Learning', desc: 'Get resources and courses matched to your goals, interests and current skill level — powered by smart recommendations.' },
  { icon: '📚', title: 'Structured Courses', desc: 'Follow expertly organized courses with videos, articles, PDFs and quizzes, all tracked in one clean dashboard.' },
  { icon: '⚡', title: 'Instant Quizzes', desc: 'Test what you just learned with fast, bite-sized quizzes that give you your score the moment you finish.' },
  { icon: '📈', title: 'Progress Tracking', desc: 'Watch your completion rate, ratings and enrollments grow with clear visual progress bars and stats.' },
]

const ROLES = [
  { icon: '🎓', role: 'Students', text: 'Discover courses, enroll instantly, take quizzes and track your learning journey.' },
  { icon: '🧑‍🏫', role: 'Teachers', text: 'Create courses, upload resources and see how your students are progressing.' },
  { icon: '🛠️', role: 'Admins', text: 'Manage categories, users and the whole platform from one control panel.' },
]

export default function Home() {
  const { user } = useAuth()

  return (
    <div className="home-page">
      <div className="home-bg">
        <div className="home-orb h-orb1"></div>
        <div className="home-orb h-orb2"></div>
        <div className="home-orb h-orb3"></div>
        <div className="home-grid"></div>
      </div>

      {/* NAV */}
      <header className="home-nav">
        <div className="home-nav-logo">
          <span className="logo-icon-lg">◎</span>
          <span className="logo-text-lg">EduLearn</span>
        </div>
        <nav className="home-nav-links">
          <a href="#features">Features</a>
          <a href="#roles">Who it's for</a>
        </nav>
        <div className="home-nav-actions">
          {user ? (
            <Link to="/dashboard" className="btn-primary">Go to Dashboard →</Link>
          ) : (
            <>
              <Link to="/login" className="home-login-btn">Login</Link>
              <Link to="/register" className="btn-primary">Sign Up</Link>
            </>
          )}
        </div>
      </header>

      {/* HERO */}
      <section className="home-hero">
        <div className="home-hero-text">
          <div className="ai-badge">✦ AI-POWERED RECOMMENDATIONS</div>
          <h1 className="home-h1">
            Learn smarter.<br /><span className="accent-grad">Learn your way.</span>
          </h1>
          <p className="home-sub">
            EduLearn is a smart educational resource recommendation and learning
            management platform — discover relevant resources, follow structured
            courses, take quizzes and build a learning journey that actually fits you.
          </p>
          <div className="home-cta-row">
            {user ? (
              <Link to="/dashboard" className="btn-primary lg">Go to Dashboard →</Link>
            ) : (
              <Link to="/register" className="btn-primary lg">Get Started</Link>
            )}
            <a href="#features" className="home-btn-ghost">Learn More</a>
          </div>
          <div className="home-stats-row">
            <div><strong>1,200+</strong><span>Courses</span></div>
            <div><strong>15k+</strong><span>Learners</span></div>
            <div><strong>4.8★</strong><span>Avg. Rating</span></div>
          </div>
        </div>

        <div className="home-hero-visual">
          <div className="home-mock-card">
            <div className="home-mock-header">
              <span className="mock-dot"></span> Smart Learning Environment
            </div>
            <div className="home-mock-body">
              <div className="mock-row">
                <div className="mock-avatar user-avatar-lg" style={{background: 'linear-gradient(135deg, var(--blue), var(--purple))'}}>Y</div>
                <div className="mock-bubble">What would you like to learn today?</div>
              </div>
              <div className="mock-row reverse">
                <div className="mock-avatar" style={{background: 'linear-gradient(135deg, var(--green), #00a872)'}}>🧑‍💻</div>
                <div className="mock-bubble">I want to improve my programming skills.</div>
              </div>
              <div className="mock-row">
                <div className="mock-avatar" style={{background: 'linear-gradient(135deg, var(--purple), var(--blue))'}}>✦</div>
                <div className="mock-bubble accent">Great — here are 3 courses picked just for you.</div>
              </div>
            </div>
            <div className="home-mock-footer">
              <span className="mock-footer-icon">🎯</span>
              <div>
                <div className="mock-footer-title">Personalized Learning</div>
                <div className="mock-footer-sub">Matched to your goals &amp; skill level</div>
              </div>
              <span className="mock-arrow">→</span>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="home-section">
        <h2 className="home-section-title">Everything you need to learn well</h2>
        <div className="home-feature-grid">
          {FEATURES.map(f => (
            <div key={f.title} className="home-feature-card">
              <div className="home-feature-icon">{f.icon}</div>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ROLES */}
      <section id="roles" className="home-section">
        <h2 className="home-section-title">Built for every kind of learner</h2>
        <div className="home-role-grid">
          {ROLES.map(r => (
            <div key={r.role} className="home-role-card">
              <div className="home-role-icon">{r.icon}</div>
              <h3>{r.role}</h3>
              <p>{r.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="home-final-cta">
        <h2>Ready to learn your way?</h2>
        <p>Join EduLearn today — it only takes a minute to get started.</p>
        {user ? (
          <Link to="/dashboard" className="btn-primary lg">Go to Dashboard →</Link>
        ) : (
          <Link to="/register" className="btn-primary lg">Create Free Account</Link>
        )}
      </section>

      <footer className="home-footer">
        <span className="logo-icon-lg">◎</span> <span className="logo-text-lg">EduLearn</span>
        <p>© {new Date().getFullYear()} EduLearn. Learn smarter, learn your way.</p>
      </footer>
    </div>
  )
}

import { useState, useEffect, useMemo, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import api from '../api/client'

// Lightweight built-in question banks so quizzes work instantly for any
// course, even without dedicated quiz questions stored in the backend.
const BANKS = {
  programming: [
    { q: 'What does "IDE" stand for?', options: ['Integrated Development Environment', 'Internal Data Exchange', 'Interface Design Element', 'Instant Debug Engine'], a: 0 },
    { q: 'Which of these is NOT a programming paradigm?', options: ['Object-Oriented', 'Functional', 'Procedural', 'Circular'], a: 3 },
    { q: 'What symbol is commonly used to start a comment in Python?', options: ['//', '#', '<!--', ';;'], a: 1 },
    { q: 'What does "debugging" mean?', options: ['Writing new features', 'Finding and fixing errors', 'Designing UI', 'Deploying to production'], a: 1 },
    { q: 'Which data structure works on First-In-First-Out (FIFO)?', options: ['Stack', 'Queue', 'Tree', 'Graph'], a: 1 },
  ],
  web: [
    { q: 'What does HTML stand for?', options: ['HyperText Markup Language', 'High Text Machine Language', 'Hyperlink Text Mode', 'Home Tool Markup Loader'], a: 0 },
    { q: 'Which CSS property changes text color?', options: ['background', 'font-weight', 'color', 'border'], a: 2 },
    { q: 'Which tag is used to link a CSS file in HTML?', options: ['<script>', '<style>', '<link>', '<css>'], a: 2 },
    { q: 'What does responsive design refer to?', options: ['Fast server response', 'Layouts that adapt to screen size', 'Auto-updating content', 'SEO ranking'], a: 1 },
    { q: 'Which of these is a JavaScript framework/library?', options: ['Laravel', 'Django', 'React', 'Rails'], a: 2 },
  ],
  data: [
    { q: 'What does "data cleaning" involve?', options: ['Deleting all data', 'Fixing errors & inconsistencies in data', 'Encrypting data', 'Backing up data'], a: 1 },
    { q: 'Which chart is best for showing trends over time?', options: ['Pie chart', 'Line chart', 'Scatter plot', 'Histogram'], a: 1 },
    { q: 'What is the mean of 2, 4, 6, 8?', options: ['4', '5', '6', '10'], a: 1 },
    { q: 'What does SQL stand for?', options: ['Structured Query Language', 'Simple Question Logic', 'Sequential Query Loop', 'System Quality Level'], a: 0 },
    { q: 'Which term describes data with no clear structure?', options: ['Structured', 'Unstructured', 'Normalized', 'Indexed'], a: 1 },
  ],
  business: [
    { q: 'What does ROI stand for?', options: ['Rate of Interest', 'Return on Investment', 'Risk of Insolvency', 'Rate of Income'], a: 1 },
    { q: 'A SWOT analysis includes Strengths, Weaknesses, Opportunities and…', options: ['Threats', 'Targets', 'Trends', 'Timing'], a: 0 },
    { q: 'What best describes a "target market"?', options: ['All possible customers', 'A specific group a product is aimed at', 'Competitor businesses', 'Suppliers'], a: 1 },
    { q: 'Which is a fixed cost?', options: ['Raw materials', 'Rent', 'Sales commission', 'Shipping fees'], a: 1 },
    { q: 'What does "B2B" mean?', options: ['Business to Business', 'Back to Basics', 'Buyer to Buyer', 'Brand to Brand'], a: 0 },
  ],
  design: [
    { q: 'What are the three primary colors of light (RGB)?', options: ['Red, Green, Blue', 'Red, Grey, Black', 'Red, Gold, Brown', 'Rose, Green, Beige'], a: 0 },
    { q: 'What does "UX" stand for?', options: ['User Xperience', 'User Experience', 'Universal Exchange', 'Unified Export'], a: 1 },
    { q: 'Which principle groups related elements visually?', options: ['Contrast', 'Proximity', 'Repetition', 'Alignment'], a: 1 },
    { q: 'A "wireframe" is best described as…', options: ['A final polished design', 'A low-fidelity layout sketch', 'A color palette', 'A font pairing'], a: 1 },
    { q: 'What does "whitespace" mean in design?', options: ['Only white-colored areas', 'Empty space that improves clarity', 'A design error', 'A type of font'], a: 1 },
  ],
  math: [
    { q: 'What is 7 × 8?', options: ['54', '56', '58', '64'], a: 1 },
    { q: 'What is the square root of 144?', options: ['10', '11', '12', '14'], a: 2 },
    { q: 'What is the value of π (rounded)?', options: ['3.14', '2.71', '1.61', '4.13'], a: 0 },
    { q: 'Solve: 2x = 10, x = ?', options: ['2', '5', '10', '20'], a: 1 },
    { q: 'What is 15% of 200?', options: ['15', '20', '30', '45'], a: 2 },
  ],
  science: [
    { q: 'What is the chemical symbol for water?', options: ['O2', 'H2O', 'CO2', 'NaCl'], a: 1 },
    { q: 'What planet is known as the Red Planet?', options: ['Venus', 'Jupiter', 'Mars', 'Saturn'], a: 2 },
    { q: 'What gas do plants absorb from the air?', options: ['Oxygen', 'Nitrogen', 'Carbon dioxide', 'Hydrogen'], a: 2 },
    { q: 'What force pulls objects toward Earth?', options: ['Magnetism', 'Gravity', 'Friction', 'Tension'], a: 1 },
    { q: 'How many bones are in the adult human body?', options: ['206', '186', '226', '256'], a: 0 },
  ],
  general: [
    { q: 'What is the most effective way to retain what you learn?', options: ['Cramming once', 'Spaced repetition & practice', 'Reading passively', 'Skipping quizzes'], a: 1 },
    { q: 'On EduLearn, where do you go to see all available courses?', options: ['Admin Panel', 'Courses page', 'Login page', 'Settings'], a: 1 },
    { q: 'What is a good sign you understood a lesson?', options: ['You can explain it in your own words', 'You watched it once', 'You skimmed it fast', 'You skipped the quiz'], a: 0 },
    { q: 'Why are course ratings useful?', options: ['They help other learners choose well', 'They only help teachers', 'They are purely cosmetic', 'They replace quizzes'], a: 0 },
    { q: 'What should you do after finishing a course?', options: ['Forget about it', 'Rate it and try the quiz', 'Delete your account', 'Nothing'], a: 1 },
  ],
}

function pickBank(course) {
  const text = `${course?.category?.name || ''} ${course?.title || ''} ${course?.description || ''}`.toLowerCase()
  const rules = [
    { key: 'programming', words: ['program', 'code', 'coding', 'python', 'java', 'software', 'algorithm'] },
    { key: 'web', words: ['web', 'html', 'css', 'javascript', 'frontend', 'react'] },
    { key: 'data', words: ['data', 'analytics', 'statistics', 'machine learning', 'ai'] },
    { key: 'business', words: ['business', 'marketing', 'finance', 'management', 'economics'] },
    { key: 'design', words: ['design', 'ux', 'ui', 'graphic'] },
    { key: 'math', words: ['math', 'algebra', 'calculus', 'geometry'] },
    { key: 'science', words: ['science', 'biology', 'chemistry', 'physics'] },
  ]
  for (const r of rules) if (r.words.some(w => text.includes(w))) return BANKS[r.key]
  return BANKS.general
}

const TIME_PER_Q = 20

export default function Quiz() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [course, setCourse] = useState(null)
  const [questions, setQuestions] = useState([])
  const [step, setStep] = useState(0) // -1 intro handled separately; 0..n-1 questions; n = result
  const [selected, setSelected] = useState(null)
  const [answers, setAnswers] = useState([])
  const [timeLeft, setTimeLeft] = useState(TIME_PER_Q)
  const [started, setStarted] = useState(false)

  useEffect(() => {
    api.get(`/api/courses/${id}`).then(r => setCourse(r.data)).catch(() => {})
  }, [id])

  useEffect(() => {
    if (course) setQuestions(pickBank(course))
  }, [course])

  const total = questions.length

  const lockAnswer = useCallback((choiceIdx) => {
    setSelected(prev => (prev === null ? choiceIdx : prev))
  }, [])

  useEffect(() => {
    if (!started || step >= total || selected !== null) return
    if (timeLeft <= 0) { lockAnswer(-1); return }
    const t = setTimeout(() => setTimeLeft(tl => tl - 1), 1000)
    return () => clearTimeout(t)
  }, [started, step, total, timeLeft, selected, lockAnswer])

  const startQuiz = () => {
    setStarted(true); setStep(0); setAnswers([]); setSelected(null); setTimeLeft(TIME_PER_Q)
  }

  const next = () => {
    setAnswers(a => [...a, selected])
    setSelected(null)
    setTimeLeft(TIME_PER_Q)
    setStep(s => s + 1)
  }

  const retake = () => { setStarted(false); setStep(0); setAnswers([]); setSelected(null) }

  const score = useMemo(() => answers.reduce((acc, ans, i) => acc + (ans === questions[i]?.a ? 1 : 0), 0), [answers, questions])

  if (!course) return <div className="loading">Loading quiz...</div>

  const finished = started && step >= total && total > 0
  const pct = total ? Math.round((score / total) * 100) : 0

  return (
    <div className="dashboard quiz-page">
      <Link to={`/courses/${id}`} className="quiz-back">← Back to course</Link>

      {!started && (
        <div className="quiz-intro-card">
          <div className="quiz-intro-icon">⚡</div>
          <div className="rec-category">{course.category?.name || 'General'}</div>
          <h1 className="page-title">Quick Quiz: {course.title}</h1>
          <p className="page-sub">
            {total} questions · {TIME_PER_Q}s each · Test what you've learned in under a minute.
          </p>
          <button onClick={startQuiz} className="btn-primary lg">Start Quiz →</button>
        </div>
      )}

      {started && !finished && questions[step] && (
        <div className="quiz-card">
          <div className="quiz-top">
            <span className="quiz-progress-label">Question {step + 1} / {total}</span>
            <span className={`quiz-timer ${timeLeft <= 5 ? 'urgent' : ''}`}>⏱ {timeLeft}s</span>
          </div>
          <div className="progress-bar quiz-progress-bar">
            <div className="progress-fill" style={{ width: `${((step) / total) * 100}%` }}></div>
          </div>

          <h2 className="quiz-question">{questions[step].q}</h2>

          <div className="quiz-options">
            {questions[step].options.map((opt, i) => {
              const isCorrect = i === questions[step].a
              const isPicked = selected === i
              let cls = 'quiz-option'
              if (selected !== null) {
                if (isCorrect) cls += ' correct'
                else if (isPicked) cls += ' wrong'
              }
              return (
                <button key={i} className={cls} disabled={selected !== null}
                  onClick={() => lockAnswer(i)}>
                  {opt}
                  {selected !== null && isCorrect && <span className="quiz-mark">✓</span>}
                  {selected !== null && isPicked && !isCorrect && <span className="quiz-mark">✕</span>}
                </button>
              )
            })}
          </div>

          {selected !== null && (
            <button onClick={next} className="btn-primary quiz-next">
              {step + 1 === total ? 'See Results →' : 'Next Question →'}
            </button>
          )}
        </div>
      )}

      {finished && (
        <div className="quiz-result-card">
          <div className="quiz-result-icon">{pct >= 60 ? '🏆' : '📚'}</div>
          <h1 className="page-title">You scored {score}/{total}</h1>
          <div className="quiz-score-ring-wrap">
            <div className="quiz-score-pct" style={{ background: `conic-gradient(var(--blue) ${pct}%, var(--border) ${pct}%)` }}>
              <span className="quiz-score-pct-inner">{pct}%</span>
            </div>
          </div>
          <p className="page-sub">
            {pct >= 80 ? 'Excellent work! You really know this material.' :
             pct >= 50 ? 'Nice job — a little more practice and you\'ll master it.' :
             'Good try! Review the course content and take it again.'}
          </p>
          <div className="quiz-result-actions">
            <button onClick={retake} className="btn-sm">↺ Retake Quiz</button>
            <Link to={`/courses/${id}`} className="btn-primary">Back to Course</Link>
          </div>
        </div>
      )}
    </div>
  )
}

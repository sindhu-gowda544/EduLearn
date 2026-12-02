from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from core.database import Base, engine, SessionLocal
from core.security import hash_password
from models.models import User, Category, Course
from routers import auth, courses, users, recommendations, admin

app = FastAPI(title="EduLearn API", version="1.0.0")

# CORS — allow React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth.router)
app.include_router(courses.router)
app.include_router(users.router)
app.include_router(recommendations.router)
app.include_router(admin.router)

@app.on_event("startup")
def startup():
    # Create all tables
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        # Seed categories
        if db.query(Category).count() == 0:
            cats = ["Programming", "Data Science", "Design", "Business",
                    "Cybersecurity", "Cloud Computing", "Mobile Dev", "AI & ML"]
            for c in cats:
                db.add(Category(name=c))
            db.commit()

        # Seed demo users
        if db.query(User).count() == 0:
            users_data = [
                {"name": "Admin User",   "email": "admin@edulearn.com",   "password": "admin123",   "role": "admin"},
                {"name": "Dr. Smith",    "email": "teacher@edulearn.com",  "password": "teacher123", "role": "teacher"},
                {"name": "John Student", "email": "student@edulearn.com",  "password": "student123", "role": "student"},
            ]
            for u in users_data:
                db.add(User(name=u["name"], email=u["email"],
                            password_hash=hash_password(u["password"]), role=u["role"]))
            db.commit()

        # Seed sample courses
        if db.query(Course).count() == 0:
            teacher = db.query(User).filter(User.role == "teacher").first()
            cat_prog = db.query(Category).filter(Category.name == "Programming").first()
            cat_ds   = db.query(Category).filter(Category.name == "Data Science").first()
            cat_sec  = db.query(Category).filter(Category.name == "Cybersecurity").first()
            cat_ai   = db.query(Category).filter(Category.name == "AI & ML").first()
            sample_courses = [
                {"title": "Python for Beginners", "description": "Learn Python from scratch with hands-on projects.", "level": "beginner", "duration": "8 weeks", "category_id": cat_prog.id if cat_prog else 1},
                {"title": "Data Science with Pandas", "description": "Master data analysis using Python and Pandas.", "level": "intermediate", "duration": "10 weeks", "category_id": cat_ds.id if cat_ds else 2},
                {"title": "Web Security Fundamentals", "description": "Learn ethical hacking and cybersecurity basics.", "level": "beginner", "duration": "6 weeks", "category_id": cat_sec.id if cat_sec else 1},
                {"title": "Machine Learning A-Z", "description": "Complete ML course with real-world projects.", "level": "advanced", "duration": "12 weeks", "category_id": cat_ai.id if cat_ai else 1},
                {"title": "React & FastAPI Full Stack", "description": "Build modern web apps with React and FastAPI.", "level": "intermediate", "duration": "8 weeks", "category_id": cat_prog.id if cat_prog else 1},
                {"title": "Cloud Computing on AWS", "description": "Deploy applications on Amazon Web Services.", "level": "intermediate", "duration": "10 weeks", "category_id": 6},
            ]
            for c in sample_courses:
                db.add(Course(**c, teacher_id=teacher.id if teacher else 1))
            db.commit()
    finally:
        db.close()

@app.get("/")
def root():
    return {"message": "EduLearn API is running!", "docs": "/docs"}

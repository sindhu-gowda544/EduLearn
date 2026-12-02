# EduLearn – Complete Source Code

This document contains the individual source files of the EduLearn project. On GitHub, click this Markdown file to read the code directly in your browser.

## Project files

- `backend/core/config.py`
- `backend/core/database.py`
- `backend/core/deps.py`
- `backend/core/security.py`
- `backend/main.py`
- `backend/models/models.py`
- `backend/requirements.txt`
- `backend/routers/admin.py`
- `backend/routers/auth.py`
- `backend/routers/courses.py`
- `backend/routers/recommendations.py`
- `backend/routers/users.py`
- `backend/schemas/schemas.py`
- `backend/services/recommender.py`
- `frontend/index.html`
- `frontend/package.json`
- `frontend/src/App.jsx`
- `frontend/src/api/client.js`
- `frontend/src/components/Layout.jsx`
- `frontend/src/context/AuthContext.jsx`
- `frontend/src/index.css`
- `frontend/src/main.jsx`
- `frontend/src/pages/AdminDashboard.jsx`
- `frontend/src/pages/CourseDetail.jsx`
- `frontend/src/pages/Courses.jsx`
- `frontend/src/pages/Home.jsx`
- `frontend/src/pages/Login.jsx`
- `frontend/src/pages/Quiz.jsx`
- `frontend/src/pages/Register.jsx`
- `frontend/src/pages/StudentDashboard.jsx`
- `frontend/src/pages/TeacherDashboard.jsx`
- `frontend/vite.config.js`

---

## `backend/core/config.py`

```python
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    DATABASE_URL: str = "mysql+pymysql://root:@localhost/edulearn_db"
    SECRET_KEY: str = "your-super-secret-key-change-in-production-2024"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    class Config:
        env_file = ".env"

settings = Settings()
```

## `backend/core/database.py`

```python
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from core.config import settings

engine = create_engine(settings.DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
```

## `backend/core/deps.py`

```python
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from core.database import get_db
from core.security import decode_token
from models.models import User

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    payload = decode_token(token)
    if not payload:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
    user = db.query(User).filter(User.id == payload.get("sub")).first()
    if not user or not user.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
    return user

def require_role(*roles):
    def checker(current_user: User = Depends(get_current_user)):
        if current_user.role not in roles:
            raise HTTPException(status_code=403, detail="Access denied")
        return current_user
    return checker
```

## `backend/core/security.py`

```python
from datetime import datetime, timedelta
from typing import Optional
from jose import JWTError, jwt
from passlib.context import CryptContext
from core.config import settings

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)

def decode_token(token: str):
    try:
        return jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
    except JWTError:
        return None
```

## `backend/main.py`

```python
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
```

## `backend/models/models.py`

```python
from sqlalchemy import Column, Integer, String, Text, Float, ForeignKey, DateTime, Enum, Boolean
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from core.database import Base
import enum

class RoleEnum(str, enum.Enum):
    student = "student"
    teacher = "teacher"
    admin = "admin"

class User(Base):
    __tablename__ = "users"
    id            = Column(Integer, primary_key=True, index=True)
    name          = Column(String(150), nullable=False)
    email         = Column(String(150), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    role          = Column(Enum(RoleEnum), default=RoleEnum.student)
    is_active     = Column(Boolean, default=True)
    created_at    = Column(DateTime, server_default=func.now())

    enrollments   = relationship("Enrollment", back_populates="student")
    ratings       = relationship("Rating", back_populates="user")
    courses       = relationship("Course", back_populates="teacher")

class Category(Base):
    __tablename__ = "categories"
    id      = Column(Integer, primary_key=True)
    name    = Column(String(100), unique=True, nullable=False)
    courses = relationship("Course", back_populates="category")

class Course(Base):
    __tablename__ = "courses"
    id          = Column(Integer, primary_key=True, index=True)
    title       = Column(String(255), nullable=False)
    description = Column(Text)
    thumbnail   = Column(String(500), default="")
    level       = Column(Enum("beginner", "intermediate", "advanced"), default="beginner")
    duration    = Column(String(50), default="")
    teacher_id  = Column(Integer, ForeignKey("users.id"))
    category_id = Column(Integer, ForeignKey("categories.id"))
    is_active   = Column(Boolean, default=True)
    created_at  = Column(DateTime, server_default=func.now())

    teacher     = relationship("User", back_populates="courses")
    category    = relationship("Category", back_populates="courses")
    resources   = relationship("Resource", back_populates="course")
    enrollments = relationship("Enrollment", back_populates="course")
    ratings     = relationship("Rating", back_populates="course")

class Resource(Base):
    __tablename__ = "resources"
    id          = Column(Integer, primary_key=True)
    title       = Column(String(255), nullable=False)
    type        = Column(Enum("video", "pdf", "article", "quiz"), default="article")
    url         = Column(String(500))
    content     = Column(Text)
    order_num   = Column(Integer, default=0)
    course_id   = Column(Integer, ForeignKey("courses.id"))
    created_at  = Column(DateTime, server_default=func.now())
    course      = relationship("Course", back_populates="resources")

class Enrollment(Base):
    __tablename__ = "enrollments"
    id          = Column(Integer, primary_key=True)
    student_id  = Column(Integer, ForeignKey("users.id"))
    course_id   = Column(Integer, ForeignKey("courses.id"))
    progress    = Column(Float, default=0.0)
    completed   = Column(Boolean, default=False)
    enrolled_at = Column(DateTime, server_default=func.now())
    student     = relationship("User", back_populates="enrollments")
    course      = relationship("Course", back_populates="enrollments")

class Rating(Base):
    __tablename__ = "ratings"
    id        = Column(Integer, primary_key=True)
    user_id   = Column(Integer, ForeignKey("users.id"))
    course_id = Column(Integer, ForeignKey("courses.id"))
    score     = Column(Float, nullable=False)
    review    = Column(Text)
    created_at= Column(DateTime, server_default=func.now())
    user      = relationship("User", back_populates="ratings")
    course    = relationship("Course", back_populates="ratings")
```

## `backend/requirements.txt`

```text
fastapi==0.104.1
uvicorn==0.24.0
sqlalchemy==2.0.23
pymysql==1.1.0
python-jose[cryptography]==3.3.0
passlib[bcrypt]==1.7.4
python-multipart==0.0.6
pydantic==2.5.0
pydantic-settings==2.1.0
scikit-learn==1.3.2
pandas==2.1.3
numpy==1.26.2
python-dotenv==1.0.0
cryptography==41.0.7
```

## `backend/routers/admin.py`

```python
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from core.database import get_db
from core.deps import require_role
from models.models import User, Course, Enrollment, Rating, Category

router = APIRouter(prefix="/api/admin", tags=["Admin"])

@router.get("/stats")
def get_stats(db: Session = Depends(get_db), _=Depends(require_role("admin"))):
    total_users    = db.query(User).count()
    total_students = db.query(User).filter(User.role == "student").count()
    total_teachers = db.query(User).filter(User.role == "teacher").count()
    total_courses  = db.query(Course).filter(Course.is_active == True).count()
    total_enroll   = db.query(Enrollment).count()
    total_ratings  = db.query(Rating).count()
    avg_rating     = db.query(func.avg(Rating.score)).scalar() or 0
    return {
        "total_users": total_users,
        "total_students": total_students,
        "total_teachers": total_teachers,
        "total_courses": total_courses,
        "total_enrollments": total_enroll,
        "total_ratings": total_ratings,
        "avg_rating": round(float(avg_rating), 2)
    }

@router.get("/categories")
def get_categories(db: Session = Depends(get_db)):
    return db.query(Category).all()

@router.post("/categories")
def create_category(name: str, db: Session = Depends(get_db),
                    _=Depends(require_role("admin"))):
    cat = Category(name=name)
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return cat
```

## `backend/routers/auth.py`

```python
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from core.database import get_db
from core.security import hash_password, verify_password, create_access_token
from models.models import User
from schemas.schemas import UserRegister, UserLogin, Token

router = APIRouter(prefix="/api/auth", tags=["Auth"])

@router.post("/register")
def register(data: UserRegister, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == data.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    user = User(
        name=data.name,
        email=data.email,
        password_hash=hash_password(data.password),
        role=data.role
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    token = create_access_token({"sub": user.id, "role": user.role})
    return {"access_token": token, "token_type": "bearer",
            "user": {"id": user.id, "name": user.name, "email": user.email, "role": user.role}}

@router.post("/login")
def login(data: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email).first()
    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is disabled")
    token = create_access_token({"sub": user.id, "role": user.role})
    return {"access_token": token, "token_type": "bearer",
            "user": {"id": user.id, "name": user.name, "email": user.email, "role": user.role}}
```

## `backend/routers/courses.py`

```python
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from core.database import get_db
from core.deps import get_current_user, require_role
from models.models import Course, Enrollment, Rating, Category, User
from schemas.schemas import CourseCreate, CourseOut, RatingCreate, RatingOut

router = APIRouter(prefix="/api/courses", tags=["Courses"])

@router.get("/", response_model=List[CourseOut])
def get_courses(search: Optional[str] = None, category_id: Optional[int] = None,
                level: Optional[str] = None, db: Session = Depends(get_db)):
    q = db.query(Course).filter(Course.is_active == True)
    if search:
        q = q.filter(Course.title.ilike(f"%{search}%"))
    if category_id:
        q = q.filter(Course.category_id == category_id)
    if level:
        q = q.filter(Course.level == level)
    return q.all()

@router.get("/{course_id}", response_model=CourseOut)
def get_course(course_id: int, db: Session = Depends(get_db)):
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    return course

@router.post("/", response_model=CourseOut)
def create_course(data: CourseCreate, db: Session = Depends(get_db),
                  current_user: User = Depends(require_role("teacher", "admin"))):
    course = Course(**data.model_dump(), teacher_id=current_user.id)
    db.add(course)
    db.commit()
    db.refresh(course)
    return course

@router.put("/{course_id}", response_model=CourseOut)
def update_course(course_id: int, data: CourseCreate, db: Session = Depends(get_db),
                  current_user: User = Depends(require_role("teacher", "admin"))):
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Not found")
    for k, v in data.model_dump().items():
        setattr(course, k, v)
    db.commit()
    db.refresh(course)
    return course

@router.delete("/{course_id}")
def delete_course(course_id: int, db: Session = Depends(get_db),
                  current_user: User = Depends(require_role("admin"))):
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Not found")
    course.is_active = False
    db.commit()
    return {"message": "Course deleted"}

@router.post("/{course_id}/enroll")
def enroll(course_id: int, db: Session = Depends(get_db),
           current_user: User = Depends(require_role("student"))):
    existing = db.query(Enrollment).filter(
        Enrollment.student_id == current_user.id,
        Enrollment.course_id == course_id
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Already enrolled")
    enrollment = Enrollment(student_id=current_user.id, course_id=course_id)
    db.add(enrollment)
    db.commit()
    return {"message": "Enrolled successfully"}

@router.post("/{course_id}/rate")
def rate_course(course_id: int, data: RatingCreate, db: Session = Depends(get_db),
                current_user: User = Depends(get_current_user)):
    existing = db.query(Rating).filter(
        Rating.user_id == current_user.id,
        Rating.course_id == course_id
    ).first()
    if existing:
        existing.score = data.score
        existing.review = data.review
    else:
        rating = Rating(user_id=current_user.id, course_id=course_id,
                        score=data.score, review=data.review)
        db.add(rating)
    db.commit()
    return {"message": "Rating submitted"}

@router.get("/{course_id}/ratings", response_model=List[RatingOut])
def get_ratings(course_id: int, db: Session = Depends(get_db)):
    return db.query(Rating).filter(Rating.course_id == course_id).all()
```

## `backend/routers/recommendations.py`

```python
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from core.database import get_db
from core.deps import get_current_user
from models.models import User
from services.recommender import get_recommendations

router = APIRouter(prefix="/api/recommendations", tags=["Recommendations"])

@router.get("/")
def recommend(db: Session = Depends(get_db),
              current_user: User = Depends(get_current_user)):
    recs = get_recommendations(current_user.id, db)
    return {"recommendations": recs, "user": current_user.name}
```

## `backend/routers/users.py`

```python
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from core.database import get_db
from core.deps import get_current_user, require_role
from models.models import User, Enrollment, Resource
from schemas.schemas import UserOut, EnrollmentOut, ResourceCreate, ResourceOut

router = APIRouter(prefix="/api/users", tags=["Users"])

# ---- Profile ----
@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user

@router.get("/me/enrollments", response_model=List[EnrollmentOut])
def my_enrollments(db: Session = Depends(get_db),
                   current_user: User = Depends(require_role("student"))):
    return db.query(Enrollment).filter(Enrollment.student_id == current_user.id).all()

@router.put("/me/progress/{enrollment_id}")
def update_progress(enrollment_id: int, progress: float, db: Session = Depends(get_db),
                    current_user: User = Depends(get_current_user)):
    e = db.query(Enrollment).filter(Enrollment.id == enrollment_id,
                                    Enrollment.student_id == current_user.id).first()
    if not e:
        raise HTTPException(404, "Enrollment not found")
    e.progress = min(progress, 100.0)
    e.completed = e.progress >= 100.0
    db.commit()
    return {"progress": e.progress, "completed": e.completed}

# ---- Admin: all users ----
@router.get("/", response_model=List[UserOut])
def get_all_users(db: Session = Depends(get_db),
                  _=Depends(require_role("admin"))):
    return db.query(User).all()

@router.put("/{user_id}/toggle")
def toggle_user(user_id: int, db: Session = Depends(get_db),
                _=Depends(require_role("admin"))):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(404, "User not found")
    user.is_active = not user.is_active
    db.commit()
    return {"is_active": user.is_active}

# ---- Resources ----
@router.post("/resources", response_model=ResourceOut)
def create_resource(data: ResourceCreate, db: Session = Depends(get_db),
                    _=Depends(require_role("teacher", "admin"))):
    resource = Resource(**data.model_dump())
    db.add(resource)
    db.commit()
    db.refresh(resource)
    return resource

@router.get("/resources/course/{course_id}", response_model=List[ResourceOut])
def get_resources(course_id: int, db: Session = Depends(get_db),
                  _=Depends(get_current_user)):
    return db.query(Resource).filter(Resource.course_id == course_id)\
             .order_by(Resource.order_num).all()
```

## `backend/schemas/schemas.py`

```python
from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime

# ---- Auth ----
class UserRegister(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: Optional[str] = "student"

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: dict

# ---- User ----
class UserOut(BaseModel):
    id: int
    name: str
    email: str
    role: str
    is_active: bool
    created_at: datetime
    class Config:
        from_attributes = True

# ---- Category ----
class CategoryOut(BaseModel):
    id: int
    name: str
    class Config:
        from_attributes = True

# ---- Course ----
class CourseCreate(BaseModel):
    title: str
    description: Optional[str] = ""
    level: Optional[str] = "beginner"
    duration: Optional[str] = ""
    category_id: Optional[int] = None
    thumbnail: Optional[str] = ""

class CourseOut(BaseModel):
    id: int
    title: str
    description: Optional[str]
    level: str
    duration: Optional[str]
    thumbnail: Optional[str]
    is_active: bool
    created_at: datetime
    teacher: Optional[UserOut]
    category: Optional[CategoryOut]
    class Config:
        from_attributes = True

# ---- Resource ----
class ResourceCreate(BaseModel):
    title: str
    type: Optional[str] = "article"
    url: Optional[str] = ""
    content: Optional[str] = ""
    order_num: Optional[int] = 0
    course_id: int

class ResourceOut(BaseModel):
    id: int
    title: str
    type: str
    url: Optional[str]
    content: Optional[str]
    order_num: int
    created_at: datetime
    class Config:
        from_attributes = True

# ---- Enrollment ----
class EnrollmentOut(BaseModel):
    id: int
    progress: float
    completed: bool
    enrolled_at: datetime
    course: Optional[CourseOut]
    class Config:
        from_attributes = True

# ---- Rating ----
class RatingCreate(BaseModel):
    course_id: int
    score: float
    review: Optional[str] = ""

class RatingOut(BaseModel):
    id: int
    score: float
    review: Optional[str]
    created_at: datetime
    user: Optional[UserOut]
    class Config:
        from_attributes = True
```

## `backend/services/recommender.py`

```python
import pandas as pd
import numpy as np
from sklearn.metrics.pairwise import cosine_similarity
from sqlalchemy.orm import Session
from models.models import Rating, Enrollment, Course, User

def get_recommendations(user_id: int, db: Session, top_n: int = 6):
    """
    Hybrid Recommendation System:
    1. Collaborative Filtering (user-item ratings matrix)
    2. Popularity fallback (most enrolled courses)
    """
    # --- Load all ratings ---
    ratings = db.query(Rating).all()
    courses = db.query(Course).filter(Course.is_active == True).all()
    enrolled_ids = {e.course_id for e in db.query(Enrollment).filter(Enrollment.student_id == user_id).all()}

    if len(ratings) < 5:
        # Not enough data — return popular courses
        return _popular_courses(db, user_id, enrolled_ids, top_n)

    # Build user-course matrix
    data = [{"user_id": r.user_id, "course_id": r.course_id, "score": r.score} for r in ratings]
    df = pd.DataFrame(data)
    matrix = df.pivot_table(index="user_id", columns="course_id", values="score", fill_value=0)

    if user_id not in matrix.index:
        return _popular_courses(db, user_id, enrolled_ids, top_n)

    # Cosine similarity between users
    sim = cosine_similarity(matrix)
    sim_df = pd.DataFrame(sim, index=matrix.index, columns=matrix.index)

    # Similar users
    similar_users = sim_df[user_id].drop(user_id).sort_values(ascending=False).head(10).index.tolist()

    # Weighted scores from similar users
    scores = {}
    for other_uid in similar_users:
        if other_uid not in matrix.index:
            continue
        similarity = sim_df[user_id][other_uid]
        for course_id in matrix.columns:
            if course_id in enrolled_ids:
                continue
            rating_val = matrix.loc[other_uid, course_id]
            if rating_val > 0:
                scores[course_id] = scores.get(course_id, 0) + similarity * rating_val

    if not scores:
        return _popular_courses(db, user_id, enrolled_ids, top_n)

    # Sort by score
    sorted_ids = sorted(scores, key=scores.get, reverse=True)[:top_n]
    recommended = []
    for cid in sorted_ids:
        c = db.query(Course).filter(Course.id == cid, Course.is_active == True).first()
        if c:
            recommended.append(_course_to_dict(c, db, scores.get(cid, 0)))

    # Fill remaining slots with popular courses
    if len(recommended) < top_n:
        existing_ids = {r["id"] for r in recommended} | enrolled_ids
        popular = _popular_courses(db, user_id, existing_ids, top_n - len(recommended))
        recommended.extend(popular)

    return recommended[:top_n]


def _popular_courses(db: Session, user_id: int, exclude_ids: set, top_n: int):
    from sqlalchemy import func
    popular = db.query(Course, func.count(Enrollment.id).label("cnt"))\
                .join(Enrollment, isouter=True)\
                .filter(Course.is_active == True, Course.id.notin_(exclude_ids))\
                .group_by(Course.id)\
                .order_by(func.count(Enrollment.id).desc())\
                .limit(top_n).all()
    return [_course_to_dict(c, db, 0) for c, _ in popular]


def _course_to_dict(course: Course, db: Session, score: float):
    ratings = db.query(Rating).filter(Rating.course_id == course.id).all()
    avg_rating = round(sum(r.score for r in ratings) / len(ratings), 1) if ratings else 0
    enrollments = db.query(Enrollment).filter(Enrollment.course_id == course.id).count()
    return {
        "id": course.id,
        "title": course.title,
        "description": course.description,
        "level": course.level,
        "duration": course.duration,
        "thumbnail": course.thumbnail,
        "teacher": course.teacher.name if course.teacher else "Unknown",
        "category": course.category.name if course.category else "General",
        "avg_rating": avg_rating,
        "total_ratings": len(ratings),
        "total_enrollments": enrollments,
        "relevance_score": round(score, 2)
    }
```

## `frontend/index.html`

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>EduLearn — Smart Learning Platform</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link href="https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:wght@300;400;500&display=swap" rel="stylesheet">
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

## `frontend/package.json`

```json
{
  "name": "edulearn-frontend",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.20.0",
    "axios": "^1.6.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.0",
    "@vitejs/plugin-react": "^4.2.0",
    "vite": "^5.0.0"
  }
}
```

## `frontend/src/App.jsx`

```jsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import StudentDashboard from './pages/StudentDashboard'
import TeacherDashboard from './pages/TeacherDashboard'
import AdminDashboard from './pages/AdminDashboard'
import Courses from './pages/Courses'
import CourseDetail from './pages/CourseDetail'
import Quiz from './pages/Quiz'
import Layout from './components/Layout'

function ProtectedRoute({ children, role }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" />
  if (role && user.role !== role) return <Navigate to="/dashboard" />
  return children
}

function DashboardRoute() {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" />
  if (user.role === 'admin') return <AdminDashboard />
  if (user.role === 'teacher') return <TeacherDashboard />
  return <StudentDashboard />
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route path="dashboard" element={<DashboardRoute />} />
            <Route path="courses" element={<Courses />} />
            <Route path="courses/:id" element={<CourseDetail />} />
            <Route path="courses/:id/quiz" element={<Quiz />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
```

## `frontend/src/api/client.js`

```javascript
import axios from 'axios'

const api = axios.create({ baseURL: 'http://localhost:8000' })

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default api
```

## `frontend/src/components/Layout.jsx`

```jsx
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
```

## `frontend/src/context/AuthContext.jsx`

```jsx
import { createContext, useContext, useState } from 'react'
import api from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('user')) } catch { return null }
  })

  const login = async (email, password) => {
    const res = await api.post('/api/auth/login', { email, password })
    localStorage.setItem('token', res.data.access_token)
    localStorage.setItem('user', JSON.stringify(res.data.user))
    setUser(res.data.user)
    return res.data.user
  }

  const register = async (name, email, password, role) => {
    const res = await api.post('/api/auth/register', { name, email, password, role })
    localStorage.setItem('token', res.data.access_token)
    localStorage.setItem('user', JSON.stringify(res.data.user))
    setUser(res.data.user)
    return res.data.user
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
```

## `frontend/src/index.css`

```css
@import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:wght@300;400;500&display=swap');

:root {
  --bg: #0a0c14; --surface: #111420; --surface2: #161923;
  --border: #1e2336; --border2: #2a3050;
  --text: #e8eaf6; --text2: #8b92b8; --text3: #4a5280;
  --red: #ff4f6d; --green: #00e5a0; --blue: #5b8af7;
  --purple: #a855f7; --gold: #ffc947;
  --radius: 14px; --radius-sm: 8px;
}
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: 'DM Sans', sans-serif; background: var(--bg); color: var(--text); font-size: 15px; min-height: 100vh; }

/* ---- LAYOUT ---- */
.layout { display: flex; min-height: 100vh; }
.sidebar {
  width: 240px; min-height: 100vh; background: var(--surface);
  border-right: 1px solid var(--border); display: flex; flex-direction: column;
  padding: 0; position: sticky; top: 0; height: 100vh; flex-shrink: 0;
}
.sidebar-logo { display: flex; align-items: center; gap: 10px; padding: 24px 20px 20px; border-bottom: 1px solid var(--border); }
.logo-icon { font-size: 22px; color: var(--red); animation: spin 8s linear infinite; display: inline-block; }
@keyframes spin { to { transform: rotate(360deg); } }
.logo-text { font-family: 'Syne', sans-serif; font-weight: 800; font-size: 20px; letter-spacing: -0.5px; }
.sidebar-user { display: flex; align-items: center; gap: 12px; padding: 16px 20px; border-bottom: 1px solid var(--border); }
.user-avatar-lg { width: 38px; height: 38px; border-radius: 50%; background: linear-gradient(135deg, var(--red), var(--purple)); display: flex; align-items: center; justify-content: center; font-family: 'Syne', sans-serif; font-weight: 700; font-size: 16px; color: white; flex-shrink: 0; }
.user-name-sm { font-weight: 600; font-size: 14px; }
.user-role-badge { font-size: 11px; color: var(--text3); text-transform: uppercase; letter-spacing: 0.5px; margin-top: 2px; }
.sidebar-nav { display: flex; flex-direction: column; gap: 4px; padding: 16px 12px; flex: 1; }
.nav-link { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: var(--radius-sm); color: var(--text2); text-decoration: none; font-size: 14px; font-weight: 500; transition: all 0.2s; }
.nav-link:hover { background: var(--surface2); color: var(--text); }
.nav-link.active { background: rgba(91,138,247,0.15); color: var(--blue); }
.logout-btn { margin: 12px; padding: 10px 16px; border: 1px solid var(--border); border-radius: var(--radius-sm); background: transparent; color: var(--red); cursor: pointer; font-size: 14px; font-weight: 600; display: flex; align-items: center; gap: 8px; transition: all 0.2s; }
.logout-btn:hover { background: rgba(255,79,109,0.1); }
.main-content { flex: 1; overflow-y: auto; }

/* ---- AUTH ---- */
.auth-page { min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 24px; position: relative; overflow: hidden; }
.auth-bg { position: fixed; inset: 0; z-index: 0; }
.auth-orb { position: absolute; border-radius: 50%; filter: blur(90px); opacity: 0.2; animation: float 10s ease-in-out infinite; }
.auth-orb.orb1 { width: 500px; height: 500px; background: var(--red); top: -150px; left: -150px; }
.auth-orb.orb2 { width: 400px; height: 400px; background: var(--green); bottom: -100px; right: -100px; animation-delay: -4s; }
.auth-orb.orb3 { width: 300px; height: 300px; background: var(--purple); top: 40%; left: 45%; animation-delay: -7s; }
@keyframes float { 0%,100%{transform:translateY(0) scale(1)} 50%{transform:translateY(-30px) scale(1.08)} }
.auth-card { position: relative; z-index: 1; background: rgba(17,20,32,0.9); backdrop-filter: blur(24px); border: 1px solid var(--border2); border-radius: 20px; padding: 44px 40px; width: 100%; max-width: 440px; box-shadow: 0 20px 80px rgba(0,0,0,0.6); animation: slideUp 0.5s ease; }
@keyframes slideUp { from { opacity:0; transform:translateY(24px); } }
.auth-logo { display: flex; align-items: center; gap: 10px; justify-content: center; margin-bottom: 28px; }
.logo-icon-lg { font-size: 28px; color: var(--red); animation: spin 8s linear infinite; display: inline-block; }
.logo-text-lg { font-family: 'Syne', sans-serif; font-weight: 800; font-size: 26px; }
.auth-title { font-family: 'Syne', sans-serif; font-weight: 800; font-size: 24px; margin-bottom: 6px; }
.auth-sub { color: var(--text2); font-size: 14px; margin-bottom: 24px; }
.auth-form { display: flex; flex-direction: column; gap: 14px; }
.auth-btn { padding: 13px; border: none; border-radius: var(--radius-sm); cursor: pointer; font-family: 'Syne', sans-serif; font-weight: 700; font-size: 15px; color: white; background: linear-gradient(135deg, var(--red), #c0392b); box-shadow: 0 4px 20px rgba(255,79,109,0.3); transition: all 0.2s; margin-top: 4px; }
.auth-btn.green { background: linear-gradient(135deg, var(--green), #00a872); box-shadow: 0 4px 20px rgba(0,229,160,0.3); color: #001a0f; }
.auth-btn:hover { transform: translateY(-2px); filter: brightness(1.1); }
.auth-switch { text-align: center; margin-top: 20px; font-size: 13px; color: var(--text2); }
.auth-switch a { color: var(--blue); text-decoration: none; font-weight: 600; }
.demo-section { margin-top: 20px; }
.demo-label { font-size: 12px; color: var(--text3); text-align: center; margin-bottom: 10px; text-transform: uppercase; letter-spacing: 0.5px; }
.demo-btns { display: flex; gap: 8px; }
.demo-btn { flex: 1; padding: 8px; border: 1px solid var(--border2); border-radius: var(--radius-sm); background: var(--surface2); color: var(--text2); cursor: pointer; font-size: 12px; font-weight: 600; transition: all 0.2s; }
.demo-btn:hover { color: var(--text); border-color: var(--blue); }
.demo-btn.student:hover { border-color: var(--green); color: var(--green); }
.demo-btn.teacher:hover { border-color: var(--blue); color: var(--blue); }
.demo-btn.admin:hover { border-color: var(--red); color: var(--red); }

/* ---- FORMS ---- */
.form-group { display: flex; flex-direction: column; gap: 6px; }
.form-group label { font-family: 'Syne', sans-serif; font-weight: 600; font-size: 13px; color: var(--text); }
.form-group input, .form-group select, .form-group textarea {
  padding: 10px 14px; border: 1px solid var(--border2); border-radius: var(--radius-sm);
  background: rgba(10,12,20,0.6); color: var(--text); font-family: 'DM Sans', sans-serif;
  font-size: 14px; outline: none; transition: border-color 0.2s, box-shadow 0.2s; width: 100%;
}
.form-group input:focus, .form-group select:focus, .form-group textarea:focus { border-color: var(--blue); box-shadow: 0 0 0 3px rgba(91,138,247,0.15); }
.form-group input::placeholder, .form-group textarea::placeholder { color: var(--text3); }
.form-group textarea { resize: vertical; }
.grid-form { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.form-group.full { grid-column: 1/-1; }
.form-actions.full { grid-column: 1/-1; }

/* ---- DASHBOARD ---- */
.dashboard { padding: 32px; max-width: 1200px; }
.page-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 28px; flex-wrap: wrap; gap: 16px; }
.page-title { font-family: 'Syne', sans-serif; font-weight: 800; font-size: 28px; letter-spacing: -0.5px; }
.page-title .accent { color: var(--blue); }
.page-sub { color: var(--text2); font-size: 14px; margin-top: 4px; }

/* ---- STATS ---- */
.stats-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 16px; margin-bottom: 32px; }
.stat-card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 20px; text-align: center; transition: transform 0.2s; }
.stat-card:hover { transform: translateY(-3px); }
.stat-card.blue { border-color: rgba(91,138,247,0.3); background: rgba(91,138,247,0.05); }
.stat-card.green { border-color: rgba(0,229,160,0.3); background: rgba(0,229,160,0.05); }
.stat-card.purple { border-color: rgba(168,85,247,0.3); background: rgba(168,85,247,0.05); }
.stat-card.gold { border-color: rgba(255,201,71,0.3); background: rgba(255,201,71,0.05); }
.stat-icon { font-size: 28px; margin-bottom: 8px; }
.stat-num { font-family: 'Syne', sans-serif; font-weight: 800; font-size: 32px; }
.stat-label { color: var(--text2); font-size: 13px; margin-top: 4px; }

/* ---- SECTION ---- */
.section { margin-bottom: 36px; }
.section-title { font-family: 'Syne', sans-serif; font-weight: 700; font-size: 18px; margin-bottom: 18px; }
.section-header { display: flex; align-items: center; gap: 14px; margin-bottom: 18px; }
.ai-badge { background: linear-gradient(135deg, var(--purple), var(--blue)); padding: 3px 12px; border-radius: 100px; font-size: 11px; font-weight: 700; color: white; letter-spacing: 0.5px; }

/* ---- COURSE CARDS ---- */
.course-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 18px; }
.course-card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); overflow: hidden; transition: all 0.25s; }
.course-card:hover { transform: translateY(-4px); border-color: var(--border2); box-shadow: 0 8px 32px rgba(0,0,0,0.4); }
.course-thumb { height: 130px; background: linear-gradient(135deg, #131720, #1a2035); display: flex; align-items: center; justify-content: center; overflow: hidden; }
.course-thumb img { width: 100%; height: 100%; object-fit: cover; }
.course-icon { font-size: 40px; opacity: 0.5; }
.course-body { padding: 16px; }
.rec-category { font-size: 11px; color: var(--blue); font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 6px; }
.course-title { font-family: 'Syne', sans-serif; font-weight: 700; font-size: 15px; margin-bottom: 6px; line-height: 1.3; }
.course-desc { color: var(--text2); font-size: 13px; line-height: 1.5; margin-bottom: 10px; }
.course-meta { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 8px; font-size: 12px; color: var(--text2); }
.course-teacher { font-size: 12px; color: var(--text3); margin-bottom: 12px; }
.duration { color: var(--text2); }
.rating { color: var(--gold); }
.enrollments { color: var(--text3); }

/* Badges */
.level-badge { display: inline-block; padding: 2px 10px; border-radius: 100px; font-size: 11px; font-weight: 600; text-transform: capitalize; }
.level-badge.beginner, .level-badge { background: rgba(0,229,160,0.12); color: var(--green); }
.level-badge.intermediate { background: rgba(91,138,247,0.12); color: var(--blue); }
.level-badge.advanced { background: rgba(255,79,109,0.12); color: var(--red); }
.role-badge { display: inline-block; padding: 2px 10px; border-radius: 100px; font-size: 11px; font-weight: 600; text-transform: capitalize; }
.role-badge.admin { background: rgba(255,79,109,0.12); color: var(--red); }
.role-badge.teacher { background: rgba(91,138,247,0.12); color: var(--blue); }
.role-badge.student { background: rgba(0,229,160,0.12); color: var(--green); }
.status-badge { display: inline-block; padding: 2px 10px; border-radius: 100px; font-size: 11px; font-weight: 600; }
.status-badge.active { background: rgba(0,229,160,0.1); color: var(--green); }
.status-badge.inactive { background: rgba(255,79,109,0.1); color: var(--red); }

/* Progress */
.progress-wrap { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; }
.progress-bar { flex: 1; height: 6px; background: var(--border); border-radius: 100px; overflow: hidden; }
.progress-fill { height: 100%; background: linear-gradient(90deg, var(--blue), var(--purple)); border-radius: 100px; transition: width 0.5s; }
.progress-pct { font-size: 12px; color: var(--text2); white-space: nowrap; }
.completed-badge { font-size: 12px; color: var(--green); font-weight: 600; margin-bottom: 8px; }
.enrolled-badge { background: rgba(0,229,160,0.1); border: 1px solid rgba(0,229,160,0.2); color: var(--green); padding: 10px 16px; border-radius: var(--radius-sm); font-size: 14px; font-weight: 600; margin-top: 12px; }

/* Buttons */
.btn-primary { padding: 10px 20px; background: linear-gradient(135deg, var(--blue), var(--purple)); border: none; border-radius: var(--radius-sm); color: white; font-family: 'Syne', sans-serif; font-weight: 700; font-size: 14px; cursor: pointer; text-decoration: none; display: inline-flex; align-items: center; gap: 6px; transition: all 0.2s; }
.btn-primary:hover { transform: translateY(-2px); filter: brightness(1.1); }
.btn-primary.lg { padding: 14px 28px; font-size: 16px; margin-top: 16px; }
.btn-sm { display: inline-block; padding: 7px 14px; border: 1px solid var(--border2); border-radius: var(--radius-sm); color: var(--text2); text-decoration: none; font-size: 13px; font-weight: 600; transition: all 0.2s; cursor: pointer; background: transparent; }
.btn-sm:hover { border-color: var(--blue); color: var(--blue); }
.btn-sm.green { border-color: rgba(0,229,160,0.3); color: var(--green); }
.btn-sm.green:hover { background: rgba(0,229,160,0.1); }
.btn-xs { padding: 4px 12px; border-radius: var(--radius-sm); font-size: 12px; font-weight: 600; border: none; cursor: pointer; transition: all 0.15s; }
.btn-xs.green { background: rgba(0,229,160,0.1); color: var(--green); }
.btn-xs.red { background: rgba(255,79,109,0.1); color: var(--red); }
.btn-xs.green:hover { background: rgba(0,229,160,0.2); }
.btn-xs.red:hover { background: rgba(255,79,109,0.2); }

/* Messages */
.error-box { background: rgba(255,79,109,0.1); border: 1px solid rgba(255,79,109,0.3); color: var(--red); padding: 10px 14px; border-radius: var(--radius-sm); font-size: 13px; margin-bottom: 16px; }
.success-box { background: rgba(0,229,160,0.08); border: 1px solid rgba(0,229,160,0.25); color: var(--green); padding: 12px 16px; border-radius: var(--radius-sm); font-size: 14px; margin-bottom: 20px; }

/* Tables */
.table-wrap { overflow-x: auto; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); }
.data-table { width: 100%; border-collapse: collapse; }
.data-table th { text-align: left; padding: 12px 16px; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; color: var(--text3); border-bottom: 1px solid var(--border); background: var(--surface2); }
.data-table td { padding: 13px 16px; border-bottom: 1px solid var(--border); font-size: 14px; }
.data-table tr:last-child td { border-bottom: none; }
.data-table tr:hover td { background: rgba(255,255,255,0.02); }

/* Search bar */
.search-bar { display: flex; gap: 10px; margin-bottom: 24px; flex-wrap: wrap; }
.search-input { flex: 1; min-width: 200px; padding: 10px 16px; background: var(--surface); border: 1px solid var(--border2); border-radius: var(--radius-sm); color: var(--text); font-family: 'DM Sans', sans-serif; font-size: 14px; outline: none; }
.search-input:focus { border-color: var(--blue); }
.filter-select { padding: 10px 14px; background: var(--surface); border: 1px solid var(--border2); border-radius: var(--radius-sm); color: var(--text); font-family: 'DM Sans', sans-serif; font-size: 14px; outline: none; cursor: pointer; }

/* Cards */
.card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 24px; margin-bottom: 24px; }
.card-title { font-family: 'Syne', sans-serif; font-weight: 700; font-size: 17px; margin-bottom: 18px; }
.form-card { max-width: 700px; }

/* Tabs */
.tab-bar { display: flex; gap: 4px; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 4px; margin-bottom: 24px; width: fit-content; }
.tab-btn { padding: 8px 18px; border: none; background: transparent; color: var(--text2); border-radius: calc(var(--radius-sm) - 2px); font-family: 'Syne', sans-serif; font-weight: 600; font-size: 13px; cursor: pointer; transition: all 0.2s; }
.tab-btn.active { background: var(--text); color: var(--bg); }

/* Resources */
.resource-list { display: flex; flex-direction: column; gap: 8px; }
.resource-item { display: flex; align-items: center; gap: 14px; background: var(--surface2); border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 12px 16px; }
.resource-num { width: 26px; height: 26px; border-radius: 50%; background: var(--border); display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 700; color: var(--text2); flex-shrink: 0; }
.resource-icon { font-size: 20px; }
.resource-info { flex: 1; }
.resource-title { font-weight: 600; font-size: 14px; }
.resource-type { font-size: 12px; color: var(--text3); text-transform: capitalize; }

/* Reviews */
.reviews-list { display: flex; flex-direction: column; gap: 12px; }
.review-card { background: var(--surface2); border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 16px; }
.review-header { display: flex; align-items: center; gap: 12px; margin-bottom: 10px; }
.reviewer-avatar { width: 36px; height: 36px; border-radius: 50%; background: linear-gradient(135deg, var(--blue), var(--purple)); display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 15px; }
.reviewer-name { font-weight: 600; font-size: 14px; }
.review-stars { color: var(--gold); font-size: 14px; margin-top: 2px; }
.review-text { color: var(--text2); font-size: 14px; line-height: 1.5; }

/* Course detail */
.course-detail-header { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 28px; margin-bottom: 28px; }
.course-full-desc { color: var(--text2); font-size: 15px; line-height: 1.7; margin: 12px 0; }
.course-detail-meta { display: flex; flex-wrap: wrap; gap: 14px; font-size: 14px; color: var(--text2); margin-top: 14px; }

/* Breakdown */
.overview-cards { display: grid; gap: 20px; }
.breakdown { display: flex; flex-direction: column; gap: 12px; }
.breakdown-item { display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid var(--border); font-size: 14px; color: var(--text2); }
.breakdown-item strong { color: var(--text); font-family: 'Syne', sans-serif; font-size: 18px; }

/* Rating form */
.rating-form { max-width: 500px; display: flex; flex-direction: column; gap: 14px; }

/* Misc */
.loading { padding: 60px; text-align: center; color: var(--text2); font-size: 16px; }
.sidebar-logo { text-decoration: none; color: inherit; }

/* =====================================================
   HOME / LANDING PAGE
   ===================================================== */
.home-page { position: relative; min-height: 100vh; overflow-x: hidden; }
.home-bg { position: fixed; inset: 0; z-index: 0; overflow: hidden; }
.home-orb { position: absolute; border-radius: 50%; filter: blur(100px); opacity: 0.22; animation: float 12s ease-in-out infinite; }
.home-orb.h-orb1 { width: 560px; height: 560px; background: var(--purple); top: -220px; right: -160px; }
.home-orb.h-orb2 { width: 420px; height: 420px; background: var(--blue); bottom: -140px; left: -120px; animation-delay: -5s; }
.home-orb.h-orb3 { width: 320px; height: 320px; background: var(--green); top: 45%; right: 30%; animation-delay: -8s; }
.home-grid {
  position: absolute; inset: 0;
  background-image: linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px),
                     linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px);
  background-size: 42px 42px;
  mask-image: radial-gradient(ellipse 80% 60% at 50% 0%, black 40%, transparent 90%);
}

.home-nav {
  position: relative; z-index: 1; display: flex; align-items: center; justify-content: space-between;
  padding: 22px 48px; max-width: 1280px; margin: 0 auto;
}
.home-nav-logo { display: flex; align-items: center; gap: 10px; }
.home-nav-links { display: none; gap: 32px; }
.home-nav-links a { color: var(--text2); text-decoration: none; font-size: 14px; font-weight: 600; transition: color 0.2s; }
.home-nav-links a:hover { color: var(--text); }
.home-nav-actions { display: flex; align-items: center; gap: 14px; }
.home-login-btn { color: var(--text2); text-decoration: none; font-weight: 600; font-size: 14px; padding: 10px 8px; transition: color 0.2s; }
.home-login-btn:hover { color: var(--text); }
@media (min-width: 780px) { .home-nav-links { display: flex; } }

.home-hero {
  position: relative; z-index: 1; max-width: 1280px; margin: 0 auto; padding: 48px 48px 90px;
  display: grid; grid-template-columns: 1fr; gap: 56px; align-items: center;
}
@media (min-width: 980px) { .home-hero { grid-template-columns: 1.05fr 0.95fr; padding-top: 64px; } }
.home-h1 { font-family: 'Syne', sans-serif; font-weight: 800; font-size: 46px; line-height: 1.08; letter-spacing: -1px; margin: 18px 0 20px; }
.accent-grad {
  background: linear-gradient(120deg, var(--blue), var(--purple) 60%, var(--red));
  -webkit-background-clip: text; background-clip: text; color: transparent;
}
@media (min-width: 640px) { .home-h1 { font-size: 58px; } }
.home-sub { color: var(--text2); font-size: 16px; line-height: 1.7; max-width: 520px; margin-bottom: 28px; }
.home-cta-row { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; margin-bottom: 36px; }
.home-btn-ghost { color: var(--text); text-decoration: none; font-weight: 700; font-family: 'Syne', sans-serif; font-size: 15px; padding: 14px 4px; border-bottom: 2px solid var(--border2); transition: border-color 0.2s; }
.home-btn-ghost:hover { border-color: var(--blue); }
.home-stats-row { display: flex; gap: 36px; }
.home-stats-row div { display: flex; flex-direction: column; }
.home-stats-row strong { font-family: 'Syne', sans-serif; font-weight: 800; font-size: 24px; }
.home-stats-row span { color: var(--text3); font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; margin-top: 2px; }

.home-hero-visual { display: flex; justify-content: center; }
.home-mock-card {
  width: 100%; max-width: 420px; background: rgba(17,20,32,0.85); backdrop-filter: blur(20px);
  border: 1px solid var(--border2); border-radius: 20px; overflow: hidden;
  box-shadow: 0 24px 90px rgba(0,0,0,0.55); animation: slideUp 0.6s ease;
}
.home-mock-header { display: flex; align-items: center; gap: 10px; padding: 18px 20px; border-bottom: 1px solid var(--border); font-weight: 700; font-family: 'Syne', sans-serif; font-size: 14px; }
.mock-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--green); box-shadow: 0 0 8px var(--green); }
.home-mock-body { padding: 22px 20px; display: flex; flex-direction: column; gap: 16px; }
.mock-row { display: flex; align-items: flex-start; gap: 10px; }
.mock-row.reverse { flex-direction: row-reverse; }
.mock-row.reverse .mock-bubble { background: var(--surface2); }
.mock-avatar { width: 34px; height: 34px; border-radius: 50%; flex-shrink: 0; display: flex; align-items: center; justify-content: center; font-size: 14px; color: white; font-weight: 700; }
.mock-bubble { background: var(--surface2); border: 1px solid var(--border); border-radius: 14px; padding: 10px 14px; font-size: 13px; color: var(--text); line-height: 1.4; max-width: 260px; }
.mock-bubble.accent { background: rgba(91,138,247,0.1); border-color: rgba(91,138,247,0.3); color: var(--text); }
.home-mock-footer { display: flex; align-items: center; gap: 12px; padding: 16px 20px; border-top: 1px solid var(--border); background: var(--surface2); }
.mock-footer-icon { font-size: 20px; }
.mock-footer-title { font-weight: 700; font-size: 13px; }
.mock-footer-sub { color: var(--text3); font-size: 11px; margin-top: 1px; }
.mock-arrow { margin-left: auto; color: var(--blue); font-size: 18px; }

.home-section { position: relative; z-index: 1; max-width: 1280px; margin: 0 auto; padding: 40px 48px 70px; }
.home-section-title { font-family: 'Syne', sans-serif; font-weight: 800; font-size: 30px; text-align: center; margin-bottom: 44px; letter-spacing: -0.5px; }
.home-feature-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 20px; }
.home-feature-card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 26px; transition: all 0.25s; }
.home-feature-card:hover { transform: translateY(-4px); border-color: var(--border2); box-shadow: 0 8px 32px rgba(0,0,0,0.4); }
.home-feature-icon { font-size: 30px; margin-bottom: 14px; }
.home-feature-card h3 { font-family: 'Syne', sans-serif; font-weight: 700; font-size: 16px; margin-bottom: 8px; }
.home-feature-card p { color: var(--text2); font-size: 13.5px; line-height: 1.6; }

.home-role-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 20px; }
.home-role-card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 28px; text-align: center; }
.home-role-icon { font-size: 34px; margin-bottom: 12px; }
.home-role-card h3 { font-family: 'Syne', sans-serif; font-weight: 700; font-size: 17px; margin-bottom: 8px; }
.home-role-card p { color: var(--text2); font-size: 13.5px; line-height: 1.6; }

.home-final-cta { position: relative; z-index: 1; text-align: center; max-width: 720px; margin: 0 auto; padding: 30px 32px 100px; }
.home-final-cta h2 { font-family: 'Syne', sans-serif; font-weight: 800; font-size: 30px; margin-bottom: 12px; }
.home-final-cta p { color: var(--text2); margin-bottom: 26px; font-size: 15px; }

.home-footer { position: relative; z-index: 1; text-align: center; padding: 30px 20px 40px; border-top: 1px solid var(--border); color: var(--text3); font-size: 13px; }
.home-footer .logo-icon-lg { font-size: 18px; margin-right: 4px; }
.home-footer .logo-text-lg { font-size: 16px; }
.home-footer p { margin-top: 10px; }

/* =====================================================
   QUIZ PAGE
   ===================================================== */
.quiz-back { display: inline-block; color: var(--text2); text-decoration: none; font-size: 13px; font-weight: 600; margin-bottom: 20px; }
.quiz-back:hover { color: var(--text); }
.course-detail-actions { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; margin-top: 12px; }
.quiz-cta { text-decoration: none; }

.quiz-intro-card, .quiz-card, .quiz-result-card {
  background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius);
  padding: 36px; max-width: 620px; animation: slideUp 0.4s ease;
}
.quiz-intro-card { text-align: center; }
.quiz-intro-icon { font-size: 40px; margin-bottom: 10px; }
.quiz-intro-card .page-title, .quiz-result-card .page-title { margin: 6px 0 10px; }
.quiz-intro-card .btn-primary.lg { margin-top: 18px; }

.quiz-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
.quiz-progress-label { color: var(--text2); font-size: 13px; font-weight: 600; }
.quiz-timer { font-family: 'Syne', sans-serif; font-weight: 700; font-size: 14px; color: var(--blue); }
.quiz-timer.urgent { color: var(--red); animation: pulse 0.6s infinite alternate; }
@keyframes pulse { from { opacity: 1; } to { opacity: 0.5; } }
.quiz-progress-bar { margin-bottom: 26px; }
.quiz-question { font-family: 'Syne', sans-serif; font-weight: 700; font-size: 20px; line-height: 1.4; margin-bottom: 22px; }
.quiz-options { display: flex; flex-direction: column; gap: 10px; }
.quiz-option {
  display: flex; align-items: center; justify-content: space-between; text-align: left;
  padding: 13px 16px; border: 1px solid var(--border2); border-radius: var(--radius-sm);
  background: var(--surface2); color: var(--text); font-size: 14px; font-family: 'DM Sans', sans-serif;
  cursor: pointer; transition: all 0.15s;
}
.quiz-option:hover:not(:disabled) { border-color: var(--blue); background: rgba(91,138,247,0.06); }
.quiz-option:disabled { cursor: default; }
.quiz-option.correct { border-color: rgba(0,229,160,0.5); background: rgba(0,229,160,0.1); color: var(--green); }
.quiz-option.wrong { border-color: rgba(255,79,109,0.5); background: rgba(255,79,109,0.1); color: var(--red); }
.quiz-mark { font-weight: 800; margin-left: 10px; }
.quiz-next { margin-top: 24px; width: 100%; justify-content: center; }

.quiz-result-card { text-align: center; }
.quiz-result-icon { font-size: 44px; margin-bottom: 8px; }
.quiz-score-ring-wrap { display: flex; justify-content: center; margin: 10px 0 18px; }
.quiz-score-pct {
  width: 110px; height: 110px; border-radius: 50%; display: flex; align-items: center; justify-content: center;
  padding: 8px;
}
.quiz-score-pct-inner {
  width: 100%; height: 100%; border-radius: 50%; background: var(--surface);
  display: flex; align-items: center; justify-content: center;
  font-family: 'Syne', sans-serif; font-weight: 800; font-size: 24px; color: var(--text);
}
.quiz-result-actions { display: flex; gap: 12px; justify-content: center; margin-top: 20px; flex-wrap: wrap; }
.quiz-result-actions .btn-primary { text-decoration: none; }
.empty-state { text-align: center; padding: 40px 20px; color: var(--text2); display: flex; flex-direction: column; align-items: center; gap: 14px; }
```

## `frontend/src/main.jsx`

```jsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode><App /></React.StrictMode>
)
```

## `frontend/src/pages/AdminDashboard.jsx`

```jsx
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
```

## `frontend/src/pages/CourseDetail.jsx`

```jsx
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
```

## `frontend/src/pages/Courses.jsx`

```jsx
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
```

## `frontend/src/pages/Home.jsx`

```jsx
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
```

## `frontend/src/pages/Login.jsx`

```jsx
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
```

## `frontend/src/pages/Quiz.jsx`

```jsx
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
```

## `frontend/src/pages/Register.jsx`

```jsx
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name:'', email:'', password:'', confirm:'', role:'student' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (form.password !== form.confirm) { setError('Passwords do not match'); return }
    if (form.password.length < 6) { setError('Password must be at least 6 characters'); return }
    setLoading(true); setError('')
    try {
      await register(form.name, form.email, form.password, form.role)
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.detail || 'Registration failed')
    } finally { setLoading(false) }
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
        <h2 className="auth-title">Create account</h2>
        <p className="auth-sub">Join thousands of learners today</p>

        {error && <div className="error-box">✕ {error}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label>Full Name</label>
            <input type="text" value={form.name} placeholder="John Doe"
              onChange={e => setForm({...form, name: e.target.value})} required />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input type="email" value={form.email} placeholder="your@email.com"
              onChange={e => setForm({...form, email: e.target.value})} required />
          </div>
          <div className="form-group">
            <label>I am a</label>
            <select value={form.role} onChange={e => setForm({...form, role: e.target.value})}>
              <option value="student">Student</option>
              <option value="teacher">Teacher</option>
            </select>
          </div>
          <div className="form-group">
            <label>Password</label>
            <input type="password" value={form.password} placeholder="Min. 6 characters"
              onChange={e => setForm({...form, password: e.target.value})} required />
          </div>
          <div className="form-group">
            <label>Confirm Password</label>
            <input type="password" value={form.confirm} placeholder="Repeat password"
              onChange={e => setForm({...form, confirm: e.target.value})} required />
          </div>
          <button type="submit" className="auth-btn green" disabled={loading}>
            {loading ? 'Creating account...' : 'Create Account →'}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  )
}
```

## `frontend/src/pages/StudentDashboard.jsx`

```jsx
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
```

## `frontend/src/pages/TeacherDashboard.jsx`

```jsx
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
```

## `frontend/vite.config.js`

```javascript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: { port: 3000 }
})
```


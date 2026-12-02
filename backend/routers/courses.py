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

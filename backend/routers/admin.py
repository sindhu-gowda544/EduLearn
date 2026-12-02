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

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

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

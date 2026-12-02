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

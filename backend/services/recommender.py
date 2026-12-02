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

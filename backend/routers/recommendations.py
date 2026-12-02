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

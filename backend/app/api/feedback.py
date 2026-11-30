"""Feedback endpoint."""
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.schemas.schemas import FeedbackRequest
from app.database.db import get_db
from app.models.feedback import Feedback

router = APIRouter(tags=["Feedback"])


@router.post("/feedback", status_code=201)
async def submit_feedback(body: FeedbackRequest, db: AsyncSession = Depends(get_db)):
    """Record thumbs up/down feedback for an AI response."""
    fb = Feedback(
        conversation_id=body.conversation_id,
        message_id=body.message_id,
        rating=body.rating,
        comment=body.comment,
    )
    db.add(fb)
    await db.commit()
    return {"status": "recorded"}

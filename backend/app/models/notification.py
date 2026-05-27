from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Boolean
from sqlalchemy.sql import func
from app.database import Base

class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String, nullable=False)
    message = Column(Text, nullable=False)
    notification_type = Column(String, nullable=False)  # "task", "complaint", "request", "other"
    is_read = Column(Boolean, default=False)
    related_id = Column(Integer, nullable=True)  # ID de la tâche, demande, etc.
    created_at = Column(DateTime(timezone=True), server_default=func.now())

from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class NoteCreate(BaseModel):
    title: str
    content: str
    category: Optional[str] = None
    is_private: int = 1

class NoteUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    category: Optional[str] = None
    is_private: Optional[int] = None

class NoteResponse(BaseModel):
    id: int
    user_id: int
    title: str
    content: str
    category: Optional[str]
    is_private: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


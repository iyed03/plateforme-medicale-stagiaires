from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class ForumPostCreate(BaseModel):
    title: str
    content: str
    category: Optional[str] = None

class ForumPostUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    category: Optional[str] = None

class ForumPostResponse(BaseModel):
    id: int
    author_id: int
    title: str
    content: str
    category: Optional[str]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class ForumCommentCreate(BaseModel):
    content: str

class ForumCommentResponse(BaseModel):
    id: int
    post_id: int
    author_id: int
    content: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class DirectMessageCreate(BaseModel):
    subject: str
    message: str

class DirectMessageResponse(BaseModel):
    id: int
    sender_id: int
    recipient_id: int
    subject: str
    message: str
    created_at: datetime

    class Config:
        from_attributes = True

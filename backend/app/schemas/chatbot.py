from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class ChatbotMessageCreate(BaseModel):
    message: str

class ChatbotMessageResponse(BaseModel):
    id: int
    sender: str
    message: str
    created_at: datetime

    class Config:
        from_attributes = True

class ChatbotConversationResponse(BaseModel):
    id: int
    topic: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


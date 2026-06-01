from pydantic import BaseModel, Field
from typing import List, Literal, Optional


class ChatHistoryItem(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatAskRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=4000)
    history: List[ChatHistoryItem] = Field(default_factory=list)


class ChatAskResponse(BaseModel):
    reply: str
    ai_enabled: bool
    rag_enabled: bool = False
    sources: List[str] = Field(default_factory=list)


class DocumentInfo(BaseModel):
    filename: str
    size_bytes: int

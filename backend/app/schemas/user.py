from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime, date

# Auth Schemas
class UserRegister(BaseModel):
    email: EmailStr
    full_name: str
    password: str
    role: str = "stagiaire"  # "stagiaire" ou "medecin"
    medical_specialty: Optional[str] = None
    mission_start_date: Optional[date] = None
    mission_end_date: Optional[date] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: int
    email: str
    full_name: str
    role: str
    is_active: bool
    medical_specialty: Optional[str] = None
    mission_start_date: Optional[date] = None
    mission_end_date: Optional[date] = None
    created_at: datetime

    class Config:
        from_attributes = True

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

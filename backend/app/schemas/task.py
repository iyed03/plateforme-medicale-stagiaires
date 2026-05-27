from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime, date

class TaskCreate(BaseModel):
    assigned_to: int
    title: str
    description: Optional[str] = None
    priority: str = "medium"
    due_date: Optional[date] = None
    start_date: Optional[date] = None

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    priority: Optional[str] = None
    due_date: Optional[date] = None

class TaskResponse(BaseModel):
    id: int
    assigned_to: int
    created_by: int
    title: str
    description: Optional[str]
    status: str
    priority: str
    due_date: Optional[date]
    start_date: Optional[date]
    created_at: Optional[datetime]
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True

class SupervisedStagiaireTask(BaseModel):
    """Schéma pour afficher les tâches des stagiaires supervisés"""
    task_id: int
    task_title: str
    task_start_date: Optional[date]
    task_due_date: Optional[date]
    task_status: str
    task_priority: str

    class Config:
        from_attributes = True

class SupervisedStagiaire(BaseModel):
    """Schéma pour afficher un stagiaire supervisé avec ses informations complètes"""
    stagiaire_id: int
    stagiaire_nom: str
    stagiaire_email: str
    medical_specialty: Optional[str]
    mission_start_date: Optional[date]
    mission_end_date: Optional[date]
    tasks: List[SupervisedStagiaireTask] = []

    class Config:
        from_attributes = True


class SupervisedStagiaireUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[EmailStr] = None
    medical_specialty: Optional[str] = None
    mission_start_date: Optional[date] = None
    mission_end_date: Optional[date] = None

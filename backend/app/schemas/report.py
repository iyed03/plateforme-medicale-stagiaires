from pydantic import BaseModel
from typing import Optional
from datetime import datetime, date

class ReportCreate(BaseModel):
    patient_id: int
    title: str
    diagnosis: Optional[str] = None
    symptoms: Optional[str] = None
    treatment: Optional[str] = None
    notes: Optional[str] = None
    report_date: date

class ReportUpdate(BaseModel):
    title: Optional[str] = None
    diagnosis: Optional[str] = None
    symptoms: Optional[str] = None
    treatment: Optional[str] = None
    notes: Optional[str] = None

class ReportResponse(BaseModel):
    id: int
    patient_id: int
    created_by: int
    title: str
    diagnosis: Optional[str]
    symptoms: Optional[str]
    treatment: Optional[str]
    notes: Optional[str]
    report_date: date
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


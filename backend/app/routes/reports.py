from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models.report import MedicalReport
from app.schemas.report import ReportCreate, ReportUpdate, ReportResponse
from app.utils.security import get_current_user

router = APIRouter()

@router.post("/", response_model=ReportResponse)
async def create_report(
    report_data: ReportCreate,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Créer un rapport médical"""
    new_report = MedicalReport(
        **report_data.dict(),
        created_by=int(current_user_id)
    )
    db.add(new_report)
    db.commit()
    db.refresh(new_report)
    return new_report

@router.get("/", response_model=List[ReportResponse])
async def get_reports(
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Lister tous les rapports créés par l'utilisateur"""
    reports = db.query(MedicalReport).filter(
        MedicalReport.created_by == int(current_user_id)
    ).all()
    return reports

@router.get("/patient/{patient_id}", response_model=List[ReportResponse])
async def get_patient_reports(
    patient_id: int,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Lister tous les rapports d'un patient"""
    reports = db.query(MedicalReport).filter(
        MedicalReport.patient_id == patient_id
    ).all()
    return reports

@router.get("/{report_id}", response_model=ReportResponse)
async def get_report(
    report_id: int,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Obtenir les détails d'un rapport"""
    report = db.query(MedicalReport).filter(MedicalReport.id == report_id).first()
    if not report:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Rapport non trouvé"
        )
    return report

@router.put("/{report_id}", response_model=ReportResponse)
async def update_report(
    report_id: int,
    report_data: ReportUpdate,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Mettre à jour un rapport"""
    report = db.query(MedicalReport).filter(MedicalReport.id == report_id).first()
    if not report:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Rapport non trouvé"
        )
    
    update_data = report_data.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(report, field, value)
    
    db.commit()
    db.refresh(report)
    return report

@router.delete("/{report_id}")
async def delete_report(
    report_id: int,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Supprimer un rapport"""
    report = db.query(MedicalReport).filter(MedicalReport.id == report_id).first()
    if not report:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Rapport non trouvé"
        )
    
    db.delete(report)
    db.commit()
    
    return {"message": "Rapport supprimé avec succès"}


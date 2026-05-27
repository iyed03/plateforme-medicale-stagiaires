from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models.patient import Patient
from app.models.user import User
from app.schemas.patient import PatientCreate, PatientUpdate, PatientResponse
from app.utils.security import get_current_user

router = APIRouter()

@router.post("/", response_model=PatientResponse)
async def create_patient(
    patient_data: PatientCreate,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Créer un nouveau patient"""
    # Vérifier le rôle de l'utilisateur : seul le médecin peut créer
    current_user = db.query(User).filter(User.id == int(current_user_id)).first()
    if not current_user or current_user.role != 'medecin':
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Action réservée aux médecins")

    new_patient = Patient(
        **patient_data.dict(),
        created_by=int(current_user_id)
    )
    db.add(new_patient)
    db.commit()
    db.refresh(new_patient)
    return new_patient

@router.get("/", response_model=List[PatientResponse])
async def get_patients(
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Lister tous les patients créés par l'utilisateur"""
    # Retourner tous les patients présents dans la base afin que les stagiaires
    # puissent consulter la liste complète. L'API reste protégée par l'authentification.
    patients = db.query(Patient).all()
    return patients

@router.get("/{patient_id}", response_model=PatientResponse)
async def get_patient(
    patient_id: int,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Obtenir les détails d'un patient"""
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient non trouvé"
        )
    return patient

@router.put("/{patient_id}", response_model=PatientResponse)
async def update_patient(
    patient_id: int,
    patient_data: PatientUpdate,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Mettre à jour un patient"""
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient non trouvé"
        )
    # Vérifier le rôle : seul le médecin peut modifier
    current_user = db.query(User).filter(User.id == int(current_user_id)).first()
    if not current_user or current_user.role != 'medecin':
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Action réservée aux médecins")

    # Mettre à jour les champs fournis
    update_data = patient_data.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(patient, field, value)
    
    db.commit()
    db.refresh(patient)
    return patient

@router.delete("/{patient_id}")
async def delete_patient(
    patient_id: int,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Supprimer un patient"""
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient non trouvé"
        )
    # Vérifier le rôle : seul le médecin peut supprimer
    current_user = db.query(User).filter(User.id == int(current_user_id)).first()
    if not current_user or current_user.role != 'medecin':
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Action réservée aux médecins")

    db.delete(patient)
    db.commit()

    return {"message": "Patient supprimé avec succès"}


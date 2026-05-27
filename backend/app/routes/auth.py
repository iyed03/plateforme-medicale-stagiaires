from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User
from app.schemas.user import UserRegister, UserLogin, UserResponse, TokenResponse
from app.utils.security import (
    get_password_hash,
    verify_password,
    create_access_token,
    get_current_user
)
from datetime import timedelta
from pydantic import BaseModel
from typing import Optional
from datetime import date

router = APIRouter()

class MissionDatesUpdate(BaseModel):
    mission_start_date: Optional[date] = None
    mission_end_date: Optional[date] = None

@router.post("/register", response_model=UserResponse)
async def register(user_data: UserRegister, db: Session = Depends(get_db)):
    """Enregistrer un nouvel utilisateur"""
    # Vérifier si l'utilisateur existe déjà
    existing_user = db.query(User).filter(User.email == user_data.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cet email est déjà utilisé"
        )
    
    # Valider le rôle
    if user_data.role not in ["stagiaire", "medecin"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Le rôle doit être 'stagiaire' ou 'medecin'"
        )

    if user_data.role == "stagiaire" and not user_data.medical_specialty:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La spécialité médicale est obligatoire pour un stagiaire"
        )

    # Créer le nouvel utilisateur
    hashed_password = get_password_hash(user_data.password)
    new_user = User(
        email=user_data.email,
        full_name=user_data.full_name,
        hashed_password=hashed_password,
        role=user_data.role,
        medical_specialty=user_data.medical_specialty,
        mission_start_date=user_data.mission_start_date,
        mission_end_date=user_data.mission_end_date
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return new_user

@router.post("/login", response_model=TokenResponse)
async def login(credentials: UserLogin, db: Session = Depends(get_db)):
    """Connexion et génération de token JWT"""
    # Chercher l'utilisateur
    user = db.query(User).filter(User.email == credentials.email).first()
    if not user or not verify_password(credentials.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email ou mot de passe incorrect"
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Compte désactivé"
        )

    # Créer le token
    access_token = create_access_token(
        data={"sub": str(user.id)},
        expires_delta=timedelta(hours=24)
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }

@router.get("/me", response_model=UserResponse)
async def get_current_user_info(
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Obtenir les infos de l'utilisateur connecté"""
    user = db.query(User).filter(User.id == int(current_user_id)).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Utilisateur non trouvé"
        )
    return user

@router.get("/users", response_model=list[UserResponse])
async def get_users(
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Obtenir la liste de tous les utilisateurs (réservé aux médecins)"""
    # Vérifier que l'utilisateur est médecin
    current_user = db.query(User).filter(User.id == int(current_user_id)).first()
    if not current_user or current_user.role != "medecin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Accès réservé aux médecins"
        )

    users = db.query(User).all()
    return users

@router.put("/users/{user_id}/mission-dates", response_model=UserResponse)
async def update_user_mission_dates(
    user_id: int,
    mission_data: MissionDatesUpdate,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Mettre à jour les dates de mission d'un stagiaire (réservé aux médecins/superviseurs)"""
    # Vérifier que l'utilisateur actuel est un médecin/superviseur
    current_user = db.query(User).filter(User.id == int(current_user_id)).first()
    if not current_user or current_user.role not in ["medecin", "supervisor", "admin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Seuls les médecins peuvent modifier les dates de mission"
        )

    # Récupérer l'utilisateur à modifier
    user_to_update = db.query(User).filter(User.id == user_id).first()
    if not user_to_update:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Utilisateur non trouvé"
        )

    # Vérifier que l'utilisateur à modifier est un stagiaire
    if user_to_update.role != "stagiaire":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Seules les dates de mission des stagiaires peuvent être modifiées"
        )

    # Vérifier que le stagiaire est de la même spécialité que le médecin
    if user_to_update.medical_specialty != current_user.medical_specialty:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Vous ne pouvez modifier que les dates de mission des stagiaires de votre spécialité"
        )

    # Mettre à jour les dates de mission
    if mission_data.mission_start_date is not None:
        user_to_update.mission_start_date = mission_data.mission_start_date
    if mission_data.mission_end_date is not None:
        user_to_update.mission_end_date = mission_data.mission_end_date

    db.commit()
    db.refresh(user_to_update)

    return user_to_update

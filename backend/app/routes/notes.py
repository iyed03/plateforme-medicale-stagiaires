from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models.note import PersonalNote
from app.schemas.note import NoteCreate, NoteUpdate, NoteResponse
from app.utils.security import get_current_user

router = APIRouter()

@router.post("/", response_model=NoteResponse)
async def create_note(
    note_data: NoteCreate,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Créer une nouvelle note personnelle"""
    # Convertir le modèle Pydantic en dictionnaire (compatible Pydantic v2)
    try:
        data_dict = note_data.model_dump()
    except AttributeError:
        # Fallback pour versions antérieures
        data_dict = note_data.dict()

    new_note = PersonalNote(
        **data_dict,
        user_id=int(current_user_id)
    )
    db.add(new_note)
    db.commit()
    db.refresh(new_note)
    return new_note

@router.get("/", response_model=List[NoteResponse])
async def get_notes(
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Lister toutes les notes personnelles de l'utilisateur"""
    notes = db.query(PersonalNote).filter(
        PersonalNote.user_id == int(current_user_id)
    ).all()
    return notes

@router.get("/{note_id}", response_model=NoteResponse)
async def get_note(
    note_id: int,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Obtenir une note personnelle"""
    note = db.query(PersonalNote).filter(
        PersonalNote.id == note_id,
        PersonalNote.user_id == int(current_user_id)
    ).first()
    if not note:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Note non trouvée"
        )
    return note

@router.put("/{note_id}", response_model=NoteResponse)
async def update_note(
    note_id: int,
    note_data: NoteUpdate,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Mettre à jour une note personnelle"""
    note = db.query(PersonalNote).filter(
        PersonalNote.id == note_id,
        PersonalNote.user_id == int(current_user_id)
    ).first()
    if not note:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Note non trouvée"
        )
    
    # Convertir le modèle Pydantic en dictionnaire (compatible Pydantic v2)
    try:
        update_data = note_data.model_dump(exclude_unset=True)
    except AttributeError:
        # Fallback pour versions antérieures
        update_data = note_data.dict(exclude_unset=True)

    # Mettre à jour uniquement les champs fournis
    for field, value in update_data.items():
        if value is not None:
            setattr(note, field, value)

    db.commit()
    db.refresh(note)
    return note

@router.delete("/{note_id}")
async def delete_note(
    note_id: int,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Supprimer une note personnelle"""
    note = db.query(PersonalNote).filter(
        PersonalNote.id == note_id,
        PersonalNote.user_id == int(current_user_id)
    ).first()
    if not note:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Note non trouvée"
        )
    
    db.delete(note)
    db.commit()
    
    return {"message": "Note supprimée avec succès"}


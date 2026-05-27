from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models.notification import Notification
from app.schemas.notification import NotificationCreate, NotificationResponse, NotificationUpdate
from app.utils.security import get_current_user

router = APIRouter()


@router.post("/", response_model=NotificationResponse)
async def create_notification(
    notification_data: NotificationCreate,
    user_id: int,
    db: Session = Depends(get_db)
):
    """Créer une notification (usage interne)"""
    new_notification = Notification(
        user_id=user_id,
        **notification_data.dict()
    )
    db.add(new_notification)
    db.commit()
    db.refresh(new_notification)
    return new_notification


@router.get("/", response_model=List[NotificationResponse])
async def get_notifications(
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Lister toutes les notifications de l'utilisateur"""
    notifications = db.query(Notification).filter(
        Notification.user_id == int(current_user_id)
    ).order_by(Notification.created_at.desc()).all()
    return notifications


@router.get("/unread", response_model=dict)
async def get_unread_count(
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Obtenir le nombre de notifications non lues"""
    unread_count = db.query(Notification).filter(
        Notification.user_id == int(current_user_id),
        Notification.is_read == False
    ).count()
    return {"unread_count": unread_count}


@router.get("/{notification_id}", response_model=NotificationResponse)
async def get_notification(
    notification_id: int,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Obtenir une notification spécifique"""
    notification = db.query(Notification).filter(
        Notification.id == notification_id,
        Notification.user_id == int(current_user_id)
    ).first()
    if not notification:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification non trouvée"
        )
    return notification


@router.put("/{notification_id}", response_model=NotificationResponse)
async def mark_notification_as_read(
    notification_id: int,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Marquer une notification comme lue"""
    notification = db.query(Notification).filter(
        Notification.id == notification_id,
        Notification.user_id == int(current_user_id)
    ).first()
    if not notification:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification non trouvée"
        )
    
    notification.is_read = True
    db.commit()
    db.refresh(notification)
    return notification


@router.put("/read-all", response_model=dict)
async def mark_all_as_read(
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Marquer toutes les notifications comme lues"""
    db.query(Notification).filter(
        Notification.user_id == int(current_user_id),
        Notification.is_read == False
    ).update({"is_read": True})
    db.commit()
    return {"message": "Toutes les notifications sont maintenant marquées comme lues"}


@router.delete("/{notification_id}")
async def delete_notification(
    notification_id: int,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Supprimer une notification"""
    notification = db.query(Notification).filter(
        Notification.id == notification_id,
        Notification.user_id == int(current_user_id)
    ).first()
    if not notification:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification non trouvée"
        )
    
    db.delete(notification)
    db.commit()
    return {"message": "Notification supprimée avec succès"}

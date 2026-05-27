from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database import get_db
from app.models.forum import ForumPost, ForumComment, DirectMessage
from app.models.user import User
from app.models.notification import Notification
from app.schemas.forum import ForumPostCreate, ForumPostUpdate, ForumPostResponse, ForumCommentCreate, ForumCommentResponse, DirectMessageCreate, DirectMessageResponse
from app.utils.security import get_current_user

router = APIRouter()

SUPERVISOR_ROLES = ["supervisor", "medecin"]
DR_SOPHIE_EMAIL = "dr.cardiologue@medical.com"


def _get_supervisor(db: Session, stagiaire: Optional[User] = None) -> Optional[User]:
    """Retourne le superviseur (Dr. Sophie Dupont en priorité)."""
    supervisor = db.query(User).filter(
        User.email == DR_SOPHIE_EMAIL,
        User.is_active == True
    ).first()
    if supervisor:
        return supervisor

    query = db.query(User).filter(
        User.role.in_(SUPERVISOR_ROLES),
        User.is_active == True
    )
    if stagiaire and stagiaire.medical_specialty:
        matched = query.filter(User.medical_specialty == stagiaire.medical_specialty).first()
        if matched:
            return matched

    return query.first()

# Posts endpoints
@router.post("/posts", response_model=ForumPostResponse)
async def create_post(
    post_data: ForumPostCreate,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Créer un nouveau sujet de forum"""
    new_post = ForumPost(
        **post_data.dict(),
        author_id=int(current_user_id)
    )
    db.add(new_post)
    db.commit()
    db.refresh(new_post)
    return new_post

@router.get("/posts", response_model=List[ForumPostResponse])
async def get_posts(
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Lister tous les sujets du forum"""
    posts = db.query(ForumPost).all()
    return posts

@router.get("/posts/{post_id}", response_model=ForumPostResponse)
async def get_post(
    post_id: int,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Obtenir un sujet du forum"""
    post = db.query(ForumPost).filter(ForumPost.id == post_id).first()
    if not post:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sujet non trouvé"
        )
    return post

@router.put("/posts/{post_id}", response_model=ForumPostResponse)
async def update_post(
    post_id: int,
    post_data: ForumPostUpdate,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Mettre à jour un sujet"""
    post = db.query(ForumPost).filter(ForumPost.id == post_id).first()
    if not post or post.author_id != int(current_user_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Non autorisé"
        )
    
    update_data = post_data.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(post, field, value)
    
    db.commit()
    db.refresh(post)
    return post

@router.delete("/posts/{post_id}")
async def delete_post(
    post_id: int,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Supprimer un sujet"""
    post = db.query(ForumPost).filter(ForumPost.id == post_id).first()
    if not post or post.author_id != int(current_user_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Non autorisé"
        )
    
    db.delete(post)
    db.commit()
    
    return {"message": "Sujet supprimé avec succès"}

# Comments endpoints
@router.post("/posts/{post_id}/comments", response_model=ForumCommentResponse)
async def create_comment(
    post_id: int,
    comment_data: ForumCommentCreate,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Ajouter un commentaire à un sujet"""
    post = db.query(ForumPost).filter(ForumPost.id == post_id).first()
    if not post:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sujet non trouvé"
        )
    
    new_comment = ForumComment(
        **comment_data.dict(),
        post_id=post_id,
        author_id=int(current_user_id)
    )
    db.add(new_comment)
    db.commit()
    db.refresh(new_comment)
    return new_comment

@router.get("/posts/{post_id}/comments", response_model=List[ForumCommentResponse])
async def get_comments(
    post_id: int,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Lister tous les commentaires d'un sujet"""
    comments = db.query(ForumComment).filter(ForumComment.post_id == post_id).all()
    return comments

@router.delete("/comments/{comment_id}")
async def delete_comment(
    comment_id: int,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Supprimer un commentaire"""
    comment = db.query(ForumComment).filter(ForumComment.id == comment_id).first()
    if not comment or comment.author_id != int(current_user_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Non autorisé"
        )
    
    db.delete(comment)
    db.commit()
    
    return {"message": "Commentaire supprimé avec succès"}

# Direct messages endpoints
@router.post("/direct-messages", response_model=DirectMessageResponse)
async def create_direct_message(
    message_data: DirectMessageCreate,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Créer un message direct"""
    new_message = DirectMessage(
        **message_data.dict(),
        sender_id=int(current_user_id)
    )
    db.add(new_message)
    db.commit()
    db.refresh(new_message)
    return new_message

@router.get("/direct-messages", response_model=List[DirectMessageResponse])
async def get_direct_messages(
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Lister tous les messages directs"""
    messages = db.query(DirectMessage).all()
    return messages

@router.delete("/direct-messages/{message_id}")
async def delete_direct_message(
    message_id: int,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Supprimer un message direct"""
    message = db.query(DirectMessage).filter(DirectMessage.id == message_id).first()
    if not message or message.sender_id != int(current_user_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Non autorisé"
        )

    db.delete(message)
    db.commit()

    return {"message": "Message direct supprimé avec succès"}

@router.post("/send-message-to-supervisor", response_model=DirectMessageResponse)
async def send_message_to_supervisor(
    message_data: DirectMessageCreate,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Envoyer un message au superviseur (médecin) et créer une notification"""
    # Check if current user is a stagiaire
    current_user = db.query(User).filter(User.id == int(current_user_id)).first()
    if not current_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Utilisateur non trouvé"
        )

    if current_user.role != "stagiaire":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Seuls les stagiaires peuvent envoyer une demande au superviseur"
        )

    # Find supervisor (Dr. Sophie Dupont)
    supervisor = _get_supervisor(db, current_user)
    if not supervisor:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Aucun superviseur disponible"
        )

    # Create the direct message
    new_message = DirectMessage(
        sender_id=int(current_user_id),
        recipient_id=supervisor.id,
        subject=message_data.subject,
        message=message_data.message
    )
    db.add(new_message)
    db.flush()  # Get the ID without committing

    # Create a notification for the supervisor
    notification = Notification(
        user_id=supervisor.id,
        title=f"Nouvelle demande de {current_user.full_name}",
        message=f"{message_data.subject}\n\n{message_data.message}",
        notification_type="request",
        related_id=new_message.id
    )
    db.add(notification)
    db.commit()
    db.refresh(new_message)

    return new_message

@router.get("/supervisors", response_model=List[dict])
async def get_supervisors(
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Obtenir la liste des superviseurs disponibles"""
    supervisors = db.query(User).filter(
        User.role.in_(SUPERVISOR_ROLES),
        User.is_active == True
    ).all()
    return [
        {
            "id": s.id,
            "full_name": s.full_name,
            "email": s.email,
            "medical_specialty": s.medical_specialty
        }
        for s in supervisors
    ]

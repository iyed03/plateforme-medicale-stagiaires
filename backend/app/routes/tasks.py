from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database import get_db
from app.models.task import Task
from app.models.user import User
from app.models.notification import Notification
from app.schemas.task import (
    TaskCreate,
    TaskUpdate,
    TaskResponse,
    SupervisedStagiaire,
    SupervisedStagiaireUpdate
)
from app.utils.security import get_current_user

router = APIRouter()


def _get_supervisor_user(current_user_id: str, db: Session) -> User:
    current_user = db.query(User).filter(User.id == int(current_user_id)).first()
    if not current_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Utilisateur non trouvé"
        )

    if current_user.role not in ["medecin", "supervisor", "admin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Seuls les médecins peuvent superviser des stagiaires"
        )

    return current_user


def _specialty_matches(supervisor: User, stagiaire: User) -> bool:
    # If supervisor has no specialty set, do not block visibility.
    if not supervisor.medical_specialty:
        return True
    return stagiaire.medical_specialty == supervisor.medical_specialty


def _build_stagiaire_payload(stagiaire: User, tasks: List[Task]) -> dict:
    return {
        "stagiaire_id": stagiaire.id,
        "stagiaire_nom": stagiaire.full_name,
        "stagiaire_email": stagiaire.email,
        "medical_specialty": stagiaire.medical_specialty,
        "mission_start_date": stagiaire.mission_start_date,
        "mission_end_date": stagiaire.mission_end_date,
        "tasks": [
            {
                "task_id": task.id,
                "task_title": task.title,
                "task_start_date": task.start_date,
                "task_due_date": task.due_date,
                "task_status": task.status,
                "task_priority": task.priority
            }
            for task in tasks
        ]
    }

@router.post("/", response_model=TaskResponse)
async def create_task(
    task_data: TaskCreate,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Créer une nouvelle tâche"""
    # Vérifier que l'utilisateur est un médecin ou supervisor
    user = db.query(User).filter(User.id == int(current_user_id)).first()
    if not user or user.role not in ["medecin", "supervisor"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Seuls les médecins/superviseurs peuvent créer des tâches"
        )
    
    new_task = Task(
        **task_data.dict(),
        created_by=int(current_user_id)
    )
    db.add(new_task)
    db.commit()
    db.refresh(new_task)
    
    # Créer une notification pour le stagiaire
    notification = Notification(
        user_id=task_data.assigned_to,
        title=" Nouvelle tâche assignée",
        message=f"Le médecin {user.full_name} vous a assigné une tâche: {new_task.title}",
        notification_type="task",
        is_read=False,
        related_id=new_task.id
    )
    db.add(notification)
    db.commit()
    
    return new_task

@router.get("/", response_model=List[TaskResponse])
async def get_all_tasks(
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Lister toutes les tâches"""
    tasks = db.query(Task).all()
    return tasks

@router.get("/my-tasks", response_model=List[TaskResponse])
async def get_my_tasks(
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Lister les tâches assignées à l'utilisateur"""
    tasks = db.query(Task).filter(Task.assigned_to == int(current_user_id)).all()
    return tasks

@router.get("/{task_id}", response_model=TaskResponse)
async def get_task(
    task_id: int,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Obtenir les détails d'une tâche"""
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tâche non trouvée"
        )
    return task

@router.put("/{task_id}", response_model=TaskResponse)
async def update_task(
    task_id: int,
    task_data: TaskUpdate,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Mettre à jour une tâche"""
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tâche non trouvée"
        )

    update_data = task_data.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(task, field, value)

    db.commit()
    db.refresh(task)
    return task

@router.delete("/{task_id}")
async def delete_task(
    task_id: int,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Supprimer une tâche"""
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tâche non trouvée"
        )

    db.delete(task)
    db.commit()

    return {"message": "Tâche supprimée avec succès"}

@router.get("/my-supervised-stagiaires", response_model=List[SupervisedStagiaire])
async def get_supervised_stagiaires(
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Obtenir la liste des stagiaires supervisés par le médecin avec leurs tâches et informations complètes"""
    current_user = db.query(User).filter(User.id == int(current_user_id)).first()

    if not current_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Utilisateur non trouvé"
        )

    # Vérifier que l'utilisateur est un médecin/supervisor
    if current_user.role not in ["medecin", "supervisor", "admin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Seuls les médecins peuvent superviser des stagiaires"
        )

    # Récupérer tous les tâches créées par ce médecin
    tasks = db.query(Task).filter(Task.created_by == int(current_user_id)).all()

    # Créer un dictionnaire pour éviter les doublons de stagiaires
    supervised_dict = {}

    for task in tasks:
        assigned_user = db.query(User).filter(User.id == task.assigned_to).first()

        if assigned_user:
            # Créer une clé unique par stagiaire
            key = assigned_user.id

            if key not in supervised_dict:
                supervised_dict[key] = {
                    "stagiaire_id": assigned_user.id,
                    "stagiaire_nom": assigned_user.full_name,
                    "stagiaire_email": assigned_user.email,
                    "medical_specialty": assigned_user.medical_specialty,
                    "mission_start_date": assigned_user.mission_start_date,
                    "mission_end_date": assigned_user.mission_end_date,
                    "tasks": []
                }

            # Ajouter la tâche au stagiaire
            supervised_dict[key]["tasks"].append({
                "task_id": task.id,
                "task_title": task.title,
                "task_start_date": task.start_date,
                "task_due_date": task.due_date,
                "task_status": task.status,
                "task_priority": task.priority
            })

    # Convertir le dictionnaire en liste
    result = list(supervised_dict.values())
    return result

@router.get("/supervisor/stagiaires-table", response_model=List[SupervisedStagiaire])
async def get_supervised_stagiaires_table(
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Obtenir la liste des stagiaires supervisés (même spécialité que le médecin, pour tableau simplifié)"""
    current_user = _get_supervisor_user(current_user_id, db)

    # Récupérer tous les tâches créées par ce médecin
    tasks = db.query(Task).filter(Task.created_by == int(current_user_id)).all()

    # Créer un dictionnaire pour éviter les doublons de stagiaires
    supervised_dict = {}

    for task in tasks:
        assigned_user = db.query(User).filter(User.id == task.assigned_to).first()

        if assigned_user and _specialty_matches(current_user, assigned_user):
            # Créer une clé unique par stagiaire
            key = assigned_user.id

            if key not in supervised_dict:
                supervised_dict[key] = {
                    "stagiaire_id": assigned_user.id,
                    "stagiaire_nom": assigned_user.full_name,
                    "stagiaire_email": assigned_user.email,
                    "medical_specialty": assigned_user.medical_specialty,
                    "mission_start_date": assigned_user.mission_start_date,
                    "mission_end_date": assigned_user.mission_end_date,
                    "tasks": []
                }

            # Ajouter la tâche au stagiaire
            supervised_dict[key]["tasks"].append({
                "task_id": task.id,
                "task_title": task.title,
                "task_start_date": task.start_date,
                "task_due_date": task.due_date,
                "task_status": task.status,
                "task_priority": task.priority
            })

    # Convertir le dictionnaire en liste
    result = list(supervised_dict.values())
    return result


@router.get("/supervisor/stagiaires-full", response_model=List[SupervisedStagiaire])
async def get_supervised_stagiaires_full(
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Obtenir tous les stagiaires de la spécialité du médecin avec leurs tâches."""
    current_user = _get_supervisor_user(current_user_id, db)
    stagiaires = db.query(User).filter(
        User.role == "stagiaire",
        User.is_active == True
    ).all()
    result = []

    for stagiaire in stagiaires:
        if not _specialty_matches(current_user, stagiaire):
            continue

        tasks = db.query(Task).filter(
            Task.created_by == current_user.id,
            Task.assigned_to == stagiaire.id
        ).all()
        result.append(_build_stagiaire_payload(stagiaire, tasks))

    return sorted(result, key=lambda item: item["stagiaire_id"])


@router.post("/supervisor/stagiaires/add", response_model=SupervisedStagiaire)
async def add_supervised_stagiaire(
    stagiaire_id: int = Query(...),
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Ajouter un stagiaire à la supervision du médecin."""
    current_user = _get_supervisor_user(current_user_id, db)
    stagiaire = db.query(User).filter(User.id == stagiaire_id).first()

    if not stagiaire or stagiaire.role != "stagiaire":
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Stagiaire non trouvé"
        )

    if not _specialty_matches(current_user, stagiaire):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Le stagiaire doit être de la même spécialité que le médecin"
        )

    tasks = db.query(Task).filter(
        Task.created_by == current_user.id,
        Task.assigned_to == stagiaire.id
    ).all()
    return _build_stagiaire_payload(stagiaire, tasks)


@router.put("/supervisor/stagiaires/{stagiaire_id}", response_model=SupervisedStagiaire)
async def update_supervised_stagiaire(
    stagiaire_id: int,
    payload: SupervisedStagiaireUpdate,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Modifier les informations d'un stagiaire supervisé."""
    current_user = _get_supervisor_user(current_user_id, db)
    stagiaire = db.query(User).filter(User.id == stagiaire_id).first()

    if not stagiaire or stagiaire.role != "stagiaire":
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Stagiaire non trouvé"
        )

    if not _specialty_matches(current_user, stagiaire):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Vous ne pouvez modifier que les stagiaires de votre spécialité"
        )

    update_data = payload.dict(exclude_unset=True)

    new_email: Optional[str] = update_data.get("email")
    if new_email and new_email != stagiaire.email:
        existing_user = db.query(User).filter(User.email == new_email, User.id != stagiaire.id).first()
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cet email est déjà utilisé"
            )
        stagiaire.email = new_email

    if "full_name" in update_data:
        stagiaire.full_name = update_data.get("full_name") or stagiaire.full_name
    if "medical_specialty" in update_data:
        stagiaire.medical_specialty = update_data.get("medical_specialty")
    if "mission_start_date" in update_data:
        stagiaire.mission_start_date = update_data.get("mission_start_date")
    if "mission_end_date" in update_data:
        stagiaire.mission_end_date = update_data.get("mission_end_date")

    if not _specialty_matches(current_user, stagiaire):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Le stagiaire doit rester dans la spécialité du médecin"
        )

    db.commit()
    db.refresh(stagiaire)

    tasks = db.query(Task).filter(
        Task.created_by == current_user.id,
        Task.assigned_to == stagiaire.id
    ).all()
    return _build_stagiaire_payload(stagiaire, tasks)


@router.delete("/supervisor/stagiaires/{stagiaire_id}")
async def remove_supervised_stagiaire(
    stagiaire_id: int,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Retirer un stagiaire du tableau de supervision (désactive le compte + supprime les tâches liées)."""
    current_user = _get_supervisor_user(current_user_id, db)
    stagiaire = db.query(User).filter(User.id == stagiaire_id).first()

    if not stagiaire or stagiaire.role != "stagiaire":
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Stagiaire non trouvé"
        )

    if not _specialty_matches(current_user, stagiaire):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Vous ne pouvez supprimer que les stagiaires de votre spécialité"
        )

    deleted_count = db.query(Task).filter(
        Task.created_by == current_user.id,
        Task.assigned_to == stagiaire.id
    ).delete(synchronize_session=False)

    # Hide the stagiaire from supervision tables by deactivating account.
    stagiaire.is_active = False
    db.commit()

    return {
        "message": "Stagiaire retiré de la supervision",
        "deleted_tasks": deleted_count,
        "deactivated_stagiaire_id": stagiaire.id
    }


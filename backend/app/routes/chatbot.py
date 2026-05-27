from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models.chatbot import ChatbotConversation, ChatbotMessage
from app.schemas.chatbot import ChatbotMessageCreate, ChatbotMessageResponse, ChatbotConversationResponse
from app.utils.security import get_current_user

router = APIRouter()

# Simple chatbot responses - can be enhanced with AI
MEDICAL_KNOWLEDGE_BASE = {
    "hypertension": "L'hypertension est une pression artérielle élevée. Recommandations: surveillance régulière, régime alimentaire sain, exercice régulier.",
    "diabète": "Le diabète est une maladie métabolique. Types: type 1, type 2. Gestion: contrôle de la glycémie, alimentation équilibrée.",
    "infection": "Les infections peuvent être virales ou bactériennes. Traitement selon le type. Toujours consulter un professionnel.",
    "fièvre": "La fièvre est une réponse immunitaire. Repos recommandé, hydratation. Consulter si prolongée.",
    "défaut": "Je suis un assistant médical de formation. Posez vos questions sur des conditions médicales courantes."
}

def get_chatbot_response(message: str) -> str:
    """Générer une réponse du chatbot basée sur le contenu du message"""
    message_lower = message.lower()
    
    for condition, response in MEDICAL_KNOWLEDGE_BASE.items():
        if condition in message_lower:
            return response
    
    return MEDICAL_KNOWLEDGE_BASE["défaut"]

@router.post("/conversations", response_model=ChatbotConversationResponse)
async def create_conversation(
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Créer une nouvelle conversation"""
    new_conversation = ChatbotConversation(
        user_id=int(current_user_id)
    )
    db.add(new_conversation)
    db.commit()
    db.refresh(new_conversation)
    return new_conversation

@router.get("/conversations", response_model=List[ChatbotConversationResponse])
async def get_conversations(
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Lister les conversations de l'utilisateur"""
    conversations = db.query(ChatbotConversation).filter(
        ChatbotConversation.user_id == int(current_user_id)
    ).all()
    return conversations

@router.get("/conversations/{conversation_id}/messages", response_model=List[ChatbotMessageResponse])
async def get_messages(
    conversation_id: int,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Lister les messages d'une conversation"""
    messages = db.query(ChatbotMessage).filter(
        ChatbotMessage.conversation_id == conversation_id
    ).all()
    return messages

@router.post("/conversations/{conversation_id}/messages", response_model=ChatbotMessageResponse)
async def send_message(
    conversation_id: int,
    message_data: ChatbotMessageCreate,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Envoyer un message au chatbot"""
    # Vérifier que la conversation existe
    conversation = db.query(ChatbotConversation).filter(
        ChatbotConversation.id == conversation_id,
        ChatbotConversation.user_id == int(current_user_id)
    ).first()
    
    if not conversation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation non trouvée"
        )
    
    # Sauvegarder le message de l'utilisateur
    user_message = ChatbotMessage(
        conversation_id=conversation_id,
        sender="user",
        message=message_data.message
    )
    db.add(user_message)
    db.commit()
    
    # Générer la réponse du bot
    bot_response_text = get_chatbot_response(message_data.message)
    bot_message = ChatbotMessage(
        conversation_id=conversation_id,
        sender="bot",
        message=bot_response_text
    )
    db.add(bot_message)
    db.commit()
    db.refresh(bot_message)
    
    return bot_message


import json

import os

from pathlib import Path

from typing import List



import httpx

from dotenv import load_dotenv

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status

from sqlalchemy.orm import Session



from app.database import get_db

from app.models.user import User

from app.schemas.chatbot import (

    ChatAskRequest,

    ChatAskResponse,

    ChatHistoryItem,

    DocumentInfo,

)

from app.services import rag

from app.utils.security import get_current_user



_backend_dir = Path(__file__).resolve().parents[2]

load_dotenv(_backend_dir / ".env")

load_dotenv(_backend_dir.parent / ".env")



router = APIRouter()



OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "").strip()

OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini").strip()

OPENAI_BASE_URL = os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1").rstrip("/")



GROQ_API_KEY = os.getenv("GROQ_API_KEY", "").strip()

GROQ_MODEL = os.getenv("GROQ_MODEL", "llama-3.1-8b-instant").strip()

GROQ_BASE_URL = os.getenv("GROQ_BASE_URL", "https://api.groq.com/openai/v1").rstrip("/")



GENERAL_SYSTEM_PROMPT = (

    "Tu es un assistant médical général pour des stagiaires en médecine. "

    "Réponds en français, de façon claire et pédagogique. "

    "Rappelle toujours que tes réponses ne remplacent pas un avis médical professionnel."

)



LOCAL_FALLBACK = (

    "Le chatbot fonctionne en mode local (pas de clé API configurée). "

    "Ajoutez GROQ_API_KEY dans backend/.env puis redémarrez le serveur."

)


def _require_medecin(user: User | None) -> None:
    """Seul le rôle médecin peut ajouter ou supprimer des documents RAG."""
    if not user or user.role != "medecin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Seuls les médecins peuvent gérer les documents du chatbot",
        )


def _resolve_provider() -> str:

    explicit = os.getenv("AI_PROVIDER", "").strip().lower()

    if explicit in ("groq", "openai"):

        return explicit

    if GROQ_API_KEY:

        return "groq"

    return "openai"





def ai_is_enabled() -> bool:

    provider = _resolve_provider()

    if provider == "groq":

        return bool(GROQ_API_KEY)

    return bool(OPENAI_API_KEY)





def _provider_config() -> tuple[str, str, str, str]:

    provider = _resolve_provider()

    if provider == "groq":

        return ("groq", GROQ_BASE_URL, GROQ_API_KEY, GROQ_MODEL)

    return ("openai", OPENAI_BASE_URL, OPENAI_API_KEY, OPENAI_MODEL)





def format_api_error(exc: httpx.HTTPStatusError) -> str:

    provider, _, _, model = _provider_config()

    status_code = exc.response.status_code

    api_message = ""

    try:

        body = exc.response.json()

        api_message = body.get("error", {}).get("message", "")

    except (json.JSONDecodeError, AttributeError):

        api_message = (exc.response.text or "")[:150]



    if status_code == 429:

        if "quota" in api_message.lower() or "billing" in api_message.lower():

            if provider == "openai":

                return "Quota OpenAI épuisé. Vérifiez votre facturation OpenAI."

            return "Quota Groq épuisé. Vérifiez les limites de votre compte Groq."

        return "Trop de requêtes. Réessayez dans quelques secondes."

    if status_code == 401:

        return "Clé API invalide. Vérifiez backend/.env."

    if status_code == 404:

        return f"Modèle « {model} » introuvable côté {provider}."

    if api_message:

        return f"Erreur API ({status_code}) : {api_message}"

    return f"Erreur API ({status_code})."





async def generate_ai_response(

    message: str,

    history: List[ChatHistoryItem],

    *,

    system_prompt: str | None = None,

    context: str | None = None,

) -> str:

    _, base_url, api_key, model = _provider_config()

    prompt = system_prompt or GENERAL_SYSTEM_PROMPT



    if context:

        prompt = f"{prompt}\n\n--- CONTEXTE DOCUMENTAIRE ---\n{context}\n--- FIN DU CONTEXTE ---"



    messages = [{"role": "system", "content": prompt}]

    for item in history[-10:]:

        messages.append({"role": item.role, "content": item.content})

    messages.append({"role": "user", "content": message})



    url = f"{base_url}/chat/completions"

    headers = {

        "Authorization": f"Bearer {api_key}",

        "Content-Type": "application/json",

    }

    payload = {

        "model": model,

        "messages": messages,

        "temperature": 0.3 if rag.is_rag_enabled() else 0.7,

        "max_tokens": 800,

    }



    async with httpx.AsyncClient(timeout=60.0) as client:

        response = await client.post(url, headers=headers, json=payload)

        response.raise_for_status()

        data = response.json()

        return data["choices"][0]["message"]["content"].strip()





async def _answer_with_rag(message: str, history: List[ChatHistoryItem]) -> tuple[str, list[str]]:

    chunks = rag.build_index()

    if not chunks:

        return rag.NO_DOCUMENTS_MSG, []



    retrieved = rag.retrieve(message)

    if not retrieved:

        return rag.NOT_IN_DOCS_MSG, []



    context = rag.build_context(retrieved)

    sources = sorted({c.source for c in retrieved})

    reply = await generate_ai_response(

        message,

        history,

        system_prompt=rag.RAG_SYSTEM_PROMPT,

        context=context,

    )

    return reply, sources





@router.get("/status")

async def chatbot_status(_user_id: str = Depends(get_current_user)):

    provider, _, _, model = _provider_config()

    chunks = rag.build_index() if rag.is_rag_enabled() else []

    return {

        "ai_enabled": ai_is_enabled(),

        "rag_enabled": rag.is_rag_enabled(),

        "provider": provider if ai_is_enabled() else None,

        "model": model if ai_is_enabled() else None,

        "documents_count": len(rag.list_documents()),

        "chunks_count": len(chunks),

    }





@router.get("/documents", response_model=List[DocumentInfo])

async def list_rag_documents(_user_id: str = Depends(get_current_user)):

    return [DocumentInfo(**d) for d in rag.list_documents()]





@router.post("/documents", response_model=DocumentInfo)

async def upload_rag_document(

    file: UploadFile = File(...),

    current_user_id: str = Depends(get_current_user),

    db: Session = Depends(get_db),

):

    user = db.query(User).filter(User.id == int(current_user_id)).first()
    _require_medecin(user)

    content = await file.read()

    if len(content) > 5 * 1024 * 1024:

        raise HTTPException(status_code=400, detail="Fichier trop volumineux (max 5 Mo)")



    try:

        filename = rag.save_document(file.filename or "document.txt", content)

    except ValueError as e:

        raise HTTPException(status_code=400, detail=str(e))



    path = rag.DOCUMENTS_DIR / filename

    return DocumentInfo(filename=filename, size_bytes=path.stat().st_size)





@router.delete("/documents/{filename}")

async def delete_rag_document(

    filename: str,

    current_user_id: str = Depends(get_current_user),

    db: Session = Depends(get_db),

):

    user = db.query(User).filter(User.id == int(current_user_id)).first()
    _require_medecin(user)

    if not rag.delete_document(filename):

        raise HTTPException(status_code=404, detail="Document non trouvé")

    return {"message": "Document supprimé", "filename": filename}





@router.post("/ask", response_model=ChatAskResponse)

async def ask_chatbot(

    body: ChatAskRequest,

    _user_id: str = Depends(get_current_user),

):

    rag_on = rag.is_rag_enabled()



    if not ai_is_enabled():

        return ChatAskResponse(reply=LOCAL_FALLBACK, ai_enabled=False, rag_enabled=rag_on)



    try:

        if rag_on:

            reply, sources = await _answer_with_rag(body.message, body.history)

            return ChatAskResponse(

                reply=reply,

                ai_enabled=True,

                rag_enabled=True,

                sources=sources,

            )



        reply = await generate_ai_response(body.message, body.history)

        return ChatAskResponse(reply=reply, ai_enabled=True, rag_enabled=False)



    except httpx.HTTPStatusError as e:

        return ChatAskResponse(

            reply=format_api_error(e),

            ai_enabled=True,

            rag_enabled=rag_on,

        )

    except Exception as e:

        return ChatAskResponse(

            reply=f"Impossible de contacter l'API IA : {e}",

            ai_enabled=True,

            rag_enabled=rag_on,

        )



import json
import os
from pathlib import Path
from typing import List

import httpx
from dotenv import load_dotenv
from fastapi import APIRouter, Depends

from app.schemas.chatbot import ChatAskRequest, ChatAskResponse, ChatHistoryItem
from app.utils.security import get_current_user

# Charger backend/.env puis .env à la racine du projet
_backend_dir = Path(__file__).resolve().parents[2]
load_dotenv(_backend_dir / ".env")
load_dotenv(_backend_dir.parent / ".env")

router = APIRouter()

AI_PROVIDER = os.getenv("AI_PROVIDER", "openai").strip().lower()

# OpenAI (legacy/default)
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "").strip()
OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini").strip()
OPENAI_BASE_URL = os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1").rstrip("/")

# Groq (OpenAI-compatible)
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "").strip()
GROQ_MODEL = os.getenv("GROQ_MODEL", "llama-3.1-8b-instant").strip()
GROQ_BASE_URL = os.getenv("GROQ_BASE_URL", "https://api.groq.com/openai/v1").rstrip("/")

SYSTEM_PROMPT = (
    "Tu es un assistant médical général pour des stagiaires en médecine. "
    "Réponds en français, de façon claire et pédagogique. "
    "Rappelle toujours que tes réponses ne remplacent pas un avis médical professionnel."
)

LOCAL_FALLBACK = (
    "Le chatbot fonctionne en mode local (pas de clé API configurée). "
    "Ajoutez GROQ_API_KEY (ou OPENAI_API_KEY) dans backend/.env puis redémarrez le serveur pour activer l'IA."
)


def ai_is_enabled() -> bool:
    if AI_PROVIDER == "groq":
        return bool(GROQ_API_KEY)
    return bool(OPENAI_API_KEY)


def _provider_config() -> tuple[str, str, str]:
    """
    Returns (provider_name, base_url, api_key, model).
    """
    if AI_PROVIDER == "groq":
        return ("groq", GROQ_BASE_URL, GROQ_API_KEY, GROQ_MODEL)
    return ("openai", OPENAI_BASE_URL, OPENAI_API_KEY, OPENAI_MODEL)


def format_api_error(exc: httpx.HTTPStatusError) -> str:
    """Message lisible selon le code HTTP (OpenAI-compatible)."""
    provider, _, _, model = _provider_config()
    status = exc.response.status_code
    api_message = ""
    try:
        body = exc.response.json()
        api_message = body.get("error", {}).get("message", "")
    except (json.JSONDecodeError, AttributeError):
        api_message = (exc.response.text or "")[:150]

    if status == 429:
        if "quota" in api_message.lower() or "billing" in api_message.lower():
            if provider == "openai":
                return (
                    "Quota OpenAI épuisé ou facturation inactive.\n\n"
                    "→ Connectez-vous sur https://platform.openai.com/account/billing\n"
                    "→ Ajoutez un moyen de paiement ou des crédits\n"
                    "→ Vérifiez l’usage : https://platform.openai.com/usage\n\n"
                    "La clé API est correcte ; le compte n’a plus de crédit disponible."
                )
            return (
                "Quota Groq épuisé / limites atteintes.\n\n"
                "→ Vérifiez votre compte Groq, votre plan et vos limites.\n"
                "La clé API est correcte ; le compte n’autorise plus de requêtes."
            )
        return (
            "Trop de requêtes (limite de débit). Réessayez dans quelques secondes."
        )
    if status == 401:
        if provider == "groq":
            return "Clé Groq invalide ou expirée. Vérifiez GROQ_API_KEY dans backend/.env."
        return "Clé OpenAI invalide ou expirée. Vérifiez OPENAI_API_KEY dans backend/.env."
    if status == 404:
        return (
            f"Modèle « {model} » introuvable côté {provider}. Vérifiez la variable de modèle dans backend/.env."
        )
    if api_message:
        return f"Erreur API ({status}) : {api_message}"
    return f"Erreur API ({status}). Consultez les logs du serveur."


async def generate_ai_response(
    message: str, history: List[ChatHistoryItem]
) -> str:
    provider, base_url, api_key, model = _provider_config()
    messages = [{"role": "system", "content": SYSTEM_PROMPT}]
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
        "temperature": 0.7,
        "max_tokens": 800,
    }

    async with httpx.AsyncClient(timeout=60.0) as client:
        response = await client.post(url, headers=headers, json=payload)
        response.raise_for_status()
        data = response.json()
        return data["choices"][0]["message"]["content"].strip()


@router.get("/status")
async def chatbot_status(_user_id: str = Depends(get_current_user)):
    provider, _, _, model = _provider_config()
    return {
        "ai_enabled": ai_is_enabled(),
        "provider": provider if ai_is_enabled() else None,
        "model": model if ai_is_enabled() else None,
    }


@router.post("/ask", response_model=ChatAskResponse)
async def ask_chatbot(
    body: ChatAskRequest,
    _user_id: str = Depends(get_current_user),
):
    if not ai_is_enabled():
        return ChatAskResponse(reply=LOCAL_FALLBACK, ai_enabled=False)

    try:
        reply = await generate_ai_response(body.message, body.history)
        return ChatAskResponse(reply=reply, ai_enabled=True)
    except httpx.HTTPStatusError as e:
        return ChatAskResponse(
            reply=format_api_error(e),
            ai_enabled=True,
        )
    except Exception as e:
        return ChatAskResponse(
            reply=f"Impossible de contacter l'API IA : {e}",
            ai_enabled=True,
        )

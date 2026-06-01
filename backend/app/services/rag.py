"""RAG simple : indexation de fichiers .txt / .md / .pdf et recherche par mots-clés."""
import io
import os
import re
from dataclasses import dataclass
from pathlib import Path
from typing import List

_backend_dir = Path(__file__).resolve().parents[2]
_env_docs = os.getenv("RAG_DOCUMENTS_DIR", "").strip()
if _env_docs:
    _p = Path(_env_docs)
    DOCUMENTS_DIR = _p.resolve() if _p.is_absolute() else (_backend_dir / _p).resolve()
else:
    DOCUMENTS_DIR = (_backend_dir / "knowledge").resolve()
RAG_ENABLED = os.getenv("RAG_ENABLED", "false").strip().lower() in ("1", "true", "yes")
CHUNK_SIZE = int(os.getenv("RAG_CHUNK_SIZE", "900"))
CHUNK_OVERLAP = int(os.getenv("RAG_CHUNK_OVERLAP", "120"))
TOP_K = int(os.getenv("RAG_TOP_K", "4"))
ALLOWED_EXTENSIONS = {".txt", ".md", ".pdf"}

_index_cache: dict | None = None


@dataclass
class DocumentChunk:
    source: str
    text: str
    chunk_index: int


def is_rag_enabled() -> bool:
    return RAG_ENABLED


def _tokenize(text: str) -> List[str]:
    return re.findall(r"\w+", text.lower(), flags=re.UNICODE)


def _chunk_text(text: str, source: str) -> List[DocumentChunk]:
    text = re.sub(r"\s+", " ", text).strip()
    if not text:
        return []

    chunks: List[DocumentChunk] = []
    start = 0
    idx = 0
    while start < len(text):
        end = min(start + CHUNK_SIZE, len(text))
        if end < len(text):
            space = text.rfind(" ", start, end)
            if space > start + CHUNK_SIZE // 2:
                end = space
        piece = text[start:end].strip()
        if piece:
            chunks.append(DocumentChunk(source=source, text=piece, chunk_index=idx))
            idx += 1
        start = max(end - CHUNK_OVERLAP, end) if end < len(text) else len(text)

    return chunks


def _extract_pdf_text(content: bytes) -> str:
    from pypdf import PdfReader

    reader = PdfReader(io.BytesIO(content))
    parts = []
    for page in reader.pages:
        parts.append(page.extract_text() or "")
    return "\n".join(parts)


def _load_file(path: Path) -> str:
    ext = path.suffix.lower()
    if ext == ".pdf":
        return _extract_pdf_text(path.read_bytes())
    return path.read_text(encoding="utf-8", errors="ignore")


def build_index(force_reload: bool = False) -> List[DocumentChunk]:
    global _index_cache
    if _index_cache is not None and not force_reload:
        return _index_cache["chunks"]

    DOCUMENTS_DIR.mkdir(parents=True, exist_ok=True)
    all_chunks: List[DocumentChunk] = []

    for path in sorted(DOCUMENTS_DIR.iterdir()):
        if not path.is_file() or path.suffix.lower() not in ALLOWED_EXTENSIONS:
            continue
        try:
            content = _load_file(path)
            all_chunks.extend(_chunk_text(content, path.name))
        except OSError:
            continue

    _index_cache = {"chunks": all_chunks}
    return all_chunks


def list_documents() -> List[dict]:
    DOCUMENTS_DIR.mkdir(parents=True, exist_ok=True)
    docs = []
    for path in sorted(DOCUMENTS_DIR.iterdir()):
        if path.is_file() and path.suffix.lower() in ALLOWED_EXTENSIONS:
            docs.append(
                {
                    "filename": path.name,
                    "size_bytes": path.stat().st_size,
                }
            )
    return docs


def save_document(filename: str, content: bytes) -> str:
    safe_name = Path(filename).name
    ext = Path(safe_name).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise ValueError("Format non supporté. Utilisez .txt, .md ou .pdf")

    if ext == ".pdf":
        try:
            extracted = _extract_pdf_text(content)
        except Exception as exc:
            raise ValueError(f"PDF invalide ou illisible : {exc}") from exc
        if not extracted.strip():
            raise ValueError(
                "Ce PDF ne contient pas de texte extractible (fichier scanné ou vide)."
            )

    DOCUMENTS_DIR.mkdir(parents=True, exist_ok=True)
    target = DOCUMENTS_DIR / safe_name
    target.write_bytes(content)
    build_index(force_reload=True)
    return safe_name


def delete_document(filename: str) -> bool:
    safe_name = Path(filename).name
    target = DOCUMENTS_DIR / safe_name
    if not target.is_file():
        return False
    target.unlink()
    build_index(force_reload=True)
    return True


def retrieve(query: str, top_k: int | None = None) -> List[DocumentChunk]:
    k = top_k or TOP_K
    chunks = build_index()
    if not chunks:
        return []

    query_tokens = _tokenize(query)
    if not query_tokens:
        return []

    scored: List[tuple[float, DocumentChunk]] = []
    for chunk in chunks:
        chunk_tokens = _tokenize(chunk.text)
        if not chunk_tokens:
            continue
        token_set = set(chunk_tokens)
        score = sum(1 for t in query_tokens if t in token_set)
        # Bonus si plusieurs occurrences
        score += sum(chunk.text.lower().count(t) * 0.1 for t in query_tokens if len(t) > 3)
        if score > 0:
            scored.append((score, chunk))

    scored.sort(key=lambda x: x[0], reverse=True)
    seen = set()
    results: List[DocumentChunk] = []
    for _, chunk in scored:
        key = (chunk.source, chunk.chunk_index)
        if key in seen:
            continue
        seen.add(key)
        results.append(chunk)
        if len(results) >= k:
            break
    return results


def build_context(chunks: List[DocumentChunk]) -> str:
    parts = []
    for i, ch in enumerate(chunks, 1):
        parts.append(f"[Extrait {i} — {ch.source}]\n{ch.text}")
    return "\n\n---\n\n".join(parts)


RAG_SYSTEM_PROMPT = """Tu es un assistant médical pour des stagiaires.

RÈGLES STRICTES :
1. Réponds UNIQUEMENT à partir du CONTEXTE DOCUMENTAIRE ci-dessous.
2. N'utilise pas tes connaissances générales si elles ne sont pas dans le contexte.
3. Si l'information n'est pas dans le contexte, réponds exactement :
   « Je ne trouve pas cette information dans les documents fournis. »
4. Réponds en français, de façon claire et structurée.
5. Mentionne le nom du document source entre parenthèses quand c'est utile.
6. Rappelle que tes réponses ne remplacent pas un avis médical professionnel."""

NO_DOCUMENTS_MSG = (
    "Mode RAG actif, mais aucun document n'est disponible.\n\n"
    "Ajoutez des fichiers .txt, .md ou .pdf dans le dossier backend/knowledge "
    "ou utilisez l'upload depuis l'interface chatbot."
)

NOT_IN_DOCS_MSG = (
    "Je ne trouve pas cette information dans les documents fournis."
)

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes import auth, patients, reports, tasks, forum, chatbot, notes, notifications
from app.database import init_db

app = FastAPI(
    title="Plateforme Médicale pour Stagiaires",
    description="Système complet pour stagiaires en médecine",
    version="1.0.0"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",      # Vite dev server
        "http://localhost:3000",       # Alternative
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000",
        "http://localhost:8080",       # Pour d'autres ports
        "*"  # À REMPLACER EN PRODUCTION
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
    allow_headers=[
        "Content-Type",
        "Authorization",
        "Accept",
        "Origin",
        "Access-Control-Request-Method",
        "Access-Control-Request-Headers",
        "*"
    ],
    expose_headers=["*"],
    max_age=3600,
)

# Initialize database
@app.on_event("startup")
async def startup():
    from app.models import user, patient, report, task, forum, chatbot, note, notification
    init_db()

# Routes
app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(patients.router, prefix="/api/patients", tags=["Patients"])
app.include_router(reports.router, prefix="/api/reports", tags=["Rapports"])
app.include_router(tasks.router, prefix="/api/tasks", tags=["Tâches"])
app.include_router(forum.router, prefix="/api/forum", tags=["Forum"])
app.include_router(chatbot.router, prefix="/api/chatbot", tags=["Chatbot"])
app.include_router(notes.router, prefix="/api/notes", tags=["Notes"])
app.include_router(notifications.router, prefix="/api/notifications", tags=["Notifications"])

@app.get("/")
async def root():
    return {
        "message": "Bienvenue sur la plateforme médicale pour stagiaires",
        "version": "1.0.0"
    }

@app.get("/api/health")
async def health_check():
    return {"status": "ok"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)


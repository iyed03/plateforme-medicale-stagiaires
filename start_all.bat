@echo off
REM Script de démarrage simple pour Windows

echo.
echo ========================================================
echo 🏥 PLATEFORME MEDICALE - DEMARRAGE
echo ========================================================
echo.

REM Afficher les instructions
echo.
echo 📋 Démarrage des deux serveurs...
echo.
echo ⚠️  IMPORTANT: Deux fenêtres vont s'ouvrir
echo    - Terminal 1: Backend (port 8000)
echo    - Terminal 2: Frontend (port 5173)
echo.
echo ⏳ Patientez... les serveurs démarre
echo.

REM Récupérer le répertoire courant
setlocal enabledelayedexpansion
cd /d "%~dp0"

REM Démarrer le backend
echo Démarrage Backend...
start cmd /k "cd backend & python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000"

REM Attendre 3 secondes
timeout /t 3 /nobreak

REM Démarrer le frontend
echo Démarrage Frontend...
start cmd /k "cd frontend & npm run dev"

REM Attendre que les serveurs démarrent
timeout /t 5 /nobreak

REM Afficher les informations
echo.
echo ========================================================
echo ✅ SERVEURS DEMARRES
echo ========================================================
echo.
echo 🌐 Accédez à l'application:
echo    http://localhost:5173
echo.
echo 📊 Identifiant de test:
echo    Email: dr.cardiologue@medical.com
echo    Mot de passe: password123
echo.
echo ❌ Si vous voyez "Network Error":
echo    1. Vérifiez que les deux fenêtres sont ouvertes
echo    2. Attendez quelques secondes pour que les serveurs démarrent
echo    3. Rafraîchissez la page (F5)
echo.
echo ========================================================
echo Appuyez sur une touche pour fermer cette fenêtre...
pause


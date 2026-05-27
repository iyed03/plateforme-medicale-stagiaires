@echo off
REM Script pour démarrer la plateforme médicale

echo.
echo ========================================
echo  Plateforme Medicale pour Stagiaires
echo ========================================
echo.

REM Vérifier les prérequis
echo Verification des prerequis...

python --version >nul 2>&1
if errorlevel 1 (
    echo ERREUR: Python n'est pas installé ou non accessible
    exit /b 1
)

node --version >nul 2>&1
if errorlevel 1 (
    echo ERREUR: Node.js n'est pas installé ou non accessible
    exit /b 1
)

echo ✓ Python OK
echo ✓ Node.js OK
echo.

REM Installer les dépendances du backend si nécessaire
if not exist "backend\venv" (
    echo Installation du backend...
    cd backend
    pip install -r requirements.txt
    cd ..
    echo ✓ Backend installé
    echo.
)

REM Installer les dépendances du frontend si nécessaire
if not exist "frontend\node_modules" (
    echo Installation du frontend...
    cd frontend
    call npm install
    cd ..
    echo ✓ Frontend installé
    echo.
)

echo Démarrage de la plateforme...
echo.
echo ========================================
echo  Backend (FastAPI) - http://localhost:8000
echo  Frontend (React)  - http://localhost:5173
echo  Docs API          - http://localhost:8000/docs
echo ========================================
echo.

REM Démarrer le backend en arrière-plan
start "Backend FastAPI" cmd /k "cd backend && python main.py"

REM Démarrer le frontend
cd frontend
call npm run dev

pause
